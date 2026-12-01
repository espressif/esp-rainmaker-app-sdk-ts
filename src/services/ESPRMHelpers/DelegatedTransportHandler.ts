/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMNode } from "../../ESPRMNode";
import { ESPTransportManager } from "../../services/ESPTransport/ESPTransportManager";
import {
  ESPTransportConfig,
  ESPTransportInterface,
  ESPTransportMode,
} from "../../types/transport";
import {
  APICallValidationErrorCodes,
  ESPServiceParamType,
  ESPServiceType,
} from "../../utils/constants";
import { ESPAPICallValidationError } from "../../utils/error/Error";

interface LocalControlCredentials {
  securityType: number;
  pop?: string;
  username?: string;
}

const readLocalControlCredentials = (
  node: ESPRMNode
): LocalControlCredentials => {
  let securityType = 0;
  let pop: string | undefined;
  let username: string | undefined;

  const localCtrlService = node.nodeConfig?.services?.find((service) => {
    return service.type === ESPServiceType.LOCAL_CONTROL;
  });

  localCtrlService?.params.forEach((param) => {
    if (param.type === ESPServiceParamType.LOCAL_CONTROL.TYPE) {
      securityType = Number(param.value) || 0;
    }
    if (param.type === ESPServiceParamType.LOCAL_CONTROL.POP) {
      pop = param.value as string;
    }
    if (param.type === ESPServiceParamType.LOCAL_CONTROL.USERNAME) {
      username = param.value as string;
    }
  });

  return { securityType, pop, username };
};

const applyLocalControlCredentials = (
  config: ESPTransportConfig,
  credentials: LocalControlCredentials
): void => {
  config.metadata.securityType = credentials.securityType || 0;
  if (credentials.securityType === 1 || credentials.securityType === 2) {
    config.metadata.pop = credentials.pop;
  }
  if (credentials.securityType === 2) {
    config.metadata.username = credentials.username;
  }
};

const localControlHandler = (
  node: ESPRMNode,
  config: ESPTransportConfig
): void => {
  if (!config.metadata.baseUrl) {
    throw new ESPAPICallValidationError(
      APICallValidationErrorCodes.MISSING_BASE_URL
    );
  }
  applyLocalControlCredentials(config, readLocalControlCredentials(node));
};

/**
 * BLE requires a non-empty `metadata.name`. Connection data (PoP etc.) comes
 * from the BLE transport metadata, never from `esp.service.local_control`.
 *
 * @returns `false` when the BLE metadata has no device name.
 */
const bleControlHandler = (config: ESPTransportConfig): boolean => {
  const name = config.metadata?.name;
  return typeof name === "string" && name.length > 0;
};

/**
 * A generic handler for delegated transport operations.
 *
 * This method provides a mechanism to perform transport operations, such as retrieving or
 * setting device parameters, using an instance of `ESPTransportManager` or custom transport.
 * The specific operation to be performed is provided as a callback function.
 *
 * @typeParam T - The type of the result returned by the transport operation.
 * @param operation - A function that performs the transport operation. It receives an
 * instance of transport (ESPTransportManager or custom transport implementing ESPTransportInterface)
 * and returns a promise resolving to the result of the operation.
 * @returns A promise that resolves to the result of the transport operation.
 * @throws Error if the node is offline or if all transport methods fail.
 */

const delegatedTransportHandler = async function <T>(
  this: ESPRMNode,
  operation: (manager: ESPTransportInterface) => Promise<T>
): Promise<T> {
  let errorInstance;
  let success = false;
  let result: T;

  if (
    this.transportOrder.length === 0 ||
    Object.keys(this.availableTransports).length === 0
  ) {
    throw new ESPAPICallValidationError(
      APICallValidationErrorCodes.NODE_UNREACHABLE
    );
  }

  for (let i = 0; i < this.transportOrder.length; i++) {
    const transportMode = this.transportOrder[i];
    let config: ESPTransportConfig =
      this.availableTransports[
        transportMode as keyof typeof this.availableTransports
      ];

    if (config) {
      switch (transportMode) {
        case ESPTransportMode.local:
          try {
            localControlHandler(this, config);
          } catch (error: any) {
            errorInstance = error;
            continue;
          }
          break;
        case ESPTransportMode.ble:
          if (!bleControlHandler(config)) {
            errorInstance = new ESPAPICallValidationError(
              APICallValidationErrorCodes.MISSING_BLE_DEVICE_NAME
            );
            continue;
          }
          break;
      }

      if (this.customTransportManagers?.[transportMode]) {
        try {
          const transportManager = this.customTransportManagers[transportMode];
          result = await operation(transportManager);
          success = true;
          break;
        } catch (error: any) {
          errorInstance = error;
        }
      } else {
        try {
          const transportManager = new ESPTransportManager(config);
          result = await operation(transportManager);
          success = true;
          break;
        } catch (error: any) {
          errorInstance = error;
        }
      }
    } else {
      continue;
    }
  }

  if (!success) {
    throw errorInstance;
  }

  return result!;
};

export { delegatedTransportHandler };
