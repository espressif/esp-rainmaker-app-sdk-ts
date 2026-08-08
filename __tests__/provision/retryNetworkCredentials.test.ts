/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase, ESPRMStorage } from "../../src";
import {
  ESPProvisionStatus,
  ESPProvResponseStatus,
} from "../../src/types/provision";
import {
  StatusMessage,
  ESPProvProgressMessages,
  ProvisionType,
  ProvErrorCodes,
} from "../../src/utils/constants";
import { ESPProvError } from "../../src/utils/error/Error";
import { NodeMappingHelper } from "../../src/services/ESPRMHelpers/NodeMappingHelper";
import { ChallengeResponseHelper } from "../../src/services/ESPRMHelpers/ChallengeResponseHelper";
import { NodeTimeZoneSetupService } from "../../src/services/ESPRMHelpers/NodeTimeZoneSetupService";
import { ESPRMUser } from "../../src/ESPRMUser";
import { ESPDevice } from "../../src/ESPDevice";
import {
  createMockESPDevice,
  MOCK_SSID,
  MOCK_PASSPHRASE,
  MOCK_API_RESPONSES,
  MOCK_NODE_ID,
  MOCK_GROUP_ID,
  MOCK_DEVICE_NAME,
  MOCK_DEVICE_VERSION_INFO,
  mockProgressCallback,
  resetMockProgressCallback,
} from "../helpers/provision";
import {
  MOCK_CHAL_RESP_INITIATE_RESPONSE,
  MOCK_CHAL_RESP_DEVICE_RESPONSE,
  MOCK_CHAL_RESP_SENDDATA_RESPONSE,
  MOCK_CHAL_RESP_VERIFY_SUCCESS,
} from "../helpers/provision/chalRespProvision";

// Mock dependencies
jest.mock("../../src/services/ESPRMHelpers/NodeMappingHelper");
jest.mock("../../src/services/ESPRMHelpers/NodeTimeZoneSetupService");
jest.mock("../../src/services/ESPRMStorage/ESPRMStorage");
jest.mock("../../src/ESPRMUser");

const mockNodeMappingHelper = NodeMappingHelper as jest.Mocked<
  typeof NodeMappingHelper
>;
const mockNodeTimeZoneSetupService = NodeTimeZoneSetupService as jest.Mocked<
  typeof NodeTimeZoneSetupService
>;
const mockESPRMStorage = ESPRMStorage as jest.Mocked<typeof ESPRMStorage>;
const mockESPRMUser = ESPRMUser as jest.Mocked<typeof ESPRMUser>;

// Mock the ESPRMBase provision adapter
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

/** Corrected password sent on the retry attempt. */
const MOCK_RETRY_PASSPHRASE = "corrected-password";

/** Final progress event of a retry: succeed carrying the original node id. */
const EXPECTED_RETRY_SUCCEED_EVENT = {
  status: ESPProvResponseStatus.succeed,
  description: MOCK_NODE_ID,
  data: { nodeId: MOCK_NODE_ID },
};

/** Expect `retryNetworkCredentials` to reject with the given prov error code. */
async function expectRetryToThrow(
  device: ESPDevice,
  code: string
): Promise<void> {
  try {
    await device.retryNetworkCredentials(
      MOCK_SSID,
      MOCK_RETRY_PASSPHRASE,
      mockProgressCallback
    );
    fail(`Expected retryNetworkCredentials to throw ${code}`);
  } catch (error) {
    expect(error).toBeInstanceOf(ESPProvError);
    expect((error as ESPProvError).code).toBe(code);
  }
}

