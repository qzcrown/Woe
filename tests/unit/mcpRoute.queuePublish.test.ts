







const mockPublishOutboxJobs = jest.fn().mockResolvedValue(undefined);
const mockGetPendingJobIdsByMessage = jest.fn().mockResolvedValue([10, 11]);
const mockCreateMessage = jest.fn().mockResolvedValue(
  new Response(JSON.stringify({ id: 101, appid: 42, message: "hello" }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  })
);

jest.mock("../../src/drizzle/index.ts", () => ({
  createDrizzle: jest.fn(() => ({
    __name: "drizzle-mock",

    select: jest.fn().mockImplementation(() => ({
      from: () => ({
        where: () => ({
          get: () => Promise.resolve({ name: "Test App" }),
        }),
      }),
    })),
  })),
}));

jest.mock("../../src/middleware/auth.ts", () => ({
  Authenticator: jest.fn().mockImplementation(() => ({
    requireApp: jest.fn().mockResolvedValue({ tokenType: "app", userId: 7, resourceId: 42, isAdmin: false }),
    authenticateBasic: jest.fn().mockResolvedValue(null),
  })),
}));

jest.mock("../../src/handlers/messageHandlers.ts", () => ({
  ...jest.requireActual("../../src/handlers/messageHandlers.ts"),
  MessageHandlers: jest.fn().mockImplementation(() => ({
    createMessage: mockCreateMessage,
  })),
}));

jest.mock("../../src/services/push/outboxService.ts", () => ({
  PushOutboxService: jest.fn().mockImplementation(() => ({
    getPendingJobIdsByMessage: mockGetPendingJobIdsByMessage,
  })),
}));

jest.mock("../../src/services/push/queuePublisher.ts", () => ({
  publishOutboxJobs: (...args: any[]) => mockPublishOutboxJobs(...args),
}));

jest.mock("../../src/services/writeGateService.ts", () => ({
  isEnqueueWritePaused: jest.fn().mockResolvedValue(false),
  ENQUEUE_WRITE_GATE_KEY: "enqueue_write_gate",
  ENQUEUE_WRITE_GATE_PAUSED: "paused",
}));

import { mcp } from "../../src/routes/mcp";
import { MessageHandlers } from "../../src/handlers/messageHandlers";

function makeToolsCall() {
  return new Request("http://localhost/", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "x-gotify-key": "app-token",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "send_message", arguments: { message: "hello" } },
    }),
  });
}

describe("mcp route queue publish", () => {
  test("成功创建消息 → waitUntil 发布属主 outbox 待处理任务", async () => {
    const waitUntilMock = jest.fn((promise: Promise<unknown>) => promise);
    const response = await mcp.fetch(
      makeToolsCall(),
      { DB: {} as any, PUSH_QUEUE: {} as any } as any,
      { waitUntil: waitUntilMock, passThroughOnException: jest.fn() } as any
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect((body as any).result.content[0].text).toBe("Message sent (id 101).");
    expect(waitUntilMock).toHaveBeenCalledTimes(1);
    await waitUntilMock.mock.calls[0][0];
    expect(mockGetPendingJobIdsByMessage).toHaveBeenCalledWith(7, 101);
    expect(mockPublishOutboxJobs).toHaveBeenCalledWith(
      expect.anything(),
      [10, 11],
      expect.objectContaining({ traceId: expect.any(String) })
    );

    const ctorArgs = (MessageHandlers as unknown as jest.Mock).mock.calls.at(-1)!;
    expect(ctorArgs[2]).toBeTruthy();
    expect(typeof ctorArgs[3]).toBe("function");
  });

  test("PUSH_QUEUE 未配置 → 不注册发布（纯 D1 路径）", async () => {
    const waitUntilMock = jest.fn();
    const response = await mcp.fetch(
      makeToolsCall(),
      { DB: {} as any } as any,
      { waitUntil: waitUntilMock, passThroughOnException: jest.fn() } as any
    );
    expect(response.status).toBe(200);
    expect(waitUntilMock).not.toHaveBeenCalled();
  });

  test("工具级错误（空 message）→ 不触发发布", async () => {
    mockCreateMessage.mockClear();
    mockCreateMessage.mockResolvedValue(
      new Response("should-not-be-called", { status: 500 })
    );
    const waitUntilMock = jest.fn();
    const request = new Request("http://localhost/", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "x-gotify-key": "app-token",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "send_message", arguments: { message: "" } },
      }),
    });
    const response = await mcp.fetch(
      request,
      { DB: {} as any, PUSH_QUEUE: {} as any } as any,
      { waitUntil: waitUntilMock, passThroughOnException: jest.fn() } as any
    );
    const body = await response.json();
    expect((body as any).result.isError).toBe(true);
    expect(waitUntilMock).not.toHaveBeenCalled();
    expect(mockCreateMessage).not.toHaveBeenCalled();
  });
});
