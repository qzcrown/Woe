

















const mockRequireApp = jest.fn();
const mockAuthenticateBasic = jest.fn();
const mockIsEnqueueWritePaused = jest.fn().mockResolvedValue(false);

const mockDrizzle: any = {
  select: jest.fn(),
  insert: jest.fn(),
  update: jest.fn(),
};

jest.mock("../../src/drizzle/index.ts", () => ({
  createDrizzle: jest.fn(() => mockDrizzle),
}));

jest.mock("../../src/services/writeGateService.ts", () => ({
  isEnqueueWritePaused: mockIsEnqueueWritePaused,
  ENQUEUE_WRITE_GATE_KEY: "enqueue_write_gate",
  ENQUEUE_WRITE_GATE_PAUSED: "paused",
}));

jest.mock("../../src/middleware/auth.ts", () => ({
  Authenticator: jest.fn().mockImplementation(() => ({
    requireApp: mockRequireApp,
    authenticateBasic: mockAuthenticateBasic,
  })),
}));

import { mcp } from "../../src/routes/mcp";

let mockInsertCalls: any[] = [];
let mockAppCreateRow: any = { userId: 1, defaultPriority: 5, name: "Test App" };
let mockInsertReturningRows: any[] = [];

function createdRow(overrides: Record<string, any> = {}) {
  return {
    id: 42,
    appId: 5,
    message: "hi",
    title: "",
    priority: 5,
    date: "2026-09-02T00:00:00Z",
    extras: null,
    ...overrides,
  };
}

function makeMcpRequest(body: string, headers: Record<string, string> = {}) {
  return new Request("http://localhost/", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...headers,
    },
    body,
  });
}

function makeToolsCallEnvelope(args: Record<string, unknown>) {
  return JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: "send_message", arguments: args },
  });
}

const mockEnv: any = { DB: {} };
const mockExecutionCtx: any = { waitUntil: jest.fn() };

beforeEach(() => {
  jest.clearAllMocks();
  mockInsertCalls = [];
  mockAppCreateRow = { userId: 1, defaultPriority: 5, name: "Test App" };
  mockInsertReturningRows = [createdRow()];
  mockIsEnqueueWritePaused.mockResolvedValue(false);
  mockRequireApp.mockResolvedValue(null);
  mockAuthenticateBasic.mockResolvedValue(null);

  mockDrizzle.select.mockImplementation((selection: any) => ({
    from: () => ({
      where: () => ({
        get: () =>
          Promise.resolve(
            selection && typeof selection === "object"
              ? "defaultPriority" in selection
                ? mockAppCreateRow
                : "name" in selection
                  ? { name: mockAppCreateRow?.name }
                  : null
              : null
          ),
        all: () => Promise.resolve([]),
      }),
    }),
  }));

  mockDrizzle.insert.mockImplementation(() => ({
    values: (v: any) => {
      mockInsertCalls.push(v);
      return { returning: () => Promise.resolve(mockInsertReturningRows) };
    },
  }));

  mockDrizzle.update.mockImplementation(() => ({
    set: () => ({ where: () => Promise.resolve(undefined) }),
  }));
});