describe("[Unit Test]: ESPDevice - retryNetworkCredentials()", () => {
  beforeAll(() => {
    // Set the mock provision adapter
    ESPRMBase.ESPProvisionAdapter = mockProvisionAdapter;

    // Mock ESPRMUser.userId
    Object.defineProperty(mockESPRMUser, "userId", {
      value: "test-user-id",
      writable: true,
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    resetMockProgressCallback();

    // Default successful mocks (same setup as provision.test.ts)
    mockESPRMStorage.getItem.mockResolvedValue("mock-id-token");
    mockProvisionAdapter.provision.mockResolvedValue(
      ESPProvisionStatus.success
    );
    mockNodeMappingHelper.addNodeMapping.mockResolvedValue("test-request-id");

    // Mock immediate confirmation to trigger timezone setup
    mockNodeMappingHelper.getNodeMappingStatus.mockResolvedValue(
      StatusMessage.CONFIRMED
    );

    mockNodeTimeZoneSetupService.getUserTimeZone.mockResolvedValue("UTC");

    const mockNodeConfig = {
      configVersion: "1.0.0",
      devices: [],
      info: {
        name: "test-node",
        type: "esp32",
        model: "ESP32",
        firmwareVersion: "1.0.0",
      },
      services: [],
    };

    const mockTimeServiceParams = {
      timeService: {
        name: "Time",
        type: "esp.service.time",
        params: [],
      },
      timeZoneParam: {
        name: "timezone",
        type: "esp.param.tz",
        value: "UTC",
        properties: [],
        dataType: "string",
        serviceName: "Time",
      },
    };

    mockNodeTimeZoneSetupService.getNodeConfig.mockResolvedValue(
      mockNodeConfig
    );
    mockNodeTimeZoneSetupService.extractTimeServiceFromNodeConfig.mockResolvedValue(
      mockTimeServiceParams
    );
    mockNodeTimeZoneSetupService.constructTimeZonePayload.mockReturnValue({});
    mockNodeTimeZoneSetupService.waitForNodeConnectivity.mockResolvedValue(
      true
    );
    mockNodeTimeZoneSetupService.setNodeTimeZone.mockResolvedValue(
      MOCK_API_RESPONSES.TIMEZONE_SUCCESS
    );
  });

  describe("Guard Behavior", () => {
    test("should throw FAILED_PROV when called before any provision attempt", async () => {
      const device = createMockESPDevice();

      await expectRetryToThrow(device, ProvErrorCodes.FAILED_PROV);
      expect(mockProvisionAdapter.provision).not.toHaveBeenCalled();
    });

    test("should throw FAILED_PROV when the MQTT association step failed", async () => {
      // Association fails before a node id is ever produced — there is
      // nothing to resume from.
      mockProvisionAdapter.sendData.mockRejectedValue(
        new Error("Send data failed")
      );

      const device = createMockESPDevice();

      await expect(
        device.provision(
          MOCK_SSID,
          MOCK_PASSPHRASE,
          mockProgressCallback,
          undefined,
          ProvisionType.MQTT
        )
      ).rejects.toBeDefined();

      await expectRetryToThrow(device, ProvErrorCodes.FAILED_PROV);
      expect(mockProvisionAdapter.provision).not.toHaveBeenCalled();
    });

    test("should throw FAILED_PROV when CHAL_RESP association verification failed", async () => {
      mockProvisionAdapter.getDeviceVersionInfo.mockResolvedValue(
        MOCK_DEVICE_VERSION_INFO
      );
      mockNodeMappingHelper.initiateUserNodeMapping.mockResolvedValue(
        MOCK_CHAL_RESP_INITIATE_RESPONSE
      );
      mockProvisionAdapter.sendData.mockResolvedValue(
        MOCK_CHAL_RESP_SENDDATA_RESPONSE
      );
      const createChallengeRequestSpy = jest
        .spyOn(ChallengeResponseHelper, "createChallengeRequest")
        .mockReturnValue(new Uint8Array([1, 2, 3]));
      const parseAndValidateDeviceResponseSpy = jest
        .spyOn(ChallengeResponseHelper, "parseAndValidateDeviceResponse")
        .mockReturnValue(MOCK_CHAL_RESP_DEVICE_RESPONSE);
      mockNodeMappingHelper.verifyUserNodeMapping.mockResolvedValue({
        status: "failure",
        description: "Verification failed",
      });

      const device = createMockESPDevice();

      try {
        await expect(
          device.provision(MOCK_SSID, MOCK_PASSPHRASE, mockProgressCallback)
        ).rejects.toMatchObject({
          code: ProvErrorCodes.VERIFY_NODE_MAPPING_FAILED,
        });

        await expectRetryToThrow(device, ProvErrorCodes.FAILED_PROV);
        expect(mockProvisionAdapter.provision).not.toHaveBeenCalled();
      } finally {
        createChallengeRequestSpy.mockRestore();
        parseAndValidateDeviceResponseSpy.mockRestore();
      }
    });
  });

  describe("ProvisionType.MQTT", () => {
    beforeEach(() => {
      mockProvisionAdapter.sendData.mockResolvedValue(
        MOCK_API_RESPONSES.DEVICE_ASSOCIATION_RESPONSE
      );
    });

    /**
     * Runs an MQTT provision whose association succeeds but whose Wi-Fi
     * credential step fails (e.g. wrong password), leaving the device
     * retry-capable.
     */
    async function failFirstWifiAttempt(
      device: ESPDevice,
      groupId?: string
    ): Promise<void> {
      mockProvisionAdapter.provision.mockResolvedValueOnce(
        ESPProvisionStatus.failure
      );

      try {
        await device.provision(
          MOCK_SSID,
          MOCK_PASSPHRASE,
          mockProgressCallback,
          groupId,
          ProvisionType.MQTT
        );
        fail("Expected first provision attempt to throw FAILED_PROV");
      } catch (error) {
        expect(error).toBeInstanceOf(ESPProvError);
        expect((error as ESPProvError).code).toBe(ProvErrorCodes.FAILED_PROV);
      }
    }

    test("should resume from the Wi-Fi step and run the full tail without re-running association", async () => {
      const device = createMockESPDevice();

      await failFirstWifiAttempt(device);
      expect(mockProvisionAdapter.sendData).toHaveBeenCalledTimes(1);
      expect(mockNodeMappingHelper.addNodeMapping).not.toHaveBeenCalled();

      resetMockProgressCallback();

      await device.retryNetworkCredentials(
        MOCK_SSID,
        MOCK_RETRY_PASSPHRASE,
        mockProgressCallback
      );

      // Credentials were re-sent with the corrected password, and the
      // association config was NOT sent to the device again.
      expect(mockProvisionAdapter.sendData).toHaveBeenCalledTimes(1);
      expect(mockProvisionAdapter.provision).toHaveBeenCalledTimes(2);
      expect(mockProvisionAdapter.provision).toHaveBeenLastCalledWith(
        MOCK_DEVICE_NAME,
        MOCK_SSID,
        MOCK_RETRY_PASSPHRASE
      );

      // The retry reports the node id from the first attempt's association
      // (the app relies on data.nodeId to finalize the node).
      const lastCall =
        mockProgressCallback.mock.calls[
          mockProgressCallback.mock.calls.length - 1
        ][0];
      expect(lastCall).toEqual(EXPECTED_RETRY_SUCCEED_EVENT);

      // Wait for the background node-mapping poll to execute (runs every 5000ms)
      await new Promise((resolve) => setTimeout(resolve, 6000));

      // Node mapping used the ORIGINAL association's node id and secret key
      expect(mockNodeMappingHelper.addNodeMapping).toHaveBeenCalledTimes(1);
      expect(mockNodeMappingHelper.addNodeMapping).toHaveBeenCalledWith(
        MOCK_NODE_ID,
        expect.any(String), // secretKey from the first attempt
        undefined
      );
      expect(mockNodeMappingHelper.getNodeMappingStatus).toHaveBeenCalled();

      // The tail (timezone setup) ran on the retry too
      expect(mockNodeTimeZoneSetupService.getUserTimeZone).toHaveBeenCalled();
      expect(mockNodeTimeZoneSetupService.setNodeTimeZone).toHaveBeenCalled();
    }, 15000);

    test("should pass the original groupId to node mapping on retry", async () => {
      const device = createMockESPDevice();

      await failFirstWifiAttempt(device, MOCK_GROUP_ID);

      await device.retryNetworkCredentials(
        MOCK_SSID,
        MOCK_RETRY_PASSPHRASE,
        mockProgressCallback
      );

      // Wait for the background node-mapping poll to execute
      await new Promise((resolve) => setTimeout(resolve, 6000));

      expect(mockNodeMappingHelper.addNodeMapping).toHaveBeenCalledWith(
        MOCK_NODE_ID,
        expect.any(String),
        MOCK_GROUP_ID
      );
    }, 15000);

    test("should keep the resume state when a retry fails again, allowing another retry", async () => {
      const device = createMockESPDevice();

      await failFirstWifiAttempt(device);

      // First retry also gets a wrong password
      mockProvisionAdapter.provision.mockResolvedValueOnce(
        ESPProvisionStatus.failure
      );
      await expectRetryToThrow(device, ProvErrorCodes.FAILED_PROV);

      // Second retry succeeds — the resume state must have survived
      await device.retryNetworkCredentials(
        MOCK_SSID,
        MOCK_RETRY_PASSPHRASE,
        mockProgressCallback
      );

      expect(mockProvisionAdapter.provision).toHaveBeenCalledTimes(3);

      // Wait for the background node-mapping poll to execute
      await new Promise((resolve) => setTimeout(resolve, 6000));

      expect(mockNodeMappingHelper.addNodeMapping).toHaveBeenCalledTimes(1);
      expect(mockNodeMappingHelper.addNodeMapping).toHaveBeenCalledWith(
        MOCK_NODE_ID,
        expect.any(String),
        undefined
      );
    }, 15000);
  });

  describe("ProvisionType.CHAL_RESP", () => {
    let createChallengeRequestSpy: jest.SpyInstance;
    let parseAndValidateDeviceResponseSpy: jest.SpyInstance;

    beforeEach(() => {
      // runChallengeResponseProvisionFlow checks ch_resp in version info before mapping
      mockProvisionAdapter.getDeviceVersionInfo.mockResolvedValue(
        MOCK_DEVICE_VERSION_INFO
      );
      mockNodeMappingHelper.initiateUserNodeMapping.mockResolvedValue(
        MOCK_CHAL_RESP_INITIATE_RESPONSE
      );
      mockNodeMappingHelper.verifyUserNodeMapping.mockResolvedValue(
        MOCK_CHAL_RESP_VERIFY_SUCCESS
      );
      mockProvisionAdapter.sendData.mockResolvedValue(
        MOCK_CHAL_RESP_SENDDATA_RESPONSE
      );

      createChallengeRequestSpy = jest
        .spyOn(ChallengeResponseHelper, "createChallengeRequest")
        .mockReturnValue(new Uint8Array([1, 2, 3]));
      parseAndValidateDeviceResponseSpy = jest
        .spyOn(ChallengeResponseHelper, "parseAndValidateDeviceResponse")
        .mockReturnValue(MOCK_CHAL_RESP_DEVICE_RESPONSE);
    });

    afterEach(() => {
      createChallengeRequestSpy?.mockRestore();
      parseAndValidateDeviceResponseSpy?.mockRestore();
    });

    /**
     * Runs a CHAL_RESP provision whose association succeeds but whose Wi-Fi
     * credential step fails, leaving the device retry-capable.
     */
    async function failFirstCredentialAttempt(device: ESPDevice) {
      mockProvisionAdapter.provision.mockResolvedValueOnce(
        ESPProvisionStatus.failure
      );

      try {
        await device.provision(MOCK_SSID, MOCK_PASSPHRASE, mockProgressCallback);
        fail(
          "Expected first provision attempt to throw SET_NETWORK_CREDENTIALS_FAILED"
        );
      } catch (error) {
        expect(error).toBeInstanceOf(ESPProvError);
        expect((error as ESPProvError).code).toBe(
          ProvErrorCodes.SET_NETWORK_CREDENTIALS_FAILED
        );
      }
    }

    test("should resend credentials without re-running association", async () => {
      const device = createMockESPDevice();

      await failFirstCredentialAttempt(device);
      expect(mockNodeMappingHelper.initiateUserNodeMapping).toHaveBeenCalledTimes(
        1
      );

      resetMockProgressCallback();

      await device.retryNetworkCredentials(
        MOCK_SSID,
        MOCK_RETRY_PASSPHRASE,
        mockProgressCallback
      );

      // The whole association leg (initiate → challenge relay → verify) ran
      // exactly once, on the first attempt.
      expect(mockNodeMappingHelper.initiateUserNodeMapping).toHaveBeenCalledTimes(
        1
      );
      expect(mockProvisionAdapter.sendData).toHaveBeenCalledTimes(1);
      expect(mockNodeMappingHelper.verifyUserNodeMapping).toHaveBeenCalledTimes(
        1
      );

      // Credentials were sent twice: failed attempt + retry with new password
      expect(mockProvisionAdapter.provision).toHaveBeenCalledTimes(2);
      expect(mockProvisionAdapter.provision).toHaveBeenLastCalledWith(
        MOCK_DEVICE_NAME,
        MOCK_SSID,
        MOCK_RETRY_PASSPHRASE
      );

      // Retry emits the same progress contract as the original flow:
      // SETTING_NETWORK_CREDENTIALS, then succeed carrying the node id.
      const descriptions = mockProgressCallback.mock.calls.map(
        (call) => call[0].description
      );
      expect(descriptions).toContain(
        ESPProvProgressMessages.SETTING_NETWORK_CREDENTIALS
      );

      const lastCall =
        mockProgressCallback.mock.calls[
          mockProgressCallback.mock.calls.length - 1
        ][0];
      expect(lastCall).toEqual(EXPECTED_RETRY_SUCCEED_EVENT);
    });

    test("should throw SET_NETWORK_CREDENTIALS_FAILED when the retry fails again and stay retryable", async () => {
      const device = createMockESPDevice();

      await failFirstCredentialAttempt(device);

      // First retry also gets a wrong password
      mockProvisionAdapter.provision.mockResolvedValueOnce(
        ESPProvisionStatus.failure
      );
      await expectRetryToThrow(
        device,
        ProvErrorCodes.SET_NETWORK_CREDENTIALS_FAILED
      );

      // Second retry succeeds — the resume state must have survived
      await device.retryNetworkCredentials(
        MOCK_SSID,
        MOCK_RETRY_PASSPHRASE,
        mockProgressCallback
      );

      expect(mockProvisionAdapter.provision).toHaveBeenCalledTimes(3);

      const lastCall =
        mockProgressCallback.mock.calls[
          mockProgressCallback.mock.calls.length - 1
        ][0];
      expect(lastCall).toEqual(EXPECTED_RETRY_SUCCEED_EVENT);
    });

    test("should propagate adapter errors thrown during the retry", async () => {
      const device = createMockESPDevice();

      await failFirstCredentialAttempt(device);

      mockProvisionAdapter.provision.mockRejectedValueOnce(
        new Error("Transport disconnected")
      );

      await expect(
        device.retryNetworkCredentials(
          MOCK_SSID,
          MOCK_RETRY_PASSPHRASE,
          mockProgressCallback
        )
      ).rejects.toThrow("Transport disconnected");
    });
  });
});
