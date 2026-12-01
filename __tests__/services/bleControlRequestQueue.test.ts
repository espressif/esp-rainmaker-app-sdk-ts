/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../src/ESPRMBase";
import { ESPBleControlAdapterInterface } from "../../src/services/ESPTransport/ESPBleControlAdapterInterface";
import {
  clearBleControlRequests,
  disconnectAllBleControlNodes,
} from "../../src/services/ESPTransport/BleControlRequestQueue";
import { BleControlErrorCode } from "../../src/services/ESPTransport/ESPBleControlAdapterInterface";
import { ESPTransportManager } from "../../src/services/ESPTransport/ESPTransportManager";
import { BleControlConstants } from "../../src/utils/constants";
import {
  ESPTransportConfig,
  ESPTransportMode,
} from "../../src/types/transport";
import { StatusMessage } from "../../src/utils/constants";

const bleConfig = (name: string): ESPTransportConfig => ({
  type: ESPTransportMode.ble,
  metadata: { name },
});

/** A promise the test settles by hand, to hold a native call open. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Lets every already-queued microtask and timer callback run. */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function useAdapter(over: Partial<Record<string, jest.Mock>> = {}) {
  const adapter = {
    isConnected: jest.fn().mockResolvedValue(true),
    connect: jest.fn().mockResolvedValue({ status: StatusMessage.SUCCESS }),
    sendData: jest.fn().mockResolvedValue(undefined),
    getData: jest.fn().mockResolvedValue("{}"),
    disconnect: jest.fn(),
    ...over,
  };
  ESPRMBase.ESPBleControlAdapter =
    adapter as unknown as ESPBleControlAdapterInterface;
  return adapter;
}

const write = (nodeId: string, power: boolean) =>
  // A new manager per call, as routing does.
  new ESPTransportManager(bleConfig(`PROV_${nodeId}`)).setParam({
    node_id: nodeId,
    payload: { Light: { Power: power } },
  });

