/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

interface ESPNotificationAdapterInterface {
  /**
   * Registers a listener for incoming push notifications.
   * @param callback - The function to call with notification data.
   */
  addNotificationListener(
    callback: (info: Record<string, any>) => void
  ): void;

  /**
   * Removes a previously registered notification listener.
   * @param callback - The same callback reference that was passed to addNotificationListener.
   */
  removeNotificationListener(
    callback: (info: Record<string, any>) => void
  ): void;
}

interface ESPOauthAdapterInterface {
  /**
   * Retrieve the OAuth code by opening the request URL
   * in a new browser window and handles the listening for the code at the redirect URL
   * and returns the code.
   *
   * @param requestURL - The request URL to open in a new browser window.
   * @returns The OAuth code.
   */
  getOauthCode(requestURL: string): Promise<string>;
}

/**
 * Interface for an on-device (native) sign-in adapter.
 *
 * Supplies the SDK with the platform's own account UI — the Google Sign-In SDK,
 * Sign in with Apple, and so on — so that `ESPRMAuth.loginWithOauth` can obtain
 * a provider ID token without opening a browser. The adapter is a platform
 * resource only: it never talks to the RainMaker backend. The SDK owns the
 * exchange, token persistence, and the fallback to the browser flow.
 */
interface ESPNativeLoginAdapterInterface {
  /**
   * Whether an on-device flow exists for this provider on this build and
   * device. Checked before any UI is shown, so returning `false` lets the SDK
   * use the browser flow with nothing presented to the user.
   *
   * @param identityProvider - The provider name as passed to `loginWithOauth`
   *   (an `ESPIdProvider` value).
   * @returns True when `getIdToken` can be attempted for this provider.
   */
  isAvailable(identityProvider: string): Promise<boolean>;

  /**
   * Presents the provider's own account UI and resolves with the ID token it
   * issues for the selected account.
   *
   * Resolve `null` to decline the attempt after all — the SDK then falls back
   * to the browser flow. Use this for conditions that only surface once the
   * flow starts, such as Google Play services being absent or too old.
   *
   * Reject to abort the login outright; the rejection reaches the caller
   * unchanged, so a user dismissing the sheet is reported as a cancellation
   * rather than silently reopening in a browser.
   *
   * @param identityProvider - The provider name as passed to `loginWithOauth`.
   * @returns The provider ID token, or `null` to fall back to the browser.
   */
  getIdToken(identityProvider: string): Promise<string | null>;

  /**
   * Clears any credential state the provider caches on the device, so the next
   * sign-in asks the user to pick an account again. Optional; called on logout
   * when implemented.
   */
  signOut?(): Promise<void>;
}

/**
 * Interface for the app utility adapter.
 */
interface ESPAppUtilityAdapterInterface {
  /**
   * Checks if Bluetooth Low Energy (BLE) permission is granted.
   */
  isBlePermissionGranted(): Promise<boolean>;

  /**
   * Checks if location permission is granted.
   */
  isLocationPermissionGranted(): Promise<boolean>;
}

export {
  ESPNotificationAdapterInterface,
  ESPOauthAdapterInterface,
  ESPNativeLoginAdapterInterface,
  ESPAppUtilityAdapterInterface,
};
