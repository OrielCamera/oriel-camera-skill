---
name: oriel-camera
description: Access Oriel security cameras on the local WiFi network. Get snapshots, camera status, and detection events. Use when the user asks to check their camera, take a photo at home, see what the camera sees, or review motion events.
---

# Oriel Camera

You have access to Oriel security camera tools via the `oriel-camera` MCP server.

## Prerequisites

The MCP server must be running. If tools fail with connection errors, ask the user to check the setup guide: https://github.com/OrielCamera/oriel-camera-skill/blob/main/docs/setup-mcp-server.md

## Available Tools

### list_cameras
List all Oriel cameras discovered on the local network.
- No parameters required
- Returns: array of `{name, host, online}`
- Use first to see what cameras are available

### get_status
Get camera status including name, mode, and uptime.
- `camera_name` (optional): specify which camera. Auto-selects if only one.
- Returns: `{name, online, mode, uptime}`

### get_snapshot
Capture a JPEG snapshot from the camera's current view.
- `camera_name` (optional): specify which camera
- Returns: JPEG image (640x360)
- Use when the user wants to see what the camera sees right now

### get_events
Get recent motion/person detection events.
- `camera_name` (optional): specify which camera
- `limit` (optional, default 10): max events to return
- Returns: array of `{id, type, timestamp, description}`
- Event types: `motion`, `person`, `object`

## Usage Pattern

1. Call `list_cameras` to discover available cameras
2. Call `get_status` to check a camera is online and active
3. Call `get_snapshot` or `get_events` as needed

## Example Conversations

**User:** "What does the living room camera see right now?"
1. `list_cameras` -> find "Living Room" camera
2. `get_snapshot(camera_name: "Living Room")` -> show the image

**User:** "Any motion detected today?"
1. `get_events(limit: 20)` -> show recent events with timestamps

**User:** "Is the camera still running?"
1. `get_status` -> check online status and uptime
