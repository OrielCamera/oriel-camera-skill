# Oriel Camera Skill

A Claude Code skill that lets AI agents access [Oriel](https://github.com/OrielCamera) security cameras on the local network.

## What It Does

After installation, your agent can:
- **List cameras** on the local WiFi network
- **Take snapshots** from any camera
- **Check status** (online, uptime, mode)
- **View detection events** (motion, person)

## Quick Start

### 1. Install the skill

```bash
claude /install OrielCamera/oriel-camera-skill
```

### 2. Set up the MCP server

See [Setup Guide](docs/setup-mcp-server.md) for full instructions.

### 3. Use it

Ask your agent: "What does the camera see?" or "Any motion events?"

## Architecture

```
Oriel iOS App  <--HTTP-->  MCP Server (Node.js)  <--MCP-->  AI Agent
(Camera Mode)              (same WiFi)                       (Claude Code, etc.)
```

- **iOS App**: Runs a lightweight HTTP server in camera mode
- **MCP Server**: Discovers cameras via Bonjour, bridges to MCP protocol
- **This Skill**: Teaches agents what tools are available and how to use them

## Requirements

- Oriel iOS app running in camera mode
- Node.js 18+
- Same WiFi network

## License

MIT