describe("[Unit Test]: BLE control request queue", () => {
  afterEach(async () => {
    await disconnectAllBleControlNodes("test cleanup");
    ESPRMBase.ESPBleControlAdapter =
      undefined as unknown as ESPBleControlAdapterInterface;
  });

  test("should send two writes to one node one after the other", async () => {
    const firstSend = deferred<void>();
    const adapter = useAdapter({
      sendData: jest
        .fn()
        .mockReturnValueOnce(firstSend.promise)
        .mockResolvedValue(undefined),
    });

    const first = write("node-1", true);
    const second = write("node-1", false);
    await flush();

    expect(adapter.sendData).toHaveBeenCalledTimes(1);

    firstSend.resolve();
    await Promise.all([first, second]);

    expect(adapter.sendData).toHaveBeenCalledTimes(2);
  });

  test("should not hold up a second node while the first is busy", async () => {
    const firstSend = deferred<void>();
    const adapter = useAdapter({
      sendData: jest
        .fn()
        .mockReturnValueOnce(firstSend.promise)
        .mockResolvedValue(undefined),
    });

    const first = write("node-1", true);
    await flush();
    await write("node-2", true);

    expect(adapter.sendData).toHaveBeenCalledTimes(2);
    firstSend.resolve();
    await first;
  });

  test("should open only one BLE connect at a time across nodes", async () => {
    const firstConnect = deferred<Record<string, string>>();
    const adapter = useAdapter({
      isConnected: jest.fn().mockResolvedValue(false),
      connect: jest
        .fn()
        .mockReturnValueOnce(firstConnect.promise)
        .mockResolvedValue({ status: StatusMessage.SUCCESS }),
    });

    const first = write("node-1", true);
    const second = write("node-2", true);
    await flush();

    expect(adapter.connect).toHaveBeenCalledTimes(1);

    firstConnect.resolve({ status: StatusMessage.SUCCESS });
    await Promise.all([first, second]);

    expect(adapter.connect).toHaveBeenCalledTimes(2);
  });

  test("should keep the next write working after one write fails", async () => {
    const adapter = useAdapter({
      sendData: jest
        .fn()
        .mockRejectedValueOnce(new Error("SEND_FAILED"))
        .mockResolvedValue(undefined),
    });

    await expect(write("node-1", true)).rejects.toThrow("SEND_FAILED");
    await expect(write("node-1", false)).resolves.toBeDefined();
    expect(adapter.sendData).toHaveBeenCalledTimes(2);
  });

  test("should connect on a later attempt when the first one fails", async () => {
    const adapter = useAdapter({
      isConnected: jest.fn().mockResolvedValue(false),
      connect: jest
        .fn()
        .mockRejectedValueOnce(new Error("CONNECT_TIMEOUT"))
        .mockResolvedValue({ status: StatusMessage.SUCCESS }),
    });

    await write("node-1", true);

    expect(adapter.connect).toHaveBeenCalledTimes(2);
    expect(adapter.sendData).toHaveBeenCalledTimes(1);
  });

  test("should retry when the adapter answers without success, and report that", async () => {
    const adapter = useAdapter({
      isConnected: jest.fn().mockResolvedValue(false),
      connect: jest
        .fn()
        .mockRejectedValueOnce(new Error("CONNECT_TIMEOUT"))
        .mockResolvedValue({ status: "failure" }),
    });

    await expect(write("node-1", true)).rejects.toThrow(
      "after 3 attempts: the adapter did not report success"
    );
    expect(adapter.connect).toHaveBeenCalledTimes(3);
  });

  test("should not retry a connect that failed because of wrong credentials", async () => {
    const wrongPop = Object.assign(new Error("Session init failed"), {
      code: "SESSION_INIT_FAILED",
    });
    const adapter = useAdapter({
      isConnected: jest.fn().mockResolvedValue(false),
      connect: jest.fn().mockRejectedValue(wrongPop),
    });

    await expect(write("node-1", true)).rejects.toMatchObject({
      code: "SESSION_INIT_FAILED",
    });
    expect(adapter.connect).toHaveBeenCalledTimes(1);
  });

  test("should not retry a connect aborted by disconnect", async () => {
    const aborted = Object.assign(new Error("Connect aborted"), {
      code: BleControlErrorCode.ABORTED,
    });
    const adapter = useAdapter({
      isConnected: jest.fn().mockResolvedValue(false),
      connect: jest.fn().mockRejectedValue(aborted),
    });

    await expect(write("node-1", true)).rejects.toMatchObject({
      code: BleControlErrorCode.ABORTED,
    });
    expect(adapter.connect).toHaveBeenCalledTimes(1);
  });

  test("should disconnect every connected node when disconnectAll is called", async () => {
    const adapter = useAdapter({
      isConnected: jest.fn().mockResolvedValue(false),
    });

    await write("node-1", true);
    await write("node-2", true);

    await disconnectAllBleControlNodes("User logged out");

    expect(adapter.disconnect).toHaveBeenCalledWith("node-1");
    expect(adapter.disconnect).toHaveBeenCalledWith("node-2");
    expect(adapter.disconnect).toHaveBeenCalledTimes(2);
  });

  test("should give up on a connect the adapter never answers, and let other nodes connect", async () => {
    jest.useFakeTimers();
    try {
      const adapter = useAdapter({
        isConnected: jest.fn().mockResolvedValue(false),
        connect: jest
          .fn()
          .mockReturnValueOnce(new Promise(() => undefined))
          .mockResolvedValue({ status: StatusMessage.SUCCESS }),
      });

      const stuck = write("node-1", true);
      const stuckOutcome = expect(stuck).rejects.toMatchObject({
        code: BleControlConstants.CONNECT_NO_ANSWER_CODE,
      });
      const other = write("node-2", true);

      await jest.advanceTimersByTimeAsync(
        BleControlConstants.CONNECT_ATTEMPT_LIMIT_MS
      );

      await stuckOutcome;
      await expect(other).resolves.toBeDefined();
      expect(adapter.connect).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  test("should run a read behind a write that is already running on the same node", async () => {
    const writeSend = deferred<void>();
    const adapter = useAdapter({
      sendData: jest.fn().mockReturnValueOnce(writeSend.promise),
    });

    const running = write("node-1", true);
    const read = new ESPTransportManager(bleConfig("PROV_node-1"))
      .getParams({ node_id: "node-1" })
      .catch(() => undefined);
    await flush();

    expect(adapter.sendData).toHaveBeenCalledTimes(1);
    expect(adapter.getData).not.toHaveBeenCalled();

    writeSend.resolve();
    await running;
    await read;

    expect(adapter.getData).toHaveBeenCalledWith(
      "node-1",
      { type: "params" },
      { signed: false }
    );
  });

  test("should fail every waiting write of a node when its connect fails, with one round of attempts", async () => {
    const adapter = useAdapter({
      isConnected: jest.fn().mockResolvedValue(false),
      connect: jest.fn().mockRejectedValue(new Error("DEVICE_NOT_FOUND")),
    });

    const results = await Promise.allSettled([
      write("node-1", true),
      write("node-1", false),
      write("node-1", true),
    ]);

    expect(results.map((result) => result.status)).toEqual([
      "rejected",
      "rejected",
      "rejected",
    ]);
    expect((results[2] as PromiseRejectedResult).reason.message).toContain(
      "DEVICE_NOT_FOUND"
    );
    expect(adapter.connect).toHaveBeenCalledTimes(3);
    expect(adapter.sendData).not.toHaveBeenCalled();
  });

  test("should reject waiting writes when the queue is cleared, and let the running one finish", async () => {
    const firstSend = deferred<void>();
    const adapter = useAdapter({
      sendData: jest
        .fn()
        .mockReturnValueOnce(firstSend.promise)
        .mockResolvedValue(undefined),
    });

    const running = write("node-1", true);
    const waiting = write("node-1", false);
    await flush();

    clearBleControlRequests("User logged out");
    await expect(waiting).rejects.toThrow("User logged out");

    firstSend.resolve();
    await expect(running).resolves.toBeDefined();
    expect(adapter.sendData).toHaveBeenCalledTimes(1);
  });
});
