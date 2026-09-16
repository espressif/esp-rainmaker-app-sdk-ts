/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../src";
import { ESPRMAuth } from "../../src/ESPRMAuth";
import { ESPRMAPIManager } from "../../src/services/ESPRMAPIManager";
import { ESPOauthAdapterInterface } from "../../src/types/adapter";
import { ESPIdProvider } from "../../src/types/input";
import { APIEndpoints, HTTPMethods } from "../../src/utils/constants";
import {
  AUTH_TEST_VALUES,
  MOCK_OAUTH_BASE_CONFIG,
  MOCK_OAUTH_TOKEN_RESPONSE,
  loginWithOauthMissingAdapterTest,
  loginWithOauthMissingIdentityProviderTest,
  loginWithOauthSuccessTest,
  mockOauthAdapter,
} from "../helpers/auth";

// Mock dependencies required for user token storage while creating ESPRMUser instance
jest.mock("../../src/services/ESPRMStorage/ESPRMStorage");

describe("[Unit Test]: Auth::ESPRMAuth - loginWithOauth()", () => {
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
    test("should login with OAuth successfully", async () => {
      ESPRMBase.setOauthAdapter(mockOauthAdapter);
      const mockGetOauthCode = jest.spyOn(mockOauthAdapter, "getOauthCode");
      mockRequest.mockResolvedValue(MOCK_OAUTH_TOKEN_RESPONSE);

      await loginWithOauthSuccessTest(authInstance, ESPIdProvider.GOOGLE);

      // The adapter is handed the authorize URL for the requested provider
      expect(mockGetOauthCode).toHaveBeenCalledTimes(1);
      const requestURL: string = mockGetOauthCode.mock.calls[0][0];
      expect(requestURL).toContain(
        `${MOCK_OAUTH_BASE_CONFIG.authUrl}/${APIEndpoints.AUTHORIZE}`
      );
      expect(requestURL).toContain(`identity_provider=${ESPIdProvider.GOOGLE}`);

      // The code returned by the adapter is exchanged at the token endpoint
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
    test("should throw error when OAuth adapter is not configured", async () => {
      ESPRMBase.ESPOauthAdapter =
        undefined as unknown as ESPOauthAdapterInterface;

      await loginWithOauthMissingAdapterTest(
        authInstance,
        ESPIdProvider.GOOGLE
      );

      expect(mockRequest).not.toHaveBeenCalled();
    });

    test("should throw error when identity provider is missing", async () => {
      ESPRMBase.setOauthAdapter(mockOauthAdapter);

      await loginWithOauthMissingIdentityProviderTest(authInstance);

      expect(mockRequest).not.toHaveBeenCalled();
    });
  });
});
