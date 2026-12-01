/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Codes a BLE control or BLE discovery adapter rejects with, as the `code`
 * of the rejected error. Android and iOS use the same strings.
 */
const BleControlErrorCode = {
  /** A connect for this node is already running. */
  CONNECT_IN_PROGRESS: "CONNECT_IN_PROGRESS",
  /** The advertised name is empty or not a string. */
  INVALID_BLE_NAME: "INVALID_BLE_NAME",
  /** The scan could not start or stopped with an error. */
  SCAN_FAILED: "SCAN_FAILED",
  /** No device with the advertised name answered the scan. */
  DEVICE_NOT_FOUND: "DEVICE_NOT_FOUND",
  /** The link or the session was not ready within the time limit. */
  CONNECT_TIMEOUT: "CONNECT_TIMEOUT",
  /** The Security 2 handshake failed, for example on a wrong PoP. */
  SESSION_INIT_FAILED: "SESSION_INIT_FAILED",
  /** The link could not be opened or dropped while connecting. */
  CONNECT_FAILED: "CONNECT_FAILED",
  /** The request could not be written, or the link dropped while sending. */
  SEND_FAILED: "SEND_FAILED",
  /** The device answered a read with something unusable. */
  READ_FAILED: "READ_FAILED",
  /** An argument is not one the adapter knows, for example the data type. */
  INVALID_DATA: "INVALID_DATA",
  /** `disconnect` was called while this connect, write or read was pending. */
  ABORTED: "ABORTED",
} as const;

type BleControlErrorCode =
  (typeof BleControlErrorCode)[keyof typeof BleControlErrorCode];

/** Params to write: an object, or the same thing as JSON text. */
type BleControlPayload = Record<string, any> | string;

/** Options for `sendData`. None is defined yet. */
type BleControlSendOptions = Record<string, unknown>;

/** A document a node can be asked for. */
type BleControlDataType = "params" | "config";

/** What `getData` reads. */
interface BleControlGetDataPayload {
  /** Which document. */
  type: BleControlDataType;
}

/** Options for `getData`. */
interface BleControlGetDataOptions {
  /**
   * `true` asks for the signed form,
   * `{ "node_payload": {...}, "signature": "..." }`, which the cloud accepts
   * as a report made on the node's behalf. Absent means `false`.
   */
  signed?: boolean;
}

/**
 * BLE control of one node at a time, implemented by the native layer.
 *
 * Only JSON crosses this interface, as text or as a plain object. The
 * native layer owns the wire format: it encodes the requests, asks for a
 * document piece by piece and joins the pieces. The session is always Security 2, so there is no
 * security type argument. The adapter keeps no PoP: it uses the one given to
 * `connect` and forgets it when the session ends.
 */
interface ESPBleControlAdapterInterface {
  /**
   * Tells whether the node has an open, secured BLE session.
   */
  isConnected(nodeId: string): Promise<boolean>;

  /**
   * Scans for the device by its advertised name and opens a Security 2
   * session with it.
   *
   * @param nodeId - Key the session is stored under.
   * @param advertisedBleName - Full advertised name of the device.
   * @param pop - Proof of possession. Absent means the device needs none.
   * @param username - Security 2 user name. Absent means the adapter default.
   * @returns A map with `status: "success"` when the session is open.
   * @throws An error whose `code` is a `BleControlErrorCode`.
   */
  connect(
    nodeId: string,
    advertisedBleName: string,
    pop?: string,
    username?: string
  ): Promise<Record<string, any>>;

  /**
   * Sends params to the node.
   *
   * @param payload - The params to write,
   *   `{ "<device>": { "<param>": value } }`, as an object or as the same
   *   thing in JSON text.
   * @param options - Reserved; nothing is read from it yet.
   * @returns Resolves when the device has taken the write. The device's
   *   reply is not inspected.
   * @throws An error whose `code` is a `BleControlErrorCode`.
   */
  sendData(
    nodeId: string,
    payload: BleControlPayload,
    options?: BleControlSendOptions
  ): Promise<void>;

  /**
   * Reads a whole document from the node.
   *
   * @param payload - Which document to read.
   * @param options - `signed: true` for the signed form.
   * @returns The document's JSON text exactly as the device sent it, so a
   *   signature over it stays valid; `""` when the device has none.
   * @throws An error whose `code` is a `BleControlErrorCode`;
   *   `READ_FAILED` when the device reports a failure, sends pieces that do
   *   not fit together, or announces more than 1 MB.
   */
  getData(
    nodeId: string,
    payload: BleControlGetDataPayload,
    options?: BleControlGetDataOptions
  ): Promise<string>;

  /**
   * Closes the node's session and aborts its pending work: a `connect`,
   * `sendData` or `getData` for this node that has not finished is rejected with
   * `ABORTED`, and nothing more is sent to the device. Resolves when no
   * session is open, including when none was.
   */
  disconnect(nodeId: string): Promise<void>;
}

export {
  ESPBleControlAdapterInterface,
  BleControlErrorCode,
  BleControlDataType,
  BleControlPayload,
  BleControlSendOptions,
  BleControlGetDataPayload,
  BleControlGetDataOptions,
};
