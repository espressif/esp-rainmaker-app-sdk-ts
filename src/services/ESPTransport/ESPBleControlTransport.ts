/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../ESPRMBase";
import { ESPRMNode } from "../../ESPRMNode";
import { ESPAPIResponse } from "../../types/output";
import {
  ESPTransportConfig,
  ESPTransportInterface,
  ESPTransportMode,
} from "../../types/transport";
import { BleControlConstants, StatusMessage } from "../../utils/constants";
import { buildNodeProxyBody } from "../ESPRMHelpers/NodeProxyBody";
import {
  BleControlDataType,
  BleControlErrorCode,
} from "./ESPBleControlAdapterInterface";
import {
  bleControlCloudReportGeneration,
  scheduleBleControlCloudReport,
} from "./BleControlCloudReport";
import {
  BleControlConnectError,
  enqueueBleControlRequest,
  markBleControlNodeConnected,
  runBleControlConnect,
} from "./BleControlRequestQueue";

/**
 * Adapter error codes that end the connect loop: wrong name or credentials,
 * the adapter stopped answering, or disconnect aborted a pending connect.
 */
const CONNECT_CODES_THAT_END_RETRYING: string[] = [
  BleControlErrorCode.INVALID_BLE_NAME,
  BleControlErrorCode.SESSION_INIT_FAILED,
  BleControlErrorCode.ABORTED,
  BleControlConstants.CONNECT_NO_ANSWER_CODE,
];
/** A write that is queued but has not started; later writes merge into it. */
interface WaitingWrite {
  params: Record<string, any>;
  sent: Promise<void>;
}

const waitingWrites = new Map<string, WaitingWrite>();
const lastWriteCompletedAt = new Map<string, number>();

function forgetWaitingWrite(nodeId: string, write: WaitingWrite): void {
  if (waitingWrites.get(nodeId) === write) {
    waitingWrites.delete(nodeId);
  }
}

/**
 * Merges `next` into `previous`, per device. A later value replaces an
 * earlier one, except arrays, which are joined so every queued operation
 * still reaches the device.
 */
function mergeParams(
  previous: Record<string, any>,
  next: Record<string, any>
): Record<string, any> {
  const merged: Record<string, any> = { ...previous };
  for (const device of Object.keys(next)) {
    const mergedDevice: Record<string, any> = {
      ...previous[device],
      ...next[device],
    };
    for (const param of Object.keys(next[device] ?? {})) {
      const earlier = previous[device]?.[param];
      const later = next[device][param];
      if (Array.isArray(earlier) && Array.isArray(later)) {
        mergedDevice[param] = [...earlier, ...later];
      }
    }
    merged[device] = mergedDevice;
  }
  return merged;
}

interface BleConnectionInfo {
  advertisedBleName: string;
  pop?: string;
}
class ESPBleControlTransport implements ESPTransportInterface {
  metadata: Record<string, any> = {};

  constructor(transportConfig?: ESPTransportConfig) {
    if (transportConfig?.metadata) {
      this.metadata = transportConfig.metadata;
    }
  }

  async setParam(
    payload: Record<string, any>,
    nodeRef?: ESPRMNode
  ): Promise<ESPAPIResponse> {
    const nodeId = payload?.node_id as string;
    const connectionInfo = this.resolveConnectionInfo(nodeRef);
    const reportGeneration = bleControlCloudReportGeneration();

    await this.enqueueWrite(nodeId, payload?.payload ?? {}, connectionInfo);

    lastWriteCompletedAt.set(nodeId, Date.now());
    if (nodeRef) {
      // Not reported if the user logged out while the write was running.
      this.scheduleCloudReport(nodeRef, reportGeneration);
    }

    return {
      status: StatusMessage.SUCCESS,
      description: "Updated param successfully",
    };
  }

  /**
   * Queues a write. While an earlier write for the node is still waiting and
   * nothing was queued after it, the new params are merged into it, so quick
   * successive changes (a slider being dragged) become one write.
   */
  private enqueueWrite(
    nodeId: string,
    params: Record<string, any>,
    connectionInfo: BleConnectionInfo
  ): Promise<void> {
    const waiting = waitingWrites.get(nodeId);
    if (waiting) {
      waiting.params = mergeParams(waiting.params, params);
      return waiting.sent;
    }

    const write: WaitingWrite = { params, sent: Promise.resolve() };
    // Registered before queuing: the queue may start the request at once.
    waitingWrites.set(nodeId, write);
    write.sent = enqueueBleControlRequest(nodeId, async () => {
      forgetWaitingWrite(nodeId, write);
      await this.ensureConnected(nodeId, connectionInfo);
      // Fire and forget: the reply is not inspected. A write the adapter
      // rejects still fails the request, so routing can move on.
      await ESPRMBase.ESPBleControlAdapter.sendData(nodeId, write.params);
    }).finally(() => forgetWaitingWrite(nodeId, write));
    return write.sent;
  }

