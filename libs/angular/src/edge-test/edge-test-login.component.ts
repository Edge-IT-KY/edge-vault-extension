import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";

import { EdgeTestAccount } from "./edge-test-account";

// Edge IT: an empty slot on the login and lock screens. Test builds swap in another file for this
// one (see apps/browser/webpack.base.js), so keep the class, selector, input and output in step.
@Component({
  selector: "edge-test-login",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: "",
})
export class EdgeTestLoginComponent {
  readonly accountEmail = input<string>();
  readonly picked = output<EdgeTestAccount>();
}
