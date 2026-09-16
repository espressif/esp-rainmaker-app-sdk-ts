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
  sendSignUpCodeInvalidEmailFormatTest,
  sendSignUpCodeSuccessTest,
} from "../helpers/auth";

// Mock the storage layer that ESPRMBase.configure initialises, which has no
// backing store in the Node test environment
jest.mock("../../src/services/ESPRMStorage/ESPRMStorage");

describe("[Unit Test]: Auth::ESPRMAuth - sendSignUpCode()", () => {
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
    test("should send sign up code successfully", async () => {
      mockRequest.mockResolvedValue(MOCK_AUTH_SUCCESS_RESPONSE);

      await sendSignUpCodeSuccessTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_USERNAME,
        AUTH_TEST_VALUES.MOCK_PASSWORD
      );

      expect(mockRequest).toHaveBeenCalledWith({
        url: APIEndpoints.USER,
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
    test("should propagate the API error for an invalid username format", async () => {
      mockRequest.mockRejectedValue(MOCK_AUTH_API_ERROR);

      await sendSignUpCodeInvalidEmailFormatTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_INVALID_EMAIL_FORMAT,
        AUTH_TEST_VALUES.MOCK_INVALID_PASSWORD,
        MOCK_AUTH_API_ERROR
      );

      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });
});
