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
  confirmSignUpFailureTest,
  confirmSignUpSuccessTest,
} from "../helpers/auth";

// Mock the storage layer that ESPRMBase.configure initialises, which has no
// backing store in the Node test environment
jest.mock("../../src/services/ESPRMStorage/ESPRMStorage");

describe("[Unit Test]: Auth::ESPRMAuth - confirmSignUp()", () => {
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
    test("should confirm sign up successfully", async () => {
      mockRequest.mockResolvedValue(MOCK_AUTH_SUCCESS_RESPONSE);

      await confirmSignUpSuccessTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_USERNAME,
        AUTH_TEST_VALUES.MOCK_VERIFICATION_CODE
      );

      expect(mockRequest).toHaveBeenCalledWith({
        url: APIEndpoints.USER,
        method: HTTPMethods.POST,
        data: {
          user_name: AUTH_TEST_VALUES.MOCK_USERNAME,
          verification_code: AUTH_TEST_VALUES.MOCK_VERIFICATION_CODE,
        },
      });
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });

    test("should include tags in the request when provided", async () => {
      mockRequest.mockResolvedValue(MOCK_AUTH_SUCCESS_RESPONSE);
      const tags = ["tag1", "tag2"];

      await authInstance.confirmSignUp(
        AUTH_TEST_VALUES.MOCK_USERNAME,
        AUTH_TEST_VALUES.MOCK_VERIFICATION_CODE,
        tags
      );

      expect(mockRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ tags }),
        })
      );
    });
  });

  describe("Error Cases", () => {
    test("should propagate the API error for an invalid verification code", async () => {
      mockRequest.mockRejectedValue(MOCK_AUTH_API_ERROR);

      await confirmSignUpFailureTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_INVALID_EMAIL,
        AUTH_TEST_VALUES.MOCK_INVALID_OTP,
        MOCK_AUTH_API_ERROR
      );

      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });
});
