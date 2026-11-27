/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import "../../src/methods/ESPRMDevice";
import "../../src/methods/ESPRMDeviceParam";
import { ESPRMBase } from "../../src/ESPRMBase";
import { ESPRMNode } from "../../src/ESPRMNode";
import { ESPBleControlAdapterInterface } from "../../src/services/ESPTransport/ESPBleControlAdapterInterface";
import { ESPTransportManager } from "../../src/services/ESPTransport/ESPTransportManager";
import {
  ESPTransportConfig,
  ESPTransportInterface,
  ESPTransportMode,
} from "../../src/types/transport";
import { StatusMessage } from "../../src/utils/constants";

const NODE_ID = "node-1";
const DEVICE_NAME = "Light";
const BLE_NAME = "PROV_1A2B3C";
const POP = "abcd1234";

const bleConfig: ESPTransportConfig = {
  type: ESPTransportMode.ble,
  metadata: { name: BLE_NAME, pop: POP },
};

type FakeBleAdapter = {
  [K in keyof Required<ESPBleControlAdapterInterface>]: jest.Mock;
};

const createBleAdapter = (connected: boolean): FakeBleAdapter => ({
  isConnected: jest.fn().mockResolvedValue(connected),
  connect: jest.fn().mockResolvedValue({ status: StatusMessage.SUCCESS }),
  sendData: jest.fn().mockResolvedValue(undefined),
  getData: jest.fn().mockResolvedValue("{}"),
  disconnect: jest.fn(),
});

const useBleAdapter = (adapter?: FakeBleAdapter): void => {
  ESPRMBase.ESPBleControlAdapter =
    adapter as unknown as ESPBleControlAdapterInterface;
};

describe("[Unit Test]: ESPTransportManager - built-in BLE transport", () => {
  afterEach(() => {
    useBleAdapter(undefined);
  });

  test("should build the BLE transport for a ble config and send a write through the adapter", async () => {
    const adapter = createBleAdapter(false);
    useBleAdapter(adapter);
    const params = { [DEVICE_NAME]: { Power: true } };

    const manager = new ESPTransportManager(bleConfig);
    const response = await manager.setParam({
      node_id: NODE_ID,
      payload: params,
    });

    expect(adapter.isConnected).toHaveBeenCalledWith(NODE_ID);
    expect(adapter.connect).toHaveBeenCalledTimes(1);
    expect(adapter.connect).toHaveBeenCalledWith(NODE_ID, BLE_NAME, POP);
    expect(adapter.connect.mock.calls[0]).toHaveLength(3);
    expect(adapter.sendData).toHaveBeenCalledWith(NODE_ID, params);
    expect(response.status).toBe(StatusMessage.SUCCESS);
  });

  test("should not connect again when the adapter reports an open session", async () => {
    const adapter = createBleAdapter(true);
    useBleAdapter(adapter);

    await new ESPTransportManager(bleConfig).setParam({
      node_id: NODE_ID,
      payload: {},
    });

    expect(adapter.connect).not.toHaveBeenCalled();
    expect(adapter.sendData).toHaveBeenCalledTimes(1);
  });

  test("should report a missing BLE adapter when the transport is used", async () => {
    const manager = new ESPTransportManager(bleConfig);

    await expect(
      manager.setParam({ node_id: NODE_ID, payload: {} })
    ).rejects.toThrow("not configured");
  });

  test("should still reject a transport type it does not know", () => {
    const unknownConfig = { type: "zigbee", metadata: {} } as unknown;

    expect(
      () => new ESPTransportManager(unknownConfig as ESPTransportConfig)
    ).toThrow("Unsupported transport type");
  });
});

