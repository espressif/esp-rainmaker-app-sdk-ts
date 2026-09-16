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
 * Helper function to test a successful forgot-password request.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username requesting the password reset
 * @returns The API response
 */
export const forgotPasswordSuccessTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_USERNAME
) => {
  const response = await authInstance.forgotPassword(username);
  expect(response.status).toBe(StatusMessage.SUCCESS);
  return response;
};

// Error test

/**
 * Helper function to test a forgot-password request rejected by the backend.
 * @param authInstance - The ESPRMAuth instance to test with
 * @param username - The username the backend does not know
 * @param expectedError - The API error the mocked request rejects with
 */
export const forgotPasswordNonExistentUserTest = async (
  authInstance: ESPRMAuth,
  username: string = AUTH_TEST_VALUES.MOCK_INVALID_EMAIL,
  expectedError: unknown = MOCK_AUTH_API_ERROR
) => {
  await expect(authInstance.forgotPassword(username)).rejects.toEqual(
    expectedError
  );
};
