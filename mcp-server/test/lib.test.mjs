import test from "node:test";
import assert from "node:assert/strict";
import { describeHTTPError, mergeCameras, readConfig, selectCamera, tokenFor, urlHost } from "../lib.js";

test("readConfig reads manual cameras with a default port", () => {
  const config = readConfig({ ORIEL_CAMERAS: '[{"host":"100.64.0.9","token":"t1"},{"host":"10.0.0.2","port":9000}]' });
  assert.equal(config.manual.length, 2);
  assert.deepEqual(config.manual[0], { id: undefined, name: "100.64.0.9", host: "100.64.0.9", port: 8080, token: "t1", source: "manual" });
  assert.equal(config.manual[1].port, 9000);
  assert.equal(config.discoveryEnabled, true);
});

test("readConfig rejects bad input with a readable message", () => {
  assert.throws(() => readConfig({ ORIEL_CAMERAS: "nope" }), /ORIEL_CAMERAS is not valid JSON/);
  assert.throws(() => readConfig({ ORIEL_CAMERAS: '[{"port":1}]' }), /needs a "host"/);
  assert.throws(() => readConfig({ ORIEL_CAMERAS: '[{"host":"a","port":0}]' }), /invalid "port"/);
  assert.throws(() => readConfig({ ORIEL_CAMERA_TOKENS: "[]" }), /JSON object/);
});

test("tokenFor prefers the camera's own token, then the id map, then the default", () => {
  const config = readConfig({ ORIEL_TOKEN: "default", ORIEL_CAMERA_TOKENS: '{"cam-1":"mapped","Porch":"named"}' });
  assert.equal(tokenFor({ id: "cam-1", name: "x", token: "own" }, config), "own");
  assert.equal(tokenFor({ id: "cam-1", name: "x" }, config), "mapped");
  assert.equal(tokenFor({ id: "cam-9", name: "Porch" }, config), "named");
  assert.equal(tokenFor({ id: "cam-9", name: "y" }, config), "default");
});

test("mergeCameras keeps a manual entry over the same camera found by Bonjour", () => {
  const manual = [{ id: "cam-1", name: "Hallway (VPN)", host: "100.64.0.9", port: 8080, source: "manual" }];
  const discovered = [
    { id: "cam-1", name: "Hallway", host: "192.168.1.5", port: 8080, source: "bonjour" },
    { id: "cam-2", name: "Porch", host: "192.168.1.6", port: 8080, source: "bonjour" },
  ];
  assert.deepEqual(mergeCameras(discovered, manual).map((c) => c.name), ["Hallway (VPN)", "Porch"]);
});

test("selectCamera picks the only camera, or the named one", () => {
  const one = [{ id: "cam-1", name: "Hallway", host: "h" }];
  assert.equal(selectCamera(one).id, "cam-1");
  const two = [...one, { id: "cam-2", name: "Porch", host: "p" }];
  assert.equal(selectCamera(two, "Porch").id, "cam-2");
  assert.throws(() => selectCamera(two), /Several cameras found/);
  assert.throws(() => selectCamera([]), /No Oriel cameras found/);
  assert.throws(() => selectCamera(two, "Garage"), /Camera not found/);
});

test("urlHost brackets IPv6", () => {
  assert.equal(urlHost("fe80::1"), "[fe80::1]");
  assert.equal(urlHost("192.168.1.5"), "192.168.1.5");
});

test("describeHTTPError explains the camera's error codes", () => {
  assert.match(describeHTTPError(401, '{"error":"unauthorized"}'), /refused the token/);
  assert.match(describeHTTPError(503, '{"error":"paused_for_cooling"}'), /cool down/);
  assert.equal(describeHTTPError(500, "oops"), "HTTP 500");
});
