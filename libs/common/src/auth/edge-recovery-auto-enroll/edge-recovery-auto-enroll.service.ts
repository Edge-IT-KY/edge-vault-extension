import { firstValueFrom } from "rxjs";

// This import has been flagged as unallowed for this class. It may be involved in a circular dependency loop.
// eslint-disable-next-line no-restricted-imports
import { OrganizationUserResetPasswordEnrollmentRequest } from "@bitwarden/admin-console/common";
// This import has been flagged as unallowed for this class. It may be involved in a circular dependency loop.
// eslint-disable-next-line no-restricted-imports
import { KdfConfigService, KeyService } from "@bitwarden/key-management";
// eslint-disable-next-line no-restricted-imports
import { EncryptService } from "@bitwarden/legacy-crypto";

import { ApiService } from "../../abstractions/api.service";
import { OrganizationService } from "../../admin-console/abstractions/organization/organization.service.abstraction";
import { PolicyService } from "../../admin-console/abstractions/policy/policy.service.abstraction";
import { OrganizationUserStatusType, PolicyType } from "../../admin-console/enums";
import { Policy } from "../../admin-console/models/domain/policy";
import { OrganizationKeysResponse } from "../../admin-console/models/response/organization-keys.response";
import { MasterPasswordServiceAbstraction } from "../../key-management/master-password/abstractions/master-password.service.abstraction";
import { LogService } from "../../platform/abstractions/log.service";
import { Utils } from "../../platform/misc/utils";
import { UserId } from "../../types/guid";

/**
 * Edge IT Vault: automatic account recovery enrollment.
 *
 * When an organization turns on the "Account recovery administration" policy with automatic
 * enrollment, Bitwarden only enrolls people who join after that. This service enrolls members who
 * joined earlier: right after they type their master password (sign-in or unlock), it encrypts
 * their user key with the organization's public key and sends it to the server, the same request
 * the web vault sends when someone enrolls by hand.
 *
 * Both requests name the user, so the server and token are that account's even if the user switches
 * accounts while this runs. Don't use the shared organization API services here: they send as
 * whichever account is active.
 *
 * It only acts on organizations whose policy has automatic enrollment on, never throws, and sends
 * nothing when there is nothing to enroll.
 */
export class EdgeRecoveryAutoEnrollService {
  /** One run per user at a time; a second unlock while one runs is ignored. */
  private readonly running = new Set<UserId>();

  constructor(
    private readonly organizationService: OrganizationService,
    private readonly policyService: PolicyService,
    private readonly apiService: ApiService,
    private readonly keyService: KeyService,
    private readonly encryptService: EncryptService,
    private readonly kdfConfigService: KdfConfigService,
    private readonly masterPasswordService: MasterPasswordServiceAbstraction,
    private readonly logService: LogService,
  ) {}

  /** Organization ids the user should be enrolled in and isn't yet. */
  async pendingOrganizations(userId: UserId): Promise<string[]> {
    const [orgs, policies] = await Promise.all([
      firstValueFrom(this.organizationService.organizations$(userId)),
      firstValueFrom(this.policyService.policies$(userId)),
    ]);
    const autoEnroll = new Set(
      (policies ?? []).filter((p) => isAutoEnrollPolicy(p)).map((p) => p.organizationId as string),
    );
    return (orgs ?? [])
      .filter(
        (o) =>
          autoEnroll.has(o.id) &&
          o.status === OrganizationUserStatusType.Confirmed &&
          !o.resetPasswordEnrolled,
      )
      .map((o) => o.id);
  }

  /**
   * Enrolls the user in every organization that needs it. Call it only right after the user typed
   * their master password. Returns the ids of the organizations enrolled.
   */
  async enrollAfterPasswordEntry(
    userId: UserId | null | undefined,
    masterPassword: string | null | undefined,
  ): Promise<string[]> {
    if (userId == null || !masterPassword || this.running.has(userId)) {
      return [];
    }
    this.running.add(userId);
    const enrolled: string[] = [];
    try {
      const orgIds = await this.pendingOrganizations(userId);
      if (orgIds.length === 0) {
        return [];
      }
      const userKey = await firstValueFrom(this.keyService.userKey$(userId));
      if (userKey == null) {
        return [];
      }
      const kdf = await this.kdfConfigService.getKdfConfig(userId);
      const salt = await firstValueFrom(this.masterPasswordService.saltForUser$(userId));
      const auth = await this.masterPasswordService.makeMasterPasswordAuthenticationData(
        masterPassword,
        kdf,
        salt,
      );

      for (const orgId of orgIds) {
        try {
          const keys = new OrganizationKeysResponse(
            await this.apiService.send("GET", `/organizations/${orgId}/keys`, null, userId, true),
          );
          if (keys.publicKey == null) {
            continue;
          }
          const encrypted = await this.encryptService.encapsulateKeyUnsigned(
            userKey,
            Utils.fromB64ToArray(keys.publicKey),
          );
          const request = new OrganizationUserResetPasswordEnrollmentRequest();
          request.resetPasswordKey = encrypted.encryptedString;
          request.authenticateWith(auth);
          await this.apiService.send(
            "PUT",
            `/organizations/${orgId}/users/${userId}/reset-password-enrollment`,
            request,
            userId,
            false,
          );
          enrolled.push(orgId);
        } catch (e) {
          this.logService.warning(`[EdgeRecoveryAutoEnroll] Could not enroll in ${orgId}: ${e}`);
        }
      }
      return enrolled;
    } catch (e) {
      this.logService.warning(`[EdgeRecoveryAutoEnroll] Skipped: ${e}`);
      return enrolled;
    } finally {
      this.running.delete(userId);
    }
  }
}

/** The "Account recovery administration" policy, turned on with automatic enrollment. */
export function isAutoEnrollPolicy(p: Policy | null | undefined): boolean {
  if (p == null || p.type !== PolicyType.ResetPassword || !p.enabled) {
    return false;
  }
  const data = p.data ?? {};
  return data.autoEnrollEnabled === true || data.AutoEnrollEnabled === true;
}
