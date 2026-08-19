/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../src";
import { ESPRMAuth } from "../../src/ESPRMAuth";
import { ESPRMAPIManager } from "../../src/services/ESPRMAPIManager";
import { APIEndpoints, HTTPMethods } from "../../src/utils/constants";
import { MOCK_BASE_CONFIG } from "../helpers/base";
import {
  AUTH_TEST_VALUES,
  MOCK_AUTH_API_ERROR,
  MOCK_AUTH_SUCCESS_RESPONSE,
  setNewPasswordInvalidVerificationCodeTest,
  setNewPasswordSuccessTest,
} from "../helpers/auth";

// Mock the storage layer that ESPRMBase.configure initialises, which has no
// backing store in the Node test environment
jest.mock("../../src/services/ESPRMStorage/ESPRMStorage");

describe("[Unit Test]: Auth::ESPRMAuth - setNewPassword()", () => {
  let authInstance: ESPRMAuth;
  let mockRequest: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    ESPRMBase.configure(MOCK_BASE_CONFIG);
    authInstance = ESPRMBase.getAuthInstance();
    mockRequest = jest.spyOn(ESPRMAPIManager, "request");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("Success Cases", () => {
    test("should set new password successfully", async () => {
      mockRequest.mockResolvedValue(MOCK_AUTH_SUCCESS_RESPONSE);

      await setNewPasswordSuccessTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_USERNAME,
        AUTH_TEST_VALUES.MOCK_PASSWORD,
        AUTH_TEST_VALUES.MOCK_VERIFICATION_CODE
      );

      expect(mockRequest).toHaveBeenCalledWith({
        url: APIEndpoints.FORGOTPASSWORD,
        method: HTTPMethods.PUT,
        data: {
          user_name: AUTH_TEST_VALUES.MOCK_USERNAME,
          password: AUTH_TEST_VALUES.MOCK_PASSWORD,
          verification_code: AUTH_TEST_VALUES.MOCK_VERIFICATION_CODE,
        },
      });
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });

  describe("Error Cases", () => {
    test("should propagate the API error for an invalid verification code", async () => {
      mockRequest.mockRejectedValue(MOCK_AUTH_API_ERROR);

      await setNewPasswordInvalidVerificationCodeTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_INVALID_EMAIL,
        AUTH_TEST_VALUES.MOCK_INVALID_PASSWORD,
        AUTH_TEST_VALUES.MOCK_INVALID_OTP,
        MOCK_AUTH_API_ERROR
      );

      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });
});
