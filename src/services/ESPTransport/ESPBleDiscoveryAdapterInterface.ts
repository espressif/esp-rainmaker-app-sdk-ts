/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/** Length of one radar pass when `radarIntervalMs` is absent. */
const BLE_DISCOVERY_DEFAULT_RADAR_INTERVAL_MS = 5000;

/** Settings for the BLE discovery scan. */
interface BleDiscoverySettings {
  /**
   * Only advertised names that start with this are considered. Absent means
   * the adapter's own default prefix.
   */
  namePrefix?: string;
  /**
   * Length of one radar pass, in milliseconds. Absent means
   * `BLE_DISCOVERY_DEFAULT_RADAR_INTERVAL_MS`.
   */
  radarIntervalMs?: number;
}

/**
 * What the adapter reports. It carries the advertised name only: never a
 * node id and never a PoP.
 */
type BleDiscoveryEvent =
  | { type: "found"; name: string; rssi?: number }
  | { type: "lost"; name: string };

/**
 * BLE discovery by name prefix, implemented by the native layer.
 *
 * The SDK's `startBleDiscovery` / `stopBleDiscovery` (in
 * `BleDiscovery.ts`) own the name-to-node map and report transport add/remove.
 * Apps register this adapter and only start or stop discovery.
 *
 * While monitoring, the adapter scans for names with the prefix and
 * evaluates one pass every `radarIntervalMs`:
 * - a name seen for the first time is reported as `found`;
 * - a found name not seen during one whole pass is reported as `lost`;
 * - a device with an open control session is never reported `lost`; when
 *   its session ends a new pass starts at once and its result is reported.
 *
 * The adapter keeps the list of found names itself. Callers pass no list of
 * targets.
 */
interface ESPBleDiscoveryAdapterInterface {
  /**
   * Starts the scan. Calling it again replaces the settings and the handler.
   *
   * @param settings - Scan settings; every field has a default.
   * @param onEvent - Called for each `found` and `lost`.
   */
  startMonitor(
    settings: BleDiscoverySettings,
    onEvent: (event: BleDiscoveryEvent) => void
  ): void;

  /**
   * Stops the scan and forgets the found names. No event is sent after it.
   */
  stopMonitor(): void;
}

export {
  ESPBleDiscoveryAdapterInterface,
  BleDiscoverySettings,
  BleDiscoveryEvent,
  BLE_DISCOVERY_DEFAULT_RADAR_INTERVAL_MS,
};
