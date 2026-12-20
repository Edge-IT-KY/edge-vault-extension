/* eslint-disable */
const config = require("./libs/components/tailwind.config.base");
const browserConfig = require("./apps/browser/tailwind.config");

/**
 * Edge IT Vault: root Tailwind config for tools that look for one here (the eslint Tailwind rules).
 * Upstream also merged the web and desktop configs; this fork only has the browser extension.
 */
config.content = [...config.content, ...browserConfig.browserContent];
config.corePlugins.preflight = true;

module.exports = config;
