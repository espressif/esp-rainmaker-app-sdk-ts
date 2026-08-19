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
  loginInvalidCredentialsTest,
  loginMissingPasswordTest,
  loginSuccessTest,
} from "../helpers/auth";

// Mock dependencies required for user token storage while creating ESPRMUser instance
jest.mock("../../src/services/ESPRMStorage/ESPRMStorage");

describe("[Unit Test]: Auth::ESPRMAuth - login()", () => {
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
    test("should login with valid credentials successfully", async () => {
      mockRequest.mockResolvedValue(MOCK_LOGIN_RESPONSE);

      await loginSuccessTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_USERNAME,
        AUTH_TEST_VALUES.MOCK_PASSWORD
      );

      expect(mockRequest).toHaveBeenCalledWith({
        url: APIEndpoints.LOGIN,
        method: HTTPMethods.POST,
        data: {
          user_name: AUTH_TEST_VALUES.MOCK_USERNAME,
          password: AUTH_TEST_VALUES.MOCK_PASSWORD,
        },
      });
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });

  describe("Error Cases", () => {
    test("should throw error when password is missing", async () => {
      await loginMissingPasswordTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_USERNAME
      );

      expect(mockRequest).not.toHaveBeenCalled();
    });

    test("should propagate the API error for invalid credentials", async () => {
      mockRequest.mockRejectedValue(MOCK_AUTH_API_ERROR);

      await loginInvalidCredentialsTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_INVALID_EMAIL,
        AUTH_TEST_VALUES.MOCK_INVALID_PASSWORD,
        MOCK_AUTH_API_ERROR
      );

      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });
});
