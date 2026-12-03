import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { firstValueFrom } from "rxjs";

import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { LogService } from "@bitwarden/common/platform/abstractions/log.service";

import { EdgeEmergencyAccessPromptService } from "./edge-emergency-access-prompt.service";
import { EDGE_IT_EMERGENCY_PROMPT_ROUTE } from "./edge-emergency-access.constants";

/**
 * Sends a signed-in user to the emergency access prompt the first time they open the vault, until
 * they turn it on, choose "Don't ask again", or are inside a "Not now" window.
 *
 * It never blocks the vault: any error (offline, server says emergency access is off) lets the user
 * straight through.
 */
export const edgeEmergencyAccessPromptGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const accountService = inject(AccountService);
  const promptService = inject(EdgeEmergencyAccessPromptService);
  const logService = inject(LogService);

  try {
    const account = await firstValueFrom(accountService.activeAccount$);
    if (account == null) {
      return true;
    }
    if (await promptService.shouldPrompt(account.id, account.email)) {
      return router.createUrlTree([`/${EDGE_IT_EMERGENCY_PROMPT_ROUTE}`]);
    }
  } catch (e) {
    logService.warning("Edge IT emergency access check skipped", e);
  }
  return true;
};
