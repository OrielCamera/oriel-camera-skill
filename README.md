# Oriel Camera Skill

> **Beta.** AI Agent Access is available in **Oriel 1.23.0** and later, and is still in beta. If something doesn't work or you have a question, please tell us with **Feedback** in the Oriel app (**Settings › Feedback** on the phone you use to watch your cameras).

Let an AI agent look at your [Oriel](https://oriel.camera) cameras: list them, read their status, take a snapshot, and list recent detection events. It works with any MCP client, such as Claude Code or Claude Desktop. Access is read-only, and it never streams video.

## What you need

- An Oriel camera phone running **Oriel 1.23.0 or later**, with **AI Agent Access** turned on. It is off by default; turn it on per camera in camera mode under **Camera Status › AI Agent Access**. If you don't see that row, update Oriel on the camera phone.
- Free and Premium both work. Snapshots are SD on Free and HD on Premium.
- A computer with Node.js 20 or later, on the same Wi-Fi as the camera, or on the same VPN (for example Tailscale).

## Quick start

1. On the camera phone, tap **Camera Status**, open **AI Agent Access**, turn on **Allow AI Agents**, then tap **Copy Token**.

   <p>
   <img src="docs/images/camera-status-security.jpg" width="360" alt="Camera Status, Security section, with the AI Agent Access row">
   </p>
   <p>
   <img src="docs/images/agent-access-off.jpg" width="200" alt="AI Agent Access turned off">
   <img src="docs/images/agent-access-on.jpg" width="200" alt="AI Agent Access turned on, showing Wi-Fi and VPN addresses and the token">
   <img src="docs/images/agent-access-on-dark.jpg" width="200" alt="AI Agent Access turned on, dark appearance">
   </p>

2. On your computer, install the server:

   ```bash
   git clone https://github.com/OrielCamera/oriel-camera-skill.git
   cd oriel-camera-skill/mcp-server
   npm install
   ```

3. Add it to your MCP client and paste the token. See the [setup guide](docs/setup-mcp-server.md).
4. Ask your agent: "What does the hallway camera see?" or "Any motion today?"

## How it works

```
Oriel camera phone  <--HTTP, port 8080-->  MCP server (Node.js)  <--MCP-->  AI agent
(camera mode)        Wi-Fi or VPN           mcp-server/                      (Claude Code, etc.)
```

- **Camera**: while it is in camera mode with AI Agent Access on, it answers a small read-only HTTP API and announces itself over Bonjour.
- **MCP server** (`mcp-server/`): finds cameras on the network, or by address over a VPN, and turns them into MCP tools.
- **Skill** (`skills/oriel-camera.md`): tells the agent what the tools do and when to use them.

## Privacy

Snapshots go straight from the camera to the MCP server on your network; they do not pass through Oriel's servers. Your MCP client may send them on to its AI provider. Anyone with the token who can reach the camera can read it, so keep the token private, and tap **New Token** on the camera to cut off old ones.

## Feedback

AI Agent Access is in beta. Please report problems and questions with **Feedback** in the Oriel app (**Settings › Feedback**), and include what you tried and what the AI tool or the camera page showed.

## License

MIT
