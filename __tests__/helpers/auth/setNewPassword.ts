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
 * Helper function to test a successful password reset.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username resetting the password
 * @param newPassword - The new password
 * @param verificationCode - The verification code from the forgot-password step
 * @returns The API response
 */
export const setNewPasswordSuccessTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_USERNAME,
  newPassword: string = AUTH_TEST_VALUES.MOCK_PASSWORD,
  verificationCode: string = AUTH_TEST_VALUES.MOCK_VERIFICATION_CODE
) => {
  const response = await authInstance.setNewPassword(
    username,
    newPassword,
    verificationCode
  );
  expect(response.status).toBe(StatusMessage.SUCCESS);
  return response;
};

// Error test

/**
 * Helper function to test a password reset rejected by the backend.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username resetting the password
 * @param newPassword - The new password
 * @param invalidCode - The verification code the backend rejects
 * @param expectedError - The API error the mocked request rejects with
 */
export const setNewPasswordInvalidVerificationCodeTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_INVALID_EMAIL,
  newPassword: string = AUTH_TEST_VALUES.MOCK_INVALID_PASSWORD,
  invalidCode: string = AUTH_TEST_VALUES.MOCK_INVALID_OTP,
  expectedError: unknown = MOCK_AUTH_API_ERROR
) => {
  await expect(
    authInstance.setNewPassword(username, newPassword, invalidCode)
  ).rejects.toEqual(expectedError);
};
