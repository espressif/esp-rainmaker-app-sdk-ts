/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import "../../src/methods/ESPRMService";
import { ESPRMNode } from "../../src/ESPRMNode";
import { ESPRMService } from "../../src/ESPRMService";
import {
  ESPTransportConfig,
  ESPTransportInterface,
  ESPTransportMode,
} from "../../src/types/transport";
import { APICallValidationErrorCodes } from "../../src/utils/constants";

const SERVICE_NAME = "Schedule";

const schedules = [{ id: "s1", name: "Morning" }];

const createNode = (
  getParams: ESPTransportInterface["getParams"]
): ESPRMNode => {
  const transport: ESPTransportInterface = {
    setParam: jest.fn(),
    getParams,
  };
  const config: ESPTransportConfig = {
    type: ESPTransportMode.cloud,
    metadata: {},
  };
  return new ESPRMNode({
    id: "node-1",
    transportOrder: [ESPTransportMode.cloud],
    availableTransports: { [ESPTransportMode.cloud]: config },
    customTransportManagers: { [ESPTransportMode.cloud]: transport },
    nodeConfig: {
      configVersion: "2025-01-20",
      info: {
        name: "Node",
        type: "lightbulb",
        model: "model",
        firmwareVersion: "1.0",
      },
      devices: [],
      services: [
        {
          name: SERVICE_NAME,
          type: "esp.service.schedule",
          params: [
            {
              name: "Schedules",
              type: "esp.param.schedules",
              dataType: "array",
              properties: ["read", "write"],
              serviceName: SERVICE_NAME,
              value: [],
            },
          ],
        },
      ],
    },
  });
};

describe("ESPRMService.getParams", () => {
  it("reads the service slice through the transport handler", async () => {
    const getParams = jest.fn().mockResolvedValue({
      [SERVICE_NAME]: { Schedules: schedules },
      Light: { Power: true },
    });
    const node = createNode(getParams);
    const service = node.nodeConfig!.services![0];

    const params = await service.getParams();

    expect(getParams).toHaveBeenCalledWith({ node_id: "node-1" }, node);
    expect(params).toHaveLength(1);
    expect(params[0].name).toBe("Schedules");
    expect(params[0].value).toEqual(schedules);
    expect(params[0]).not.toBe(service.params[0]);
  });

  it("throws when the node reference is gone", async () => {
    const service = new ESPRMService(
      {
        name: SERVICE_NAME,
        type: "esp.service.schedule",
        params: [],
      },
      createNode(jest.fn())
    );
    service.nodeRef = { deref: () => undefined } as unknown as WeakRef<
      ESPRMNode
    >;

    await expect(service.getParams()).rejects.toMatchObject({
      code: APICallValidationErrorCodes.DEVICE_LIST_REFRESH_REQUIRED,
    });
  });
});
