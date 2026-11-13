/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../src";
import { ESPRMUser } from "../../src/ESPRMUser";
import { ESPRMAPIManager } from "../../src/services/ESPRMAPIManager";
import { ESPRMStorage } from "../../src/services/ESPRMStorage/ESPRMStorage";
import { ESPRMEventType } from "../../src/types/subscription";
import { StorageKeys } from "../../src/utils/constants";
import { MOCK_BASE_CONFIG } from "../helpers/base/utils";
import {
  MOCK_USER_ACCESS_TOKEN,
  MOCK_USER_ID_TOKEN,
  MOCK_USER_REFRESH_TOKEN,
} from "../helpers/auth/utils";

jest.mock("../../src/services/ESPRMStorage/ESPRMStorage");

describe("[Unit Test]: User::ESPRMUser - extendSession()", () => {
  let mockRemoveItem: jest.MockedFunction<typeof ESPRMStorage.removeItem>;
  let requestSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    ESPRMBase.configure(MOCK_BASE_CONFIG);
    new ESPRMUser({
      accessToken: MOCK_USER_ACCESS_TOKEN,
      idToken: MOCK_USER_ID_TOKEN,
      refreshToken: MOCK_USER_REFRESH_TOKEN,
    });
    mockRemoveItem = ESPRMStorage.removeItem as jest.MockedFunction<
      typeof ESPRMStorage.removeItem
    >;
    requestSpy = jest.spyOn(ESPRMAPIManager, "request");
  });

  afterEach(() => {
    requestSpy.mockRestore();
    ESPRMUser.eventCallbacks = {};
  });

  test("keeps the tokens when the refresh fails on the network", async () => {
    requestSpy.mockRejectedValue(new TypeError("Network request failed"));

    await expect(
      ESPRMUser.extendSession(MOCK_USER_REFRESH_TOKEN)
    ).rejects.toThrow("Network request failed");

    expect(mockRemoveItem).not.toHaveBeenCalled();
  });

  test("keeps the tokens when the backend answers with a server error", async () => {
    requestSpy.mockRejectedValue({ statusCode: 503, description: "down" });

    await expect(
      ESPRMUser.extendSession(MOCK_USER_REFRESH_TOKEN)
    ).rejects.toEqual({ statusCode: 503, description: "down" });

    expect(mockRemoveItem).not.toHaveBeenCalled();
  });

  test("clears the tokens and fires sessionEnded when the backend rejects the refresh token", async () => {
    requestSpy.mockRejectedValue({ statusCode: 400, description: "invalid" });
    const onSessionEnded = jest.fn();
    ESPRMUser.eventCallbacks[ESPRMEventType.sessionEnded] = [onSessionEnded];

    await expect(
      ESPRMUser.extendSession(MOCK_USER_REFRESH_TOKEN)
    ).rejects.toEqual({ statusCode: 400, description: "invalid" });

    expect(mockRemoveItem).toHaveBeenCalledWith(StorageKeys.ACCESSTOKEN);
    expect(mockRemoveItem).toHaveBeenCalledWith(StorageKeys.IDTOKEN);
    expect(mockRemoveItem).toHaveBeenCalledWith(StorageKeys.REFRESHTOKEN);
    expect(ESPRMUser.userId).toBe("");
    expect(onSessionEnded).toHaveBeenCalledWith({ reason: "refreshRejected" });
  });
});