describe("POST /mcp 认证矩阵（gotify RequireApplicationToken 语义）", () => {
  test("client token / 未知 token / 无凭据（requireApp 均 null，无用户态）→ 401", async () => {
    const headerVariants: Record<string, string>[] = [
      { "x-gotify-key": "Cclient-token" },
      { "x-gotify-key": "Aunknown" },
      {},
    ];
    for (const headers of headerVariants) {
      const response = await mcp.fetch(
        makeMcpRequest(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }), headers),
        mockEnv,
        mockExecutionCtx
      );
      expect(response.status).toBe(401);
      await expect(response.json()).resolves.toEqual({
        error: "Unauthorized",
        errorCode: 401,
        errorDescription:
          "you need to provide a valid access token or user credentials to access this api",
      });
    }
    expect(mockDrizzle.insert).not.toHaveBeenCalled();
  });

  test("有效用户态（Basic auth）→ 403（上游 auth 中间件文案逐字）", async () => {
    mockAuthenticateBasic.mockResolvedValue({ id: 1, name: "admin", admin: true });
    const response = await mcp.fetch(makeMcpRequest("{}"), mockEnv, mockExecutionCtx);
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: "Forbidden",
      errorCode: 403,
      errorDescription: "you are not allowed to access this api",
    });
  });

  test("requireApp 异常 → 500 通用文案，不泄漏细节", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    mockRequireApp.mockRejectedValue(new Error("d1-secret-detail"));
    const response = await mcp.fetch(makeMcpRequest("{}"), mockEnv, mockExecutionCtx);
    expect(response.status).toBe(500);
    const body = await response.json();
    expect(JSON.stringify(body)).not.toContain("secret-detail");
    errorSpy.mockRestore();
  });

  test("authenticateBasic 异常 → 401（不泄漏细节）", async () => {
    mockRequireApp.mockResolvedValue(null);
    mockAuthenticateBasic.mockRejectedValue(new Error("kdf-boom"));
    const response = await mcp.fetch(makeMcpRequest("{}"), mockEnv, mockExecutionCtx);
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      errorCode: 401,
      errorDescription:
        "you need to provide a valid access token or user credentials to access this api",
    });
  });

  test("GET/DELETE /mcp 同样先认证：无凭据 → 401（上游先过 auth 中间件再进 handler）", async () => {
    const getResponse = await mcp.fetch(
      new Request("http://localhost/", { method: "GET" }),
      mockEnv,
      mockExecutionCtx
    );
    const deleteResponse = await mcp.fetch(
      new Request("http://localhost/", { method: "DELETE" }),
      mockEnv,
      mockExecutionCtx
    );
    expect(getResponse.status).toBe(401);
    expect(deleteResponse.status).toBe(401);
  });

  test("GET /mcp + Basic 有效用户态 → 403（先认证后 405）", async () => {
    mockAuthenticateBasic.mockResolvedValue({ id: 1, name: "admin", admin: true });
    const response = await mcp.fetch(
      new Request("http://localhost/", { method: "GET" }),
      mockEnv,
      mockExecutionCtx
    );
    expect(response.status).toBe(403);
  });

  test("写入闸门 paused → 503，先于认证（对齐 POST /message 顺序）", async () => {
    mockIsEnqueueWritePaused.mockResolvedValue(true);
    const response = await mcp.fetch(makeMcpRequest("{}"), mockEnv, mockExecutionCtx);
    expect(response.status).toBe(503);
    expect(mockRequireApp).not.toHaveBeenCalled();
  });
});

