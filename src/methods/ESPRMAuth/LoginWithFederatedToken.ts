/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAuth } from "../../ESPRMAuth";
import { ESPRMUser } from "../../ESPRMUser";
import { ESPRMAPIManager } from "../../services/ESPRMAPIManager";

import {
  ESPFederatedProvider,
  LoginWithFederatedTokenRequest,
  UserTokensData,
} from "../../types/input";
import { LoginWithFederatedTokenResponse } from "../../types/output";
import {
  APICallValidationErrorCodes,
  APIEndpoints,
  HTTPMethods,
} from "../../utils/constants";
import { ESPAPICallValidationError } from "../../utils/error/ESPAPICallValidationError";
import { isNonEmptyString } from "../../utils/export";

/**
 * Augments the ESPRMAuth class with the `loginWithFederatedToken` method.
 */
declare module "../../ESPRMAuth" {
  interface ESPRMAuth {
    /**
     * Logs in a user by exchanging a provider issued ID token for RainMaker
     * session tokens.
     *
     * Unlike {@link ESPRMAuth.loginWithOauth}, this method needs no browser
     * redirect and no OAuth adapter. The caller obtains the ID token on-device
     * using the provider's native SDK — for example the Google Sign-In SDK or
     * Sign in with Apple — and this method exchanges it for RainMaker tokens,
     * returning an authenticated `ESPRMUser`.
     *
     * @param provider - The federated identity provider that issued the ID
     *   token. {@link ESPFederatedProvider.GOOGLE} and
     *   {@link ESPFederatedProvider.APPLE} are supported; providers reserved for
     *   future use, such as `facebook` and `wechat`, are rejected with error
     *   code `101113`.
     * @param idToken - The ID token issued by the provider.
     * @returns A promise that resolves to an instance of `ESPRMUser` containing
     *   the access, ID, and refresh tokens.
     * @throws ESPAPICallValidationError if the provider or the ID token is
     *   missing.
     *
     * @remarks
     * This route is not deployed in the China region, where the request fails
     * at the API gateway, and it is rejected with error code `100052` on
     * oauth-only deployments.
     *
     * @example
     * ```typescript
     * const user = await authInstance.loginWithFederatedToken(
     *   ESPFederatedProvider.GOOGLE,
     *   googleIdToken
     * );
     * ```
     */
    loginWithFederatedToken(
      provider: ESPFederatedProvider | string,
      idToken: string
    ): Promise<ESPRMUser>;
  }
}

/**
 * Exchanges a provider issued ID token for access, ID, and refresh tokens.
 *
 * The provider is sent as a path segment of the federated sign-in endpoint and
 * the ID token as the JSON request body. The response also carries the access
 * token lifetime as `expires_in`; it is not stored, since the SDK derives token
 * expiry from the token itself when refreshing the session.
 *
 * @param provider - The federated identity provider that issued the ID token.
 * @param idToken - The ID token issued by the provider.
 * @returns A promise resolving to an `ESPRMUser` instance containing the
 *   access, ID, and refresh tokens.
 * @throws ESPAPICallValidationError if the provider or the ID token is missing.
 */
ESPRMAuth.prototype.loginWithFederatedToken = async function (
  provider: ESPFederatedProvider | string,
  idToken: string
): Promise<ESPRMUser> {
  // Validate required parameters
  if (!isNonEmptyString(provider)) {
    throw new ESPAPICallValidationError(
      APICallValidationErrorCodes.MISSING_FEDERATED_PROVIDER
    );
  }
  if (!isNonEmptyString(idToken)) {
    throw new ESPAPICallValidationError(
      APICallValidationErrorCodes.MISSING_PROVIDER_ID_TOKEN
    );
  }

  const requestData: LoginWithFederatedTokenRequest = {
    id_token: idToken,
  };

  const requestConfig = {
    // The provider is encoded because it is interpolated into the request path.
    url: `${APIEndpoints.AUTH_FEDERATED}/${encodeURIComponent(provider)}`,
    method: HTTPMethods.POST,
    data: requestData,
  };

  const response = await ESPRMAPIManager.request(requestConfig);
  const responseData: LoginWithFederatedTokenResponse = response;

  const userTokens: UserTokensData = {
    accessToken: responseData.access_token,
    idToken: responseData.id_token,
    refreshToken: responseData.refresh_token,
  };

  const userInstance = new ESPRMUser(userTokens);
  return userInstance;
};
