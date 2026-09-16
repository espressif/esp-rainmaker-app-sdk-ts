/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../src";
import { ESPRMAuth } from "../../src/ESPRMAuth";
import { ESPRMAPIManager } from "../../src/services/ESPRMAPIManager";
import { ESPFederatedProvider } from "../../src/types/input";
import {
  APICallValidationErrorCodes,
  APIEndpoints,
  HTTPMethods,
} from "../../src/utils/constants";
import { MOCK_BASE_CONFIG } from "../helpers/base";
import {
  MOCK_FEDERATED_LOGIN_RESPONSE,
  MOCK_PROVIDER_ID_TOKEN,
  MOCK_RESERVED_FEDERATED_PROVIDER,
  MOCK_UNSUPPORTED_PROVIDER_ERROR,
  loginWithFederatedTokenSuccessTest,
  loginWithFederatedTokenValidationErrorTest,
} from "../helpers/auth";

// Mock dependencies required for user token storage while creating ESPRMUser instance
jest.mock("../../src/services/ESPRMStorage/ESPRMStorage");

describe("[Unit Test]: ESPRMAuth - loginWithFederatedToken()", () => {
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
    test("should exchange a provider ID token for user tokens", async () => {
      mockRequest.mockResolvedValue(MOCK_FEDERATED_LOGIN_RESPONSE);

      await loginWithFederatedTokenSuccessTest(
        authInstance,
        ESPFederatedProvider.GOOGLE,
        MOCK_PROVIDER_ID_TOKEN
      );

      expect(mockRequest).toHaveBeenCalledWith({
        url: `${APIEndpoints.AUTH_FEDERATED}/${ESPFederatedProvider.GOOGLE}`,
        method: HTTPMethods.POST,
        data: {
          id_token: MOCK_PROVIDER_ID_TOKEN,
        },
      });
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });

    test("should exchange an Apple ID token for user tokens", async () => {
      mockRequest.mockResolvedValue(MOCK_FEDERATED_LOGIN_RESPONSE);

      await loginWithFederatedTokenSuccessTest(
        authInstance,
        ESPFederatedProvider.APPLE,
        MOCK_PROVIDER_ID_TOKEN
      );

      expect(mockRequest).toHaveBeenCalledWith({
        url: `${APIEndpoints.AUTH_FEDERATED}/${ESPFederatedProvider.APPLE}`,
        method: HTTPMethods.POST,
        data: {
          id_token: MOCK_PROVIDER_ID_TOKEN,
        },
      });
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });

    test("should accept a provider passed as a plain string", async () => {
      mockRequest.mockResolvedValue(MOCK_FEDERATED_LOGIN_RESPONSE);

      await loginWithFederatedTokenSuccessTest(
        authInstance,
        "google",
        MOCK_PROVIDER_ID_TOKEN
      );

      expect(mockRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          url: `${APIEndpoints.AUTH_FEDERATED}/google`,
        })
      );
    });

    test("should encode the provider before adding it to the request path", async () => {
      mockRequest.mockResolvedValue(MOCK_FEDERATED_LOGIN_RESPONSE);

      await loginWithFederatedTokenSuccessTest(
        authInstance,
        "sign in with apple",
        MOCK_PROVIDER_ID_TOKEN
      );

      expect(mockRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          url: `${APIEndpoints.AUTH_FEDERATED}/sign%20in%20with%20apple`,
        })
      );
    });
  });

  describe("Error Cases", () => {
    test("should throw ESPAPICallValidationError when the provider is missing", async () => {
      await loginWithFederatedTokenValidationErrorTest(
        authInstance,
        "",
        MOCK_PROVIDER_ID_TOKEN,
        APICallValidationErrorCodes.MISSING_FEDERATED_PROVIDER
      );

      expect(mockRequest).not.toHaveBeenCalled();
    });

    test("should throw ESPAPICallValidationError when the ID token is missing", async () => {
      await loginWithFederatedTokenValidationErrorTest(
        authInstance,
        ESPFederatedProvider.GOOGLE,
        "",
        APICallValidationErrorCodes.MISSING_PROVIDER_ID_TOKEN
      );

      expect(mockRequest).not.toHaveBeenCalled();
    });

    test("should propagate the API error for a reserved provider", async () => {
      mockRequest.mockRejectedValue(MOCK_UNSUPPORTED_PROVIDER_ERROR);

      await expect(
        authInstance.loginWithFederatedToken(
          MOCK_RESERVED_FEDERATED_PROVIDER,
          MOCK_PROVIDER_ID_TOKEN
        )
      ).rejects.toEqual(MOCK_UNSUPPORTED_PROVIDER_ERROR);
    });
  });
});
