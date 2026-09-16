/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAuth } from "../../../src/ESPRMAuth";
import { ESPRMUser } from "../../../src/ESPRMUser";
import { AUTH_TEST_VALUES, MOCK_AUTH_API_ERROR } from "./utils";

// Success test

/**
 * Helper function to test a successful OAuth code exchange.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param oauthCode - The authorization code to exchange
 * @returns The ESPRMUser instance
 */
export const loginWithOauthCodeSuccessTest = async (
  authInstance: ESPRMAuth,
  oauthCode: string = AUTH_TEST_VALUES.MOCK_OAUTH_CODE
) => {
  const userInstance = await authInstance.loginWithOauthCode(oauthCode);
  expect(userInstance).toBeInstanceOf(ESPRMUser);
  return userInstance;
};

// Error test

/**
 * Helper function to test an OAuth code exchange rejected by the backend.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param invalidCode - The authorization code the backend rejects
 * @param expectedError - The API error the mocked request rejects with
 */
export const loginWithOauthCodeInvalidCodeTest = async (
  authInstance: ESPRMAuth,
  invalidCode: string = AUTH_TEST_VALUES.MOCK_INVALID_OAUTH_CODE,
  expectedError: unknown = MOCK_AUTH_API_ERROR
) => {
  await expect(authInstance.loginWithOauthCode(invalidCode)).rejects.toEqual(
    expectedError
  );
};
