/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

interface NodeProxyBody {
  node_payload: string;
  signature: string;
}

/**
 * Builds the cloud proxy request body from the device's signed JSON response.
 * Preserves exact `node_payload` bytes — re-serializing via JSON.parse/stringify
 * can reorder keys and break ECDSA verification on the backend.
 */
const buildNodeProxyBody = (rawJSON: string): NodeProxyBody | null => {
  const nodePayload = extractJSONObject("node_payload", rawJSON);
  const signature = extractJSONString("signature", rawJSON);
  if (!nodePayload || !signature) {
    return null;
  }
  return { node_payload: nodePayload, signature };
};

const extractJSONObject = (key: string, json: string): string | null => {
  const keyToken = `"${key}"`;
  const keyIndex = json.indexOf(keyToken);
  if (keyIndex < 0) {
    return null;
  }

  let index = keyIndex + keyToken.length;
  while (index < json.length && /\s/.test(json[index]!)) {
    index += 1;
  }
  if (json[index] !== ":") {
    return null;
  }
  index += 1;
  while (index < json.length && /\s/.test(json[index]!)) {
    index += 1;
  }
  if (json[index] !== "{") {
    return null;
  }

  const start = index;
  let depth = 0;
  let inString = false;
  let isEscaped = false;

  while (index < json.length) {
    const character = json[index]!;
    if (inString) {
      if (isEscaped) {
        isEscaped = false;
      } else if (character === "\\") {
        isEscaped = true;
      } else if (character === '"') {
        inString = false;
      }
    } else if (character === '"') {
      inString = true;
    } else if (character === "{") {
      depth += 1;
    } else if (character === "}") {
      depth -= 1;
      if (depth === 0) {
        return json.slice(start, index + 1);
      }
    }
    index += 1;
  }

  return null;
};

const extractJSONString = (key: string, json: string): string | null => {
  const keyToken = `"${key}"`;
  const keyIndex = json.indexOf(keyToken);
  if (keyIndex < 0) {
    return null;
  }

  let index = keyIndex + keyToken.length;
  while (index < json.length && /\s/.test(json[index]!)) {
    index += 1;
  }
  if (json[index] !== ":") {
    return null;
  }
  index += 1;
  while (index < json.length && /\s/.test(json[index]!)) {
    index += 1;
  }
  if (json[index] !== '"') {
    return null;
  }
  index += 1;

  let value = "";
  let isEscaped = false;
  while (index < json.length) {
    const character = json[index]!;
    if (isEscaped) {
      value += character;
      isEscaped = false;
    } else if (character === "\\") {
      isEscaped = true;
    } else if (character === '"') {
      return value;
    } else {
      value += character;
    }
    index += 1;
  }

  return null;
};

export { NodeProxyBody, buildNodeProxyBody };
