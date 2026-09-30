/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Decodes a JWT token and returns its payload.
 *
 * @param token - The JWT token to decode.
 * @returns The decoded payload of the token.
 * @throws Error if the token is malformed or decoding fails.
 */
const decodeToken = (token: string) => {
  const arrayToken = token.split(".");
  // JWT segments are base64url (RFC 7515); convert to standard base64 and pad for atob
  let base64 = arrayToken[1].replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  return JSON.parse(atob(base64));
};

export { decodeToken };
