/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMService } from "../../ESPRMService";
import { ESPRMServiceParam } from "../../ESPRMServiceParam";
import { delegatedTransportHandler } from "../../services/ESPRMHelpers/DelegatedTransportHandler";
import { APICallValidationErrorCodes } from "../../utils/constants";
import { ESPAPICallValidationError } from "../../utils/error/Error";

/**
 * Augments the ESPRMService class with the `getParams` method.
 */
declare module "../../ESPRMService" {
  interface ESPRMService {
    /**
     * Fetches live values for this service through the same transport handler
     * as {@link ESPRMServiceParam.setValue}.
     *
     * @returns Updated copies of this service's parameters.
     */
    getParams(): Promise<ESPRMServiceParam[]>;
  }
}

/**
 * Reads the node params document and keeps this service's slice.
 *
 * @returns Updated copies of this service's parameters.
 */
ESPRMService.prototype.getParams = async function (): Promise<
  ESPRMServiceParam[]
> {
  const node = this.nodeRef.deref();
  if (!node) {
    throw new ESPAPICallValidationError(
      APICallValidationErrorCodes.DEVICE_LIST_REFRESH_REQUIRED
    );
  }

  const response = await (delegatedTransportHandler<Record<string, any>>).call(
    node,
    (manager) => manager.getParams({ node_id: node.id }, node)
  );

  const serviceValues = response?.[this.name] ?? {};

  return (this.params ?? []).map((param) => {
    const next = { ...param };
    if (
      serviceValues &&
      typeof serviceValues === "object" &&
      Object.prototype.hasOwnProperty.call(serviceValues, param.name)
    ) {
      next.value = serviceValues[param.name];
    }
    return new ESPRMServiceParam(next, node);
  });
};
