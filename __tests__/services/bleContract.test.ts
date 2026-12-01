/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * BLE contract suite: adapter methods, error codes, discovery events and the
 * BLE write and cloud report flow. `bleContractSdk.ts` maps the names used
 * here to this SDK.
 */

import { sdk } from "./bleContractSdk";

/** Test data for the BLE contract suite. */
const contract = {
  mode: "ble",
  capabilities: ["local_ctrl", "ch_resp"],
  errorCodes: [
    "CONNECT_IN_PROGRESS",
    "INVALID_BLE_NAME",
    "SCAN_FAILED",
    "DEVICE_NOT_FOUND",
    "CONNECT_TIMEOUT",
    "SESSION_INIT_FAILED",
    "CONNECT_FAILED",
    "SEND_FAILED",
    "READ_FAILED",
    "INVALID_DATA",
    "ABORTED",
  ],
  adapter: {
    control: ["isConnected", "connect", "sendData", "getData", "disconnect"],
    discovery: ["startMonitor", "stopMonitor"],
  },
  discovery: {
    defaultRadarIntervalMs: 5000,
    settings: {
      namePrefix: "PROV_",
      radarIntervalMs: 3000,
    },
    found: {
      type: "found",
      name: "PROV_1A2B3C",
      rssi: -60,
    },
    lost: {
      type: "lost",
      name: "PROV_1A2B3C",
    },
    foundUnknown: {
      type: "found",
      name: "PROV_OTHER",
    },
  },
  node: {
    nodeId: "node-1",
    name: "PROV_1A2B3C",
    pop: "abcd1234",
  },
  transport: {
    type: "ble",
    metadata: {
      name: "PROV_1A2B3C",
      pop: "abcd1234",
    },
  },
  transportAdded: {
    nodeId: "node-1",
    action: "add",
    transport: {
      type: "ble",
      metadata: {
        name: "PROV_1A2B3C",
        pop: "abcd1234",
      },
    },
  },
  transportRemoved: {
    nodeId: "node-1",
    action: "remove",
  },
  connectArguments: ["node-1", "PROV_1A2B3C", "abcd1234"],
  setParams: {
    Light: {
      Power: true,
    },
  },
  sendDataArguments: [
    "node-1",
    {
      Light: {
        Power: true,
      },
    },
  ],
  workflow: {
    cloudReportDelayMs: 500,
    signedParamsDocument:
      '{"node_payload":{"Light":{"Power":true}},"signature":"c2lnbmF0dXJl"}',
    runningWrite: {
      Light: {
        Power: true,
      },
    },
    waitingWrites: [
      {
        Light: {
          Brightness: 10,
        },
      },
      {
        Light: {
          Brightness: 80,
        },
      },
      {
        Fan: {
          Speed: 3,
        },
      },
    ],
    mergedWaitingWrites: {
      Light: {
        Brightness: 80,
      },
      Fan: {
        Speed: 3,
      },
    },
    waitingArrayWrites: [
      {
        Schedule: {
          Schedules: [
            {
              id: "a",
              operation: "add",
            },
          ],
        },
      },
      {
        Schedule: {
          Schedules: [
            {
              id: "b",
              operation: "remove",
            },
          ],
        },
      },
    ],
    mergedWaitingArrayWrites: {
      Schedule: {
        Schedules: [
          {
            id: "a",
            operation: "add",
          },
          {
            id: "b",
            operation: "remove",
          },
        ],
      },
    },
    secondNodeId: "node-2",
  },
};

type DiscoveryEvent = { type: string; name: string; rssi?: number };

function fakeDiscoveryAdapter() {
  let emit: (event: DiscoveryEvent) => void = () => undefined;
  return {
    startMonitor: jest.fn((_settings: unknown, onEvent: typeof emit) => {
      emit = onEvent;
    }),
    stopMonitor: jest.fn(),
    emit: (event: DiscoveryEvent) => emit(event),
  };
}

function fakeControlAdapter() {
  return {
    isConnected: jest.fn().mockResolvedValue(false),
    connect: jest.fn().mockResolvedValue({ status: "success" }),
    sendData: jest.fn().mockResolvedValue(undefined),
    getData: jest.fn().mockResolvedValue("{}"),
    disconnect: jest.fn(),
  };
}