describe("[Unit Test]: DelegatedTransportHandler - built-in BLE transport", () => {
  const createNode = (
    transportOrder: ESPTransportMode[],
    customTransportManagers: Record<string, ESPTransportInterface>
  ): ESPRMNode =>
    new ESPRMNode({
      id: NODE_ID,
      transportOrder,
      availableTransports: {
        [ESPTransportMode.ble]: bleConfig,
        [ESPTransportMode.cloud]: {
          type: ESPTransportMode.cloud,
          metadata: {},
        },
      },
      customTransportManagers,
      nodeConfig: {
        configVersion: "2025-01-20",
        info: {
          name: "Node",
          type: "lightbulb",
          model: "model",
          firmwareVersion: "1.0",
        },
        devices: [
          {
            name: DEVICE_NAME,
            displayName: DEVICE_NAME,
            type: "esp.device.lightbulb",
            params: [
              {
                name: "Power",
                type: "esp.param.power",
                dataType: "bool",
                properties: ["read", "write"],
                deviceName: DEVICE_NAME,
              },
            ],
          },
        ],
        services: [],
      },
    });

  const createCloudTransport = () => ({
    setParam: jest.fn().mockResolvedValue({ status: StatusMessage.SUCCESS }),
    getParams: jest.fn().mockResolvedValue({ [DEVICE_NAME]: { Power: true } }),
  });

  afterEach(() => {
    useBleAdapter(undefined);
  });

  test("should send a write over BLE for a node that only has the ble transport", async () => {
    const adapter = createBleAdapter(false);
    useBleAdapter(adapter);
    const node = createNode([ESPTransportMode.ble], {});

    await node.nodeConfig!.devices[0].params![0].setValue(true);

    expect(adapter.connect).toHaveBeenCalledTimes(1);
    expect(adapter.sendData).toHaveBeenCalledWith(NODE_ID, {
      [DEVICE_NAME]: { Power: true },
    });
  });

  test("should report the write as sent once the adapter has taken it", async () => {
    const adapter = createBleAdapter(true);
    useBleAdapter(adapter);
    const cloudTransport = createCloudTransport();
    const node = createNode([ESPTransportMode.ble, ESPTransportMode.cloud], {
      [ESPTransportMode.cloud]: cloudTransport,
    });

    const response =
      await node.nodeConfig!.devices[0].params![0].setValue(true);

    expect(response.status).toBe(StatusMessage.SUCCESS);
    expect(adapter.sendData).toHaveBeenCalledTimes(1);
    expect(cloudTransport.setParam).not.toHaveBeenCalled();
  });

  test("should surface the adapter's error and keep the ble transport when BLE is the last mode", async () => {
    const adapter = createBleAdapter(true);
    adapter.sendData.mockRejectedValue(new Error("SEND_FAILED"));
    useBleAdapter(adapter);
    const node = createNode([ESPTransportMode.ble], {});

    await expect(
      node.nodeConfig!.devices[0].params![0].setValue(true)
    ).rejects.toThrow("SEND_FAILED");
    expect(node.availableTransports[ESPTransportMode.ble]).toBeDefined();
  });

  test("should use the next mode when no BLE adapter is configured", async () => {
    const cloudTransport = createCloudTransport();
    const node = createNode([ESPTransportMode.ble, ESPTransportMode.cloud], {
      [ESPTransportMode.cloud]: cloudTransport,
    });

    await node.nodeConfig!.devices[0].getParams();

    expect(cloudTransport.getParams).toHaveBeenCalledTimes(1);
  });

  test("should fall through to the next mode when every BLE connect attempt fails", async () => {
    const adapter = createBleAdapter(false);
    adapter.connect.mockRejectedValue(new Error("CONNECT_TIMEOUT"));
    useBleAdapter(adapter);
    const cloudTransport = createCloudTransport();
    const node = createNode([ESPTransportMode.ble, ESPTransportMode.cloud], {
      [ESPTransportMode.cloud]: cloudTransport,
    });

    await node.nodeConfig!.devices[0].getParams();

    expect(adapter.connect).toHaveBeenCalledTimes(3);
    expect(cloudTransport.getParams).toHaveBeenCalledTimes(1);
  });
});
