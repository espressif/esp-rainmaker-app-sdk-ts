/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../src";
import { ESPRMAuth } from "../../src/ESPRMAuth";
import { ESPRMStorage } from "../../src/services/ESPRMStorage/ESPRMStorage";
import { StorageKeys } from "../../src/utils/constants";
import { MOCK_BASE_CONFIG } from "../helpers/base";
import {
  MOCK_USER_ACCESS_TOKEN,
  MOCK_USER_ID_TOKEN,
  MOCK_USER_REFRESH_TOKEN,
  getLoggedInUserLoggedInTest,
  getLoggedInUserNoLoggedInTest,
} from "../helpers/auth";

// Mock the storage layer so tests control which session tokens are "stored"
jest.mock("../../src/services/ESPRMStorage/ESPRMStorage");

const MOCK_STORED_TOKENS: Record<string, string> = {
  [StorageKeys.ACCESSTOKEN]: MOCK_USER_ACCESS_TOKEN,
  [StorageKeys.IDTOKEN]: MOCK_USER_ID_TOKEN,
  [StorageKeys.REFRESHTOKEN]: MOCK_USER_REFRESH_TOKEN,
};

describe("[Unit Test]: Auth::ESPRMAuth - getLoggedInUser()", () => {
  let authInstance: ESPRMAuth;
  let mockGetItem: jest.MockedFunction<typeof ESPRMStorage.getItem>;

  beforeEach(() => {
    jest.clearAllMocks();
    ESPRMBase.configure(MOCK_BASE_CONFIG);
    authInstance = ESPRMBase.getAuthInstance();
    mockGetItem = ESPRMStorage.getItem as jest.MockedFunction<
      typeof ESPRMStorage.getItem
    >;
  });

  describe("Success Cases", () => {
    test("should return user instance when a valid session is stored", async () => {
      mockGetItem.mockImplementation(
        async (key: string) => MOCK_STORED_TOKENS[key] ?? null
      );

      await getLoggedInUserLoggedInTest(authInstance);

      expect(mockGetItem).toHaveBeenCalledWith(StorageKeys.ACCESSTOKEN);
    });
  });

  describe("Error Cases", () => {
    test("should return null when no user is logged in", async () => {
      mockGetItem.mockResolvedValue(null);

      await getLoggedInUserNoLoggedInTest(authInstance);
    });
  });
});
