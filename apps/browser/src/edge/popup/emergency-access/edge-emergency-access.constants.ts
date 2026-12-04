/**
 * Edge IT Vault: opt-in emergency access (lockout recovery).
 *
 * After sign-in, the extension asks once whether the user wants to add the Edge IT recovery
 * account as a Takeover emergency contact. Nothing is sent unless the user chooses it.
 */

/** The Edge IT recovery account offered as the emergency contact. */
export const EDGE_IT_EMERGENCY_EMAIL = "vault-recovery@edgeitky.com";

/** The only server the prompt is shown for. Other self-hosted servers never see it. */
export const EDGE_IT_VAULT_HOSTNAME = "vault.edgeitky.com";

/** Emergency access type sent to the server: 0 = View, 1 = Takeover. */
export const EDGE_IT_EMERGENCY_ACCESS_TYPE_TAKEOVER = 1;

/** Days the user has to reject a recovery request (matches user guide 4). */
export const EDGE_IT_EMERGENCY_WAIT_TIME_DAYS = 1;

/** "Not now" asks again after this many days. */
export const EDGE_IT_EMERGENCY_SNOOZE_DAYS = 7;

/** Route of the prompt page in the popup. */
export const EDGE_IT_EMERGENCY_PROMPT_ROUTE = "edge-emergency-access";
