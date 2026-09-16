/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBaseConfig } from "../../../src/types/input";
import { ESPAPIError } from "../../../src/types/output";
import { StatusMessage } from "../../../src/utils/constants";
import { MOCK_BASE_CONFIG } from "../base";

/**
 * Mock ID token issued by the federated identity provider
 */
export const MOCK_PROVIDER_ID_TOKEN = "mock-provider-id-token";

/**
 * Mock RainMaker ID token. It is a decodable JWT with a far-future expiry,
 * since ESPRMUser reads the user ID from it.
 */
export const MOCK_USER_ID_TOKEN =
  "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJjdXN0b206dXNlcl9pZCI6InRlc3QtdXNlci1pZCIsImV4cCI6OTk5OTk5OTk5OX0._mock_signature";

/**
 * Mock RainMaker access token. It is a decodable JWT with a far-future expiry,
 * since getLoggedInUser checks it for expiry before returning a user.
 */
export const MOCK_USER_ACCESS_TOKEN =
  "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJleHAiOjk5OTk5OTk5OTl9._mock_signature";

/**
 * Mock RainMaker refresh token
 */
export const MOCK_USER_REFRESH_TOKEN = "mock-refresh-token";

/**
 * Mock RainMaker session tokens returned by the federated sign-in endpoint
 * and by the OAuth token endpoint (snake_case keys).
 */
export const MOCK_FEDERATED_LOGIN_RESPONSE = {
  id_token: MOCK_USER_ID_TOKEN,
  access_token: MOCK_USER_ACCESS_TOKEN,
  refresh_token: MOCK_USER_REFRESH_TOKEN,
  expires_in: 3600,
};

/**
 * Mock RainMaker session tokens returned by the OAuth token endpoint
 */
export const MOCK_OAUTH_TOKEN_RESPONSE = MOCK_FEDERATED_LOGIN_RESPONSE;

/**
 * Mock RainMaker session tokens returned by the password and OTP login
 * endpoint (lowercase, unseparated keys).
 */
export const MOCK_LOGIN_RESPONSE = {
  status: StatusMessage.SUCCESS,
  description: "Login successful",
  idtoken: MOCK_USER_ID_TOKEN,
  accesstoken: MOCK_USER_ACCESS_TOKEN,
  refreshtoken: MOCK_USER_REFRESH_TOKEN,
};

/**
 * Mock response for the OTP request step of the OTP login flow
 */
export const MOCK_REQUEST_LOGIN_OTP_RESPONSE = {
  status: StatusMessage.SUCCESS,
  description: "OTP sent",
  session: "mock_session_token_for_validation_only",
};

/**
 * Mock generic success response returned by the sign-up, confirm sign-up,
 * forgot-password and set-new-password endpoints
 */
export const MOCK_AUTH_SUCCESS_RESPONSE = {
  status: StatusMessage.SUCCESS,
  description: "Request processed successfully",
};

/**
 * Mock API error, in the shape produced by ESPRMAPIManager for a non-2xx
 * response, used for all "backend rejected the request" cases
 */
export const MOCK_AUTH_API_ERROR: ESPAPIError = {
  status: "failure",
  statusCode: 400,
  errorCode: "101015",
  description: "Invalid request",
};

/**
 * Mock base configuration with the fields required by the browser OAuth flow
 */
export const MOCK_OAUTH_BASE_CONFIG: ESPRMBaseConfig = {
  ...MOCK_BASE_CONFIG,
  authUrl: "https://test.auth.com",
  redirectUrl: "https://test.redirect.com/callback",
  clientId: "test-client-id",
};

/**
 * Mock federated identity provider that is reserved for future use and is
 * rejected by the backend
 */
export const MOCK_RESERVED_FEDERATED_PROVIDER = "facebook";

/**
 * Mock API error response for an unsupported federated identity provider
 */
export const MOCK_UNSUPPORTED_PROVIDER_ERROR = {
  status: "failure",
  statusCode: 400,
  errorCode: 101113,
  description: "Unsupported federated identity provider",
};

/**
 * Mock values for authentication tests.
 * These are dummy values used only for testing error cases and validations.
 * They are not meant to represent actual valid tokens or credentials.
 */
export const AUTH_TEST_VALUES = {
  MOCK_USERNAME: "test.user@example.com",

  MOCK_PASSWORD: "mock_password_for_testing",

  MOCK_SESSION_TOKEN: "mock_session_token_for_validation_only",

  MOCK_VERIFICATION_CODE: "123456",

  MOCK_INVALID_OTP: "000000",

  MOCK_INVALID_SESSION_TOKEN: "invalid_session_token_for_testing",

  MOCK_INVALID_EMAIL: "invalid@example.com",

  MOCK_INVALID_EMAIL_FORMAT: "invalid-email",

  MOCK_INVALID_PASSWORD: "wrongpassword",

  MOCK_INVALID_OAUTH_CODE: "invalid_oauth_code_for_testing",

  MOCK_INVALID_IDENTITY_PROVIDER: "invalid_identity_provider_for_testing",

  MOCK_OAUTH_CODE: "oauth_code_for_testing",
} as const;
