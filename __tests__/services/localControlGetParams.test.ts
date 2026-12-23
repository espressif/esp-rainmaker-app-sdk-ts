/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import "../../src/methods/ESPRMDevice";
import { ESPRMBase } from "../../src/ESPRMBase";
import { ESPRMNode } from "../../src/ESPRMNode";
import { Status } from "../../src/proto/constants";
import {
  LocalCtrlMessage,
  LocalCtrlMsgType,
  PropertyInfo,
  RespGetPropertyCount,
  RespGetPropertyValues,
} from "../../src/proto/esp_local_ctrl";
import {
  base64ToUint8Array,
  uint8ArrayToBase64,
} from "../../src/services/ESPRMHelpers/TransformEncoding";
import { ESPLocalControlTransport } from "../../src/services/ESPTransport/ESPLocalControlTransport";
import {
  ESPTransportConfig,
  ESPTransportMode,
} from "../../src/types/transport";

const NODE_ID = "node-1";
const DEVICE_NAME = "Light";

const config = { node_id: NODE_ID };
const params = { [DEVICE_NAME]: { Power: true, Brightness: 42 } };

const localConfig: ESPTransportConfig = {
  type: ESPTransportMode.local,
  metadata: { baseUrl: "http://192.168.1.20:8080" },
};

type Property = [name: string, value: unknown];

/** Answers local control requests the way a device with these properties does. */
const createSendData = (properties: Property[]) =>
  jest.fn(async (_nodeId: string, _path: string, data: string) => {
    const request = LocalCtrlMessage.deserialize(base64ToUint8Array(data));
    let response: LocalCtrlMessage;

    switch (request.msg) {
      case LocalCtrlMsgType.TypeCmdGetPropertyCount:
        response = new LocalCtrlMessage({
          msg: LocalCtrlMsgType.TypeRespGetPropertyCount,
          resp_get_prop_count: new RespGetPropertyCount({
            status: Status.Success,
            count: properties.length,
          }),
        });
        break;
      case LocalCtrlMsgType.TypeCmdGetPropertyValues:
        response = new LocalCtrlMessage({
          msg: LocalCtrlMsgType.TypeRespGetPropertyValues,
          resp_get_prop_vals: new RespGetPropertyValues({
            status: Status.Success,
            props: request.cmd_get_prop_vals.indices.map((index) => {
              const [name, value] = properties[index];
              return new PropertyInfo({
                status: Status.Success,
                name,
                value: new TextEncoder().encode(JSON.stringify(value)),
              });
            }),
          }),
        });
        break;
      default:
        throw new Error(`Unexpected request type: ${request.msg}`);
    }

    return uint8ArrayToBase64(response.serialize());
  });

const useDevice = (properties: Property[]): void => {
  ESPRMBase.ESPLocalControlAdapter = {
    isConnected: jest.fn().mockResolvedValue(true),
    connect: jest.fn(),
    sendData: createSendData(properties),
  } as unknown as typeof ESPRMBase.ESPLocalControlAdapter;
};

describe("[Unit Test]: ESPLocalControlTransport - getParams()", () => {
  const originalAdapter = ESPRMBase.ESPLocalControlAdapter;

  afterEach(() => {
    ESPRMBase.ESPLocalControlAdapter = originalAdapter;
  });

  test("should return only the params property, keyed by device name", async () => {
    useDevice([
      ["config", config],
      ["params", params],
    ]);

    const result = await new ESPLocalControlTransport(localConfig).getParams({
      node_id: NODE_ID,
    });

    expect(result).toEqual(params);
  });

  test("should reject when the device does not return the params property", async () => {
    useDevice([["config", config]]);

    await expect(
      new ESPLocalControlTransport(localConfig).getParams({ node_id: NODE_ID })
    ).rejects.toThrow('Device did not return the "params" property');
  });

  test("should give device.getParams() the values read from the device", async () => {
    useDevice([
      ["config", config],
      ["params", params],
    ]);
    const node = new ESPRMNode({
      id: NODE_ID,
      transportOrder: [ESPTransportMode.local],
      availableTransports: { [ESPTransportMode.local]: localConfig },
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

    const [power] = await node.nodeConfig!.devices[0].getParams();

    expect(power.name).toBe("Power");
    expect(power.value).toBe(true);
  });
});
