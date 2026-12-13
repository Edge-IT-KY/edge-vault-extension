import { css } from "@emotion/css";
import { html, nothing } from "lit";

import { Theme } from "@bitwarden/common/platform/enums";

import { spacing, themes, typography } from "../constants/styles";

import { InlineMenuAction, InlineMenuActionProps } from "./action";
import { InlineMenuContainer } from "./container";

export type InlineMenuPromptI18n = InlineMenuActionProps["i18n"];

export type InlineMenuPromptProps = Omit<InlineMenuActionProps, "borderedTop"> & {
  /** When omitted, renders action-only for scenarios like "Save to Bitwarden". */
  message?: string;
  /** Edge IT: optional bold heading shown above the message (e.g. "Edge IT Vault is locked"). */
  title?: string;
  dataTestId?: string;
};

export function InlineMenuPrompt({
  message,
  title,
  dataTestId,
  ...actionProps
}: InlineMenuPromptProps) {
  return InlineMenuContainer({
    theme: actionProps.theme,
    dataTestId,
    children: html`
      ${
        title
          ? html`<div class=${titledMessageStyles(actionProps.theme)}>
              <div class=${titleStyles(actionProps.theme)}>${title}</div>
              ${message ? html`<div class=${subtitleStyles(actionProps.theme)}>${message}</div>` : nothing}
            </div>`
          : message
            ? html`<div class=${messageStyles(actionProps.theme)} title=${message}>${message}</div>`
            : nothing
      }
      ${InlineMenuAction({ ...actionProps, borderedTop: !!(message || title) })}
    `,
  });
}

const messageStyles = (theme: Theme) => css`
  ${typography.body1}

  box-sizing: border-box;
  width: 100%;
  padding: ${spacing["2"]};
  color: ${themes[theme].text.main};
`;

const titledMessageStyles = (theme: Theme) => css`
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: ${spacing["1"]};
  width: 100%;
  padding: ${spacing["3"]} ${spacing["3"]} ${spacing["2"]};
  color: ${themes[theme].text.main};
  overflow-wrap: break-word;
`;

const titleStyles = (theme: Theme) => css`
  ${typography.body1}

  font-weight: 600;
  color: ${themes[theme].text.main};
`;

const subtitleStyles = (theme: Theme) => css`
  ${typography.body2}

  color: ${themes[theme].text.muted};
`;
