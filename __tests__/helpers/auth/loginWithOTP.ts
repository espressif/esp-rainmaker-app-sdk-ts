/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAuth } from "../../../src/ESPRMAuth";
import { ValidationErrorCodes } from "../../../src/utils/constants";
import { ESPValidationError } from "../../../src/utils/error/ESPValidationError";
import { AUTH_TEST_VALUES, MOCK_AUTH_API_ERROR } from "./utils";
import { ESPRMUser } from "../../../src/ESPRMUser";

// Success test

/**
 * Helper function to test a successful OTP login.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username logging in
 * @param verificationCode - The OTP received by the user
 * @param sessionToken - The session token from the OTP request step
 * @returns The ESPRMUser instance
 */
export const loginWithOTPSuccessTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_USERNAME,
  verificationCode: string = AUTH_TEST_VALUES.MOCK_VERIFICATION_CODE,
  sessionToken: string = AUTH_TEST_VALUES.MOCK_SESSION_TOKEN
) => {
  const response = await authInstance.loginWithOTP(
    username,
    verificationCode,
    sessionToken
  );
  expect(response).toBeInstanceOf(ESPRMUser);
  return response;
};

// Error tests

/**
 * Helper function to test OTP login with a missing verification code.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username logging in
 * @param sessionToken - The session token from the OTP request step
 */
export const loginWithOTPMissingVerificationCodeTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_USERNAME,
  sessionToken: string = AUTH_TEST_VALUES.MOCK_SESSION_TOKEN
) => {
  await expect(
    authInstance.loginWithOTP(username, "", sessionToken)
  ).rejects.toThrow(
    new ESPValidationError(
      ValidationErrorCodes.MISSING_LOGIN_REQUEST_VERIFICATION_CODE
    )
  );
};

/**
 * Helper function to test OTP login with a missing session token.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username logging in
 * @param verificationCode - The OTP received by the user
 */
export const loginWithOTPMissingSessionTokenTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_USERNAME,
  verificationCode: string = AUTH_TEST_VALUES.MOCK_VERIFICATION_CODE
) => {
  await expect(
    authInstance.loginWithOTP(username, verificationCode, "")
  ).rejects.toThrow(
    new ESPValidationError(
      ValidationErrorCodes.MISSING_LOGIN_REQUEST_SESSION_TOKEN
    )
  );
};

/**
 * Helper function to test an OTP login rejected by the backend.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username logging in
 * @param invalidOTP - The OTP the backend rejects
 * @param sessionToken - The session token from the OTP request step
 * @param expectedError - The API error the mocked request rejects with
 */
export const loginWithOTPInvalidOTPTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_USERNAME,
  invalidOTP: string = AUTH_TEST_VALUES.MOCK_INVALID_OTP,
  sessionToken: string = AUTH_TEST_VALUES.MOCK_INVALID_SESSION_TOKEN,
  expectedError: unknown = MOCK_AUTH_API_ERROR
) => {
  await expect(
    authInstance.loginWithOTP(username, invalidOTP, sessionToken)
  ).rejects.toEqual(expectedError);
};
