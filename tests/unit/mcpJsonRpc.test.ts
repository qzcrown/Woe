













import {
  handleMcpJsonRpcMessage,
  handleMcpJsonRpcParseFailure,
  MCP_PROTOCOL_VERSION,
  MCP_SERVER_NAME,
} from "../../src/utils/mcpJsonRpc";

const SERVER_VERSION = "1.3.10-test";

function makeDeps(overrides: Record<string, any> = {}) {
  return {
    serverVersion: SERVER_VERSION,
    appName: "Test App",
    callTool: jest.fn().mockResolvedValue({ text: "Message sent (id 1)." }),
    ...overrides,
  };
}

describe("mcpJsonRpc initialize", () => {
  test("client 支持版本内 → 回显请求版本 + 上游默认 capabilities + gotify serverInfo", async () => {
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: MCP_PROTOCOL_VERSION } },
      makeDeps()
    );
    expect(outcome.httpStatus).toBe(200);
    const body = JSON.parse(outcome.body!);
    expect(body.jsonrpc).toBe("2.0");
    expect(body.id).toBe(1);
    expect(body.result.protocolVersion).toBe(MCP_PROTOCOL_VERSION);
    expect(MCP_PROTOCOL_VERSION).toBe("2025-11-25");
    expect(body.result.capabilities).toEqual({ logging: {}, tools: { listChanged: true } });
    expect(body.result.serverInfo).toEqual({ name: MCP_SERVER_NAME, version: SERVER_VERSION });
    expect(MCP_SERVER_NAME).toBe("gotify");
  });

  test.each(["2025-06-18", "2025-03-26", "2024-11-05"])(
    "client 请求 legacy 版本 %s → 原样回显",
    async (version) => {
      const outcome = await handleMcpJsonRpcMessage(
        { jsonrpc: "2.0", id: "v", method: "initialize", params: { protocolVersion: version } },
        makeDeps()
      );
      const body = JSON.parse(outcome.body!);
      expect(body.result.protocolVersion).toBe(version);
    }
  );

  test("client 未知版本 → 回落最新支持版本 2025-11-25", async () => {
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: "s", method: "initialize", params: { protocolVersion: "1999-01-01" } },
      makeDeps()
    );
    const body = JSON.parse(outcome.body!);
    expect(body.id).toBe("s");
    expect(body.result.protocolVersion).toBe(MCP_PROTOCOL_VERSION);
  });

  test("initialize params 为空对象（无 protocolVersion）→ 按最新支持版本握手", async () => {
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 2, method: "initialize", params: {} },
      makeDeps()
    );
    expect(outcome.httpStatus).toBe(200);
    const body = JSON.parse(outcome.body!);
    expect(body.result.protocolVersion).toBe(MCP_PROTOCOL_VERSION);
  });

  test("initialize 缺 params 键 → 400 纯文本（对齐 go-sdk checkRequest）", async () => {
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 2, method: "initialize" },
      makeDeps()
    );
    expect(outcome.httpStatus).toBe(400);
    expect(outcome.contentType).toBe("text/plain; charset=utf-8");
    expect(outcome.body).toBe('invalid request: missing required "params"\n');
  });

  test("initialize params 为 null → 200 + JSON-RPC code 0（上游 unmarshalParams 路径实测形态）", async () => {
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 2, method: "initialize", params: null },
      makeDeps()
    );
    expect(outcome.httpStatus).toBe(200);
    const body = JSON.parse(outcome.body!);
    expect(body.error).toEqual({
      code: 0,
      message: 'handling \'initialize\': missing required "params"',
    });
  });

  test("initialize params 非对象（字符串/数组/数字）→ 200 + JSON-RPC code 0 unmarshal 错误", async () => {
    for (const params of ["x", [], 5]) {
      const outcome = await handleMcpJsonRpcMessage(
        { jsonrpc: "2.0", id: 2, method: "initialize", params },
        makeDeps()
      );
      expect(outcome.httpStatus).toBe(200);
      const body = JSON.parse(outcome.body!);
      expect(body.error.code).toBe(0);
      expect(body.error.message).toContain("handling 'initialize': unmarshaling");
    }
  });

  test("initialize protocolVersion 非字符串 → 200 + code 0 错误（非静默回落）", async () => {
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 2, method: "initialize", params: { protocolVersion: 123 } },
      makeDeps()
    );
    expect(outcome.httpStatus).toBe(200);
    const body = JSON.parse(outcome.body!);
    expect(body.error.code).toBe(0);
    expect(body.error.message).toContain("protocolVersion of type string");
  });

  test("initialize protocolVersion 为 null → 按最新 legacy 版本回落（上游同行为）", async () => {
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 2, method: "initialize", params: { protocolVersion: null } },
      makeDeps()
    );
    expect(outcome.httpStatus).toBe(200);
    const body = JSON.parse(outcome.body!);
    expect(body.result.protocolVersion).toBe(MCP_PROTOCOL_VERSION);
  });
});

