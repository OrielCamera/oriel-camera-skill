---
name: oriel-camera
description: Look at Oriel security cameras that have AI Agent Access turned on. Get a snapshot, camera status, and recent detection events. Use when the user asks to check their camera, see what a camera sees right now, or review motion, person, pet, vehicle or sound events.
---

# Oriel Camera

You have read-only access to Oriel cameras through the `oriel-camera` MCP server. You can see snapshots and event details, never video, and you cannot change any camera setting.

## Prerequisites

The camera phone must be in camera mode with **Camera Status › AI Agent Access** turned on, and the MCP server needs its token. If tools fail, point the user to the setup guide: https://github.com/OrielCamera/oriel-camera-skill/blob/main/docs/setup-mcp-server.md

## Tools

### list_cameras
Cameras the server found on the network or from `ORIEL_CAMERAS`.
- No parameters
- Returns: array of `{id, name, address, found_by, token_configured}` (`id` is empty for a camera given by address)
- `token_configured: false` means the user still has to add that camera's token.

### get_status
- `camera` (optional): camera id, name or host. Needed only when more than one camera is found.
- Returns: `{api_version, name, camera_id, app_version, plan, state, uptime_seconds}`
- `plan` is `free` or `premium`; `state` is `running` or `paused_for_cooling`.

### get_snapshot
The camera's current picture as a JPEG.
- `camera` (optional)
- At most one per second per camera. Free cameras send a smaller picture than Premium ones.
- Fails while the camera is paused to cool down.

### get_events
Recent detection events, newest first.
- `camera` (optional)
- `limit` (optional, 1–100, default 20)
- Returns: `{events: [{id, time, type, types, objects, sounds, duration_seconds}]}`. `time` is ISO 8601 UTC; `type` is the main trigger, such as `motion`, `person`, `pet`, `vehicle` or `sound`.

## Usage

1. Call `list_cameras` when you don't know which cameras exist.
2. Call `get_snapshot` when the user wants to see a place now; describe what you see.
3. Call `get_events` for "anything happen?" questions, and give times in the user's time zone.
4. If a tool says the token was refused, ask the user to copy it again from **Camera Status › AI Agent Access**.

## Examples

**"What does the living room camera see?"**
`get_snapshot(camera: "Living Room")`, then describe the picture.

**"Any motion today?"**
`get_events(limit: 50)`, keep today's events, and summarize them by time and type.

**"Is the camera still running?"**
`get_status`, then report `state` and how long it has been up.
