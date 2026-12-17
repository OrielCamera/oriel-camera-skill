# MCP Server Setup Guide

> **Beta.** AI Agent Access is available in **Oriel 1.23.0** and later, and is still in beta. If something doesn't work or you have a question, please tell us with **Feedback** in the Oriel app (**Settings › Feedback** on the phone you use to watch your cameras).

## 1. Turn on AI Agent Access on the camera

1. On the camera phone, make sure Oriel is **1.23.0 or later** and open it in camera mode.
2. Tap **Camera Status** on the camera screen. If Camera Lock is on, enter the PIN first.
3. In **Security**, open **AI Agent Access**. If you don't see the row, update Oriel on that phone.

   <img src="images/camera-status-security.jpg" width="360" alt="Camera Status, Security section, with the AI Agent Access row">

4. Turn on **Allow AI Agents** and wait for **Status** to say **Ready**. The page shows the camera's addresses: **Wi-Fi**, and **VPN** when Tailscale or another VPN is on.

   <img src="images/agent-access-off.jpg" width="200" alt="AI Agent Access turned off">
   <img src="images/agent-access-on.jpg" width="200" alt="AI Agent Access turned on, showing Wi-Fi and VPN addresses and the token">

5. Tap **Copy Token** and send it to your computer, for example with Universal Clipboard or AirDrop. **New Token** replaces it and cuts off the old one.

AI Agent Access is free on every plan and off until you turn it on. The camera answers only while it is in camera mode and switched on. It does not listen on its cellular connection; reach it over Wi-Fi or a VPN.

## 2. Install the server

Node.js 20 or later:

```bash
git clone https://github.com/OrielCamera/oriel-camera-skill.git
cd oriel-camera-skill/mcp-server
npm install
```

## 3. Add it to your MCP client

### Same Wi-Fi

The server finds the camera by itself. Add it to `.mcp.json` (Claude Code) or `claude_desktop_config.json` (Claude Desktop):

```json
{
  "mcpServers": {
    "oriel-camera": {
      "command": "node",
      "args": ["/absolute/path/to/oriel-camera-skill/mcp-server/index.js"],
      "env": { "ORIEL_TOKEN": "<token from the camera>" }
    }
  }
}
```

### Tailscale or another VPN

Network search does not cross a VPN, so give the camera's **VPN** address from the AI Agent Access page:

```json
{
  "mcpServers": {
    "oriel-camera": {
      "command": "node",
      "args": ["/absolute/path/to/oriel-camera-skill/mcp-server/index.js"],
      "env": {
        "ORIEL_CAMERAS": "[{\"host\": \"100.101.7.42\", \"token\": \"<token>\", \"name\": \"Hallway\"}]",
        "ORIEL_DISCOVERY": "off"
      }
    }
  }
}
```

The camera phone and your computer must both be signed in to the same tailnet, with the VPN on.

### Settings

| Variable | Use |
|---|---|
| `ORIEL_TOKEN` | Token for a single camera on the same Wi-Fi. |
| `ORIEL_CAMERA_TOKENS` | Several cameras: a JSON object of camera id (or name) to token, e.g. `{"<camera id>": "<token>"}`. `list_cameras` shows the ids. |
| `ORIEL_CAMERAS` | Cameras reached by address: `[{"host": "100.101.7.42", "port": 8080, "token": "<token>", "name": "Hallway"}]`. `port` defaults to 8080. |
| `ORIEL_DISCOVERY` | `off` to skip the network search and use only `ORIEL_CAMERAS`. |
| `ORIEL_DISCOVERY_TIMEOUT_MS` | How long to search the network, default 3000. |

## 4. Check it

Ask your agent to call `list_cameras`. Each camera should show `token_configured: true`. Then try `get_snapshot`.

## Troubleshooting

**No cameras found**
- Check that **Allow AI Agents** is on and the page says **Ready**.
- The camera phone must be in camera mode with Oriel open and the camera on.
- Both devices must be on the same Wi-Fi. Some routers keep devices apart (guest networks, "AP isolation"); use `ORIEL_CAMERAS` with the Wi-Fi address instead.
- Over a VPN, use `ORIEL_CAMERAS`; network search does not reach through it.

**Status says "Local Network is off"**
- Tap **Open Settings** and turn on **Local Network** for Oriel.

**"The camera refused the token"**
- Copy the token again. **New Token** on the camera replaces the old one.

**"paused to cool down"**
- The camera paused itself because it is too warm. Snapshots come back once it cools down.

**"Too many snapshots"**
- The camera allows one snapshot per second.

**Status says "Couldn't start"**
- It retries by itself, and right away when you come back to Oriel. You can also tap **Retry**.

**Still stuck?**
- AI Agent Access is in beta. Tell us with **Feedback** in the Oriel app (**Settings › Feedback** on the phone you use to watch your cameras), with what you tried and what you saw.

## Camera HTTP API

For your own tools: `GET /status`, `GET /snapshot` (JPEG) and `GET /events?limit=N` (1–100, default 20) on port 8080, with `Authorization: Bearer <token>`. The camera announces `_oriel-mcp._tcp` over Bonjour with TXT records `camera_id` and `api` (the API version, currently `1`). Errors are JSON `{"error": "..."}`: `unauthorized` (401), `too_many_requests` (429), `paused_for_cooling` and `snapshot_unavailable` (503).
