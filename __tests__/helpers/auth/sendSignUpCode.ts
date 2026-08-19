/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAuth } from "../../../src/ESPRMAuth";
import { AUTH_TEST_VALUES, MOCK_AUTH_API_ERROR } from "./utils";
import { StatusMessage } from "../../../src/utils/constants";

// Success test

/**
 * Helper function to test a successful sign-up code request.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param email - The email for the new account
 * @param password - The password for the new account
 * @returns The API response
 */
export const sendSignUpCodeSuccessTest = async (
  authInstance: ESPRMAuth,
  email: string = AUTH_TEST_VALUES.MOCK_USERNAME,
  password: string = AUTH_TEST_VALUES.MOCK_PASSWORD
) => {
  const response = await authInstance.sendSignUpCode(email, password);
  expect(response.status).toBe(StatusMessage.SUCCESS);
  return response;
};

// Error test

/**
 * Helper function to test a sign-up code request rejected by the backend.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param invalidEmail - The email the backend rejects
 * @param password - The password for the new account
 * @param expectedError - The API error the mocked request rejects with
 */
export const sendSignUpCodeInvalidEmailFormatTest = async (
  authInstance: ESPRMAuth,
  invalidEmail: string = AUTH_TEST_VALUES.MOCK_INVALID_EMAIL_FORMAT,
  password: string = AUTH_TEST_VALUES.MOCK_INVALID_PASSWORD,
  expectedError: unknown = MOCK_AUTH_API_ERROR
) => {
  await expect(
    authInstance.sendSignUpCode(invalidEmail, password)
  ).rejects.toEqual(expectedError);
};
