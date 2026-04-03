"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const cors_1 = __importDefault(require("cors"));
const pino_http_1 = __importDefault(require("pino-http"));
const index_js_1 = __importDefault(require("./routes/index.js"));
const logger_js_1 = require("./lib/logger.js");
const proxy_js_1 = __importDefault(require("./mcp/proxy.js"));
const packageVersion = (() => {
    try {
        const pkgPath = path_1.default.join(__dirname, "..", "package.json");
        const pkg = JSON.parse(fs_1.default.readFileSync(pkgPath, "utf8"));
        return pkg.version ?? "unknown";
    }
    catch {
        return "unknown";
    }
})();
const app = (0, express_1.default)();
app.use((0, pino_http_1.default)({
    logger: logger_js_1.logger,
    serializers: {
        req(req) {
            return {
                id: req.id,
                method: req.method,
                url: req.url?.split("?")[0],
            };
        },
        res(res) {
            return {
                statusCode: res.statusCode,
            };
        },
    },
}));
app.use((0, cors_1.default)({
    origin: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express_1.default.json({ limit: "10mb" }));
app.use(express_1.default.urlencoded({ extended: true, limit: "10mb" }));
// MCP health check endpoint (useful for local + Render health probes)
app.get("/", (_req, res) => {
    res.json({ status: "ok", version: packageVersion });
});
// MCP endpoint proxy (POST /mcp)
app.use("/mcp", proxy_js_1.default);
app.use("/api", index_js_1.default);
app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
});
app.use((err, req, res, _next) => {
    const message = err instanceof Error ? err.message : "Internal server error";
    req.log?.error({ err }, "Unhandled error");
    logger_js_1.logger.error({ err }, "Unhandled error (no req)");
    if (!res.headersSent) {
        res.status(500).json({ error: "Internal server error", details: message });
    }
});
exports.default = app;
