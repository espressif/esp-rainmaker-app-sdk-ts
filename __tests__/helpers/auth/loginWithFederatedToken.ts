/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAuth } from "../../../src/ESPRMAuth";
import { ESPRMUser } from "../../../src/ESPRMUser";
import { ESPFederatedProvider } from "../../../src/types/input";
import { APICallValidationErrorCodes } from "../../../src/utils/constants";
import { ESPAPICallValidationError } from "../../../src/utils/error/ESPAPICallValidationError";

/**
 * Helper function to test a successful federated sign-in
 *
 * @param authInstance - The auth instance under test
 * @param provider - The federated identity provider
 * @param idToken - The provider issued ID token
 */
export async function loginWithFederatedTokenSuccessTest(
  authInstance: ESPRMAuth,
  provider: ESPFederatedProvider | string,
  idToken: string
) {
  const result = await authInstance.loginWithFederatedToken(provider, idToken);

  expect(result).toBeInstanceOf(ESPRMUser);
}

/**
 * Helper function to test that federated sign-in rejects an invalid provider
 * or ID token with the expected validation error
 *
 * @param authInstance - The auth instance under test
 * @param provider - The federated identity provider
 * @param idToken - The provider issued ID token
 * @param expectedErrorCode - The expected validation error code
 */
export async function loginWithFederatedTokenValidationErrorTest(
  authInstance: ESPRMAuth,
  provider: any,
  idToken: any,
  expectedErrorCode: keyof typeof APICallValidationErrorCodes
) {
  await expect(
    authInstance.loginWithFederatedToken(provider, idToken)
  ).rejects.toThrow(ESPAPICallValidationError);

  await expect(
    authInstance.loginWithFederatedToken(provider, idToken)
  ).rejects.toHaveProperty("code", expectedErrorCode);
}
