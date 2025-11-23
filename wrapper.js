// wrapper.js
import WebSocket, { WebSocketServer } from "ws";
import fetch from "node-fetch";

const RENDER_BASE_URL = "https://mcp-server-whjd.onrender.com"; // your hosted MCP server

// Render always assigns PORT → YOU MUST LISTEN ON IT
const PORT = process.env.PORT || 5001;

const wss = new WebSocketServer({ port: PORT });

console.log("MCP WebSocket wrapper running on ws://localhost:" + PORT);

wss.on("connection", (socket) => {
  console.log("Client connected to MCP wrapper");

  socket.on("message", async (msg) => {
    try {
      const req = JSON.parse(msg.toString());
      const { method, params, id } = req;

      let result = null;

      // --------------------------------------------
      // SEARCH TOOL (supports both MCP naming styles)
      // --------------------------------------------
      if (method === "search" || method === "search_companies") {
        const res = await fetch(`${RENDER_BASE_URL}/search`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(params || {})
        });

        // if server returns HTML -> throw readable error
        const text = await res.text();
        try {
          result = JSON.parse(text);
        } catch {
          throw new Error("Server returned non-JSON: " + text.slice(0, 80));
        }
      }

      // -----------------------------------------------------
      // GET COMPANY TOOL (supports get_company + get-company)
      // -----------------------------------------------------
      else if (method === "get_company" || method === "get-company") {
        const url = new URL(`${RENDER_BASE_URL}/get-company`);

        if (params?.name) url.searchParams.append("name", params.name);
        if (params?.id) url.searchParams.append("id", params.id);

        const res = await fetch(url);

        const text = await res.text();
        try {
          result = JSON.parse(text);
        } catch {
          throw new Error("Server returned non-JSON: " + text.slice(0, 80));
        }
      }

      // -----------------------------------------------------
      // UNKNOWN TOOL
      // -----------------------------------------------------
      else {
        throw new Error("Unknown MCP method: " + method);
      }

      // -----------------------------------------------------
      // REPLY JSON-RPC TO CLIENT
      // -----------------------------------------------------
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
          error: { message: "Wrapper failed", details: err.toString() }
        })
      );
    }
  });
});
