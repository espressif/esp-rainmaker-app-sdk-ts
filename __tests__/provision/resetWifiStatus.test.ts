/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../src";
import { createMockESPDevice, MOCK_DEVICE_NAME } from "../helpers/provision";

// Mock the ESPRMBase provision adapter. resetWifiStatus is intentionally
// absent here — it is optional on the interface, and one test covers the
// adapter-without-it case.
const mockProvisionAdapter = {
  connect: jest.fn(),
  disconnect: jest.fn(),
  getDeviceCapabilities: jest.fn(),
  scanWifiList: jest.fn(),
  provision: jest.fn(),
  sendData: jest.fn(),
  setProofOfPossession: jest.fn(),
  initializeSession: jest.fn(),
  searchESPDevices: jest.fn(),
  stopESPDevicesSearch: jest.fn(),
  createESPDevice: jest.fn(),
  getDeviceVersionInfo: jest.fn(),
};

const mockResetWifiStatus = jest.fn();

describe("[Unit Test]: ESPDevice - resetWifiStatus()", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Adapter implements resetWifiStatus", () => {
    beforeEach(() => {
      // The adapter is captured when the device is constructed, so it must be
      // assigned before createMockESPDevice() is called.
      ESPRMBase.ESPProvisionAdapter = {
        ...mockProvisionAdapter,
        resetWifiStatus: mockResetWifiStatus,
      };
    });

    test("should return true when the device acknowledges the reset", async () => {
      mockResetWifiStatus.mockResolvedValue(true);

      const device = createMockESPDevice();
      await expect(device.resetWifiStatus()).resolves.toBe(true);

      expect(mockResetWifiStatus).toHaveBeenCalledTimes(1);
      expect(mockResetWifiStatus).toHaveBeenCalledWith(MOCK_DEVICE_NAME);
    });

    test("should return false when the device does not acknowledge the reset", async () => {
      mockResetWifiStatus.mockResolvedValue(false);

      const device = createMockESPDevice();
      await expect(device.resetWifiStatus()).resolves.toBe(false);

      expect(mockResetWifiStatus).toHaveBeenCalledWith(MOCK_DEVICE_NAME);
    });

    test("should propagate adapter errors", async () => {
      mockResetWifiStatus.mockRejectedValue(new Error("Session closed"));

      const device = createMockESPDevice();
      await expect(device.resetWifiStatus()).rejects.toThrow("Session closed");
    });
  });

  describe("Adapter does not implement resetWifiStatus", () => {
    beforeEach(() => {
      // Adapters written against an earlier SDK version don't have the
      // optional method; the device must degrade to `false`, not throw.
      ESPRMBase.ESPProvisionAdapter = { ...mockProvisionAdapter };
    });

    test("should return false without throwing", async () => {
      const device = createMockESPDevice();
      await expect(device.resetWifiStatus()).resolves.toBe(false);
    });
  });
});
