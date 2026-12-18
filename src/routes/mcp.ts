





























import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { HonoEnv } from "../types/hono.ts";
import { createDrizzle } from "../drizzle/index.ts";
import { Authenticator } from "../middleware/auth.ts";
import { MessageHandlers } from "../handlers/messageHandlers.ts";
import { ApiResponse } from "../utils/response.ts";
import { DurableObjectMessageStreamHub } from "../services/messageStreamHub.ts";
import { PushOutboxService } from "../services/push/outboxService.ts";
import { publishOutboxJobs } from "../services/push/queuePublisher.ts";
import { isEnqueueWritePaused } from "../services/writeGateService.ts";
import { validateMessageCreateFields } from "../utils/messageCreateValidation.ts";
import { createPluginJobRuntime } from "../services/pluginJobs/pluginJobService.ts";
import { applications } from "../models/application.ts";
import {
  handleMcpJsonRpcMessage,
  handleMcpJsonRpcParseFailure,
  McpJsonRpcOutcome,
  McpToolResult,
  SUPPORTED_PROTOCOL_VERSIONS,
} from "../utils/mcpJsonRpc.ts";
import { buildInfo } from "../generated/buildInfo.ts";

const mcp = new Hono<HonoEnv>();


function buildMcpExtras(args: Record<string, unknown>): Record<string, unknown> | undefined {
  const extras: Record<string, unknown> = {};
  if (args.markdown === true) {
    extras["client::display"] = { contentType: "text/markdown" };
  }
  const notification: Record<string, unknown> = {};
  if (typeof args.click_url === "string" && args.click_url) {
    notification.click = { url: args.click_url };
  }
  if (typeof args.big_image_url === "string" && args.big_image_url) {
    notification.bigImageUrl = args.big_image_url;
  }
  if (Object.keys(notification).length > 0) {
    extras["client::notification"] = notification;
  }
  return Object.keys(extras).length > 0 ? extras : undefined;
}

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Gotify-Key",
  };
}

function jsonRpcResponse(outcome: McpJsonRpcOutcome): Response {
  const headers = corsHeaders();
  if (outcome.body !== null) {
    headers["Content-Type"] = outcome.contentType ?? "application/json";
  }
  return new Response(outcome.body, { status: outcome.httpStatus, headers });
}


