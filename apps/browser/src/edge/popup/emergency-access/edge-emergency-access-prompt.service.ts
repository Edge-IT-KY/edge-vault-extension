import { inject, Injectable } from "@angular/core";
import { firstValueFrom, map, Observable } from "rxjs";

import { ApiService } from "@bitwarden/common/abstractions/api.service";
import { EnvironmentService } from "@bitwarden/common/platform/abstractions/environment.service";
import {
  EDGE_EMERGENCY_ACCESS_PROMPT_DISK,
  StateProvider,
  UserKeyDefinition,
} from "@bitwarden/common/platform/state";
import { UserId } from "@bitwarden/common/types/guid";

import {
  EDGE_IT_EMERGENCY_ACCESS_TYPE_TAKEOVER,
  EDGE_IT_EMERGENCY_EMAIL,
  EDGE_IT_EMERGENCY_SNOOZE_DAYS,
  EDGE_IT_EMERGENCY_WAIT_TIME_DAYS,
  EDGE_IT_VAULT_HOSTNAME,
} from "./edge-emergency-access.constants";

const DAY_MS = 24 * 60 * 60 * 1000;

export type EdgeEmergencyAccessPromptState = {
  /** The user chose "Don't ask again". */
  dismissed?: boolean;
  /** "Not now": don't ask before this time (ms since epoch). */
  snoozedUntil?: number;
  /** The recovery contact is invited or already on the account (ms since epoch). */
  enrolledAt?: number;
};

const PROMPT_STATE = new UserKeyDefinition<EdgeEmergencyAccessPromptState>(
  EDGE_EMERGENCY_ACCESS_PROMPT_DISK,
  "promptState",
  {
    deserializer: (state) => state ?? {},
    clearOn: [], // Keep the user's choice across lock and log out.
  },
);

type TrustedContact = { email?: string | null; Email?: string | null };

/**
 * Remembers the user's answer to the emergency access prompt, and talks to the server's
 * emergency access endpoints. It never invites anyone on its own: `inviteRecoveryContact` is only
 * called from the prompt after the user confirms.
 */
@Injectable({ providedIn: "root" })
export class EdgeEmergencyAccessPromptService {
  private readonly stateProvider = inject(StateProvider);
  private readonly apiService = inject(ApiService);
  private readonly environmentService = inject(EnvironmentService);

  /** Users already checked against the server while this popup is open. */
  private readonly checkedThisSession = new Set<UserId>();

  state$(userId: UserId): Observable<EdgeEmergencyAccessPromptState> {
    return this.stateProvider
      .getUser(userId, PROMPT_STATE)
      .state$.pipe(map((state) => state ?? {}));
  }

  /** True when the user hasn't answered yet and isn't inside a "Not now" window. */
  async isPending(userId: UserId, now = Date.now()): Promise<boolean> {
    const state = await firstValueFrom(this.state$(userId));
    if (state.dismissed || state.enrolledAt != null) {
      return false;
    }
    return state.snoozedUntil == null || state.snoozedUntil <= now;
  }

  /** The prompt only applies to accounts on the Edge IT server. */
  async isEdgeServer(userId: UserId): Promise<boolean> {
    const env = await this.environmentService.getEnvironment(userId);
    const url = env?.getApiUrl() ?? env?.getWebVaultUrl();
    if (!url) {
      return false;
    }
    try {
      return new URL(url).hostname.toLowerCase() === EDGE_IT_VAULT_HOSTNAME;
    } catch {
      return false;
    }
  }

  /**
   * Decides whether to show the prompt. Asks the server at most once per popup session, and
   * records the recovery contact as set up if the user already added it in the web vault.
   */
  async shouldPrompt(userId: UserId, userEmail: string | undefined): Promise<boolean> {
    if (this.checkedThisSession.has(userId)) {
      return false;
    }
    if (!(await this.isPending(userId))) {
      return false;
    }
    if (!(await this.isEdgeServer(userId))) {
      return false;
    }
    this.checkedThisSession.add(userId);

    if (sameEmail(userEmail, EDGE_IT_EMERGENCY_EMAIL)) {
      // The recovery account itself is signed in.
      await this.update(userId, { dismissed: true });
      return false;
    }

    if (await this.hasRecoveryContact(userId)) {
      await this.update(userId, { enrolledAt: Date.now() });
      return false;
    }
    return true;
  }

  /** Lists the user's emergency contacts and looks for the Edge IT recovery account. */
  async hasRecoveryContact(userId: UserId): Promise<boolean> {
    const response = await this.apiService.send(
      "GET",
      "/emergency-access/trusted",
      null,
      userId,
      true,
    );
    const contacts: TrustedContact[] = response?.data ?? response?.Data ?? [];
    return contacts.some((c) => sameEmail(c.email ?? c.Email, EDGE_IT_EMERGENCY_EMAIL));
  }

  /**
   * Invites the Edge IT recovery account as a Takeover emergency contact. Call only after the user
   * has explicitly agreed in the prompt.
   */
  async inviteRecoveryContact(userId: UserId): Promise<void> {
    await this.apiService.send(
      "POST",
      "/emergency-access/invite",
      {
        email: EDGE_IT_EMERGENCY_EMAIL,
        type: EDGE_IT_EMERGENCY_ACCESS_TYPE_TAKEOVER,
        waitTimeDays: EDGE_IT_EMERGENCY_WAIT_TIME_DAYS,
      },
      userId,
      false,
    );
    await this.update(userId, { enrolledAt: Date.now() });
  }

  async snooze(userId: UserId, now = Date.now()): Promise<void> {
    await this.update(userId, { snoozedUntil: now + EDGE_IT_EMERGENCY_SNOOZE_DAYS * DAY_MS });
  }

  async dismiss(userId: UserId): Promise<void> {
    await this.update(userId, { dismissed: true });
  }

  /** Link to the web vault's emergency access settings for this user's server. */
  async webVaultEmergencyAccessUrl(userId: UserId): Promise<string> {
    const env = await this.environmentService.getEnvironment(userId);
    const base = (env?.getWebVaultUrl() ?? `https://${EDGE_IT_VAULT_HOSTNAME}`).replace(/\/+$/, "");
    return `${base}/#/settings/emergency-access`;
  }

  private async update(
    userId: UserId,
    patch: Partial<EdgeEmergencyAccessPromptState>,
  ): Promise<void> {
    await this.stateProvider
      .getUser(userId, PROMPT_STATE)
      .update((state) => ({ ...(state ?? {}), ...patch }));
  }
}

function sameEmail(a: string | null | undefined, b: string): boolean {
  return (a ?? "").trim().toLowerCase() === b.toLowerCase();
}
