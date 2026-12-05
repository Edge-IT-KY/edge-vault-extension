import { html } from "lit";

import { IconProps } from "../common-types";

// Edge IT Vault fork: the Edge IT Vault padlock (navy tile, light-blue shackle, blue body with the
// white Edge IT "E") replaces the upstream shield. Fixed colors, so it looks the same in light and
// dark themes. Same art as scripts/edge/make-icons.mjs and utils/svg-icons.ts.
export function Shield({ ariaHidden = true }: IconProps) {
  return html`
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 460 460"
      fill="none"
      aria-hidden="${ariaHidden}"
    >
      <rect width="460" height="460" rx="84" fill="#06004F" />
      <path
        d="M138 205V147.6a92 92 0 0 1 184 0V205"
        fill="none"
        stroke="#A9BCF5"
        stroke-width="38"
        stroke-linecap="round"
      />
      <rect x="76.7" y="195.5" width="306.7" height="226.2" rx="42.2" fill="#436BE2" />
      <g transform="translate(-31.89 236.71) scale(0.8984)" fill="#fff">
        <path d="M341.67,92.33l-.25.55h-.95c.4-.17.8-.36,1.2-.55Z" />
        <path d="M245.54,159.06c25.19-6.65,52.12-16.1,79.28-27.94l-12.61,27.94h-66.67Z" />
        <path
          d="M356.16,59.43l-14.49,32.9-.25.55h-86.62l-11.84,32.7c-16.18,3.41-31.24,5.37-44.43,5.71l31.29-71.86h126.34Z"
        />
        <polygon points="384.07 0 369.1 33.93 237.76 33.93 250.35 0 384.07 0" />
      </g>
    </svg>
  `;
}
