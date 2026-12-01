/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { BleControlHelper } from "../../src/services/ESPRMHelpers/BleControlHelper";

const versionInfoWith = (cap: unknown) => ({ rmaker_extra: { cap } });

describe("[Unit Test]: BleControlHelper - capability", () => {
  test("should support BLE control when the device lists local_ctrl and ch_resp", () => {
    const versionInfo = versionInfoWith(["wifi_scan", "ch_resp", "local_ctrl"]);

    expect(BleControlHelper.checkBleControlCapability(versionInfo)).toBe(true);
  });

  test("should not support BLE control when local_ctrl is absent", () => {
    const versionInfo = versionInfoWith(["wifi_scan", "ch_resp"]);

    expect(BleControlHelper.checkBleControlCapability(versionInfo)).toBe(false);
  });

  test("should not support BLE control when ch_resp is absent", () => {
    const versionInfo = versionInfoWith(["local_ctrl"]);

    expect(BleControlHelper.checkBleControlCapability(versionInfo)).toBe(false);
  });

  test.each([
    ["no version info", undefined],
    ["null version info", null],
    ["empty version info", {}],
    ["rmaker_extra that is not an object", { rmaker_extra: "x" }],
    ["cap that is not an array", versionInfoWith("local_ctrl,ch_resp")],
  ])("should not support BLE control with %s", (_name, versionInfo) => {
    expect(
      BleControlHelper.checkBleControlCapability(
        versionInfo as Record<string, unknown> | null | undefined
      )
    ).toBe(false);
  });
});
