/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAuth } from "../../../src/ESPRMAuth";
import { AUTH_TEST_VALUES, MOCK_AUTH_API_ERROR } from "./utils";

// Success test

/**
 * Helper function to test a successful OTP request.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username requesting the OTP
 * @returns The session token for the OTP login step
 */
export const requestLoginOTPSuccessTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_USERNAME
) => {
  const sessionToken = await authInstance.requestLoginOTP(username);
  expect(sessionToken).toBeDefined();
  expect(typeof sessionToken).toBe("string");
  expect(sessionToken.length).toBeGreaterThan(0);
  return sessionToken;
};

// Error test

/**
 * Helper function to test an OTP request rejected by the backend.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username the backend does not know
 * @param expectedError - The API error the mocked request rejects with
 */
export const requestLoginOTPInvalidUsernameTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_INVALID_EMAIL,
  expectedError: unknown = MOCK_AUTH_API_ERROR
) => {
  await expect(authInstance.requestLoginOTP(username)).rejects.toEqual(
    expectedError
  );
};
