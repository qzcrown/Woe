



















export const MCP_PROTOCOL_VERSION = "2025-11-25";

export const MCP_SERVER_NAME = "gotify";


export const SUPPORTED_PROTOCOL_VERSIONS: readonly string[] = [
  MCP_PROTOCOL_VERSION,
  "2025-06-18",
  "2025-03-26",
  "2024-11-05",
];


export interface McpToolResult {
  text: string;
  isError?: boolean;
}

export interface McpJsonRpcOutcome {
  httpStatus: number;

  body: string | null;

  contentType?: string;
}

export interface McpJsonRpcDeps {

  serverVersion: string;

  appName: string;
  callTool(name: string, args: Record<string, unknown>): Promise<McpToolResult>;
}


const SEND_MESSAGE_TOOL = (appName: string) => ({
  name: "send_message",

  description: `Send a push notification via Gotify as the application ${JSON.stringify(appName)}.`,
  inputSchema: {
    type: "object",
    properties: {
      message: { type: "string", description: "The message content." },
      title: {
        type: "string",
        description: "The message title. Defaults to the application name.",
      },
      priority: {
        type: "integer",
        description:
          "The message priority. Higher values are more urgent: 0 is silent, 1-3 low, 4-7 normal, 8-10 high. Defaults to the application default priority.",
      },
      markdown: {
        type: "boolean",
        description: "Whether the message content should be rendered as Markdown.",
      },
      click_url: {
        type: "string",
        description:
          "A URL to open when the notification is clicked. Only supported by the Android client.",
      },
      big_image_url: {
        type: "string",
        description:
          "A URL of an image to show in the notification. Only supported by the Android client.",
      },
    },
    required: ["message"],
    additionalProperties: false,
  },
  annotations: { title: "Send message", destructiveHint: false },
});


const PARSE_ERROR = -32700;
const INVALID_REQUEST = -32600;
const METHOD_NOT_FOUND = -32601;
const INVALID_PARAMS = -32602;
const INTERNAL_ERROR = -32603;

function rpcResult(id: unknown, result: unknown): McpJsonRpcOutcome {
  return { httpStatus: 200, body: JSON.stringify({ jsonrpc: "2.0", id, result }) };
}

function rpcError(id: unknown, code: number, message: string, httpStatus = 200): McpJsonRpcOutcome {
  return { httpStatus, body: JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } }) };
}


export function handleMcpJsonRpcParseFailure(): McpJsonRpcOutcome {
  return {
    httpStatus: 400,
    body: JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: PARSE_ERROR, message: "Parse error" } }),
  };
}





export async function handleMcpJsonRpcMessage(
  raw: unknown,
  deps: McpJsonRpcDeps
): Promise<McpJsonRpcOutcome> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {

    return rpcError(null, INVALID_REQUEST, "Invalid Request", 400);
  }
  const message = raw as {
    jsonrpc?: unknown;
    id?: unknown;
    method?: unknown;
    params?: unknown;
  };
  if (message.jsonrpc !== "2.0" || typeof message.method !== "string" || message.method === "") {
    const responseId =
      typeof message.id === "string" || typeof message.id === "number" || message.id === null
        ? message.id
        : null;
    return rpcError(responseId, INVALID_REQUEST, "Invalid Request", 400);
  }


  if (message.id === undefined) {
    return { httpStatus: 202, body: null };
  }
  const id = message.id ?? null;

  switch (message.method) {
    case "initialize": {
      const params = message.params;
      if (params === undefined) {


        return {
          httpStatus: 400,
          body: 'invalid request: missing required "params"\n',
          contentType: "text/plain; charset=utf-8",
        };
      }
      if (params === null) {


        return rpcError(id, 0, 'handling \'initialize\': missing required "params"');
      }
      if (typeof params !== "object" || Array.isArray(params)) {

        const raw = JSON.stringify(params);
        return rpcError(
          id,
          0,
          `handling 'initialize': unmarshaling ${JSON.stringify(raw)} into a *mcp.initializeParamsV2: json: cannot unmarshal ${JSON.stringify(raw)} into Go value of type mcp.initializeParamsV2`
        );
      }
      const requested = (params as Record<string, unknown>).protocolVersion;
      if (requested !== undefined && requested !== null && typeof requested !== "string") {
        return rpcError(
          id,
          0,
          `handling 'initialize': unmarshaling params: json: cannot unmarshal ${JSON.stringify(requested)} into Go struct field mcp.initializeParamsV2.protocolVersion of type string`
        );
      }
      const protocolVersion =
        typeof requested === "string" && SUPPORTED_PROTOCOL_VERSIONS.includes(requested)
          ? requested
          : MCP_PROTOCOL_VERSION;
      return rpcResult(id, {
        protocolVersion,
        capabilities: { logging: {}, tools: { listChanged: true } },
        serverInfo: { name: MCP_SERVER_NAME, version: deps.serverVersion },
      });
    }

    case "ping":
      return rpcResult(id, {});

    case "logging/setLevel":
      return rpcResult(id, {});

    case "tools/list":
      return rpcResult(id, { tools: [SEND_MESSAGE_TOOL(deps.appName)] });

    case "tools/call": {
      const params = message.params as
        | { name?: unknown; arguments?: unknown }
        | null
        | undefined;
      const toolName = params?.name;
      if (typeof toolName !== "string" || toolName !== "send_message") {
        return rpcError(id, INVALID_PARAMS, `unknown tool ${JSON.stringify(toolName ?? "")}`);
      }
      const rawArgs = params?.arguments;
      const args =
        rawArgs && typeof rawArgs === "object" && !Array.isArray(rawArgs)
          ? (rawArgs as Record<string, unknown>)
          : {};
      try {
        const result = await deps.callTool("send_message", args);
        const content = [{ type: "text", text: result.text }];
        return rpcResult(id, result.isError ? { content, isError: true } : { content });
      } catch (error) {

        console.error("MCP tools/call failed:", error);
        return rpcError(id, INTERNAL_ERROR, "Internal error");
      }
    }

    default:
      return rpcError(id, METHOD_NOT_FOUND, "Method not found");
  }
}
