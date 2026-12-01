/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../ESPRMBase";
import { ESPRMUser } from "../../ESPRMUser";
import { clearBleControlCloudReports } from "../../services/ESPTransport/BleControlCloudReport";
import { disconnectAllBleControlNodes } from "../../services/ESPTransport/BleControlRequestQueue";
import { stopBleDiscovery } from "../../services/ESPTransport/BleDiscovery";
import { clearBleControlLastWrites } from "../../services/ESPTransport/ESPBleControlTransport";
import { ESPRMStorage } from "../../services/ESPRMStorage/ESPRMStorage";
import { StorageKeys } from "../../utils/constants";

declare module "../../ESPRMUser" {
  interface ESPRMUser {
    /**
     * Cleans up resources associated with the user.
     *
     * This method retrieves the device token map from storage, deletes the endpoint associated with the user's device token,
     * and clears all tokens from storage.
     *
     * @returns A promise that resolves when the resources are cleaned up.
     */
    cleanUpResources(): Promise<void>;
  }
}

/**
 * Cleans up resources associated with the user.
 *
 * This method retrieves the device token map from storage, deletes the endpoint associated with the user's device token,
 * clears all tokens from storage, and clears any credential state the native
 * login adapter is holding.
 *
 * @returns A promise that resolves when the resources are cleaned up.
 */
ESPRMUser.prototype.cleanUpResources = async function (): Promise<void> {
  try {
    stopBleDiscovery();
  } catch (error) {
    console.warn("Failed to stop BLE discovery during logout:", error);
  }
  await disconnectAllBleControlNodes("User logged out");
  clearBleControlCloudReports();
  clearBleControlLastWrites();
  const userDeviceTokenMap = await ESPRMStorage.getItem(
    StorageKeys.USER_DEVICETOKEN_MAP
  );
  if (userDeviceTokenMap) {
    const parsedUserDeviceTokenMap = JSON.parse(userDeviceTokenMap);
    const deviceToken = parsedUserDeviceTokenMap[ESPRMUser.userId];
    await this.deleteEndpoint(deviceToken);
  }
  ESPRMStorage.removeItem(StorageKeys.USER_DEVICETOKEN_MAP);
  ESPRMUser.clearAllTokens("logout");
  this.removeAllCallbacks();

  // Forget the account the platform picker signed in with, so the next login
  // shows the chooser instead of reusing it. Best effort: the session is
  // already gone by this point, so an adapter that cannot clear its state must
  // not turn a completed logout into a failure.
  const nativeAdapter = ESPRMBase.ESPNativeLoginAdapter;
  if (nativeAdapter?.signOut) {
    try {
      await nativeAdapter.signOut();
    } catch {
      // Nothing the caller can do; the chooser may preselect the last account.
    }
  }
};
