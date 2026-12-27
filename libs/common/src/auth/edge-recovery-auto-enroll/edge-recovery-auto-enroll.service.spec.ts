import { mock, MockProxy } from "jest-mock-extended";
import { of } from "rxjs";

// This import has been flagged as unallowed for this class. It may be involved in a circular dependency loop.
// eslint-disable-next-line no-restricted-imports
import { KdfConfigService, KeyService } from "@bitwarden/key-management";
// eslint-disable-next-line no-restricted-imports
import { EncryptService } from "@bitwarden/legacy-crypto";

import { ApiService } from "../../abstractions/api.service";
import { OrganizationService } from "../../admin-console/abstractions/organization/organization.service.abstraction";
import { PolicyService } from "../../admin-console/abstractions/policy/policy.service.abstraction";
import { OrganizationUserStatusType, PolicyType } from "../../admin-console/enums";
import { Organization } from "../../admin-console/models/domain/organization";
import { Policy } from "../../admin-console/models/domain/policy";
import { MasterPasswordServiceAbstraction } from "../../key-management/master-password/abstractions/master-password.service.abstraction";
import { LogService } from "../../platform/abstractions/log.service";
import { UserId } from "../../types/guid";

import {
  EdgeRecoveryAutoEnrollService,
  isAutoEnrollPolicy,
} from "./edge-recovery-auto-enroll.service";

const userId = "user-1" as UserId;

function org(id: string, enrolled = false, status = OrganizationUserStatusType.Confirmed) {
  return { id, resetPasswordEnrolled: enrolled, status } as unknown as Organization;
}

function policy(orgId: string, data: any, enabled = true, type = PolicyType.ResetPassword) {
  return { organizationId: orgId, type, enabled, data } as unknown as Policy;
}

describe("EdgeRecoveryAutoEnrollService", () => {
  let organizationService: MockProxy<OrganizationService>;
  let policyService: MockProxy<PolicyService>;
  let apiService: MockProxy<ApiService>;
  let keyService: MockProxy<KeyService>;
  let encryptService: MockProxy<EncryptService>;
  let kdfConfigService: MockProxy<KdfConfigService>;
  let masterPasswordService: MockProxy<MasterPasswordServiceAbstraction>;
  let service: EdgeRecoveryAutoEnrollService;

  beforeEach(() => {
    organizationService = mock<OrganizationService>();
    policyService = mock<PolicyService>();
    apiService = mock<ApiService>();
    keyService = mock<KeyService>();
    encryptService = mock<EncryptService>();
    kdfConfigService = mock<KdfConfigService>();
    masterPasswordService = mock<MasterPasswordServiceAbstraction>();

    keyService.userKey$.mockReturnValue(of({ key: "user-key" } as any));
    kdfConfigService.getKdfConfig.mockResolvedValue({} as any);
    masterPasswordService.saltForUser$.mockReturnValue(of("salt" as any));
    masterPasswordService.makeMasterPasswordAuthenticationData.mockResolvedValue({
      masterPasswordAuthenticationHash: "server-hash",
    } as any);
    apiService.send.mockImplementation(async (method) =>
      method === "GET" ? { publicKey: "AAAA" } : undefined,
    );
    encryptService.encapsulateKeyUnsigned.mockResolvedValue({
      encryptedString: "4.wrapped",
    } as any);

    service = new EdgeRecoveryAutoEnrollService(
      organizationService,
      policyService,
      apiService,
      keyService,
      encryptService,
      kdfConfigService,
      masterPasswordService,
      mock<LogService>(),
    );
  });

  it("enrolls only confirmed, unenrolled members of orgs with automatic enrollment on", async () => {
    organizationService.organizations$.mockReturnValue(
      of([
        org("auto"),
        org("already", true),
        org("manual"),
        org("off"),
        org("invited", false, OrganizationUserStatusType.Accepted),
      ]),
    );
    policyService.policies$.mockReturnValue(
      of([
        policy("auto", { autoEnrollEnabled: true }),
        policy("already", { autoEnrollEnabled: true }),
        policy("manual", { autoEnrollEnabled: false }),
        policy("off", { autoEnrollEnabled: true }, false),
        policy("invited", { autoEnrollEnabled: true }),
      ]),
    );

    const result = await service.enrollAfterPasswordEntry(userId, "correct horse");

    expect(result).toEqual(["auto"]);
    const puts = apiService.send.mock.calls.filter(([method]) => method === "PUT");
    expect(puts).toHaveLength(1);
    const [, path, request] = puts[0];
    expect(path).toBe("/organizations/auto/users/user-1/reset-password-enrollment");
    expect(request.resetPasswordKey).toBe("4.wrapped");
    expect(request.masterPasswordHash).toBe("server-hash");
    expect(masterPasswordService.makeMasterPasswordAuthenticationData).toHaveBeenCalledWith(
      "correct horse",
      expect.anything(),
      "salt",
    );
  });

  it("sends every request as the account that entered the password", async () => {
    organizationService.organizations$.mockReturnValue(of([org("a")]));
    policyService.policies$.mockReturnValue(of([policy("a", { autoEnrollEnabled: true })]));

    await service.enrollAfterPasswordEntry(userId, "pw");

    // A user id (not `true`, which means "whoever is active") pins server and token.
    expect(apiService.send.mock.calls).toEqual([
      ["GET", "/organizations/a/keys", null, userId, true],
      [
        "PUT",
        "/organizations/a/users/user-1/reset-password-enrollment",
        expect.anything(),
        userId,
        false,
      ],
    ]);
  });

  it("does nothing without a master password", async () => {
    expect(await service.enrollAfterPasswordEntry(userId, null)).toEqual([]);
    expect(organizationService.organizations$).not.toHaveBeenCalled();
  });

  it("does not hash the password when there is nothing to enroll", async () => {
    organizationService.organizations$.mockReturnValue(of([org("a", true)]));
    policyService.policies$.mockReturnValue(of([policy("a", { autoEnrollEnabled: true })]));

    expect(await service.enrollAfterPasswordEntry(userId, "pw")).toEqual([]);
    expect(masterPasswordService.makeMasterPasswordAuthenticationData).not.toHaveBeenCalled();
  });

  it("keeps going when one org fails and never throws", async () => {
    organizationService.organizations$.mockReturnValue(of([org("bad"), org("good")]));
    policyService.policies$.mockReturnValue(
      of([policy("bad", { autoEnrollEnabled: true }), policy("good", { autoEnrollEnabled: true })]),
    );
    apiService.send.mockImplementation(async (method, path) => {
      if (method === "GET") {
        return { publicKey: "AAAA" };
      }
      if (path.startsWith("/organizations/bad/")) {
        throw new Error("server said no");
      }
    });

    await expect(service.enrollAfterPasswordEntry(userId, "pw")).resolves.toEqual(["good"]);
  });

  it("recognises the policy only when it is on with automatic enrollment", () => {
    expect(isAutoEnrollPolicy(policy("o", { autoEnrollEnabled: true }))).toBe(true);
    expect(isAutoEnrollPolicy(policy("o", { autoEnrollEnabled: false }))).toBe(false);
    expect(isAutoEnrollPolicy(policy("o", null))).toBe(false);
    expect(isAutoEnrollPolicy(policy("o", { autoEnrollEnabled: true }, false))).toBe(false);
    expect(
      isAutoEnrollPolicy(
        policy("o", { autoEnrollEnabled: true }, true, PolicyType.TwoFactorAuthentication),
      ),
    ).toBe(false);
  });
});
