import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { Router } from "@angular/router";
import { mock, MockProxy } from "jest-mock-extended";
import { of } from "rxjs";

import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { LogService } from "@bitwarden/common/platform/abstractions/log.service";
import { DialogService, ToastService } from "@bitwarden/components";

import { EdgeEmergencyAccessPromptComponent } from "./edge-emergency-access-prompt.component";
import { EdgeEmergencyAccessPromptService } from "./edge-emergency-access-prompt.service";

describe("EdgeEmergencyAccessPromptComponent", () => {
  let fixture: ComponentFixture<EdgeEmergencyAccessPromptComponent>;
  let component: EdgeEmergencyAccessPromptComponent;
  let promptService: MockProxy<EdgeEmergencyAccessPromptService>;
  let dialogService: MockProxy<DialogService>;
  let toastService: MockProxy<ToastService>;
  const navigate = jest.fn();

  beforeEach(async () => {
    promptService = mock<EdgeEmergencyAccessPromptService>();
    dialogService = mock<DialogService>();
    toastService = mock<ToastService>();
    navigate.mockReset();

    await TestBed.configureTestingModule({
      imports: [EdgeEmergencyAccessPromptComponent],
      providers: [
        provideNoopAnimations(),
        { provide: Router, useValue: { navigate } },
        { provide: AccountService, useValue: { activeAccount$: of({ id: "user-1" }) } },
        { provide: EdgeEmergencyAccessPromptService, useValue: promptService },
        { provide: ToastService, useValue: toastService },
        { provide: I18nService, useValue: { t: (k: string) => k } },
        { provide: LogService, useValue: mock<LogService>() },
      ],
    })
      .overrideComponent(EdgeEmergencyAccessPromptComponent, { set: { template: "" } })
      .overrideProvider(DialogService, { useValue: dialogService })
      .compileComponents();

    fixture = TestBed.createComponent(EdgeEmergencyAccessPromptComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("does not invite anyone when the user cancels the confirmation", async () => {
    dialogService.openSimpleDialog.mockResolvedValue(false);

    await component["turnOn"]();

    expect(promptService.inviteRecoveryContact).not.toHaveBeenCalled();
    expect(component["invited"]()).toBe(false);
  });

  it("invites the recovery contact only after the user confirms", async () => {
    dialogService.openSimpleDialog.mockResolvedValue(true);

    await component["turnOn"]();

    expect(dialogService.openSimpleDialog).toHaveBeenCalledWith(
      expect.objectContaining({
        content: {
          key: "edgeEmergencyConfirmBody",
          placeholders: ["vault-recovery@edgeitky.com"],
        },
      }),
    );
    expect(promptService.inviteRecoveryContact).toHaveBeenCalledWith("user-1");
    expect(component["invited"]()).toBe(true);
  });

  it("shows an error and stays on the prompt when the invite fails", async () => {
    dialogService.openSimpleDialog.mockResolvedValue(true);
    promptService.inviteRecoveryContact.mockRejectedValue(new Error("nope"));

    await component["turnOn"]();

    expect(toastService.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: "error", message: "edgeEmergencyInviteFailed" }),
    );
    expect(component["invited"]()).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("'Not now' snoozes and returns to the vault", async () => {
    await component["notNow"]();

    expect(promptService.snooze).toHaveBeenCalledWith("user-1");
    expect(navigate).toHaveBeenCalledWith(["/tabs/vault"]);
  });

  it("'Don't ask again' dismisses and returns to the vault", async () => {
    await component["dontAskAgain"]();

    expect(promptService.dismiss).toHaveBeenCalledWith("user-1");
    expect(navigate).toHaveBeenCalledWith(["/tabs/vault"]);
  });
});
