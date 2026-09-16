/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAuth } from "../../../src/ESPRMAuth";
import { ESPRMUser } from "../../../src/ESPRMUser";
import { ESPOauthAdapterInterface } from "../../../src/types/adapter";
import { APICallValidationErrorCodes } from "../../../src/utils/constants";
import { ESPAPICallValidationError } from "../../../src/utils/error/ESPAPICallValidationError";
import { AUTH_TEST_VALUES } from "./utils";

/**
 * Mock OAuth adapter that returns a fixed authorization code without opening
 * a browser
 */
export const mockOauthAdapter: ESPOauthAdapterInterface = {
  getOauthCode: async (_requestURL: string) => AUTH_TEST_VALUES.MOCK_OAUTH_CODE,
};

// Success test

/**
 * Helper function to test a successful browser OAuth login.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param identityProvider - The identity provider to log in with
 * @returns The ESPRMUser instance
 */
export const loginWithOauthSuccessTest = async (
  authInstance: ESPRMAuth,
  identityProvider: string
) => {
  const userInstance = await authInstance.loginWithOauth(identityProvider);
  expect(userInstance).toBeInstanceOf(ESPRMUser);
  return userInstance;
};

// Error tests

/**
 * Helper function to test OAuth login without a configured OAuth adapter.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param identityProvider - The identity provider to log in with
 */
export const loginWithOauthMissingAdapterTest = async (
  authInstance: ESPRMAuth,
  identityProvider: string
) => {
  await expect(authInstance.loginWithOauth(identityProvider)).rejects.toThrow(
    new ESPAPICallValidationError(
      APICallValidationErrorCodes.MISSING_OAUTH_ADAPTER
    )
  );
};

/**
 * Helper function to test OAuth login without an identity provider.
 * @param authInstance - The ESPRMAuth instance to test with
 */
export const loginWithOauthMissingIdentityProviderTest = async (
  authInstance: ESPRMAuth
) => {
  await expect(authInstance.loginWithOauth("")).rejects.toThrow(
    new ESPAPICallValidationError(
      APICallValidationErrorCodes.MISSING_IDENTITY_PROVIDER
    )
  );
};
