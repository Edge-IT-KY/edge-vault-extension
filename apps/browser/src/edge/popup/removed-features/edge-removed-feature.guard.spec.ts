import { TestBed } from "@angular/core/testing";
import { Router, UrlTree, provideRouter } from "@angular/router";

import { edgeRemovedFeatureGuard } from "./edge-removed-feature.guard";

describe("edgeRemovedFeatureGuard", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it("sends the user to the vault instead of the removed feature", () => {
    const result = TestBed.runInInjectionContext(() =>
      edgeRemovedFeatureGuard(null as any, null as any),
    );

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe("/tabs/vault");
  });
});
