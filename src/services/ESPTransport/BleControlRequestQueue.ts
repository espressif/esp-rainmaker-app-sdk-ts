/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { BleControlConstants } from "../../utils/constants";
import { ESPRMBase } from "../../ESPRMBase";

/**
 * Orders BLE control requests.
 *
 * Module-level on purpose: `delegatedTransportHandler` builds a new transport
 * for every call, so state kept on a transport instance would order nothing.
 *
 * - One request at a time per node. A node has a single GATT session, its
 *   Security 2 cipher expects requests in order, and a fragmented read must
 *   not be interrupted.
 * - One connect at a time across all nodes. The native adapter holds one
 *   pending connect and the phone scans while connecting.
 */

interface QueuedRequest {
  run: () => Promise<unknown>;
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
}

/** Thrown when a BLE session could not be opened. Fails the node's waiting requests. */
class BleControlConnectError extends Error {
  /** Error code of the last failed attempt, as rejected by the native adapter. */
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = "BleControlConnectError";
    this.code = code;
  }
}

const requestsByNodeId = new Map<string, QueuedRequest[]>();
const drainingNodeIds = new Set<string>();
/** Nodes whose BLE control session was opened (or found already open). */
const connectedNodeIds = new Set<string>();
let connectTail: Promise<void> = Promise.resolve();

/** Records that `nodeId` has an open BLE control session. */
function markBleControlNodeConnected(nodeId: string): void {
  connectedNodeIds.add(nodeId);
}
function rejectWaitingRequests(nodeId: string, reason: unknown): void {
  const waiting = requestsByNodeId.get(nodeId) ?? [];
  requestsByNodeId.delete(nodeId);
  waiting.forEach((request) => request.reject(reason));
}

async function drain(nodeId: string): Promise<void> {
  if (drainingNodeIds.has(nodeId)) {
    return;
  }
  drainingNodeIds.add(nodeId);
  try {
    let request: QueuedRequest | undefined;
    while ((request = requestsByNodeId.get(nodeId)?.shift())) {
      try {
        request.resolve(await request.run());
      } catch (error) {
        request.reject(error);
        if (error instanceof BleControlConnectError) {
          // The requests behind this one need the same session; do not let
          // each of them wait through its own failed connect.
          rejectWaitingRequests(nodeId, error);
        }
      }
    }
  } finally {
    drainingNodeIds.delete(nodeId);
    if (requestsByNodeId.get(nodeId)?.length === 0) {
      requestsByNodeId.delete(nodeId);
    }
  }
}

/**
 * Runs `run` after every request already queued for `nodeId`.
 *
 * A failed request does not block the ones behind it, except a
 * `BleControlConnectError`, which rejects them with the same error.
 */
function enqueueBleControlRequest<T>(
  nodeId: string,
  run: () => Promise<T>
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const waiting = requestsByNodeId.get(nodeId) ?? [];
    waiting.push({
      run,
      resolve: resolve as (value: unknown) => void,
      reject,
    });
    requestsByNodeId.set(nodeId, waiting);
    void drain(nodeId);
  });
}

/** True while a BLE control request for `nodeId` is running or waiting. */
function isBleControlNodeBusy(nodeId: string): boolean {
  return (
    drainingNodeIds.has(nodeId) ||
    (requestsByNodeId.get(nodeId)?.length ?? 0) > 0
  );
}

/** Rejects if `attempt` has not settled within the limit, so the lock is released. */
function withAttemptLimit<T>(attempt: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const error = new Error(
        `BLE adapter did not answer the connect within ${BleControlConstants.CONNECT_ATTEMPT_LIMIT_MS} ms`
      );
      Object.assign(error, {
        code: BleControlConstants.CONNECT_NO_ANSWER_CODE,
      });
      reject(error);
    }, BleControlConstants.CONNECT_ATTEMPT_LIMIT_MS);
    attempt().then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

/**
 * Runs `connect` after any BLE connect already in progress, for any node.
 * An attempt that never settles is abandoned after
 * `BleControlConstants.CONNECT_ATTEMPT_LIMIT_MS`, so one stuck node cannot block the rest.
 */
function runBleControlConnect<T>(connect: () => Promise<T>): Promise<T> {
  const limited = () => withAttemptLimit(connect);
  const result = connectTail.then(limited, limited);
  connectTail = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

/**
 * Rejects every waiting BLE control request, for example on logout.
 * A request that is already running finishes on its own.
 */
function clearBleControlRequests(reason: string): void {
  const error = new Error(reason);
  Array.from(requestsByNodeId.keys()).forEach((nodeId) =>
    rejectWaitingRequests(nodeId, error)
  );
}

/**
 * Rejects waiting BLE requests and best-effort disconnects every node that
 * had an open control session. Call on logout so Security 2 links close.
 */
async function disconnectAllBleControlNodes(
  reason: string = "User logged out"
): Promise<void> {
  clearBleControlRequests(reason);
  const nodeIds = Array.from(connectedNodeIds);
  connectedNodeIds.clear();
  const adapter = ESPRMBase.ESPBleControlAdapter;
  if (!adapter) {
    return;
  }
  await Promise.all(
    nodeIds.map(async (nodeId) => {
      try {
        await adapter.disconnect(nodeId);
      } catch (error) {
        console.warn(`Failed to disconnect BLE control node ${nodeId}:`, error);
      }
    })
  );
}

export {
  BleControlConnectError,
  clearBleControlRequests,
  disconnectAllBleControlNodes,
  enqueueBleControlRequest,
  isBleControlNodeBusy,
  markBleControlNodeConnected,
  runBleControlConnect,
};
