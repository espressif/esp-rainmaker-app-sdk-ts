/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../src/ESPRMBase";
import {
  setBleDiscoveryNodes,
  setBleTransportChangeListener,
  startBleDiscovery,
  stopBleDiscovery,
  type BleTransportChange,
} from "../../src/services/ESPTransport/BleDiscovery";
import type {
  BleDiscoveryEvent,
  BleDiscoverySettings,
  ESPBleDiscoveryAdapterInterface,
} from "../../src/services/ESPTransport/ESPBleDiscoveryAdapterInterface";

describe("[Unit Test]: BleDiscovery", () => {
  let onEvent: ((event: BleDiscoveryEvent) => void) | undefined;
  let startMonitor: jest.Mock;
  let stopMonitor: jest.Mock;
  const recorded: BleTransportChange[] = [];

  beforeEach(() => {
    recorded.length = 0;
    onEvent = undefined;
    startMonitor = jest.fn(
      (
        _settings: BleDiscoverySettings,
        handler: (e: BleDiscoveryEvent) => void
      ) => {
        onEvent = handler;
      }
    );
    stopMonitor = jest.fn();
    const adapter: ESPBleDiscoveryAdapterInterface = {
      startMonitor,
      stopMonitor,
    };
    ESPRMBase.ESPBleDiscoveryAdapter = adapter;
    setBleTransportChangeListener((change) => {
      recorded.push(change);
    });
    setBleDiscoveryNodes([]);
    stopBleDiscovery();
    recorded.length = 0;
    startMonitor.mockClear();
    stopMonitor.mockClear();
  });

  afterEach(() => {
    stopBleDiscovery();
    setBleTransportChangeListener(null);
  });

  it("starts the adapter with resolved settings and matches Found to a node", () => {
    setBleDiscoveryNodes([{ nodeId: "n1", name: "PROV_A", pop: "secret" }]);
    startBleDiscovery({ namePrefix: "PROV_", radarIntervalMs: 5000 });

    expect(startMonitor).toHaveBeenCalledWith(
      { namePrefix: "PROV_", radarIntervalMs: 5000 },
      expect.any(Function)
    );

    onEvent?.({ type: "found", name: "PROV_A" });
    expect(recorded).toEqual([
      {
        nodeId: "n1",
        action: "add",
        transport: {
          type: "ble",
          metadata: { name: "PROV_A", pop: "secret" },
        },
      },
    ]);
  });

  it("ignores an unknown Found name", () => {
    setBleDiscoveryNodes([{ nodeId: "n1", name: "PROV_A" }]);
    startBleDiscovery({ namePrefix: "PROV_" });
    onEvent?.({ type: "found", name: "PROV_OTHER" });
    expect(recorded).toEqual([]);
  });

  it("removes the transport on Lost and on stop", () => {
    setBleDiscoveryNodes([{ nodeId: "n1", name: "PROV_A" }]);
    startBleDiscovery({ namePrefix: "PROV_" });
    onEvent?.({ type: "found", name: "PROV_A" });
    recorded.length = 0;

    onEvent?.({ type: "lost", name: "PROV_A" });
    expect(recorded).toEqual([{ nodeId: "n1", action: "remove" }]);

    onEvent?.({ type: "found", name: "PROV_A" });
    recorded.length = 0;
    stopBleDiscovery();
    expect(stopMonitor).toHaveBeenCalled();
    expect(recorded).toEqual([{ nodeId: "n1", action: "remove" }]);
  });

  it("applies a later catalog entry to a name already found", () => {
    startBleDiscovery({ namePrefix: "PROV_" });
    onEvent?.({ type: "found", name: "PROV_A" });
    expect(recorded).toEqual([]);

    setBleDiscoveryNodes([{ nodeId: "n1", name: "PROV_A", pop: "p" }]);
    expect(recorded).toEqual([
      {
        nodeId: "n1",
        action: "add",
        transport: { type: "ble", metadata: { name: "PROV_A", pop: "p" } },
      },
    ]);
  });

  it("throws when no adapter is registered", () => {
    (ESPRMBase as { ESPBleDiscoveryAdapter?: unknown }).ESPBleDiscoveryAdapter =
      undefined;
    expect(() => startBleDiscovery()).toThrow(/not configured/);
  });
});
