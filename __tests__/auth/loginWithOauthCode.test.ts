/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../src";
import { ESPRMAuth } from "../../src/ESPRMAuth";
import { ESPRMAPIManager } from "../../src/services/ESPRMAPIManager";
import { APIEndpoints, HTTPMethods } from "../../src/utils/constants";
import {
  AUTH_TEST_VALUES,
  MOCK_AUTH_API_ERROR,
  MOCK_OAUTH_BASE_CONFIG,
  MOCK_OAUTH_TOKEN_RESPONSE,
  loginWithOauthCodeInvalidCodeTest,
  loginWithOauthCodeSuccessTest,
} from "../helpers/auth";

// Mock dependencies required for user token storage while creating ESPRMUser instance
jest.mock("../../src/services/ESPRMStorage/ESPRMStorage");

describe("[Unit Test]: Auth::ESPRMAuth - loginWithOauthCode()", () => {
  let authInstance: ESPRMAuth;
  let mockRequest: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    ESPRMBase.configure(MOCK_OAUTH_BASE_CONFIG);
    authInstance = ESPRMBase.getAuthInstance();
    mockRequest = jest.spyOn(ESPRMAPIManager, "request");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("Success Cases", () => {
    test("should login with OAuth code successfully", async () => {
      mockRequest.mockResolvedValue(MOCK_OAUTH_TOKEN_RESPONSE);

      await loginWithOauthCodeSuccessTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_OAUTH_CODE
      );

      expect(mockRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          baseURL: MOCK_OAUTH_BASE_CONFIG.authUrl,
          url: APIEndpoints.TOKEN,
          method: HTTPMethods.POST,
          data: expect.stringContaining(
            `code=${AUTH_TEST_VALUES.MOCK_OAUTH_CODE}`
          ),
        })
      );
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });

  describe("Error Cases", () => {
    test("should propagate the API error for an invalid OAuth code", async () => {
      mockRequest.mockRejectedValue(MOCK_AUTH_API_ERROR);

      await loginWithOauthCodeInvalidCodeTest(
        authInstance,
        AUTH_TEST_VALUES.MOCK_INVALID_OAUTH_CODE,
        MOCK_AUTH_API_ERROR
      );

      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });
});
