import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  OnInit,
  output,
  signal,
} from "@angular/core";

import { ButtonModule } from "@bitwarden/components";

import { EdgeTestAccount } from "./edge-test-account";

/**
 * TEST BUILDS ONLY (EDGE_TEST_BUILD=1). Replaces edge-test-login.component.ts, the empty component.
 * It must stay in the same folder: the replacement keeps the original's path, so imports resolve from it.
 * Shows "Use demo account" when a tester has put demo-account.json in the unpacked extension folder.
 * Nothing from that file is ever logged. See docs/TESTING-DEMO-ACCOUNT.md.
 */
@Component({
  selector: "edge-test-login",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule],
  template: `
    @if (visible()) {
      <button
        type="button"
        bitButton
        block
        buttonType="secondary"
        class="tw-mt-3"
        data-testid="edge-demo-account"
        (click)="use()"
      >
        Use demo account
      </button>
    }
  `,
})
export class EdgeTestLoginComponent implements OnInit {
  /** Lock screen: the locked account. The button only shows if it is the demo account. */
  readonly accountEmail = input<string>();
  readonly picked = output<EdgeTestAccount>();

  private readonly account = signal<EdgeTestAccount | null>(null);
  protected readonly visible = computed(() => {
    const account = this.account();
    const locked = this.accountEmail();
    return (
      account != null &&
      (locked === undefined || locked.toLowerCase() === account.email.toLowerCase())
    );
  });

  async ngOnInit(): Promise<void> {
    try {
      const response = await fetch(chrome.runtime.getURL("demo-account.json"));
      const { email, password } = await response.json();
      if (typeof email === "string" && typeof password === "string" && email && password) {
        this.account.set({ email, password });
      }
    } catch {
      // No file, or not valid JSON: no button.
    }
  }

  protected use(): void {
    const account = this.account();
    if (account) {
      this.picked.emit(account);
    }
  }
}
