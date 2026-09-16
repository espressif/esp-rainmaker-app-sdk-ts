/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAuth } from "../../ESPRMAuth";
import { ESPRMBase } from "../../ESPRMBase";
import { ESPRMUser } from "../../ESPRMUser";

import { ESPIdProvider } from "../../types/input";
import {
  APICallValidationErrorCodes,
  APIEndpoints,
  APIRequestFields,
  FEDERATED_PROVIDER_BY_ID_PROVIDER,
} from "../../utils/constants";
import { ESPAPICallValidationError } from "../../utils/error/ESPAPICallValidationError";
import { isNonEmptyString } from "../../utils/export";

/**
 * Augments the ESPRMAuth class with the `loginWithOauth` method.
 */
declare module "../../ESPRMAuth" {
  interface ESPRMAuth {
    /**
     * Logs a user in with an identity provider, using the best flow available.
     *
     * When a `nativeLoginAdapter` is configured and offers an on-device flow
     * for this provider, the provider's own account UI is shown and the ID
     * token it returns is exchanged through
     * {@link ESPRMAuth.loginWithFederatedToken}. Otherwise the browser based
     * OAuth flow runs: an authorization code is requested through the
     * `oauthAdapter` and exchanged via
     * {@link ESPRMAuth.loginWithOauthCode}.
     *
     * Callers do not choose between the two — that decision, the exchange, and
     * token persistence all belong to the SDK.
     *
     * @param identityProvider - The identity provider to log in with.
     * @returns A promise that resolves to an instance of `ESPRMUser` containing user tokens.
     */
    loginWithOauth(
      identityProvider: ESPIdProvider | string
    ): Promise<ESPRMUser>;
  }
}

/**
 * Logs in a user using OAuth by first requesting an OAuth authorization code
 * and then exchanging it for access, ID, and refresh tokens.
 *
 * This method combines two operations:
 * 1. Opens a new window to initiate the OAuth code request for the specified identity provider
 * 2. Exchanges the received OAuth code for user tokens
 *
 * @param identityProvider - The identity provider to use for OAuth login.
 * @returns A promise resolving to an `ESPRMUser` instance containing the access, ID, and refresh tokens.
 */
ESPRMAuth.prototype.loginWithOauth = async function (
  identityProvider: ESPIdProvider | string
): Promise<ESPRMUser> {
  // Validate required parameters common to both flows
  if (!isNonEmptyString(identityProvider)) {
    throw new ESPAPICallValidationError(
      APICallValidationErrorCodes.MISSING_IDENTITY_PROVIDER
    );
  }

  // Preferred path: the platform's own account UI, when one is configured and
  // the provider has a federated equivalent. Deliberately ahead of the
  // browser-flow config checks, so a deployment that only does native sign-in
  // need not configure an authorize URL, redirect URL, or client id.
  const nativeAdapter = ESPRMBase.ESPNativeLoginAdapter;
  const federatedProvider =
    FEDERATED_PROVIDER_BY_ID_PROVIDER[identityProvider];

  if (nativeAdapter && federatedProvider) {
    let isNativeAvailable = false;
    try {
      isNativeAvailable = await nativeAdapter.isAvailable(identityProvider);
    } catch {
      // A probe that cannot answer is treated as "no native flow"; the browser
      // path below still works, so an adapter fault must not fail the login.
      isNativeAvailable = false;
    }

    if (isNativeAvailable) {
      // A rejection here propagates: the user dismissing the account sheet is
      // a cancelled login, NOT a reason to reopen the same login in a browser.
      // An adapter that decides mid-flow it cannot continue resolves null
      // instead, which falls through to the browser flow below.
      const providerIdToken = await nativeAdapter.getIdToken(identityProvider);
      if (isNonEmptyString(providerIdToken)) {
        return this.loginWithFederatedToken(
          federatedProvider,
          providerIdToken as string
        );
      }
    }
  }

  // Fallback path: browser based OAuth.
  if (!ESPRMBase.ESPOauthAdapter) {
    throw new ESPAPICallValidationError(
      APICallValidationErrorCodes.MISSING_OAUTH_ADAPTER
    );
  }

  const { authUrl, redirectUrl, clientId } = ESPRMBase.getConfig();

  if (!isNonEmptyString(authUrl)) {
    throw new ESPAPICallValidationError(
      APICallValidationErrorCodes.MISSING_AUTH_URL
    );
  }
  if (!isNonEmptyString(redirectUrl)) {
    throw new ESPAPICallValidationError(
      APICallValidationErrorCodes.MISSING_REDIRECT_URL
    );
  }
  if (!isNonEmptyString(clientId)) {
    throw new ESPAPICallValidationError(
      APICallValidationErrorCodes.MISSING_CLIENT_ID
    );
  }

  // Step 1: Request OAuth code
  const baseURL = `${authUrl}/${APIEndpoints.AUTHORIZE}`;

  const requestParams = new URLSearchParams();
  requestParams.append(
    APIRequestFields.IDENTITY_PROVIDER_KEY,
    identityProvider
  );
  requestParams.append(
    APIRequestFields.REDIRECT_URI_KEY,
    redirectUrl as string
  );
  requestParams.append(APIRequestFields.CLIENT_ID_KEY, clientId as string);
  requestParams.append(
    APIRequestFields.RESPONSE_TYPE_KEY,
    APIRequestFields.OAUTH_CODE_RESPONSE_TYPE
  );

  const requestURL = `${baseURL}?${requestParams.toString()}`;

  // Get OAuth code from adapter
  const code = await ESPRMBase.ESPOauthAdapter.getOauthCode(requestURL);

  // Step 2: Exchange the OAuth code for tokens.
  // Delegated to `loginWithOauthCode` so the browser-based OAuth flow and
  // pre-obtained-code flows (e.g. WeChat) share a single token-exchange path.
  return this.loginWithOauthCode(code);
};