function plainTextError(
  message: string,
  status: number,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(`${message}\n`, {
    status,
    headers: {
      ...corsHeaders(),
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}


const UPSTREAM_SUPPORTED_PROTOCOL_VERSIONS = ["2026-07-28", ...SUPPORTED_PROTOCOL_VERSIONS];


const MAX_MCP_BODY_BYTES = 4 * 1024 * 1024;

const TOOL_SEND_FAILURE = "failed to send message";

const ALLOWED_TOOL_ARG_KEYS = new Set([
  "message",
  "title",
  "priority",
  "markdown",
  "click_url",
  "big_image_url",
]);






async function requireMcpApp(
  c: any,
  drizzle: ReturnType<typeof createDrizzle>
): Promise<{ appId: number; userId: number } | Response> {
  const authenticator = new Authenticator(drizzle);
  let appAuth;
  try {
    appAuth = await authenticator.requireApp(c.req.raw);
  } catch (error) {
    console.error("Failed to authenticate MCP request:", error);
    return ApiResponse.error("Internal Server Error", 500, "Internal server error");
  }
  if (!appAuth || !appAuth.resourceId) {
    let basicUser = null;
    try {
      basicUser = await authenticator.authenticateBasic(c.req.raw, c.env);
    } catch {
      basicUser = null;
    }
    if (basicUser) {

      return ApiResponse.error("Forbidden", 403, "you are not allowed to access this api");
    }

    return ApiResponse.error(
      "Unauthorized",
      401,
      "you need to provide a valid access token or user credentials to access this api"
    );
  }
  return { appId: appAuth.resourceId, userId: appAuth.userId };
}

mcp.post("/", async (c) => {
  const drizzle = createDrizzle(c.env.DB);

  if (await isEnqueueWritePaused(drizzle)) {
    return ApiResponse.error(
      "Service Unavailable",
      503,
      "Message creation is paused for deployment maintenance (enqueue write gate)"
    );
  }

  const auth = await requireMcpApp(c, drizzle);
  if (auth instanceof Response) return auth;
  const { appId, userId } = auth;



  const mediaType = (c.req.header("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (mediaType !== "application/json") {
    return plainTextError("Content-Type must be 'application/json'", 415);
  }
  let jsonAccept = false;
  let streamAccept = false;
  for (const raw of (c.req.header("accept") ?? "").split(",")) {
    const base = raw.split(";")[0].trim().toLowerCase();
    if (base === "*/*") {
      jsonAccept = true;
      streamAccept = true;
    } else if (base === "application/json" || base === "application/*") {
      jsonAccept = true;
    } else if (base === "text/event-stream" || base === "text/*") {
      streamAccept = true;
    }
  }
  if (!jsonAccept || !streamAccept) {
    return plainTextError(
      "Accept must contain both 'application/json' and 'text/event-stream'",
      400
    );
  }
  const protocolVersionHeader = c.req.header("mcp-protocol-version");



  if (
    protocolVersionHeader &&
    !SUPPORTED_PROTOCOL_VERSIONS.includes(protocolVersionHeader) &&
    protocolVersionHeader < "2026-07-28"
  ) {
    return plainTextError(
      `Bad Request: Unsupported protocol version (supported versions: ${UPSTREAM_SUPPORTED_PROTOCOL_VERSIONS.join(",")})`,
      400
    );
  }


  const rawText = await c.req.raw.text();
  if (new TextEncoder().encode(rawText).length > MAX_MCP_BODY_BYTES) {
    return plainTextError(`request body exceeds ${MAX_MCP_BODY_BYTES} bytes`, 413);
  }
  let rawMessage: unknown;
  try {
    rawMessage = JSON.parse(rawText);
  } catch {
    return jsonRpcResponse(handleMcpJsonRpcParseFailure());
  }


  let appName = "application";
  if (
    rawMessage !== null &&
    typeof rawMessage === "object" &&
    !Array.isArray(rawMessage) &&
    (rawMessage as { method?: unknown }).method === "tools/list"
  ) {
    try {
      const appRow = await drizzle
        .select({ name: applications.name })
        .from(applications)
        .where(eq(applications.id, appId))
        .get();
      if (appRow?.name) {
        appName = appRow.name;
      }
    } catch (error) {
      console.error("Failed to load MCP application:", error);
      return ApiResponse.error("Internal Server Error", 500, "Internal server error");
    }
  }

  const outcome = await handleMcpJsonRpcMessage(rawMessage, {
    serverVersion: buildInfo.version,
    appName,
    callTool: (_name, args) => callSendMessageTool(c, drizzle, appId, userId, args),
  });
  return jsonRpcResponse(outcome);
});

async function methodNotAllowed(c: any): Promise<Response> {
  const drizzle = createDrizzle(c.env.DB);
  const auth = await requireMcpApp(c, drizzle);
  if (auth instanceof Response) return auth;

  return plainTextError("Method Not Allowed", 405, { Allow: "POST" });
}

mcp.get("/", (c) => methodNotAllowed(c));
mcp.delete("/", (c) => methodNotAllowed(c));







async function callSendMessageTool(
  c: any,
  drizzle: ReturnType<typeof createDrizzle>,
  appId: number,
  userId: number,
  args: Record<string, unknown>
): Promise<McpToolResult> {
  if (Object.keys(args).some((key) => !ALLOWED_TOOL_ARG_KEYS.has(key))) {

    return { text: TOOL_SEND_FAILURE, isError: true };
  }

  const message = args.message;


  if (message === "") {
    return { text: "message must not be empty", isError: true };
  }

  const validated = validateMessageCreateFields({
    message,
    title: args.title,
    priority: args.priority,
    extras: buildMcpExtras(args),
  });
  if (!validated.ok) {
    return { text: TOOL_SEND_FAILURE, isError: true };
  }
  const fields = validated.value;

  const streamHub = c.env.MESSAGE_STREAM_HUB
    ? new DurableObjectMessageStreamHub(c.env.MESSAGE_STREAM_HUB)
    : undefined;

  const jobRuntime = createPluginJobRuntime({ drizzle, env: c.env });
  const { createPushResolverFactory } = await import("../services/push/runtime.ts");
  const pushResolverFactory = createPushResolverFactory(drizzle, c.env);
  const messageHandlers = new MessageHandlers(drizzle, streamHub, jobRuntime, pushResolverFactory);

  const response = await messageHandlers.createMessage(
    appId,
    fields.message,
    fields.title,
    fields.priority,
    fields.extras
  );
  if (!response.ok) {
    return { text: TOOL_SEND_FAILURE, isError: true };
  }


  const pushQueue = c.env.PUSH_QUEUE;
  if (pushQueue) {
    c.executionCtx.waitUntil((async () => {
      try {
        const created = await response.clone().json() as { id?: number };
        if (typeof created.id !== "number") {
          return;
        }

        const outbox = new PushOutboxService(drizzle);
        const outboxIds = await outbox.getPendingJobIdsByMessage(userId, created.id);
        if (!outboxIds.length) {
          return;
        }

        const traceId = typeof crypto?.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

        await publishOutboxJobs(pushQueue, outboxIds, { traceId });
      } catch (error) {
        console.error("Failed to publish outbox jobs to push queue", error);
      }
    })());
  }

  let text = "Message sent.";
  try {
    const created = await response.clone().json() as { id?: number };
    if (typeof created.id === "number") {
      text = `Message sent (id ${created.id}).`;
    }
  } catch {

  }
  return { text };
}

export { mcp };
