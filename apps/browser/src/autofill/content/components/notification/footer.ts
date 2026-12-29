import { css } from "@emotion/css";
import { html } from "lit";

import { Theme } from "@bitwarden/common/platform/enums";

import {
  NotificationType,
  NotificationTypes,
} from "../../../notification/abstractions/notification-bar";
import { ActionButton } from "../buttons/action-button";
import { OrgView, FolderView, I18n, CollectionView } from "../common-types";
import { spacing, themes, typography } from "../constants/styles";

import { NotificationButtonRow } from "./button-row";

export type NotificationFooterProps = {
  collections?: CollectionView[];
  folders?: FolderView[];
  i18n: I18n;
  isLoading?: boolean;
  notificationType?: NotificationType;
  organizations?: OrgView[];
  personalVaultIsAllowed: boolean;
  theme: Theme;
  handleSaveAction: (e: Event) => void;
  handleSaveAsNewLogin?: (e: Event) => void;
  username?: string;
};

export function NotificationFooter({
  collections,
  folders,
  i18n,
  isLoading,
  notificationType,
  organizations,
  personalVaultIsAllowed,
  theme,
  handleSaveAction,
  handleSaveAsNewLogin,
  username,
}: NotificationFooterProps) {
  const isChangeNotification = notificationType === NotificationTypes.Change;
  const isUnlockNotification = notificationType === NotificationTypes.Unlock;

  let primaryButtonText = i18n.saveAction;

  if (isUnlockNotification) {
    primaryButtonText = i18n.notificationUnlock;
  }

  return html`
    <div class=${notificationFooterStyles({ isChangeNotification })}>
      ${
        !isChangeNotification
          ? NotificationButtonRow({
              collections,
              folders,
              organizations,
              i18n,
              primaryButton: {
                handlePrimaryButtonClick: handleSaveAction,
                isLoading,
                text: primaryButtonText,
              },
              personalVaultIsAllowed,
              theme,
            })
          : html`
              <div class=${enteredUsernameStyles(theme)} title=${username ?? ""}>
                ${i18n.username}: ${username || i18n.notificationUsernameNotDetected}
              </div>
              ${ActionButton({
                buttonText: i18n.saveAsNewLoginAction,
                dataTestId: "save-as-new-login-button",
                handleClick: (e: Event) => handleSaveAsNewLogin?.(e),
                theme,
              })}
            `
      }
    </div>
  `;
}

const enteredUsernameStyles = (theme: Theme) => css`
  ${typography.helperMedium}

  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: ${themes[theme].text.muted};
`;

const notificationFooterStyles = ({
  isChangeNotification,
}: {
  isChangeNotification: boolean;
}) => css`
  display: flex;
  flex-direction: ${isChangeNotification ? "column" : "row"};
  gap: ${isChangeNotification ? spacing[2] : "0"};
  padding: ${spacing[2]} ${spacing[4]} ${spacing[4]} ${spacing[4]};

  :last-child {
    border-radius: 0 0 ${spacing["4"]} ${spacing["4"]};
  }
`;
