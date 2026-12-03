import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { mock } from "jest-mock-extended";
import { of } from "rxjs";

import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { LogService } from "@bitwarden/common/platform/abstractions/log.service";

import { edgeEmergencyAccessPromptGuard } from "./edge-emergency-access-prompt.guard";
import { EdgeEmergencyAccessPromptService } from "./edge-emergency-access-prompt.service";

describe("edgeEmergencyAccessPromptGuard", () => {
  const createUrlTree = jest.fn().mockReturnValue("prompt-tree");
  const shouldPrompt = jest.fn();
  let activeAccount$ = of<any>({ id: "user-1", email: "jane@client.com" });

  beforeEach(() => {
    createUrlTree.mockClear();
    shouldPrompt.mockReset();
    activeAccount$ = of({ id: "user-1", email: "jane@client.com" });

    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { createUrlTree } },
        { provide: AccountService, useFactory: () => ({ activeAccount$ }) },
        { provide: EdgeEmergencyAccessPromptService, useValue: { shouldPrompt } },
        { provide: LogService, useValue: mock<LogService>() },
      ],
    });
  });

  const run = () =>
    TestBed.runInInjectionContext(() => edgeEmergencyAccessPromptGuard(null as any, null as any));

  it("redirects to the prompt when it should be shown", async () => {
    shouldPrompt.mockResolvedValue(true);

    expect(await run()).toBe("prompt-tree");
    expect(createUrlTree).toHaveBeenCalledWith(["/edge-emergency-access"]);
  });

  it("lets the user into the vault when no prompt is due", async () => {
    shouldPrompt.mockResolvedValue(false);

    expect(await run()).toBe(true);
  });

  it("never blocks the vault when the check fails", async () => {
    shouldPrompt.mockRejectedValue(new Error("offline"));

    expect(await run()).toBe(true);
  });

  it("lets the route through with no active account", async () => {
    activeAccount$ = of(null);

    expect(await run()).toBe(true);
    expect(shouldPrompt).not.toHaveBeenCalled();
  });
});
