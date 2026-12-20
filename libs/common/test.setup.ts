import "core-js/proposals/explicit-resource-management";

import { webcrypto } from "crypto";

import { addCustomMatchers } from "./spec";
import { EdgeLockedSettings } from "./src/edge/edge-locked-settings";

Object.defineProperty(window, "crypto", {
  value: webcrypto,
});

// Add custom matchers
addCustomMatchers();

// Edge IT Vault: upstream specs check upstream behaviour; Edge IT specs turn this back on.
beforeEach(() => {
  EdgeLockedSettings.enabled = false;
});