  /**
   * Reports the node's current params to the cloud after a short delay.
   * Several calls in a row for one node produce one report, and a report that
   * fails is kept for `retryPendingBleControlCloudReports`.
   *
   * Does nothing when the node cannot report (`node.proxy` is missing).
   */
  scheduleCloudReport(
    nodeRef: ESPRMNode,
    startedIn: number = bleControlCloudReportGeneration()
  ): void {
    if (typeof nodeRef.proxy?.report !== "function") {
      return;
    }
    scheduleBleControlCloudReport(
      nodeRef.id,
      () => this.reportParamsToCloud(nodeRef),
      startedIn
    );
  }

  async getParams(
    payload: Record<string, any>,
    nodeRef?: ESPRMNode
  ): Promise<Record<string, any>> {
    const nodeId = payload?.node_id as string;
    const rawJSON = await this.readDocument(nodeId, "params", false, nodeRef);
    if (rawJSON === "") {
      // Thrown inside routing, so the next transport is tried.
      throw new Error("Device returned an empty params document over BLE");
    }
    try {
      return JSON.parse(rawJSON) as Record<string, any>;
    } catch {
      throw new Error("Device returned malformed JSON for params over BLE");
    }
  }

  /**
   * Reads a whole document through the adapter, in the node's request queue.
   *
   * @param signed - `true` for the signed form used to report to the cloud.
   * @returns The document text as the device sent it; `""` when it has none.
   */
  private readDocument(
    nodeId: string,
    type: BleControlDataType,
    signed: boolean,
    nodeRef?: ESPRMNode
  ): Promise<string> {
    const connectionInfo = this.resolveConnectionInfo(nodeRef);
    // A write queued after this read must not merge into one queued before it.
    waitingWrites.delete(nodeId);
    return enqueueBleControlRequest(nodeId, async () => {
      await this.ensureConnected(nodeId, connectionInfo);
      return ESPRMBase.ESPBleControlAdapter.getData(
        nodeId,
        { type },
        { signed }
      );
    });
  }

  private resolveConnectionInfo(nodeRef?: ESPRMNode): BleConnectionInfo {
    const transportMeta =
      nodeRef?.availableTransports?.[ESPTransportMode.ble]?.metadata ??
      this.metadata;

    const name = transportMeta?.name;
    if (typeof name !== "string" || name.length === 0) {
      throw new Error("BLE device name is missing from transport metadata");
    }

    const pop = transportMeta?.pop;
    return {
      advertisedBleName: name,
      pop: typeof pop === "string" && pop.length > 0 ? pop : undefined,
    };
  }

  /**
   * Opens the node's BLE session if it is not open. Must run inside the
   * node's request queue.
   *
   * @throws {BleControlConnectError} When no attempt opens a session.
   */
  private async ensureConnected(
    nodeId: string,
    connectionInfo: BleConnectionInfo
  ): Promise<void> {
    const adapter = ESPRMBase.ESPBleControlAdapter;
    if (!adapter) {
      throw new Error("ESPBleControlAdapter is not configured");
    }
    if (await adapter.isConnected(nodeId)) {
      markBleControlNodeConnected(nodeId);
      return;
    }

    let lastFailure = "";
    let lastCode: string | undefined;
    for (
      let attempt = 1;
      attempt <= BleControlConstants.MAX_CONNECT_ATTEMPTS;
      attempt++
    ) {
      try {
        const response = await runBleControlConnect(() =>
          adapter.connect(
            nodeId,
            connectionInfo.advertisedBleName,
            connectionInfo.pop
          )
        );
        if (response?.status === StatusMessage.SUCCESS) {
          markBleControlNodeConnected(nodeId);
          return;
        }
        lastFailure = "the adapter did not report success";
        lastCode = undefined;
      } catch (error: any) {
        lastFailure = error?.message ?? String(error);
        lastCode = typeof error?.code === "string" ? error.code : undefined;
        if (lastCode && CONNECT_CODES_THAT_END_RETRYING.includes(lastCode)) {
          throw new BleControlConnectError(
            `Failed to connect over BLE control: ${lastFailure}`,
            lastCode
          );
        }
      }
    }
    throw new BleControlConnectError(
      `Failed to connect over BLE control after ${BleControlConstants.MAX_CONNECT_ATTEMPTS} attempts: ${lastFailure}`,
      lastCode
    );
  }

  /**
   * Reads the node's signed params over BLE and reports them to the cloud.
   *
   * @throws When the read or the cloud call fails, so the report can be retried.
   */
  private async reportParamsToCloud(nodeRef: ESPRMNode): Promise<void> {
    const rawJSON = await this.readDocument(
      nodeRef.id,
      "params",
      true,
      nodeRef
    );
    const body = rawJSON ? buildNodeProxyBody(rawJSON) : null;
    if (!body) {
      throw new Error("No signed params to report to the cloud");
    }
    await nodeRef.proxy.report("params", body.node_payload, body.signature);
  }
}

/**
 * Time the last BLE write to `nodeId` completed, in ms since the epoch;
 * `0` when there was none. Lets a poller discard a read that started before it.
 */
function getBleControlLastWriteAt(nodeId: string): number {
  return lastWriteCompletedAt.get(nodeId) ?? 0;
}

/** Clears last-write timestamps, for example on logout. */
function clearBleControlLastWrites(): void {
  lastWriteCompletedAt.clear();
}

export {
  ESPBleControlTransport,
  clearBleControlLastWrites,
  getBleControlLastWriteAt,
};
