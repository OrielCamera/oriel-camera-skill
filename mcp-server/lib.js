// Pure helpers for the Oriel camera MCP server: configuration and camera selection.

export const SERVICE_TYPE = "oriel-mcp";
export const DEFAULT_PORT = 8080;

/**
 * Reads cameras and tokens from the environment.
 *
 * - ORIEL_TOKEN: the token for a single camera found on the network.
 * - ORIEL_CAMERA_TOKENS: JSON object, camera id (or Bonjour name) -> token, for several cameras.
 * - ORIEL_CAMERAS: JSON array of cameras to reach by address, e.g. over Tailscale where
 *   Bonjour does not reach: [{"host": "100.64.0.9", "port": 8080, "token": "...", "name": "Hallway"}].
 */
export function readConfig(env = process.env) {
  const tokens = env.ORIEL_CAMERA_TOKENS ? parseJSON(env.ORIEL_CAMERA_TOKENS, "ORIEL_CAMERA_TOKENS") : {};
  if (typeof tokens !== "object" || Array.isArray(tokens) || tokens === null) {
    throw new Error("ORIEL_CAMERA_TOKENS must be a JSON object of camera id to token");
  }

  const manualList = env.ORIEL_CAMERAS ? parseJSON(env.ORIEL_CAMERAS, "ORIEL_CAMERAS") : [];
  if (!Array.isArray(manualList)) throw new Error("ORIEL_CAMERAS must be a JSON array");
  const manual = manualList.map((entry, index) => {
    if (!entry || typeof entry.host !== "string" || entry.host.length === 0) {
      throw new Error(`ORIEL_CAMERAS[${index}] needs a "host"`);
    }
    const port = entry.port === undefined ? DEFAULT_PORT : Number(entry.port);
    if (!Number.isInteger(port) || port <= 0 || port > 65535) {
      throw new Error(`ORIEL_CAMERAS[${index}] has an invalid "port"`);
    }
    return {
      id: entry.id,
      name: entry.name || entry.host,
      host: entry.host,
      port,
      token: entry.token,
      source: "manual",
    };
  });

  return {
    defaultToken: env.ORIEL_TOKEN || undefined,
    tokens,
    manual,
    discoveryTimeoutMs: Number(env.ORIEL_DISCOVERY_TIMEOUT_MS || 3000),
    discoveryEnabled: env.ORIEL_DISCOVERY !== "off",
  };
}

function parseJSON(text, name) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${name} is not valid JSON`);
  }
}

export function tokenFor(camera, config) {
  if (camera.token) return camera.token;
  if (camera.id && config.tokens[camera.id]) return config.tokens[camera.id];
  if (config.tokens[camera.name]) return config.tokens[camera.name];
  return config.defaultToken;
}

/** IPv6 hosts go in brackets in a URL. */
export function urlHost(host) {
  return host.includes(":") && !host.startsWith("[") ? `[${host}]` : host;
}

/**
 * Discovered and manual cameras, without duplicates. A manual entry keeps its address, token and any name it
 * sets, and takes the id (and name, when it gave none) from the same camera found by Bonjour, so tokens keyed by
 * camera id still apply.
 */
export function mergeCameras(discovered, manual) {
  const result = manual.map((camera) => ({ ...camera }));
  for (const camera of discovered) {
    const index = result.findIndex((existing) =>
      (camera.id && existing.id === camera.id) || (existing.host === camera.host && existing.port === camera.port));
    if (index === -1) {
      result.push(camera);
      continue;
    }
    const existing = result[index];
    result[index] = {
      ...existing,
      id: existing.id || camera.id,
      name: existing.name === existing.host && camera.name ? camera.name : existing.name,
    };
  }
  return result;
}

export function matchesCamera(camera, wanted) {
  return camera.id === wanted || camera.name === wanted || camera.host === wanted;
}

export function selectCamera(cameras, wanted) {
  if (cameras.length === 0) {
    throw new Error(
      "No Oriel cameras found. Turn on AI Agent Access on the camera (Camera Status > AI Agent Access), " +
      "keep this computer on the same Wi-Fi, or list the camera in ORIEL_CAMERAS.");
  }
  if (wanted) {
    const match = cameras.find((camera) => matchesCamera(camera, wanted));
    if (!match) throw new Error(`Camera not found: ${wanted}. Known: ${cameras.map(label).join(", ")}`);
    return match;
  }
  if (cameras.length === 1) return cameras[0];
  throw new Error(`Several cameras found. Pass "camera" as one of: ${cameras.map(label).join(", ")}`);
}

function label(camera) {
  return camera.id || camera.name || camera.host;
}

export function describeHTTPError(status, body) {
  let code;
  try {
    code = JSON.parse(body).error;
  } catch {
    code = undefined;
  }
  switch (code || status) {
    case "unauthorized":
    case 401:
      return "The camera refused the token. Copy it again from Camera Status > AI Agent Access.";
    case "paused_for_cooling":
      return "The camera is paused to cool down. Try again in a few minutes.";
    case "snapshot_unavailable":
      return "The camera could not take a snapshot right now. Try again.";
    case "too_many_requests":
    case 429:
      return "Too many snapshots; the camera allows one per second.";
    default:
      return `HTTP ${status}${code ? ` (${code})` : ""}`;
  }
}
