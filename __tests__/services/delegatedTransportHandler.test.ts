/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import "../../src/methods/ESPRMDevice";
import { ESPRMNode } from "../../src/ESPRMNode";
import {
  ESPTransportConfig,
  ESPTransportInterface,
  ESPTransportMode,
} from "../../src/types/transport";
import {
  APICallValidationErrorCodes,
  ESPServiceParamType,
  ESPServiceType,
} from "../../src/utils/constants";

type FakeTransport = ESPTransportInterface & {
  setParam: jest.Mock;
  getParams: jest.Mock;
};

const DEVICE_NAME = "Light";

const createTransport = (): FakeTransport => ({
  setParam: jest.fn().mockResolvedValue({ status: "success" }),
  getParams: jest.fn().mockResolvedValue({ [DEVICE_NAME]: { Power: true } }),
});

const createNode = (
  securityType: number,
  transportOrder: ESPTransportMode[],
  availableTransports: Record<string, ESPTransportConfig>,
  customTransportManagers: Record<string, ESPTransportInterface>
): ESPRMNode =>
  new ESPRMNode({
    id: "node-1",
    transportOrder,
    availableTransports,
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
      services: [
        {
          name: "Local Control",
          type: ESPServiceType.LOCAL_CONTROL,
          params: [
            {
              name: "Type",
              type: ESPServiceParamType.LOCAL_CONTROL.TYPE,
              dataType: "int",
              properties: ["read"],
              value: securityType,
              serviceName: "Local Control",
            },
            {
              name: "POP",
              type: ESPServiceParamType.LOCAL_CONTROL.POP,
              dataType: "string",
              properties: ["read"],
              value: "H",
              serviceName: "Local Control",
            },
            {
              name: "Username",
              type: ESPServiceParamType.LOCAL_CONTROL.USERNAME,
              dataType: "string",
              properties: ["read"],
              value: "U",
              serviceName: "Local Control",
            },
          ],
        },
      ],
    },
  });

describe("[Unit Test]: DelegatedTransportHandler - BLE metadata", () => {
  test.each([1, 2])(
    "should keep the BLE metadata and ignore local control credentials (security type %i)",
    async (securityType) => {
      const bleTransport = createTransport();
      const node = createNode(
        securityType,
        [ESPTransportMode.ble],
        {
          [ESPTransportMode.ble]: {
            type: ESPTransportMode.ble,
            metadata: { name: "N", pop: "B" },
          },
        },
        { [ESPTransportMode.ble]: bleTransport }
      );

      await node.nodeConfig!.devices[0].getParams();

      expect(bleTransport.getParams).toHaveBeenCalledTimes(1);
      const metadata = node.availableTransports[ESPTransportMode.ble].metadata;
      expect(metadata).toEqual({ name: "N", pop: "B" });
    }
  );

  test("should treat metadata with only bleName as missing the BLE name", async () => {
    const bleTransport = createTransport();
    const cloudTransport = createTransport();
    const node = createNode(
      1,
      [ESPTransportMode.ble, ESPTransportMode.cloud],
      {
        [ESPTransportMode.ble]: {
          type: ESPTransportMode.ble,
          metadata: { bleName: "LEGACY", pop: "B" },
        },
        [ESPTransportMode.cloud]: {
          type: ESPTransportMode.cloud,
          metadata: {},
        },
      },
      {
        [ESPTransportMode.ble]: bleTransport,
        [ESPTransportMode.cloud]: cloudTransport,
      }
    );

    await node.nodeConfig!.devices[0].getParams();

    expect(bleTransport.getParams).not.toHaveBeenCalled();
    expect(cloudTransport.getParams).toHaveBeenCalledTimes(1);
    expect(node.availableTransports[ESPTransportMode.ble].metadata).toEqual({
      bleName: "LEGACY",
      pop: "B",
    });
  });

  test("should skip the BLE mode and use the next mode when the BLE name is missing", async () => {
    const bleTransport = createTransport();
    const cloudTransport = createTransport();
    const node = createNode(
      1,
      [ESPTransportMode.ble, ESPTransportMode.cloud],
      {
        [ESPTransportMode.ble]: {
          type: ESPTransportMode.ble,
          metadata: { pop: "B" },
        },
        [ESPTransportMode.cloud]: {
          type: ESPTransportMode.cloud,
          metadata: {},
        },
      },
      {
        [ESPTransportMode.ble]: bleTransport,
        [ESPTransportMode.cloud]: cloudTransport,
      }
    );

    await node.nodeConfig!.devices[0].getParams();

    expect(bleTransport.getParams).not.toHaveBeenCalled();
    expect(cloudTransport.getParams).toHaveBeenCalledTimes(1);
  });

  test("should throw the missing BLE name error when BLE is the only mode", async () => {
    const bleTransport = createTransport();
    const node = createNode(
      1,
      [ESPTransportMode.ble],
      {
        [ESPTransportMode.ble]: {
          type: ESPTransportMode.ble,
          metadata: { pop: "B" },
        },
      },
      { [ESPTransportMode.ble]: bleTransport }
    );

    await expect(node.nodeConfig!.devices[0].getParams()).rejects.toMatchObject(
      { code: APICallValidationErrorCodes.MISSING_BLE_DEVICE_NAME }
    );
    expect(bleTransport.getParams).not.toHaveBeenCalled();
  });

  test("should still apply the local control credentials on the local mode", async () => {
    const localTransport = createTransport();
    const node = createNode(
      2,
      [ESPTransportMode.local],
      {
        [ESPTransportMode.local]: {
          type: ESPTransportMode.local,
          metadata: { baseUrl: "http://device.local" },
        },
      },
      { [ESPTransportMode.local]: localTransport }
    );

    await node.nodeConfig!.devices[0].getParams();

    expect(localTransport.getParams).toHaveBeenCalledTimes(1);
    const metadata = node.availableTransports[ESPTransportMode.local].metadata;
    expect(metadata.securityType).toBe(2);
    expect(metadata.pop).toBe("H");
    expect(metadata.username).toBe("U");
  });

  test("should skip the local mode and use the next mode when the base URL is missing", async () => {
    const localTransport = createTransport();
    const cloudTransport = createTransport();
    const node = createNode(
      1,
      [ESPTransportMode.local, ESPTransportMode.cloud],
      {
        [ESPTransportMode.local]: {
          type: ESPTransportMode.local,
          metadata: {},
        },
        [ESPTransportMode.cloud]: {
          type: ESPTransportMode.cloud,
          metadata: {},
        },
      },
      {
        [ESPTransportMode.local]: localTransport,
        [ESPTransportMode.cloud]: cloudTransport,
      }
    );

    await node.nodeConfig!.devices[0].getParams();

    expect(localTransport.getParams).not.toHaveBeenCalled();
    expect(cloudTransport.getParams).toHaveBeenCalledTimes(1);
  });

  test("should throw the missing base URL error when local is the only mode", async () => {
    const localTransport = createTransport();
    const node = createNode(
      1,
      [ESPTransportMode.local],
      {
        [ESPTransportMode.local]: {
          type: ESPTransportMode.local,
          metadata: {},
        },
      },
      { [ESPTransportMode.local]: localTransport }
    );

    await expect(node.nodeConfig!.devices[0].getParams()).rejects.toMatchObject(
      { code: APICallValidationErrorCodes.MISSING_BASE_URL }
    );
    expect(localTransport.getParams).not.toHaveBeenCalled();
  });
});
