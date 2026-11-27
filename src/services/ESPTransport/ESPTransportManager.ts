/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMNode } from "../../ESPRMNode";
import { ESPAPIResponse } from "../../types/output";
import {
  ESPTransportConfig,
  ESPTransportInterface,
  ESPTransportMode,
} from "../../types/transport";
import { ESPBleControlTransport } from "./ESPBleControlTransport";
import { ESPCloudTransport } from "./ESPCloudTransport";
import { ESPLocalControlTransport } from "./ESPLocalControlTransport";

/**
 * Manages the transport layer for ESP node communication, allowing
 * configuration of local, BLE or cloud-based transport modes.
 *
 * This class abstracts the underlying transport mechanism and provides methods
 * for setting and retrieving node parameters.
 */
class ESPTransportManager {
  /** Holds the transport configuration for the manager instance. */
  private transport!: ESPTransportInterface;

  /**
   * Creates an instance of `ESPTransportManager` with a specified transport configuration.
   *
   * @param transportConfig - The configuration specifying the type of transport (local, ble, cloud or custom)
   * with any additional metadata and transportManager for custom transport.
   */

  constructor(transportConfig: ESPTransportConfig) {
    if (transportConfig) {
      switch (transportConfig.type) {
        case ESPTransportMode.cloud:
          this.transport = new ESPCloudTransport();
          break;
        case ESPTransportMode.local:
          this.transport = new ESPLocalControlTransport(transportConfig);
          break;
        case ESPTransportMode.ble:
          this.transport = new ESPBleControlTransport(transportConfig);
          break;
        default:
          throw new Error(
            `Unsupported transport type: ${transportConfig.type}. Please provide a transportManager in the config.`
          );
      }
    }
  }

  /**
   * Sets a parameter on the node using the configured transport mechanism.
   *
   * @param payload - A record containing the parameter data to set on the node.
   * @param nodeRef - Optional reference to the ESPRMNode instance for custom transport.
   * @returns A promise that resolves to the response of the set operation.
   */
  async setParam(
    payload: Record<string, any>,
    nodeRef?: ESPRMNode
  ): Promise<ESPAPIResponse> {
    return this.transport.setParam(payload, nodeRef);
  }

  /**
   * Retrieves parameters from the node using the configured transport mechanism.
   *
   * @param payload - A record containing the data required to retrieve node parameters.
   * @param nodeRef - Optional reference to the ESPRMNode instance for custom transport.
   * @returns A promise that resolves to a record of the node parameters.
   */
  async getParams(
    payload: Record<string, any>,
    nodeRef?: ESPRMNode
  ): Promise<Record<string, any>> {
    return this.transport.getParams(payload, nodeRef);
  }
}

export { ESPTransportManager };
