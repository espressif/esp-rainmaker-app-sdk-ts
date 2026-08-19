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
  MOCK_REQUEST_LOGIN_OTP_RESPONSE,
  requestLoginOTPInvalidUsernameTest,
  requestLoginOTPSuccessTest,
} from "../helpers/auth";

// Mock the storage layer that ESPRMBase.configure initialises, which has no
// backing store in the Node test environment
jest.mock("../../src/services/ESPRMStorage/ESPRMStorage");

describe("[Unit Test]: Auth::ESPRMAuth - requestLoginOTP()", () => {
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
    test("should send OTP request for login successfully", async () => {
      mockRequest.mockResolvedValue(MOCK_REQUEST_LOGIN_OTP_RESPONSE);

      const sessionToken = await requestLoginOTPSuccessTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_USERNAME
      );

      expect(sessionToken).toBe(MOCK_REQUEST_LOGIN_OTP_RESPONSE.session);
      expect(mockRequest).toHaveBeenCalledWith({
        url: APIEndpoints.LOGIN,
        method: HTTPMethods.POST,
        data: {
          user_name: AUTH_TEST_VALUES.MOCK_USERNAME,
        },
      });
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });

  describe("Error Cases", () => {
    test("should propagate the API error for an invalid username", async () => {
      mockRequest.mockRejectedValue(MOCK_AUTH_API_ERROR);

      await requestLoginOTPInvalidUsernameTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_INVALID_EMAIL,
        MOCK_AUTH_API_ERROR
      );

      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });
});