describe("POST /mcp 协议面（streamable HTTP JSON 模式）", () => {
  beforeEach(() => {
    mockRequireApp.mockResolvedValue({ userId: 1, resourceId: 5, tokenType: "app", isAdmin: false });
  });

  test("initialize → 200 + gotify serverInfo + legacy 协议协商", async () => {
    const response = await mcp.fetch(
      makeMcpRequest(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: { protocolVersion: "2025-03-26" },
        })
      ),
      mockEnv,
      mockExecutionCtx
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    const body = await response.json();
    expect((body as any).result.serverInfo.name).toBe("gotify");
    expect((body as any).result.protocolVersion).toBe("2025-03-26");
  });

  test("app token 有效时不触发 Basic 校验", async () => {
    const response = await mcp.fetch(
      makeMcpRequest(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" })),
      mockEnv,
      mockExecutionCtx
    );
    expect(response.status).toBe(200);
    expect(mockAuthenticateBasic).not.toHaveBeenCalled();
  });

  test("ping → 200 + 空对象 result", async () => {
    const response = await mcp.fetch(
      makeMcpRequest(JSON.stringify({ jsonrpc: "2.0", id: 9, method: "ping" })),
      mockEnv,
      mockExecutionCtx
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect((body as any).result).toEqual({});
  });

  test("body 超过 4 MiB → 413（纯文本）", async () => {
    const oversized = "x".repeat(4 * 1024 * 1024 + 1);
    const response = await mcp.fetch(
      makeMcpRequest(oversized),
      mockEnv,
      mockExecutionCtx
    );
    expect(response.status).toBe(413);
    expect(response.headers.get("content-type")).toContain("text/plain");
    await expect(response.text()).resolves.toBe("request body exceeds 4194304 bytes\n");
  });

  test("notification（无 id）→ 202 空 body", async () => {
    const response = await mcp.fetch(
      makeMcpRequest(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })),
      mockEnv,
      mockExecutionCtx
    );
    expect(response.status).toBe(202);
    await expect(response.text()).resolves.toBe("");
  });

  test("tools/list → 恰好一个 send_message", async () => {
    const response = await mcp.fetch(
      makeMcpRequest(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" })),
      mockEnv,
      mockExecutionCtx
    );
    const body = await response.json();
    expect((body as any).result.tools.map((t: any) => t.name)).toEqual(["send_message"]);
  });

  test("坏 JSON → 400 + JSON-RPC -32700", async () => {
    const response = await mcp.fetch(makeMcpRequest("not-json"), mockEnv, mockExecutionCtx);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect((body as any).error.code).toBe(-32700);
  });

  test("GET /mcp → 405 + Allow: POST；DELETE /mcp → 405 + Allow: POST（纯文本，JSON 模式无 SSE 流）", async () => {
    const getResponse = await mcp.fetch(new Request("http://localhost/", { method: "GET" }), mockEnv, mockExecutionCtx);
    const deleteResponse = await mcp.fetch(new Request("http://localhost/", { method: "DELETE" }), mockEnv, mockExecutionCtx);
    expect(getResponse.status).toBe(405);
    expect(getResponse.headers.get("allow")).toBe("POST");
    expect(getResponse.headers.get("content-type")).toContain("text/plain");
    expect(deleteResponse.status).toBe(405);
    expect(deleteResponse.headers.get("allow")).toBe("POST");
  });

  test("Content-Type 非 application/json → 415（纯文本，对齐上游 http.Error）", async () => {
    const response = await mcp.fetch(
      makeMcpRequest("{}", { "content-type": "text/plain" }),
      mockEnv,
      mockExecutionCtx
    );
    expect(response.status).toBe(415);
    expect(response.headers.get("content-type")).toContain("text/plain");
    await expect(response.text()).resolves.toBe("Content-Type must be 'application/json'\n");
  });

  test("Accept 缺 text/event-stream → 400；application/json 缺 → 400；*/* 放行", async () => {
    const noStream = await mcp.fetch(
      makeMcpRequest("{}", { accept: "application/json" }),
      mockEnv,
      mockExecutionCtx
    );
    expect(noStream.status).toBe(400);
    const noJson = await mcp.fetch(
      makeMcpRequest("{}", { accept: "text/event-stream" }),
      mockEnv,
      mockExecutionCtx
    );
    expect(noJson.status).toBe(400);
    const wildcard = await mcp.fetch(
      makeMcpRequest(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }), { accept: "*/*" }),
      mockEnv,
      mockExecutionCtx
    );
    expect(wildcard.status).toBe(200);
  });

  test("MCP-Protocol-Version 头：受支持放行，旧未知 400（上游 5 版本文案逐字），>=2026-07-28 放行", async () => {
    const supported = await mcp.fetch(
      makeMcpRequest(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }), {
        "mcp-protocol-version": "2025-11-25",
      }),
      mockEnv,
      mockExecutionCtx
    );
    expect(supported.status).toBe(200);
    const unsupported = await mcp.fetch(
      makeMcpRequest("{}", { "mcp-protocol-version": "1999-01-01" }),
      mockEnv,
      mockExecutionCtx
    );
    expect(unsupported.status).toBe(400);
    expect(unsupported.headers.get("content-type")).toContain("text/plain");
    await expect(unsupported.text()).resolves.toBe(
      "Bad Request: Unsupported protocol version (supported versions: 2026-07-28,2025-11-25,2025-06-18,2025-03-26,2024-11-05)\n"
    );
    const newProtocolHeader = await mcp.fetch(
      makeMcpRequest(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }), {
        "mcp-protocol-version": "2026-07-28",
      }),
      mockEnv,
      mockExecutionCtx
    );
    expect(newProtocolHeader.status).toBe(200);
  });
});

