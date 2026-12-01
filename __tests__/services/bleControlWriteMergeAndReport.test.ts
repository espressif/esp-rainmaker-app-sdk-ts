/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../src/ESPRMBase";
import { ESPRMNode } from "../../src/ESPRMNode";
import {
  bleControlCloudReportGeneration,
  clearBleControlCloudReports,
  retryPendingBleControlCloudReports,
  scheduleBleControlCloudReport,
} from "../../src/services/ESPTransport/BleControlCloudReport";
import { BleControlConstants } from "../../src/utils/constants";
import { isBleControlNodeBusy } from "../../src/services/ESPTransport/BleControlRequestQueue";
import { ESPBleControlAdapterInterface } from "../../src/services/ESPTransport/ESPBleControlAdapterInterface";
import {
  ESPBleControlTransport,
  getBleControlLastWriteAt,
} from "../../src/services/ESPTransport/ESPBleControlTransport";
import { ESPTransportMode } from "../../src/types/transport";

const NODE_ID = "node-1";

/** A promise the test settles by hand, to hold a native call open. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function useAdapter(sendData: jest.Mock) {
  const adapter = {
    isConnected: jest.fn().mockResolvedValue(true),
    connect: jest.fn(),
    sendData,
    getData: jest.fn().mockResolvedValue("{}"),
    disconnect: jest.fn(),
  };
  ESPRMBase.ESPBleControlAdapter =
    adapter as unknown as ESPBleControlAdapterInterface;
  return adapter;
}

// A new transport per call, as routing does.
const transport = () =>
  new ESPBleControlTransport({
    type: ESPTransportMode.ble,
    metadata: { name: "PROV_1A2B3C" },
  });

const write = (params: Record<string, unknown>, nodeId = NODE_ID) =>
  transport().setParam({ node_id: nodeId, payload: params });

const sentParams = (adapter: { sendData: jest.Mock }, call: number) =>
  adapter.sendData.mock.calls[call][1];

describe("[Unit Test]: ESPBleControlTransport - merging waiting writes", () => {
  afterEach(() => {
    ESPRMBase.ESPBleControlAdapter =
      undefined as unknown as ESPBleControlAdapterInterface;
  });

  test("should merge writes that wait behind a running one into a single write", async () => {
    const firstSend = deferred<void>();
    const adapter = useAdapter(
      jest
        .fn()
        .mockReturnValueOnce(firstSend.promise)
        .mockResolvedValue(undefined)
    );

    const running = write({ Light: { Power: true } });
    await flush();
    const waiting = [
      write({ Light: { Brightness: 10 } }),
      write({ Light: { Brightness: 80 } }),
      write({ Fan: { Speed: 3 } }),
    ];
    firstSend.resolve();
    await Promise.all([running, ...waiting]);

    expect(adapter.sendData).toHaveBeenCalledTimes(2);
    expect(sentParams(adapter, 0)).toEqual({ Light: { Power: true } });
    expect(sentParams(adapter, 1)).toEqual({
      Light: { Brightness: 80 },
      Fan: { Speed: 3 },
    });
  });

  test("should join array values when merging, so every queued operation is sent", async () => {
    const firstSend = deferred<void>();
    const adapter = useAdapter(
      jest
        .fn()
        .mockReturnValueOnce(firstSend.promise)
        .mockResolvedValue(undefined)
    );

    const running = write({ Light: { Power: true } });
    await flush();
    const waiting = [
      write({ Schedule: { Schedules: [{ id: "a", operation: "add" }] } }),
      write({ Schedule: { Schedules: [{ id: "b", operation: "remove" }] } }),
    ];
    firstSend.resolve();
    await Promise.all([running, ...waiting]);

    expect(sentParams(adapter, 1)).toEqual({
      Schedule: {
        Schedules: [
          { id: "a", operation: "add" },
          { id: "b", operation: "remove" },
        ],
      },
    });
  });

  test("should not merge a write into one that has already started", async () => {
    const firstSend = deferred<void>();
    const adapter = useAdapter(
      jest
        .fn()
        .mockReturnValueOnce(firstSend.promise)
        .mockResolvedValue(undefined)
    );

    const running = write({ Light: { Power: true } });
    await flush();
    const second = write({ Light: { Power: false } });
    firstSend.resolve();
    await Promise.all([running, second]);

    expect(adapter.sendData).toHaveBeenCalledTimes(2);
    expect(sentParams(adapter, 1)).toEqual({ Light: { Power: false } });
  });

  test("should not merge across a read queued between two writes", async () => {
    const firstSend = deferred<void>();
    const adapter = useAdapter(
      jest
        .fn()
        .mockReturnValueOnce(firstSend.promise)
        .mockResolvedValue(undefined)
    );

    const running = write({ Light: { Power: true } });
    await flush();
    const before = write({ Light: { Brightness: 10 } });
    const read = transport()
      .getParams({ node_id: NODE_ID })
      .catch(() => undefined);
    const after = write({ Light: { Brightness: 80 } });
    firstSend.resolve();
    await Promise.all([running, before, read, after]);

    expect(adapter.sendData).toHaveBeenCalledTimes(3);
    expect(sentParams(adapter, 1)).toEqual({ Light: { Brightness: 10 } });
    expect(sentParams(adapter, 2)).toEqual({ Light: { Brightness: 80 } });
    const [, beforeRead, afterRead] = adapter.sendData.mock.invocationCallOrder;
    const [readOrder] = adapter.getData.mock.invocationCallOrder;
    expect(beforeRead).toBeLessThan(readOrder);
    expect(readOrder).toBeLessThan(afterRead);
  });

  test("should fail every merged write when the merged send fails", async () => {
    const firstSend = deferred<void>();
    useAdapter(
      jest
        .fn()
        .mockReturnValueOnce(firstSend.promise)
        .mockRejectedValue(new Error("SEND_FAILED"))
    );

    const running = write({ Light: { Power: true } });
    await flush();
    const waiting = [
      write({ Light: { Brightness: 10 } }),
      write({ Light: { Brightness: 80 } }),
    ];
    firstSend.resolve();
    await running;

    const results = await Promise.allSettled(waiting);
    expect(results.map((result) => result.status)).toEqual([
      "rejected",
      "rejected",
    ]);
  });

  test("should fail every merged write when the connect fails", async () => {
    const adapter = {
      isConnected: jest.fn().mockResolvedValue(false),
      connect: jest.fn().mockRejectedValue(new Error("DEVICE_NOT_FOUND")),
      sendData: jest.fn(),
      getData: jest.fn(),
      disconnect: jest.fn(),
    };
    ESPRMBase.ESPBleControlAdapter =
      adapter as unknown as ESPBleControlAdapterInterface;

    const results = await Promise.allSettled([
      write({ Light: { Power: true } }),
      write({ Light: { Brightness: 10 } }),
      write({ Light: { Brightness: 80 } }),
    ]);

    expect(results.map((result) => result.status)).toEqual([
      "rejected",
      "rejected",
      "rejected",
    ]);
    expect(adapter.sendData).not.toHaveBeenCalled();
  });

  test("should report a node busy only while a request is running or waiting", async () => {
    const send = deferred<void>();
    useAdapter(jest.fn().mockReturnValueOnce(send.promise));

    expect(isBleControlNodeBusy(NODE_ID)).toBe(false);
    const running = write({ Light: { Power: true } });
    await flush();
    expect(isBleControlNodeBusy(NODE_ID)).toBe(true);
    expect(isBleControlNodeBusy("node-2")).toBe(false);

    send.resolve();
    await running;
    expect(isBleControlNodeBusy(NODE_ID)).toBe(false);
  });

  test("should record when the last write to a node completed", async () => {
    useAdapter(jest.fn().mockResolvedValue(undefined));
    const before = Date.now();

    expect(getBleControlLastWriteAt("node-never-written")).toBe(0);
    await write({ Light: { Power: true } }, "node-timed");

    expect(getBleControlLastWriteAt("node-timed")).toBeGreaterThanOrEqual(
      before
    );
  });
});

describe("[Unit Test]: BLE control cloud report", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    clearBleControlCloudReports();
    jest.useRealTimers();
  });

  test("should send one report for several requests made in a row", async () => {
    const send = jest.fn().mockResolvedValue(undefined);

    scheduleBleControlCloudReport(NODE_ID, send);
    scheduleBleControlCloudReport(NODE_ID, send);
    scheduleBleControlCloudReport(NODE_ID, send);
    expect(send).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );

    expect(send).toHaveBeenCalledTimes(1);
  });

  test("should report each node on its own", async () => {
    const first = jest.fn().mockResolvedValue(undefined);
    const second = jest.fn().mockResolvedValue(undefined);

    scheduleBleControlCloudReport("node-1", first);
    scheduleBleControlCloudReport("node-2", second);
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  test("should keep a failed report and send it again on retry", async () => {
    const send = jest
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(undefined);

    scheduleBleControlCloudReport(NODE_ID, send);
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );
    expect(send).toHaveBeenCalledTimes(1);

    retryPendingBleControlCloudReports();
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );
    expect(send).toHaveBeenCalledTimes(2);

    retryPendingBleControlCloudReports();
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );
    expect(send).toHaveBeenCalledTimes(2);
  });

  test("should send a failed report again once another report reaches the cloud", async () => {
    const failedWhileOffline = jest
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(undefined);
    const sentWhenBackOnline = jest.fn().mockResolvedValue(undefined);

    scheduleBleControlCloudReport("node-1", failedWhileOffline);
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );
    expect(failedWhileOffline).toHaveBeenCalledTimes(1);

    scheduleBleControlCloudReport("node-2", sentWhenBackOnline);
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );

    expect(sentWhenBackOnline).toHaveBeenCalledTimes(1);
    expect(failedWhileOffline).toHaveBeenCalledTimes(2);
  });

  test("should drop waiting and failed reports when cleared", async () => {
    const waiting = jest.fn().mockResolvedValue(undefined);
    const failed = jest.fn().mockRejectedValue(new Error("offline"));

    scheduleBleControlCloudReport("node-failed", failed);
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );
    scheduleBleControlCloudReport("node-waiting", waiting);

    clearBleControlCloudReports();
    retryPendingBleControlCloudReports();
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS * 2
    );

    expect(waiting).not.toHaveBeenCalled();
    expect(failed).toHaveBeenCalledTimes(1);
  });

  test("should not keep a report that fails after reports were cleared", async () => {
    const stillSending = deferred<void>();
    let fail!: (reason: unknown) => void;
    const send = jest.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          fail = reject;
          stillSending.resolve();
        })
    );

    scheduleBleControlCloudReport(NODE_ID, send);
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );
    await stillSending.promise;
    clearBleControlCloudReports();
    fail(new Error("offline"));
    await jest.advanceTimersByTimeAsync(0);

    retryPendingBleControlCloudReports();
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );
    expect(send).toHaveBeenCalledTimes(1);
  });

  test("should not schedule a report for work that began before reports were cleared", async () => {
    const send = jest.fn().mockResolvedValue(undefined);
    const startedIn = bleControlCloudReportGeneration();

    clearBleControlCloudReports();
    scheduleBleControlCloudReport(NODE_ID, send, startedIn);
    await jest.advanceTimersByTimeAsync(
      BleControlConstants.CLOUD_REPORT_DELAY_MS
    );

    expect(send).not.toHaveBeenCalled();
  });

  test("should report a node's params after a write that carries the node", async () => {
    jest.useRealTimers();
    useAdapter(jest.fn().mockResolvedValue(undefined));
    const report = jest.fn().mockResolvedValue(undefined);
    const node = { id: NODE_ID, proxy: { report } } as unknown as ESPRMNode;
    const scheduled = jest.spyOn(
      ESPBleControlTransport.prototype,
      "scheduleCloudReport"
    );

    await transport().setParam(
      { node_id: NODE_ID, payload: { Light: { Power: true } } },
      node
    );

    expect(scheduled).toHaveBeenCalledTimes(1);
    expect(scheduled.mock.calls[0][0]).toBe(node);
    scheduled.mockRestore();
    clearBleControlCloudReports();
    ESPRMBase.ESPBleControlAdapter =
      undefined as unknown as ESPBleControlAdapterInterface;
  });
});
