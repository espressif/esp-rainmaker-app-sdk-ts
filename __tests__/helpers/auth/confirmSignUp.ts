/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { StatusMessage } from "../../../src/utils/constants";
import { ESPRMAuth } from "../../../src/ESPRMAuth";
import { AUTH_TEST_VALUES, MOCK_AUTH_API_ERROR } from "./utils";

// Success test

/**
 * Helper function to test successful sign-up confirmation.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username being confirmed
 * @param verificationCode - The verification code sent to the user
 * @returns The API response
 */
export const confirmSignUpSuccessTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_USERNAME,
  verificationCode: string = AUTH_TEST_VALUES.MOCK_VERIFICATION_CODE
) => {
  const confirmSignUpResponse = await authInstance.confirmSignUp(
    username,
    verificationCode
  );
  expect(confirmSignUpResponse.status).toBe(StatusMessage.SUCCESS);
  return confirmSignUpResponse;
};

// Error test

/**
 * Helper function to test sign-up confirmation rejected by the backend.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username being confirmed
 * @param invalidCode - The verification code the backend rejects
 * @param expectedError - The API error the mocked request rejects with
 */
export const confirmSignUpFailureTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_INVALID_EMAIL,
  invalidCode: string = AUTH_TEST_VALUES.MOCK_INVALID_OTP,
  expectedError: unknown = MOCK_AUTH_API_ERROR
) => {
  await expect(
    authInstance.confirmSignUp(username, invalidCode)
  ).rejects.toEqual(expectedError);
};
