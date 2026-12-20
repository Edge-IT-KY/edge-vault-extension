import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";

/**
 * Edge IT Vault: features Edge IT removed from every Edge IT Vault app, the same as the Android
 * app (0.2.7): Send (sharing items by link) and Export vault. Edge IT shares passwords with the
 * one-time password links in the Commander instead.
 *
 * Any route to a removed feature goes to the vault instead.
 */
export const edgeRemovedFeatureGuard: CanActivateFn = () =>
  inject(Router).createUrlTree(["/tabs/vault"]);