describe("BLE contract", () => {
  afterEach(() => {
    sdk.reset();
  });

  describe("constants", () => {
    it("should use the contract's transport mode", () => {
      expect(sdk.bleMode).toBe(contract.mode);
    });

    it("should list exactly the contract's error codes", () => {
      expect(Object.values(sdk.errorCodes).sort()).toEqual(
        [...contract.errorCodes].sort()
      );
    });

    it("should default the radar interval to the contract's value", () => {
      expect(sdk.defaultRadarIntervalMs).toBe(
        contract.discovery.defaultRadarIntervalMs
      );
    });
  });

  describe("capability", () => {
    it("should support BLE control when every contract capability is listed", () => {
      const versionInfo = { rmaker_extra: { cap: contract.capabilities } };

      expect(sdk.checkBleControlCapability(versionInfo)).toBe(true);
    });

    it.each(contract.capabilities)(
      "should not support BLE control when only %s is listed",
      (capability) => {
        const versionInfo = { rmaker_extra: { cap: [capability] } };

        expect(sdk.checkBleControlCapability(versionInfo)).toBe(false);
      }
    );
  });

  describe("discovery", () => {
    function startWithContractNode() {
      const adapter = fakeDiscoveryAdapter();
      const onChange = jest.fn();
      sdk.useBleDiscoveryAdapter(adapter);
      sdk.setBleTransportChangeListener(onChange);
      sdk.setBleDiscoveryNodes([contract.node]);
      sdk.startBleDiscovery(contract.discovery.settings);
      return { adapter, onChange };
    }

    it("should start the adapter with the contract's adapter methods and settings", () => {
      const { adapter } = startWithContractNode();

      expect(Object.keys(adapter).filter((key) => key !== "emit")).toEqual(
        contract.adapter.discovery
      );
      expect(adapter.startMonitor).toHaveBeenCalledWith(
        contract.discovery.settings,
        expect.any(Function)
      );
    });

    it("should add the contract's transport when a known name is found", () => {
      const { adapter, onChange } = startWithContractNode();

      adapter.emit(contract.discovery.found);

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(contract.transportAdded);
    });

    it("should not add the transport again when the same name is found twice", () => {
      const { adapter, onChange } = startWithContractNode();

      adapter.emit(contract.discovery.found);
      adapter.emit(contract.discovery.found);

      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("should remove the transport when the name is lost", () => {
      const { adapter, onChange } = startWithContractNode();
      adapter.emit(contract.discovery.found);

      adapter.emit(contract.discovery.lost);

      expect(onChange).toHaveBeenLastCalledWith(contract.transportRemoved);
    });

    it("should ignore a found name that matches no node", () => {
      const { adapter, onChange } = startWithContractNode();

      adapter.emit(contract.discovery.foundUnknown);

      expect(onChange).not.toHaveBeenCalled();
    });

    it("should remove the transport when discovery stops", () => {
      const { adapter, onChange } = startWithContractNode();
      adapter.emit(contract.discovery.found);

      sdk.stopBleDiscovery();

      expect(adapter.stopMonitor).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenLastCalledWith(contract.transportRemoved);
    });
  });

  describe("control", () => {
    it("should connect and send with the contract's arguments", async () => {
      const adapter = fakeControlAdapter();
      sdk.useBleControlAdapter(adapter);

      await sdk.writeOverBle(
        contract.node.nodeId,
        contract.transport,
        contract.setParams
      );

      expect(Object.keys(adapter)).toEqual(contract.adapter.control);
      expect(adapter.connect).toHaveBeenCalledWith(
        ...contract.connectArguments
      );
      expect(adapter.sendData).toHaveBeenCalledWith(
        ...contract.sendDataArguments
      );
    });

    it("should not read the device's reply after a write", async () => {
      const adapter = fakeControlAdapter();
      sdk.useBleControlAdapter(adapter);

      await sdk.writeOverBle(
        contract.node.nodeId,
        contract.transport,
        contract.setParams
      );

      expect(adapter.getData).not.toHaveBeenCalled();
    });
  });

  describe("write and cloud report workflow", () => {
    const flow = contract.workflow;
    const nodeId = contract.node.nodeId;

    /** A promise the test settles by hand, to hold a send open. */
    function deferred() {
      let resolve!: () => void;
      const promise = new Promise<void>((res) => {
        resolve = res;
      });
      return { promise, resolve };
    }

    /** A connected adapter whose signed read returns the contract document. */
    function connectedAdapter(sendData: jest.Mock) {
      const adapter = {
        ...fakeControlAdapter(),
        isConnected: jest.fn().mockResolvedValue(true),
        sendData,
        getData: jest.fn().mockResolvedValue(flow.signedParamsDocument),
      };
      sdk.useBleControlAdapter(adapter);
      return adapter;
    }

    const write = (params: Record<string, unknown>, id = nodeId) =>
      sdk.writeWithNode(
        sdk.makeReportingNode(id, contract.transport, jest.fn()),
        contract.transport,
        params
      );

    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

    describe("merging writes", () => {
      it("should merge writes waiting behind a running one into one send", async () => {
        const running = deferred();
        const adapter = connectedAdapter(
          jest
            .fn()
            .mockReturnValueOnce(running.promise)
            .mockResolvedValue(undefined)
        );

        const first = write(flow.runningWrite);
        await flush();
        const waiting = flow.waitingWrites.map((params) => write(params));
        running.resolve();
        await Promise.all([first, ...waiting]);

        expect(adapter.sendData).toHaveBeenCalledTimes(2);
        expect(adapter.sendData.mock.calls[0][1]).toEqual(flow.runningWrite);
        expect(adapter.sendData.mock.calls[1][1]).toEqual(
          flow.mergedWaitingWrites
        );
      });

      it("should join array values when merging", async () => {
        const running = deferred();
        const adapter = connectedAdapter(
          jest
            .fn()
            .mockReturnValueOnce(running.promise)
            .mockResolvedValue(undefined)
        );

        const first = write(flow.runningWrite);
        await flush();
        const waiting = flow.waitingArrayWrites.map((params) => write(params));
        running.resolve();
        await Promise.all([first, ...waiting]);

        expect(adapter.sendData.mock.calls[1][1]).toEqual(
          flow.mergedWaitingArrayWrites
        );
      });

      it("should not merge across a read queued between two writes", async () => {
        const running = deferred();
        const adapter = connectedAdapter(
          jest
            .fn()
            .mockReturnValueOnce(running.promise)
            .mockResolvedValue(undefined)
        );

        const first = write(flow.runningWrite);
        await flush();
        const before = write(flow.waitingWrites[0]);
        const read = sdk
          .readOverBle(nodeId, contract.transport)
          .catch(() => undefined);
        const after = write(flow.waitingWrites[1]);
        running.resolve();
        await Promise.all([first, before, read, after]);

        expect(adapter.sendData).toHaveBeenCalledTimes(3);
        expect(adapter.sendData.mock.calls[1][1]).toEqual(
          flow.waitingWrites[0]
        );
        expect(adapter.sendData.mock.calls[2][1]).toEqual(
          flow.waitingWrites[1]
        );
      });

      it("should report a node busy only while a request runs or waits", async () => {
        const running = deferred();
        connectedAdapter(jest.fn().mockReturnValueOnce(running.promise));

        expect(sdk.isNodeBusy(nodeId)).toBe(false);
        const first = write(flow.runningWrite);
        await flush();
        expect(sdk.isNodeBusy(nodeId)).toBe(true);
        expect(sdk.isNodeBusy(flow.secondNodeId)).toBe(false);
        running.resolve();
        await first;

        expect(sdk.isNodeBusy(nodeId)).toBe(false);
      });

      it("should record when the last write to a node completed", async () => {
        connectedAdapter(jest.fn().mockResolvedValue(undefined));
        const before = Date.now();

        expect(sdk.lastWriteAt(flow.secondNodeId)).toBe(0);
        await write(flow.runningWrite);

        expect(sdk.lastWriteAt(nodeId)).toBeGreaterThanOrEqual(before);
      });
    });

    describe("cloud report", () => {
      beforeEach(() => {
        jest.useFakeTimers();
      });

      afterEach(() => {
        jest.useRealTimers();
      });

      function reportingWrite(
        report: jest.Mock,
        params: Record<string, unknown>,
        id = nodeId
      ) {
        return sdk.writeWithNode(
          sdk.makeReportingNode(id, contract.transport, report),
          contract.transport,
          params
        );
      }

      it("should use the contract's report delay", () => {
        expect(sdk.cloudReportDelayMs).toBe(flow.cloudReportDelayMs);
      });

      it("should report once, after the delay, for writes made in a row", async () => {
        connectedAdapter(jest.fn().mockResolvedValue(undefined));
        const report = jest.fn().mockResolvedValue(undefined);

        for (const params of [flow.runningWrite, ...flow.waitingWrites]) {
          await reportingWrite(report, params);
        }
        await jest.advanceTimersByTimeAsync(flow.cloudReportDelayMs - 1);
        expect(report).not.toHaveBeenCalled();

        await jest.advanceTimersByTimeAsync(1);
        expect(report).toHaveBeenCalledTimes(1);
        expect(report.mock.calls[0][0]).toBe("params");
      });

      it("should report each node on its own", async () => {
        connectedAdapter(jest.fn().mockResolvedValue(undefined));
        const first = jest.fn().mockResolvedValue(undefined);
        const second = jest.fn().mockResolvedValue(undefined);

        await reportingWrite(first, flow.runningWrite);
        await reportingWrite(second, flow.runningWrite, flow.secondNodeId);
        await jest.advanceTimersByTimeAsync(flow.cloudReportDelayMs);

        expect(first).toHaveBeenCalledTimes(1);
        expect(second).toHaveBeenCalledTimes(1);
      });

      it("should not report a write that failed", async () => {
        connectedAdapter(jest.fn().mockRejectedValue(new Error("SEND_FAILED")));
        const report = jest.fn().mockResolvedValue(undefined);

        await expect(
          reportingWrite(report, flow.runningWrite)
        ).rejects.toThrow();
        await jest.advanceTimersByTimeAsync(flow.cloudReportDelayMs);

        expect(report).not.toHaveBeenCalled();
      });

      it("should keep a failed report and send it again on retry", async () => {
        connectedAdapter(jest.fn().mockResolvedValue(undefined));
        const report = jest
          .fn()
          .mockRejectedValueOnce(new Error("offline"))
          .mockResolvedValue(undefined);

        await reportingWrite(report, flow.runningWrite);
        await jest.advanceTimersByTimeAsync(flow.cloudReportDelayMs);
        expect(report).toHaveBeenCalledTimes(1);

        sdk.retryPendingReports();
        await jest.advanceTimersByTimeAsync(flow.cloudReportDelayMs);
        expect(report).toHaveBeenCalledTimes(2);

        sdk.retryPendingReports();
        await jest.advanceTimersByTimeAsync(flow.cloudReportDelayMs);
        expect(report).toHaveBeenCalledTimes(2);
      });

      it("should send a failed report again once another node's report succeeds", async () => {
        connectedAdapter(jest.fn().mockResolvedValue(undefined));
        const failedFirst = jest
          .fn()
          .mockRejectedValueOnce(new Error("offline"))
          .mockResolvedValue(undefined);
        const other = jest.fn().mockResolvedValue(undefined);

        await reportingWrite(failedFirst, flow.runningWrite);
        await jest.advanceTimersByTimeAsync(flow.cloudReportDelayMs);
        await reportingWrite(other, flow.runningWrite, flow.secondNodeId);
        await jest.advanceTimersByTimeAsync(flow.cloudReportDelayMs * 2);

        expect(other).toHaveBeenCalledTimes(1);
        expect(failedFirst).toHaveBeenCalledTimes(2);
      });

      it("should drop waiting and failed reports on logout", async () => {
        connectedAdapter(jest.fn().mockResolvedValue(undefined));
        const failed = jest.fn().mockRejectedValue(new Error("offline"));
        const waiting = jest.fn().mockResolvedValue(undefined);

        await reportingWrite(failed, flow.runningWrite);
        await jest.advanceTimersByTimeAsync(flow.cloudReportDelayMs);
        await reportingWrite(waiting, flow.runningWrite, flow.secondNodeId);
        sdk.clearOnLogout();
        sdk.retryPendingReports();
        await jest.advanceTimersByTimeAsync(flow.cloudReportDelayMs * 2);

        expect(failed).toHaveBeenCalledTimes(1);
        expect(waiting).not.toHaveBeenCalled();
      });

      it("should not report a write that finishes after logout", async () => {
        const running = deferred();
        connectedAdapter(jest.fn().mockReturnValueOnce(running.promise));
        const report = jest.fn().mockResolvedValue(undefined);

        const writing = reportingWrite(report, flow.runningWrite);
        await jest.advanceTimersByTimeAsync(0);
        sdk.clearOnLogout();
        running.resolve();
        await writing;
        await jest.advanceTimersByTimeAsync(flow.cloudReportDelayMs);

        expect(report).not.toHaveBeenCalled();
      });
    });
  });
});
