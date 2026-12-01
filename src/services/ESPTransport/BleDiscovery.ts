/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "../../ESPRMBase";
import { ESPTransportMode } from "../../types/transport";
import {
  BLE_DISCOVERY_DEFAULT_RADAR_INTERVAL_MS,
  BleDiscoveryEvent,
  BleDiscoverySettings,
  ESPBleDiscoveryAdapterInterface,
} from "./ESPBleDiscoveryAdapterInterface";

/**
 * One node the discovery service can match an advertised name to.
 * Built from the node's cloud `metadata.ble`.
 */
type BleDiscoveryNodeInfo = {
  nodeId: string;
  name: string;
  pop?: string;
};

/** What the service reports when a BLE transport is added or removed. */
type BleTransportChange = {
  nodeId: string;
  action: "add" | "remove";
  /** Present on add: `{ type: "ble", metadata: { name, pop? } }`. */
  transport?: {
    type: "ble";
    metadata: { name: string; pop?: string };
  };
};

type BleTransportChangeListener = (change: BleTransportChange) => void;

type CatalogEntry = {
  nodeId: string;
  name: string;
  pop?: string;
};

/** name -> catalog entry (last writer wins if two nodes share a name). */
const nodesByName = new Map<string, CatalogEntry>();
/** Names the adapter currently reports as found. */
const foundNames = new Set<string>();
/**
 * Node ids that hold a ble transport because of this service, with the
 * stored `name:pop` key so an unchanged entry is not reported again.
 */
const storedEntryByNodeId = new Map<string, string>();

let monitoring = false;
let changeListener: BleTransportChangeListener | null = null;

function getAdapter(): ESPBleDiscoveryAdapterInterface | undefined {
  return ESPRMBase.ESPBleDiscoveryAdapter;
}

function entryKey(info: CatalogEntry): string {
  return `${info.name}:${info.pop ?? ""}`;
}

function buildTransport(info: CatalogEntry): BleTransportChange["transport"] {
  return {
    type: ESPTransportMode.ble,
    metadata: {
      name: info.name,
      ...(info.pop ? { pop: info.pop } : {}),
    },
  };
}

function emitAdd(info: CatalogEntry): void {
  const key = entryKey(info);
  if (storedEntryByNodeId.get(info.nodeId) === key) {
    return;
  }
  storedEntryByNodeId.set(info.nodeId, key);
  changeListener?.({
    nodeId: info.nodeId,
    action: "add",
    transport: buildTransport(info),
  });
}

function emitRemove(nodeId: string): void {
  if (!storedEntryByNodeId.has(nodeId)) {
    return;
  }
  storedEntryByNodeId.delete(nodeId);
  changeListener?.({ nodeId, action: "remove" });
}

/**
 * Makes stored transports match the found names against the current catalog.
 * A node that appears after its device was found gets an entry without a new
 * Found event; a changed name or PoP replaces the stored entry.
 */
function reconcile(): void {
  const reachableNodeIds = new Set<string>();
  for (const name of foundNames) {
    const info = nodesByName.get(name);
    if (info) {
      reachableNodeIds.add(info.nodeId);
      emitAdd(info);
    }
  }
  for (const nodeId of [...storedEntryByNodeId.keys()]) {
    if (!reachableNodeIds.has(nodeId)) {
      emitRemove(nodeId);
    }
  }
}

function onEvent(event: BleDiscoveryEvent): void {
  if (event.type === "found") {
    if (!event.name) {
      return;
    }
    foundNames.add(event.name);
    const info = nodesByName.get(event.name);
    if (info) {
      emitAdd(info);
    }
    return;
  }
  if (!event.name) {
    return;
  }
  foundNames.delete(event.name);
  const info = nodesByName.get(event.name);
  if (info) {
    emitRemove(info.nodeId);
  }
}

function resolveSettings(
  settings?: BleDiscoverySettings
): BleDiscoverySettings {
  const radarIntervalMs =
    typeof settings?.radarIntervalMs === "number" &&
    settings.radarIntervalMs > 0
      ? Math.floor(settings.radarIntervalMs)
      : BLE_DISCOVERY_DEFAULT_RADAR_INTERVAL_MS;
  return {
    ...(settings?.namePrefix !== undefined
      ? { namePrefix: settings.namePrefix }
      : {}),
    radarIntervalMs,
  };
}

/**
 * Replaces the name → node catalog used to match Found/Lost events.
 * Call whenever the home's BLE-capable nodes (or their `metadata.ble`) change.
 */
function setBleDiscoveryNodes(nodes: BleDiscoveryNodeInfo[]): void {
  nodesByName.clear();
  for (const node of nodes) {
    if (!node?.nodeId || typeof node.name !== "string" || !node.name) {
      continue;
    }
    const pop =
      typeof node.pop === "string" && node.pop.length > 0 ? node.pop : undefined;
    nodesByName.set(node.name, { nodeId: node.nodeId, name: node.name, pop });
  }
  if (monitoring) {
    reconcile();
  }
}

/**
 * Receives add/remove of `availableTransports.ble`. The app (or CDF bridge)
 * applies these to its store; the SDK does the name-to-node matching.
 */
function setBleTransportChangeListener(
  listener: BleTransportChangeListener | null
): void {
  changeListener = listener;
}

/**
 * Starts BLE discovery by name prefix through the registered adapter.
 * Calling it again replaces settings and restarts the monitor, keeping found
 * names. No-op (with a throw) when no adapter is registered.
 */
function startBleDiscovery(settings?: BleDiscoverySettings): void {
  const adapter = getAdapter();
  if (!adapter) {
    throw new Error("ESPBleDiscoveryAdapter is not configured");
  }
  const resolved = resolveSettings(settings);
  // Replacing the handler: stop first so native does not keep the old one.
  if (monitoring) {
    adapter.stopMonitor();
  }
  monitoring = true;
  adapter.startMonitor(resolved, onEvent);
  reconcile();
}

/**
 * Stops the monitor, forgets found names, and removes every ble transport
 * this service had added.
 */
function stopBleDiscovery(): void {
  const adapter = getAdapter();
  if (monitoring && adapter) {
    adapter.stopMonitor();
  }
  monitoring = false;
  foundNames.clear();
  for (const nodeId of [...storedEntryByNodeId.keys()]) {
    emitRemove(nodeId);
  }
}

export {
  BleDiscoveryNodeInfo,
  BleTransportChange,
  BleTransportChangeListener,
  setBleDiscoveryNodes,
  setBleTransportChangeListener,
  startBleDiscovery,
  stopBleDiscovery,
};
