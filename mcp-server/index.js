#!/usr/bin/env node
// MCP server for Oriel cameras with AI Agent Access turned on (Camera Status > AI Agent Access).
// Finds cameras over Bonjour on the local network, or by address from ORIEL_CAMERAS (VPN).

import { Bonjour } from "bonjour-service";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  SERVICE_TYPE, describeHTTPError, matchesCamera, mergeCameras, readConfig, selectCamera, tokenFor, urlHost,
} from "./lib.js";

const REQUEST_TIMEOUT_MS = 8000;
const config = readConfig();

function decodeTxt(value) {
  if (Buffer.isBuffer(value)) return value.toString("utf8");
  if (Array.isArray(value)) return value.map(decodeTxt).find(Boolean);
  return value == null ? undefined : String(value);
}

function cameraFromService(service) {
  const address = service.addresses?.find((candidate) => !candidate.includes(":"))
    || service.addresses?.[0]
    || service.referer?.address
    || service.host;
  if (!address) return undefined;
  return {
    id: decodeTxt(service.txt?.camera_id),
    name: service.name,
    host: address,
    port: service.port,
    source: "bonjour",
  };
}

// One browser for the server's whole life: a fresh search per tool call cost the full timeout every
// time and could miss a camera that answered late.
const discovered = new Map();
const listeners = new Set();
let bonjour;
let browser;
const startupDeadline = Date.now() + config.discoveryTimeoutMs;

if (config.discoveryEnabled) {
  bonjour = new Bonjour();
  browser = bonjour.find({ type: SERVICE_TYPE });
  browser.on("up", (service) => {
    const camera = cameraFromService(service);
    if (!camera) return;
    discovered.set(service.fqdn || service.name, camera);
    for (const listener of listeners) listener();
  });
  browser.on("down", (service) => discovered.delete(service.fqdn || service.name));
  browser.on("error", (error) => console.error(`Bonjour: ${error.message}`));
  process.stdin.on("end", () => bonjour.destroy());
}

const currentCameras = () => mergeCameras([...discovered.values()], config.manual);

function waitFor(isReady, timeoutMs) {
  if (isReady() || timeoutMs <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      listeners.delete(check);
      resolve();
    };
    const check = () => { if (isReady()) done(); };
    const timer = setTimeout(done, timeoutMs);
    listeners.add(check);
  });
}

/** Known cameras. Waits only while the first search is still running, or for a camera not seen yet. */
async function cameras(wanted) {
  if (!browser) return currentCameras();
  browser.update();
  if (wanted) {
    await waitFor(() => currentCameras().some((camera) => matchesCamera(camera, wanted)), config.discoveryTimeoutMs);
  } else if (currentCameras().length === 0) {
    await waitFor(() => currentCameras().length > 0 && Date.now() >= startupDeadline,
      Math.max(startupDeadline - Date.now(), config.discoveryTimeoutMs));
  } else {
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, startupDeadline - Date.now())));
  }
  return currentCameras();
}

async function request(camera, path) {
  const token = tokenFor(camera, config);
  if (!token) {
    throw new Error(
      `No token for camera "${camera.id || camera.name}". Copy it from Camera Status > AI Agent Access ` +
      "and set ORIEL_TOKEN (one camera) or ORIEL_CAMERA_TOKENS (several).");
  }
  const url = `http://${urlHost(camera.host)}:${camera.port}${path}`;
  for (let attempt = 0; ; attempt += 1) {
    let response;
    try {
      response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      throw new Error(`Could not reach ${camera.name} at ${camera.host}:${camera.port} (${error.message}). ` +
        "Is the camera on, with AI Agent Access turned on, and on this network?");
    }
    if (response.status === 429 && attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, 1100));
      continue;
    }
    if (!response.ok) {
      throw new Error(`${camera.name}: ${describeHTTPError(response.status, await response.text().catch(() => ""))}`);
    }
    return response;
  }
}

const text = (value) => ({
  content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }],
});

const cameraInput = {
  camera: z.string().optional()
    .describe("Camera id, name or host. Needed only when more than one camera is found."),
};

const server = new McpServer({ name: "oriel-camera", version: "1.0.0" });

server.registerTool("list_cameras", {
  description: "List Oriel cameras with AI Agent Access turned on, on this network or from ORIEL_CAMERAS.",
  inputSchema: {},
}, async () => {
  const found = await cameras();
  return text(found.map((camera) => ({
    id: camera.id,
    name: camera.name,
    address: `${camera.host}:${camera.port}`,
    found_by: camera.source,
    token_configured: Boolean(tokenFor(camera, config)),
  })));
});

server.registerTool("get_status", {
  description: "Get a camera's status: name, plan, whether it is running or paused to cool down, uptime.",
  inputSchema: cameraInput,
}, async ({ camera }) => {
  const selected = selectCamera(await cameras(camera), camera);
  return text(await (await request(selected, "/status")).json());
});

server.registerTool("get_snapshot", {
  description: "Get the camera's current picture as a JPEG. At most one per second per camera.",
  inputSchema: cameraInput,
}, async ({ camera }) => {
  const selected = selectCamera(await cameras(camera), camera);
  const response = await request(selected, "/snapshot");
  const data = Buffer.from(await response.arrayBuffer()).toString("base64");
  return { content: [{ type: "image", data, mimeType: "image/jpeg" }] };
});

server.registerTool("get_events", {
  description: "List the camera's recent detection events (motion, person, vehicle, pet, sound), newest first. " +
    "Event details only; no video.",
  inputSchema: {
    ...cameraInput,
    limit: z.number().int().min(1).max(100).optional().describe("How many events, 1-100. Default 20."),
  },
}, async ({ camera, limit }) => {
  const selected = selectCamera(await cameras(camera), camera);
  const path = limit ? `/events?limit=${limit}` : "/events";
  return text(await (await request(selected, path)).json());
});

await server.connect(new StdioServerTransport());