describe("mcpJsonRpc notifications", () => {
  test.each([
    ["notifications/initialized", { jsonrpc: "2.0", method: "notifications/initialized" }],
    ["notifications/cancelled", { jsonrpc: "2.0", method: "notifications/cancelled", params: {} }],
  ])("%s（无 id 成员）→ 202 空 body", async (_name, message) => {
    const outcome = await handleMcpJsonRpcMessage(message, makeDeps());
    expect(outcome.httpStatus).toBe(202);
    expect(outcome.body).toBeNull();
  });
});

describe("mcpJsonRpc ping / logging", () => {
  test("ping → 200 + 空对象 result（上游 ServerSession.ping）", async () => {
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 10, method: "ping" },
      makeDeps()
    );
    expect(outcome.httpStatus).toBe(200);
    const body = JSON.parse(outcome.body!);
    expect(body.result).toEqual({});
  });

  test("logging/setLevel → 200 + 空对象 result（logging capability 已宣告）", async () => {
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 11, method: "logging/setLevel", params: { level: "debug" } },
      makeDeps()
    );
    expect(outcome.httpStatus).toBe(200);
    const body = JSON.parse(outcome.body!);
    expect(body.result).toEqual({});
  });
});

describe("mcpJsonRpc tools", () => {
  test("tools/list → 恰好一个 send_message，inputSchema 对齐上游字段", async () => {
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 3, method: "tools/list" },
      makeDeps()
    );
    const body = JSON.parse(outcome.body!);
    expect(body.result.tools).toHaveLength(1);
    const tool = body.result.tools[0];
    expect(tool.name).toBe("send_message");
    expect(tool.description).toBe('Send a push notification via Gotify as the application "Test App".');
    expect(tool.annotations).toEqual({ title: "Send message", destructiveHint: false });
    const schema = tool.inputSchema;
    expect(schema.type).toBe("object");
    expect(schema.required).toEqual(["message"]);
    expect(schema.$schema).toBeUndefined();
    expect(Object.keys(schema.properties).sort()).toEqual(
      ["big_image_url", "click_url", "markdown", "message", "priority", "title"].sort()
    );
    expect(schema.properties.message.type).toBe("string");
    expect(schema.properties.priority.type).toBe("integer");
    expect(schema.properties.markdown.type).toBe("boolean");
  });

  test("应用名含引号时 description 按 %q 形态转义", async () => {
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 12, method: "tools/list" },
      makeDeps({ appName: 'my "app"' })
    );
    const body = JSON.parse(outcome.body!);
    expect(body.result.tools[0].description).toBe(
      'Send a push notification via Gotify as the application "my \\"app\\"".'
    );
  });

  test("tools/call send_message → 分派 deps.callTool 并包成 text content", async () => {
    const callTool = jest.fn().mockResolvedValue({ text: "Message sent (id 42)." });
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "send_message", arguments: { message: "hi" } } },
      makeDeps({ callTool })
    );
    expect(callTool).toHaveBeenCalledWith("send_message", { message: "hi" });
    const body = JSON.parse(outcome.body!);
    expect(body.error).toBeUndefined();
    expect(body.result).toEqual({
      content: [{ type: "text", text: "Message sent (id 42)." }],
    });
  });

  test("tools/call 工具级错误 → 200 + isError:true result（非 JSON-RPC error）", async () => {
    const callTool = jest.fn().mockResolvedValue({ text: "message must not be empty", isError: true });
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "send_message", arguments: { message: "" } } },
      makeDeps({ callTool })
    );
    expect(outcome.httpStatus).toBe(200);
    const body = JSON.parse(outcome.body!);
    expect(body.error).toBeUndefined();
    expect(body.result.isError).toBe(true);
    expect(body.result.content[0].text).toBe("message must not be empty");
  });

  test("tools/call 未知工具名 → JSON-RPC -32602，不触达 callTool", async () => {
    const callTool = jest.fn();
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "list_messages", arguments: {} } },
      makeDeps({ callTool })
    );
    expect(callTool).not.toHaveBeenCalled();
    const body = JSON.parse(outcome.body!);
    expect(body.error.code).toBe(-32602);
    expect(body.error.message).toBe('unknown tool "list_messages"');
  });

  test("tools/call 缺 params.name → JSON-RPC -32602", async () => {
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 7, method: "tools/call", params: {} },
      makeDeps()
    );
    const body = JSON.parse(outcome.body!);
    expect(body.error.code).toBe(-32602);
  });
});

