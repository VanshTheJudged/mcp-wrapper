// wrapper.js
import WebSocket, { WebSocketServer } from "ws";
import fetch from "node-fetch";

const RENDER_BASE_URL = "https://mcp-server-whjd.onrender.com"; // your hosted MCP API

// IMPORTANT: Render gives the port through process.env.PORT
const PORT = process.env.PORT || 5001;

// WebSocket server must listen on that port
const wss = new WebSocketServer({ port: PORT });

console.log("MCP WebSocket wrapper running on ws://localhost:" + PORT);

wss.on("connection", (socket) => {
  console.log("Client connected to MCP wrapper");

  socket.on("message", async (msg) => {
    try {
      const req = JSON.parse(msg.toString());
      const { method, params, id } = req;

      let result = null;

      // Map MCP methods → Your REST MCP server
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

        if (params?.name) url.searchParams.append("name", params.name);
        if (params?.id) url.searchParams.append("id", params.id);

        const res = await fetch(url);
        result = await res.json();
      }

      // Return JSON-RPC response
      socket.send(JSON.stringify({
        jsonrpc: "2.0",
        id,
        result
      }));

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
