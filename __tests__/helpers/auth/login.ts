/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAuth } from "../../../src/ESPRMAuth";
import { ESPRMUser } from "../../../src/ESPRMUser";
import { ESPValidationError } from "../../../src/utils/error/ESPValidationError";
import { ValidationErrorCodes } from "../../../src/utils/constants";
import { AUTH_TEST_VALUES, MOCK_AUTH_API_ERROR } from "./utils";

// Success test

/**
 * Helper function to test successful login with username and password.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username to login with
 * @param password - The password to login with
 * @returns The ESPRMUser instance after successful login
 */
export const loginSuccessTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_USERNAME,
  password: string = AUTH_TEST_VALUES.MOCK_PASSWORD
) => {
  const userInstance = await authInstance.login(username, password);
  expect(userInstance).toBeInstanceOf(ESPRMUser);
  return userInstance;
};

// Error tests

/**
 * Helper function to test login with missing password.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username to attempt login with
 * @throws {ESPValidationError} - Expected to throw MISSING_LOGIN_PASSWORD error
 */
export const loginMissingPasswordTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_USERNAME
) => {
  await expect(authInstance.login(username, "")).rejects.toThrow(
    new ESPValidationError(ValidationErrorCodes.MISSING_LOGIN_PASSWORD)
  );
};

/**
 * Helper function to test login with invalid credentials.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username to attempt login with
 * @param password - The password to attempt login with
 * @param expectedError - The API error the mocked request rejects with
 */
export const loginInvalidCredentialsTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_INVALID_EMAIL,
  password: string = AUTH_TEST_VALUES.MOCK_INVALID_PASSWORD,
  expectedError: unknown = MOCK_AUTH_API_ERROR
) => {
  await expect(authInstance.login(username, password)).rejects.toEqual(
    expectedError
  );
};