describe("mcpJsonRpc 协议错误", () => {
  test("未知方法（有 id）→ JSON-RPC -32601", async () => {
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 8, method: "resources/list" },
      makeDeps()
    );
    expect(outcome.httpStatus).toBe(200);
    const body = JSON.parse(outcome.body!);
    expect(body.error.code).toBe(-32601);
  });

  test.each([
    ["null", null],
    ["字符串", "hello"],
    ["数组（batch 已被 2025-06 spec 移除）", [{ jsonrpc: "2.0", id: 1, method: "initialize" }]],
  ])("非对象消息（%s）→ 400 + JSON-RPC -32600", async (_name, message) => {
    const outcome = await handleMcpJsonRpcMessage(message, makeDeps());
    expect(outcome.httpStatus).toBe(400);
    const body = JSON.parse(outcome.body!);
    expect(body.error.code).toBe(-32600);
  });

  test.each([
    ["缺 method", { jsonrpc: "2.0", id: 1 }],
    ["缺 jsonrpc", { id: 1, method: "tools/list" }],
    ["method 非字符串", { jsonrpc: "2.0", id: 1, method: 123 }],
  ])("非法 JSON-RPC envelope（%s）→ 400 + -32600", async (_name, message) => {
    const outcome = await handleMcpJsonRpcMessage(message, makeDeps());
    expect(outcome.httpStatus).toBe(400);
    const body = JSON.parse(outcome.body!);
    expect(body.error.code).toBe(-32600);
  });

  test("parse 失败 → 400 + -32700", () => {
    const outcome = handleMcpJsonRpcParseFailure();
    expect(outcome.httpStatus).toBe(400);
    const body = JSON.parse(outcome.body!);
    expect(body.error.code).toBe(-32700);
  });

  test("callTool 抛异常 → JSON-RPC -32603，不泄漏内部错误细节", async () => {
    const callTool = jest.fn().mockRejectedValue(new Error("DB connection string leaked"));
    const outcome = await handleMcpJsonRpcMessage(
      { jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "send_message", arguments: { message: "x" } } },
      makeDeps({ callTool })
    );
    const body = JSON.parse(outcome.body!);
    expect(body.error.code).toBe(-32603);
    expect(body.error.message).not.toContain("leaked");
  });
});
