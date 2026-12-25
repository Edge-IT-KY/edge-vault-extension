/**
 * Edge IT Vault: settings Edge IT sets for every user.
 *
 * - The vault locks after 4 hours without use, and whenever the browser restarts (an organization's
 *   "Vault timeout" policy can still make it shorter or log out instead). The phone apps stay at
 *   15 minutes; only the browser extension is longer (Jeff, 2026-12-25).
 * - Copied passwords are cleared from the clipboard after 1 minute.
 *
 * The settings screens show a short note instead of the choices. `enabled` is only switched off
 * by the upstream unit tests that check upstream behaviour.
 */
export const EdgeLockedSettings = {
  enabled: true,
  /** Vault timeout in minutes. */
  vaultTimeoutMinutes: 240,
};
