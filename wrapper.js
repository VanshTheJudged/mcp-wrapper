// wrapper.js
import WebSocket, { WebSocketServer } from "ws";
import fetch from "node-fetch";

const RENDER_BASE_URL = "https://mcp-server-whjd.onrender.com"; // your hosted server
const PORT = 5001;

const wss = new WebSocketServer({ port: PORT });

console.log("MCP WebSocket wrapper running on ws://localhost:" + PORT + "/ws");

wss.on("connection", (socket) => {
  console.log("Client connected to MCP wrapper");

  socket.on("message", async (msg) => {
    try {
      const req = JSON.parse(msg.toString());

      // Basic JSON-RPC structure
      const { method, params, id } = req;

      let result = null;

      // Map MCP "tools" calls to your actual REST API
      if (method === "search") {
        const res = await fetch(`${RENDER_BASE_URL}/search`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(params)
        });
        result = await res.json();
      }

      else if (method === "get_company") {
        const url = new URL(`${RENDER_BASE_URL}/get-company`);
        if (params.name) url.searchParams.append("name", params.name);
        if (params.id) url.searchParams.append("id", params.id);

        const res = await fetch(url);
        result = await res.json();
      }

      // Send JSON-RPC response back over WebSocket
      socket.send(JSON.stringify({ jsonrpc: "2.0", id, result }));

    } catch (err) {
      console.error("Wrapper error:", err);
      socket.send(
        JSON.stringify({
          jsonrpc: "2.0",
          error: { message: "Wrapper failed", details: err + "" }
        })
      );
    }
  });
});
