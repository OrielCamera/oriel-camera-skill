# MCP Server Setup Guide

## Prerequisites

- Node.js 18+
- An Oriel camera running in camera mode on the same WiFi network
- The camera's API token (shown in the camera mode UI)

## Installation

### Option 1: From the iOS app repo

```bash
cd /path/to/SecurityCamera/mcp-server
npm install
```

### Option 2: Standalone clone

```bash
git clone https://github.com/OrielCamera/ios-app.git
cd ios-app/mcp-server
npm install
```

## Get the API Token

1. Open the Oriel app on the camera device
2. The device must be in **Camera Mode**
3. Find the API token displayed in the camera UI
4. Copy the 8-character hex token

## Configure Your MCP Client

Add to your `.mcp.json` or MCP client config:

```json
{
  "mcpServers": {
    "oriel-camera": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-server/index.js"],
      "env": {
        "ORIEL_TOKEN": "your-token-here"
      }
    }
  }
}
```

## Verify

1. Ensure the camera device and your computer are on the **same WiFi network**
2. Start the MCP server (your MCP client does this automatically)
3. Call `list_cameras` -- you should see your camera listed

## Troubleshooting

**"No Oriel cameras found"**
- Check both devices are on the same WiFi
- Ensure the camera app is in Camera Mode and in foreground
- Bonjour discovery can take a few seconds -- wait and retry

**"Authentication failed"**
- Verify `ORIEL_TOKEN` matches the token shown in the camera app
- Token is case-sensitive

**"Camera not responding"**
- The camera app may be in background (iOS suspends it)
- Bring the Oriel app to foreground on the camera device
