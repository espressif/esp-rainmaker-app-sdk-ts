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
  MOCK_LOGIN_RESPONSE,
  loginWithOTPInvalidOTPTest,
  loginWithOTPMissingSessionTokenTest,
  loginWithOTPMissingVerificationCodeTest,
  loginWithOTPSuccessTest,
} from "../helpers/auth";

// Mock dependencies required for user token storage while creating ESPRMUser instance
jest.mock("../../src/services/ESPRMStorage/ESPRMStorage");

describe("[Unit Test]: Auth::ESPRMAuth - loginWithOTP()", () => {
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
    test("should login with OTP successfully", async () => {
      mockRequest.mockResolvedValue(MOCK_LOGIN_RESPONSE);

      await loginWithOTPSuccessTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_USERNAME,
        AUTH_TEST_VALUES.MOCK_VERIFICATION_CODE,
        AUTH_TEST_VALUES.MOCK_SESSION_TOKEN
      );

      expect(mockRequest).toHaveBeenCalledWith({
        url: APIEndpoints.LOGIN,
        method: HTTPMethods.POST,
        data: {
          user_name: AUTH_TEST_VALUES.MOCK_USERNAME,
          verification_code: AUTH_TEST_VALUES.MOCK_VERIFICATION_CODE,
          session: AUTH_TEST_VALUES.MOCK_SESSION_TOKEN,
        },
      });
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });

  describe("Error Cases", () => {
    test("should throw error when verification code is missing", async () => {
      await loginWithOTPMissingVerificationCodeTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_USERNAME,
        AUTH_TEST_VALUES.MOCK_SESSION_TOKEN
      );

      expect(mockRequest).not.toHaveBeenCalled();
    });

    test("should throw error when session token is missing", async () => {
      await loginWithOTPMissingSessionTokenTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_USERNAME,
        AUTH_TEST_VALUES.MOCK_VERIFICATION_CODE
      );

      expect(mockRequest).not.toHaveBeenCalled();
    });

    test("should propagate the API error for an invalid OTP", async () => {
      mockRequest.mockRejectedValue(MOCK_AUTH_API_ERROR);

      await loginWithOTPInvalidOTPTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_USERNAME,
        AUTH_TEST_VALUES.MOCK_INVALID_OTP,
        AUTH_TEST_VALUES.MOCK_INVALID_SESSION_TOKEN,
        MOCK_AUTH_API_ERROR
      );

      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });
});
