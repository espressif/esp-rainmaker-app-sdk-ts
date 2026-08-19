/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAuth } from "../../../src/ESPRMAuth";
import { ESPRMUser } from "../../../src/ESPRMUser";

// Success test

/**
 * Helper function to test that a stored, unexpired session is returned as a user.
 * The caller is expected to have stubbed the storage layer with valid tokens.
 * @param authInstance - The ESPRMAuth instance to test with
 * @returns The ESPRMUser instance
 */
export const getLoggedInUserLoggedInTest = async (authInstance: ESPRMAuth) => {
  const user = await authInstance.getLoggedInUser();
  expect(user).toBeInstanceOf(ESPRMUser);
  return user;
};

// Error test

/**
 * Helper function to test that no stored session yields null.
 * @param authInstance - The ESPRMAuth instance to test with
 */
export const getLoggedInUserNoLoggedInTest = async (
  authInstance: ESPRMAuth
) => {
  const user = await authInstance.getLoggedInUser();
  expect(user).toBeNull();
};
