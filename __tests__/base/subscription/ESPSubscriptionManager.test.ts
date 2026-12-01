/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMNode } from "../../../src/ESPRMNode";
import { ESPSubscriptionManager } from "../../../src/services/ESPSubscriptionManager";
import {
  ESPNodeUpdateData,
  ESPSubscriptionChannelInterface,
} from "../../../src/types/subscription";

type FakeChannel = ESPSubscriptionChannelInterface & {
  supportsNode: jest.Mock;
  subscribe: jest.Mock;
  unsubscribe: jest.Mock;
};

const NODE_ID = "node-1";
const node = { id: NODE_ID } as unknown as ESPRMNode;

const createChannel = (channelId: string): FakeChannel => ({
  channelId,
  initialize: jest.fn().mockResolvedValue(undefined),
  supportsNode: jest.fn().mockReturnValue(true),
  subscribe: jest.fn().mockResolvedValue(undefined),
  unsubscribe: jest.fn().mockResolvedValue(undefined),
  dispose: jest.fn().mockResolvedValue(undefined),
});

const update = (eventType: string): ESPNodeUpdateData => ({
  nodeId: NODE_ID,
  source: "notification",
  eventType,
  payload: {},
});

describe("[Unit Test]: ESPSubscriptionManager - notification alongside winning channel", () => {
  let manager: ESPSubscriptionManager;
  let warnSpy: jest.SpyInstance;

  beforeEach(() => {
    manager = new ESPSubscriptionManager();
    warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  test.each(["ble", "matter"])(
    "non-notification channel %s wins and notification is also subscribed with the same callback",
    async (winnerId) => {
      const winner = createChannel(winnerId);
      const notification = createChannel("notification");
      await manager.registerChannel(winner);
      await manager.registerChannel(notification);
      manager.setGlobalChannelOrder([winnerId, "notification"]);

      const callback = jest.fn();
      await manager.subscribeToNode(node, callback);

      expect(winner.subscribe).toHaveBeenCalledTimes(1);
      expect(winner.subscribe).toHaveBeenCalledWith(callback, NODE_ID);
      expect(notification.subscribe).toHaveBeenCalledTimes(1);
      expect(notification.subscribe).toHaveBeenCalledWith(callback, NODE_ID);

      const forwarded = notification.subscribe.mock.calls[0][0];
      const paramsChanged = update("rmaker.event.node_params_changed");
      const connected = update("rmaker.event.node_connected");
      forwarded(paramsChanged);
      forwarded(connected);

      expect(callback).toHaveBeenCalledTimes(2);
      expect(callback).toHaveBeenNthCalledWith(1, paramsChanged);
      expect(callback).toHaveBeenNthCalledWith(2, connected);
    }
  );

  test("notification winning subscribes notification exactly once", async () => {
    const ble = createChannel("ble");
    ble.supportsNode.mockReturnValue(false);
    const notification = createChannel("notification");
    await manager.registerChannel(ble);
    await manager.registerChannel(notification);
    manager.setGlobalChannelOrder(["ble", "notification"]);

    const callback = jest.fn();
    await manager.subscribeToNode(node, callback);

    expect(ble.subscribe).not.toHaveBeenCalled();
    expect(notification.subscribe).toHaveBeenCalledTimes(1);
    expect(notification.subscribe).toHaveBeenCalledWith(callback, NODE_ID);
  });

  test("resolves when notification channel is not registered", async () => {
    const ble = createChannel("ble");
    await manager.registerChannel(ble);
    manager.setGlobalChannelOrder(["ble"]);

    await expect(
      manager.subscribeToNode(node, jest.fn())
    ).resolves.toBeUndefined();
    expect(ble.subscribe).toHaveBeenCalledTimes(1);
  });

  test("resolves when notification subscribe throws", async () => {
    const ble = createChannel("ble");
    const notification = createChannel("notification");
    notification.subscribe.mockRejectedValue(new Error("boom"));
    await manager.registerChannel(ble);
    await manager.registerChannel(notification);
    manager.setGlobalChannelOrder(["ble", "notification"]);

    await expect(
      manager.subscribeToNode(node, jest.fn())
    ).resolves.toBeUndefined();
    expect(ble.subscribe).toHaveBeenCalledTimes(1);
    expect(notification.subscribe).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalled();
  });

  test("unsubscribeFromNode unsubscribes the node on every channel", async () => {
    const ble = createChannel("ble");
    const matter = createChannel("matter");
    const notification = createChannel("notification");
    await manager.registerChannel(ble);
    await manager.registerChannel(matter);
    await manager.registerChannel(notification);

    await manager.unsubscribeFromNode(NODE_ID);

    expect(ble.unsubscribe).toHaveBeenCalledWith(NODE_ID);
    expect(matter.unsubscribe).toHaveBeenCalledWith(NODE_ID);
    expect(notification.unsubscribe).toHaveBeenCalledWith(NODE_ID);
  });
});
