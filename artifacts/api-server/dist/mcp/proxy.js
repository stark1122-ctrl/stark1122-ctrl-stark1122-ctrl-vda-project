"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const stream_1 = require("stream");
const router = (0, express_1.Router)();
/**
 * Minimal MCP proxy to the Render-hosted MCP server.
 *
 * Why: it allows simple health checks at the root of this backend and provides a stable
 * `/mcp` endpoint for Cursor/agents in environments where direct access to the hosted
 * MCP server is problematic.
 */
router.post("/", async (req, res) => {
    const targetUrl = process.env.RENDER_MCP_URL ?? "https://mcp.render.com/mcp";
    // Forward caller auth (from Cursor's MCP config) to the hosted Render MCP server.
    const authHeader = req.headers.authorization ?? process.env.RENDER_MCP_AUTHORIZATION;
    const acceptHeader = typeof req.headers.accept === "string" && req.headers.accept.trim()
        ? req.headers.accept
        : "application/json, text/event-stream";
    // The StreamableHTTPTransport sends JSON-RPC messages as JSON bodies.
    const payload = req.body;
    if (payload === undefined) {
        res.status(400).json({ error: "Missing MCP request body" });
        return;
    }
    try {
        const response = await fetch(targetUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: acceptHeader,
                ...(authHeader ? { Authorization: authHeader } : {}),
            },
            body: JSON.stringify(payload),
        });
        const contentType = response.headers.get("content-type") ?? "";
        res.status(response.status);
        // Proxy SSE streams when present (notifications / streaming tool calls).
        if (contentType.includes("text/event-stream")) {
            if (!response.body) {
                res.end();
                return;
            }
            // `response.body` is a web stream; the exact generic type varies across Node versions.
            const nodeStream = stream_1.Readable.fromWeb(response.body);
            nodeStream.pipe(res);
            return;
        }
        const text = await response.text();
        if (contentType.includes("application/json")) {
            try {
                res.setHeader("Content-Type", contentType);
                res.send(JSON.parse(text));
                return;
            }
            catch {
                // Fall through to raw text response.
            }
        }
        res.setHeader("Content-Type", contentType || "application/json");
        res.send(text);
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        res.status(502).json({ error: "MCP proxy failed", details: message });
    }
});
exports.default = router;
