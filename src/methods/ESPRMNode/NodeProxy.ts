/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMNode } from "../../ESPRMNode";
import { ESPRMAPIManager } from "../../services/ESPRMAPIManager";
import { ESPAPIResponse } from "../../types/output";
import { APIEndpoints, HTTPMethods } from "../../utils/constants";

/** Cloud proxy resource under `user/nodes/{id}/proxy/{kind}`. */
type ESPNodeProxyKind = "config" | "initparams" | "params";

interface ESPNodeProxy {
  /**
   * Uploads signed node data to the cloud proxy for the given kind.
   *
   * @param kind - Proxy resource: `config`, `initparams`, or `params`.
   * @param payload - Exact `node_payload` JSON string from the device.
   * @param signature - Device signature for that payload.
   */
  report(
    kind: ESPNodeProxyKind,
    payload: string,
    signature: string
  ): Promise<ESPAPIResponse>;
}

/**
 * Augments `ESPRMNode` with a generic cloud proxy (`node.proxy.report`).
 */
declare module "../../ESPRMNode" {
  interface ESPRMNode {
    readonly proxy: ESPNodeProxy;
  }
}

const nodeProxyUrls: Record<ESPNodeProxyKind, string> = {
  config: APIEndpoints.USER_NODE_PROXY_CONFIG,
  initparams: APIEndpoints.USER_NODE_PROXY_INITPARAMS,
  params: APIEndpoints.USER_NODE_PROXY_PARAMS,
};

const reportNodeProxy = async function (
  this: ESPRMNode,
  kind: ESPNodeProxyKind,
  payload: string,
  signature: string
): Promise<ESPAPIResponse> {
  const requestConfig = {
    url: nodeProxyUrls[kind].replace("{nodeId}", this.id),
    method: HTTPMethods.POST,
    data: {
      node_payload: payload,
      signature,
    },
  };

  const response = await ESPRMAPIManager.authorizeRequest(requestConfig);
  return response as ESPAPIResponse;
};

Object.defineProperty(ESPRMNode.prototype, "proxy", {
  get(this: ESPRMNode): ESPNodeProxy {
    const node = this;
    return {
      report: (kind, payload, signature) =>
        reportNodeProxy.call(node, kind, payload, signature),
    };
  },
  enumerable: true,
  configurable: true,
});
