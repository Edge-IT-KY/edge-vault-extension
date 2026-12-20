/**
 * Edge IT Vault: settings Edge IT sets for every user, the same as the Android app (0.2.7).
 *
 * - The vault locks after 15 minutes (an organization's "Vault timeout" policy can still make it
 *   shorter or log out instead).
 * - Copied passwords are cleared from the clipboard after 1 minute.
 *
 * The settings screens show a short note instead of the choices. `enabled` is only switched off
 * by the upstream unit tests that check upstream behaviour.
 */
export const EdgeLockedSettings = {
  enabled: true,
  /** Vault timeout in minutes. */
  vaultTimeoutMinutes: 15,
};
