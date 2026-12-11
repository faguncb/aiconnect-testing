import http from "node:http";

const PORT = Number(process.env.MOCK_MCP_PORT || 4319);
const scenario = process.env.MOCK_MCP_SCENARIO || "happy_path";

const server = http.createServer(async (req, res) => {
    if (req.method === "GET" && req.url === "/health") {
        res.writeHead(200).end("ok");
        return;
    }

    if (scenario === "mcp_500" && req.url?.includes("callTool")) {
        res.writeHead(500).end("Internal Server Error");
        return;
    }

    if (scenario === "mcp_malformed_tools" && req.url?.includes("listTools")) {
        res.writeHead(200, { "content-type": "application/json" });
        res.end("{ not valid json ");
        return;
    }

    // Minimal MCP Streamable HTTP responses
    const body = await readBody(req);
    const message = JSON.parse(body || "{}");

    res.writeHead(200, { "content-type": "application/json" });

    if (message.method === "initialize") {
        res.end(
            JSON.stringify({
                jsonrpc: "2.0",
                id: message.id,
                result: {
                    protocolVersion: "2026-07-28",
                    capabilities: { tools: {} },
                    serverInfo: { name: "mock-mcp", version: "0.0.1" },
                },
            }),
        );
        return;
    }

    if (message.method === "tools/list") {
        res.end(
            JSON.stringify({
                jsonrpc: "2.0",
                id: message.id,
                result: {
                    tools: [
                        {
                            name: "search_catalog",
                            description: "Search the catalog",
                            inputSchema: {
                                type: "object",
                                properties: { query: { type: "string" } },
                            },
                        },
                    ],
                },
            }),
        );
        return;
    }

    if (message.method === "tools/call") {
        res.end(
            JSON.stringify({
                jsonrpc: "2.0",
                id: message.id,
                result: { content: [{ type: "text", text: "Result from mock MCP" }] },
            }),
        );
        return;
    }

    res.end(JSON.stringify({ jsonrpc: "2.0", id: message.id, result: {} }));
});

server.listen(PORT, () => {
    console.log(`Mock MCP server on http://localhost:${PORT} (${scenario})`);
});

function readBody(req: http.IncomingMessage): Promise<string> {
    return new Promise((resolve) => {
        let data = "";
        req.on("data", (chunk) => (data += chunk));
        req.on("end", () => resolve(data));
    });
}