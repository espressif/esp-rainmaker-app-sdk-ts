/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  CmdGetData,
  RMakerLocalCtrlDataType,
  RMakerLocalCtrlMsgType,
  RMakerLocalCtrlPayload,
  RMakerLocalCtrlStatus,
} from "../../proto/esp_rmaker_prov_local_ctrl";
import { RMakerCapabilities } from "../../utils/constants";
import { ChallengeResponseHelper } from "./ChallengeResponseHelper";

export {
  RMakerLocalCtrlDataType,
  RMakerLocalCtrlStatus,
} from "../../proto/esp_rmaker_prov_local_ctrl";

export interface BleControlChunkResult {
  status: RMakerLocalCtrlStatus;
  offset: number;
  payload: Uint8Array;
  totalLen: number;
}

/**
 * Encodes and decodes BLE control protobuf using the generated
 * `esp_rmaker_prov_local_ctrl` types. Callers own `sendData`.
 */
export class BleControlHelper {
  /**
   * Checks if the ESP device supports control over BLE. The device must list
   * both `local_ctrl` and `ch_resp` in its `rmaker_extra.cap` array.
   *
   * @param versionInfo - The version info object from the ESP device
   * @returns true if BLE control is supported, false otherwise
   */
  static checkBleControlCapability(
    versionInfo: { [key: string]: any } | null | undefined
  ): boolean {
    if (
      !ChallengeResponseHelper.checkChallengeResponseCapability(
        versionInfo ?? {}
      )
    ) {
      return false;
    }
    return versionInfo!.rmaker_extra.cap.includes(
      RMakerCapabilities.BLE_CONTROL
    );
  }

  static encodeGetDataRequest(
    dataType: RMakerLocalCtrlDataType,
    offset: number,
    timestamp?: number
  ): Uint8Array {
    const cmdGetData = new CmdGetData({
      DataType: dataType,
      Offset: offset,
      ...(timestamp !== undefined
        ? { Timestamp: timestamp, HasTimestamp: true }
        : {}),
    });
    const payload = new RMakerLocalCtrlPayload({
      msg: RMakerLocalCtrlMsgType.TypeCmdGetData,
      cmdGetData,
    });
    return payload.serializeBinary();
  }

  static parseGetDataResponse(bytes: Uint8Array): BleControlChunkResult {
    const payload = RMakerLocalCtrlPayload.deserialize(bytes);
    if (
      payload.msg !== RMakerLocalCtrlMsgType.TypeRespGetData ||
      !payload.has_respGetData
    ) {
      throw new Error("Unexpected BLE control response type");
    }
    const resp = payload.respGetData;
    const buf = resp.has_Buf ? resp.Buf : undefined;
    return {
      status: resp.Status,
      offset: buf?.Offset ?? 0,
      payload: buf?.Payload ?? new Uint8Array(0),
      totalLen: buf?.TotalLen ?? 0,
    };
  }
}
