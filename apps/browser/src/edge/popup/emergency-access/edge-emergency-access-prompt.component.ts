import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { Router } from "@angular/router";
import { firstValueFrom } from "rxjs";

import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { getUserId } from "@bitwarden/common/auth/services/account.service";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { LogService } from "@bitwarden/common/platform/abstractions/log.service";
import {
  BaseCardComponent,
  ButtonModule,
  DialogService,
  LinkModule,
  ToastService,
  TypographyModule,
} from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { BrowserApi } from "../../../platform/browser/browser-api";
import { PopOutComponent } from "../../../platform/popup/components/pop-out.component";
import { PopupHeaderComponent } from "../../../platform/popup/layout/popup-header.component";
import { PopupPageComponent } from "../../../platform/popup/layout/popup-page.component";

import { EdgeEmergencyAccessPromptService } from "./edge-emergency-access-prompt.service";
import { EDGE_IT_EMERGENCY_EMAIL } from "./edge-emergency-access.constants";

/**
 * Asks the user, once, whether to add the Edge IT recovery account as a Takeover emergency
 * contact. Nothing is sent to the server unless the user clicks "Turn on" and then confirms.
 */
@Component({
  selector: "app-edge-emergency-access-prompt",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./edge-emergency-access-prompt.component.html",
  imports: [
    BaseCardComponent,
    ButtonModule,
    I18nPipe,
    LinkModule,
    PopOutComponent,
    PopupHeaderComponent,
    PopupPageComponent,
    TypographyModule,
  ],
})
export class EdgeEmergencyAccessPromptComponent {
  private readonly router = inject(Router);
  private readonly accountService = inject(AccountService);
  private readonly dialogService = inject(DialogService);
  private readonly toastService = inject(ToastService);
  private readonly i18nService = inject(I18nService);
  private readonly logService = inject(LogService);
  private readonly promptService = inject(EdgeEmergencyAccessPromptService);

  protected readonly recoveryEmail = EDGE_IT_EMERGENCY_EMAIL;
  protected readonly busy = signal(false);
  protected readonly invited = signal(false);

  protected async turnOn(): Promise<void> {
    if (this.busy()) {
      return;
    }
    const confirmed = await this.dialogService.openSimpleDialog({
      title: { key: "edgeEmergencyConfirmTitle" },
      content: { key: "edgeEmergencyConfirmBody", placeholders: [EDGE_IT_EMERGENCY_EMAIL] },
      acceptButtonText: { key: "edgeEmergencyConfirmButton" },
      cancelButtonText: { key: "cancel" },
      type: "info",
    });
    if (!confirmed) {
      return;
    }

    this.busy.set(true);
    try {
      await this.promptService.inviteRecoveryContact(await this.userId());
      this.invited.set(true);
    } catch (e) {
      this.logService.error("Edge IT emergency access invite failed", e);
      this.toastService.showToast({
        variant: "error",
        title: null,
        message: this.i18nService.t("edgeEmergencyInviteFailed"),
      });
    } finally {
      this.busy.set(false);
    }
  }

  protected async notNow(): Promise<void> {
    await this.promptService.snooze(await this.userId());
    await this.goToVault();
  }

  protected async dontAskAgain(): Promise<void> {
    await this.promptService.dismiss(await this.userId());
    await this.goToVault();
  }

  protected async openWebVault(): Promise<void> {
    const url = await this.promptService.webVaultEmergencyAccessUrl(await this.userId());
    await BrowserApi.createNewTab(url);
  }

  protected async goToVault(): Promise<void> {
    await this.router.navigate(["/tabs/vault"]);
  }

  private userId() {
    return firstValueFrom(this.accountService.activeAccount$.pipe(getUserId));
  }
}
