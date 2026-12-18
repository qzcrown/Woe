











jest.mock("file-type", () => ({
  fileTypeFromBuffer: jest.fn()
}), { virtual: true });

import worker from "../../src/index";

jest.mock("../../src/services/migrationRunner.ts", () => ({
  MigrationRunner: class {
    async runPendingMigrations() {}
  },
}));


function createStatementStub() {
  const stmt: Record<string, unknown> = {};
  stmt.run = () => Promise.resolve({ results: [], success: true });
  stmt.all = () => Promise.resolve({ results: [] });
  stmt.first = () => Promise.resolve(null);
  stmt.bind = () => stmt;
  return stmt;
}

function createEnvStub(withAssets: boolean) {
  const env: Record<string, unknown> = {
    DB: { prepare: () => createStatementStub() }
  };
  if (withAssets) {
    env.ASSETS = { fetch: jest.fn() };
  }
  return env as any;
}

const ctxStub = { waitUntil: () => {}, passThroughOnException: () => {} } as any;

function mcpInitializeRequest() {
  return new Request("https://woe.example/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-06-18" },
    }),
  });
}

async function expectReachesBackendMcpRoute(res: Response) {
  const text = await res.text();


  expect(text).not.toContain("Frontend asset not found");

  expect(text).not.toContain("Endpoint not found");


  expect(res.status).toBe(401);
  expect(res.headers.get("content-type")).toContain("application/json");
  expect(JSON.parse(text)).toEqual({
    error: "Unauthorized",
    errorCode: 401,
    errorDescription:
      "you need to provide a valid access token or user credentials to access this api"
  });
}

describe("worker entry routing for POST /mcp", () => {
  test("root-path POST /mcp without ASSETS binding reaches the backend mcp route", async () => {
    const res = await worker.fetch(mcpInitializeRequest(), createEnvStub(false), ctxStub);
    await expectReachesBackendMcpRoute(res);
  });

  test("with ASSETS binding, root-path POST /mcp never calls ASSETS.fetch", async () => {
    const env = createEnvStub(true);
    const res = await worker.fetch(mcpInitializeRequest(), env, ctxStub);
    await expectReachesBackendMcpRoute(res);
    expect(env.ASSETS.fetch).not.toHaveBeenCalled();
  });
});
