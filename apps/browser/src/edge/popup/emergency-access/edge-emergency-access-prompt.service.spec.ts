import { TestBed } from "@angular/core/testing";
import { mock, MockProxy } from "jest-mock-extended";

import { ApiService } from "@bitwarden/common/abstractions/api.service";
import { EnvironmentService } from "@bitwarden/common/platform/abstractions/environment.service";
import { StateProvider } from "@bitwarden/common/platform/state";
import { FakeStateProvider, mockAccountServiceWith } from "@bitwarden/common/spec";
import { UserId } from "@bitwarden/common/types/guid";

import { EdgeEmergencyAccessPromptService } from "./edge-emergency-access-prompt.service";

const userId = "user-1" as UserId;

describe("EdgeEmergencyAccessPromptService", () => {
  let apiService: MockProxy<ApiService>;
  let environmentService: MockProxy<EnvironmentService>;
  let stateProvider: FakeStateProvider;
  let service: EdgeEmergencyAccessPromptService;
  let apiUrl: string;

  beforeEach(() => {
    apiService = mock<ApiService>();
    environmentService = mock<EnvironmentService>();
    apiUrl = "https://vault.edgeitky.com/api";
    environmentService.getEnvironment.mockImplementation(
      async () =>
        ({
          getApiUrl: () => apiUrl,
          getWebVaultUrl: () => "https://vault.edgeitky.com/",
        }) as any,
    );
    stateProvider = new FakeStateProvider(mockAccountServiceWith(userId));

    TestBed.configureTestingModule({
      providers: [
        { provide: ApiService, useValue: apiService },
        { provide: EnvironmentService, useValue: environmentService },
        { provide: StateProvider, useValue: stateProvider },
      ],
    });
    service = TestBed.inject(EdgeEmergencyAccessPromptService);
  });

  it("prompts a new user on the Edge IT server with no recovery contact", async () => {
    apiService.send.mockResolvedValue({ data: [{ email: "someone@example.com" }] });

    expect(await service.shouldPrompt(userId, "jane@client.com")).toBe(true);
    expect(apiService.send).toHaveBeenCalledWith(
      "GET",
      "/emergency-access/trusted",
      null,
      userId,
      true,
    );
  });

  it("never invites anyone while deciding whether to prompt", async () => {
    apiService.send.mockResolvedValue({ data: [] });

    await service.shouldPrompt(userId, "jane@client.com");

    expect(apiService.send).not.toHaveBeenCalledWith(
      "POST",
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.anything(),
    );
  });

  it("asks the server only once per popup session", async () => {
    apiService.send.mockResolvedValue({ data: [] });

    expect(await service.shouldPrompt(userId, "jane@client.com")).toBe(true);
    expect(await service.shouldPrompt(userId, "jane@client.com")).toBe(false);
    expect(apiService.send).toHaveBeenCalledTimes(1);
  });

  it("does not prompt on any other server", async () => {
    apiUrl = "https://vault.example.com/api";

    expect(await service.shouldPrompt(userId, "jane@client.com")).toBe(false);
    expect(apiService.send).not.toHaveBeenCalled();
  });

  it("records the contact as set up when it already exists (any casing)", async () => {
    apiService.send.mockResolvedValue({ data: [{ email: "Vault-Recovery@EdgeITKY.com" }] });

    expect(await service.shouldPrompt(userId, "jane@client.com")).toBe(false);
    expect(await service.isPending(userId)).toBe(false);
  });

  it("does not prompt the recovery account itself", async () => {
    expect(await service.shouldPrompt(userId, "vault-recovery@edgeitky.com")).toBe(false);
    expect(apiService.send).not.toHaveBeenCalled();
  });

  it("invites the recovery account as Takeover with a 1-day wait", async () => {
    await service.inviteRecoveryContact(userId);

    expect(apiService.send).toHaveBeenCalledWith(
      "POST",
      "/emergency-access/invite",
      { email: "vault-recovery@edgeitky.com", type: 1, waitTimeDays: 1 },
      userId,
      false,
    );
    expect(await service.isPending(userId)).toBe(false);
  });

  it("does not mark the user enrolled when the invite fails", async () => {
    apiService.send.mockRejectedValue(new Error("Emergency access is not enabled."));

    await expect(service.inviteRecoveryContact(userId)).rejects.toThrow();
    expect(await service.isPending(userId)).toBe(true);
  });

  it("'Not now' snoozes for 7 days", async () => {
    const now = Date.UTC(2026, 11, 3);
    await service.snooze(userId, now);

    expect(await service.isPending(userId, now + 6 * 86_400_000)).toBe(false);
    expect(await service.isPending(userId, now + 7 * 86_400_000)).toBe(true);
  });

  it("'Don't ask again' stops the prompt for good", async () => {
    await service.dismiss(userId);

    expect(await service.isPending(userId)).toBe(false);
    expect(await service.shouldPrompt(userId, "jane@client.com")).toBe(false);
  });

  it("links to the web vault's emergency access settings", async () => {
    expect(await service.webVaultEmergencyAccessUrl(userId)).toBe(
      "https://vault.edgeitky.com/#/settings/emergency-access",
    );
  });
});
