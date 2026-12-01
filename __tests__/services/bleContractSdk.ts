/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * The classic SDK's side of the BLE contract suite: the names
 * `bleContract.test.ts` uses, mapped to this SDK. The Neo SDK has its own.
 */

import { ESPRMBase } from "../../src/ESPRMBase";
import { BleControlHelper } from "../../src/services/ESPRMHelpers/BleControlHelper";
import {
  setBleDiscoveryNodes,
  setBleTransportChangeListener,
  startBleDiscovery,
  stopBleDiscovery,
} from "../../src/services/ESPTransport/BleDiscovery";
import {
  clearBleControlCloudReports,
  retryPendingBleControlCloudReports,
} from "../../src/services/ESPTransport/BleControlCloudReport";
import { BleControlConstants } from "../../src/utils/constants";
import { isBleControlNodeBusy } from "../../src/services/ESPTransport/BleControlRequestQueue";
import {
  ESPBleControlTransport,
  clearBleControlLastWrites,
  getBleControlLastWriteAt,
} from "../../src/services/ESPTransport/ESPBleControlTransport";
import { ESPRMNode } from "../../src/ESPRMNode";
import {
  BleControlErrorCode,
  ESPBleControlAdapterInterface,
} from "../../src/services/ESPTransport/ESPBleControlAdapterInterface";
import {
  BLE_DISCOVERY_DEFAULT_RADAR_INTERVAL_MS,
  ESPBleDiscoveryAdapterInterface,
} from "../../src/services/ESPTransport/ESPBleDiscoveryAdapterInterface";
import { ESPTransportManager } from "../../src/services/ESPTransport/ESPTransportManager";
import {
  ESPTransportConfig,
  ESPTransportMode,
} from "../../src/types/transport";

export const sdk = {
  bleMode: ESPTransportMode.ble as string,
  errorCodes: BleControlErrorCode as Record<string, string>,
  defaultRadarIntervalMs: BLE_DISCOVERY_DEFAULT_RADAR_INTERVAL_MS,
  checkBleControlCapability: (versionInfo: Record<string, unknown>): boolean =>
    BleControlHelper.checkBleControlCapability(versionInfo),
  setBleDiscoveryNodes,
  setBleTransportChangeListener,
  startBleDiscovery,
  stopBleDiscovery,
  useBleDiscoveryAdapter(adapter: unknown): void {
    ESPRMBase.ESPBleDiscoveryAdapter =
      adapter as ESPBleDiscoveryAdapterInterface;
  },
  useBleControlAdapter(adapter: unknown): void {
    ESPRMBase.ESPBleControlAdapter = adapter as ESPBleControlAdapterInterface;
  },
  writeOverBle(
    nodeId: string,
    transport: { type: string; metadata: Record<string, unknown> },
    params: Record<string, unknown>
  ): Promise<unknown> {
    return new ESPTransportManager(transport as ESPTransportConfig).setParam({
      node_id: nodeId,
      payload: params,
    });
  },
  cloudReportDelayMs: BleControlConstants.CLOUD_REPORT_DELAY_MS,
  /** A node whose `proxy.report` is `report`. */
  makeReportingNode(
    nodeId: string,
    transport: { type: string; metadata: Record<string, unknown> },
    report: jest.Mock
  ): unknown {
    return {
      id: nodeId,
      availableTransports: { [ESPTransportMode.ble]: transport },
      proxy: { report },
    };
  },
  /** Writes through a new BLE transport, as routing does, with the node. */
  writeWithNode(
    node: unknown,
    transport: { type: string; metadata: Record<string, unknown> },
    params: Record<string, unknown>
  ): Promise<unknown> {
    const nodeRef = node as ESPRMNode;
    return new ESPBleControlTransport(transport as ESPTransportConfig).setParam(
      { node_id: nodeRef.id, payload: params },
      nodeRef
    );
  },
  readOverBle(
    nodeId: string,
    transport: { type: string; metadata: Record<string, unknown> }
  ): Promise<unknown> {
    return new ESPBleControlTransport(
      transport as ESPTransportConfig
    ).getParams({ node_id: nodeId });
  },
  isNodeBusy: isBleControlNodeBusy,
  lastWriteAt: getBleControlLastWriteAt,
  retryPendingReports: retryPendingBleControlCloudReports,
  /** What logout clears for BLE control. */
  clearOnLogout(): void {
    clearBleControlCloudReports();
    clearBleControlLastWrites();
  },
  reset(): void {
    stopBleDiscovery();
    setBleTransportChangeListener(null);
    setBleDiscoveryNodes([]);
    this.clearOnLogout();
    this.useBleDiscoveryAdapter(undefined);
    this.useBleControlAdapter(undefined);
  },
};
