/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../src/ESPRMBase";
import { ESPRMNode } from "../../src/ESPRMNode";
import {
  clearBleControlCloudReports,
  retryPendingBleControlCloudReports,
} from "../../src/services/ESPTransport/BleControlCloudReport";
import { BleControlConstants } from "../../src/utils/constants";
import {
  BleControlErrorCode,
  ESPBleControlAdapterInterface,
} from "../../src/services/ESPTransport/ESPBleControlAdapterInterface";
import { ESPBleControlTransport } from "../../src/services/ESPTransport/ESPBleControlTransport";
import { ESPTransportMode } from "../../src/types/transport";

const NODE_ID = "node-1";
const PARAMS = { Light: { Power: true, Name: "kitchen light" } };
const SIGNED = '{"node_payload":{"b":1,"a":2},"signature":"c2ln"}';

/** Adapter whose `getData` is `getData`; the native layer does the reading. */
function useAdapter(getData: jest.Mock) {
  const adapter = {
    isConnected: jest.fn().mockResolvedValue(true),
    connect: jest.fn(),
    sendData: jest.fn(),
    getData,
    disconnect: jest.fn(),
  };
  ESPRMBase.ESPBleControlAdapter =
    adapter as unknown as ESPBleControlAdapterInterface;
  return adapter;
}

const readFailed = () =>
  Object.assign(new Error("Device answered offset 9, expected 0"), {
    code: BleControlErrorCode.READ_FAILED,
  });

const transport = () =>
  new ESPBleControlTransport({
    type: ESPTransportMode.ble,
    metadata: { name: "PROV_1A2B3C" },
  });

const readParams = () => transport().getParams({ node_id: NODE_ID });

describe("[Unit Test]: ESPBleControlTransport - document reads", () => {
  afterEach(() => {
    ESPRMBase.ESPBleControlAdapter =
      undefined as unknown as ESPBleControlAdapterInterface;
  });

  test("should ask the adapter for the unsigned params document and parse it", async () => {
    const adapter = useAdapter(
      jest.fn().mockResolvedValue(JSON.stringify(PARAMS))
    );

    await expect(readParams()).resolves.toEqual(PARAMS);
    expect(adapter.getData).toHaveBeenCalledTimes(1);
    expect(adapter.getData).toHaveBeenCalledWith(
      NODE_ID,
      { type: "params" },
      { signed: false }
    );
  });

  test("should fail the read when the device has no params document", async () => {
    useAdapter(jest.fn().mockResolvedValue(""));

    await expect(readParams()).rejects.toThrow("empty params document");
  });

  test("should fail the read when the document is not JSON", async () => {
    useAdapter(jest.fn().mockResolvedValue('{"Light":'));

    await expect(readParams()).rejects.toThrow("malformed JSON");
  });

  test("should fail the read when the adapter rejects it", async () => {
    useAdapter(jest.fn().mockRejectedValue(readFailed()));

    await expect(readParams()).rejects.toMatchObject({
      code: BleControlErrorCode.READ_FAILED,
    });
  });
});

describe("[Unit Test]: ESPBleControlTransport - report to the cloud", () => {
  const nodeWithProxy = (report: jest.Mock) =>
    ({ id: NODE_ID, proxy: { report } }) as unknown as ESPRMNode;

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    clearBleControlCloudReports();
    jest.useRealTimers();
    ESPRMBase.ESPBleControlAdapter =
      undefined as unknown as ESPBleControlAdapterInterface;
  });

  test("should read the signed params with getData and hand them to the node's proxy", async () => {
    const adapter = useAdapter(jest.fn().mockResolvedValue(SIGNED));
    const report = jest.fn().mockResolvedValue(undefined);

    transport().scheduleCloudReport(nodeWithProxy(report));
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );

    expect(adapter.getData).toHaveBeenCalledWith(
      NODE_ID,
      { type: "params" },
      { signed: true }
    );
    // The payload text is passed on as the device sent it, keys in order.
    expect(report).toHaveBeenCalledWith("params", '{"b":1,"a":2}', "c2ln");
  });

  test("should not report when the device has no signed params", async () => {
    useAdapter(jest.fn().mockResolvedValue(""));
    const report = jest.fn().mockResolvedValue(undefined);

    transport().scheduleCloudReport(nodeWithProxy(report));
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );

    expect(report).not.toHaveBeenCalled();
  });

  test("should send the report again on retry when the signed read failed", async () => {
    const adapter = useAdapter(
      jest.fn().mockRejectedValueOnce(readFailed()).mockResolvedValue(SIGNED)
    );
    const report = jest.fn().mockResolvedValue(undefined);

    transport().scheduleCloudReport(nodeWithProxy(report));
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );
    expect(report).not.toHaveBeenCalled();

    retryPendingBleControlCloudReports();
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );

    expect(adapter.getData).toHaveBeenCalledTimes(2);
    expect(report).toHaveBeenCalledTimes(1);
  });
});