describe("POST /mcp tools/call send_message（业务复用与 extras 映射）", () => {
  beforeEach(() => {
    mockRequireApp.mockResolvedValue({ userId: 1, resourceId: 5, tokenType: "app", isAdmin: false });
  });

  test("markdown+click_url+big_image_url → extras 精确形态落库；title/priority 缺省=应用名/默认优先级", async () => {
    const response = await mcp.fetch(
      makeMcpRequest(
        makeToolsCallEnvelope({
          message: "**backup** done",
          markdown: true,
          click_url: "https://example.com",
          big_image_url: "https://example.com/image.png",
        }),
        { "x-gotify-key": "Atoken" }
      ),
      mockEnv,
      mockExecutionCtx
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect((body as any).result.isError).toBeUndefined();
    expect((body as any).result.content[0]).toEqual({ type: "text", text: "Message sent (id 42)." });
    expect(mockInsertCalls).toHaveLength(1);
    expect(mockInsertCalls[0]).toMatchObject({
      appid: 5,
      userid: 1,
      message: "**backup** done",
      title: "Test App",
      priority: 5,
    });
    expect(JSON.parse(mockInsertCalls[0].extras)).toEqual({
      "client::display": { contentType: "text/markdown" },
      "client::notification": {
        click: { url: "https://example.com" },
        bigImageUrl: "https://example.com/image.png",
      },
    });
  });

  test("纯文本（title/priority 显式）→ extras 为 null", async () => {
    const response = await mcp.fetch(
      makeMcpRequest(makeToolsCallEnvelope({ message: "plain", title: "custom", priority: 8 })),
      mockEnv,
      mockExecutionCtx
    );
    expect(response.status).toBe(200);
    expect(mockInsertCalls[0]).toMatchObject({ message: "plain", title: "custom", priority: 8, extras: null });
  });

  test("空 message → tool error（上游文案逐字），不落库", async () => {
    const response = await mcp.fetch(
      makeMcpRequest(makeToolsCallEnvelope({ message: "" })),
      mockEnv,
      mockExecutionCtx
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect((body as any).result.isError).toBe(true);
    expect((body as any).result.content[0].text).toBe("message must not be empty");
    expect(mockDrizzle.insert).not.toHaveBeenCalled();
  });

  test("message 缺失 → tool error（笼统失败文案），不落库", async () => {
    const response = await mcp.fetch(makeMcpRequest(makeToolsCallEnvelope({})), mockEnv, mockExecutionCtx);
    const body = await response.json();
    expect((body as any).result.isError).toBe(true);
    expect((body as any).result.content[0].text).toBe("failed to send message");
    expect(mockDrizzle.insert).not.toHaveBeenCalled();
  });

  test("字段校验失败（title 非字符串）→ tool error（上游笼统文案），不落库", async () => {
    const response = await mcp.fetch(
      makeMcpRequest(makeToolsCallEnvelope({ message: "x", title: 123 })),
      mockEnv,
      mockExecutionCtx
    );
    const body = await response.json();
    expect((body as any).result.isError).toBe(true);
    expect((body as any).result.content[0].text).toBe("failed to send message");
    expect(mockDrizzle.insert).not.toHaveBeenCalled();
  });

  test("未知入参字段（schema additionalProperties:false）→ tool error，不落库", async () => {
    const response = await mcp.fetch(
      makeMcpRequest(makeToolsCallEnvelope({ message: "x", extras: { a: 1 } })),
      mockEnv,
      mockExecutionCtx
    );
    const body = await response.json();
    expect((body as any).result.isError).toBe(true);
    expect((body as any).result.content[0].text).toBe("failed to send message");
    expect(mockDrizzle.insert).not.toHaveBeenCalled();
  });

  test("createMessage 非 ok（应用不存在 404）→ tool error（上游笼统文案），无发布", async () => {
    mockAppCreateRow = null;
    const response = await mcp.fetch(
      makeMcpRequest(makeToolsCallEnvelope({ message: "x" })),
      mockEnv,
      mockExecutionCtx
    );
    const body = await response.json();
    expect((body as any).result.isError).toBe(true);
    expect((body as any).result.content[0].text).toBe("failed to send message");
    expect(mockExecutionCtx.waitUntil).not.toHaveBeenCalled();
  });
});
