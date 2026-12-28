import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const origin = "https://localhost";
const limiter = { limit: async () => ({ success: true }) };
const request = (path, body, method = "POST", headers = {}) => new Request("https://gateway.test" + path, {
  method,
  headers: { ...(body ? { "content-type": "application/json" } : {}), "x-hasale-token": "test-gateway-token", Origin: origin, ...headers },
  body: body ? JSON.stringify(body) : undefined
});

test("health reports gateway without leaking secrets", async () => {
  const response = await worker.fetch(new Request("https://gateway.test/health"), {}, {});
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.configured, false);
  assert.equal(body.service, "HASALE AI Gateway");
});

test("rejects unapproved browser origins", async () => {
  const response = await worker.fetch(new Request("https://gateway.test/v1/chat", {
    method: "POST", headers: { Origin: "https://attacker.example", "content-type": "application/json" }, body: "{}"
  }), {}, {});
  assert.equal(response.status, 403);
});

test("allows Capacitor CORS preflight", async () => {
  const response = await worker.fetch(new Request("https://gateway.test/v1/chat", {
    method: "OPTIONS", headers: { Origin: origin }
  }), {}, {});
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), origin);
});

test("validates chat input before contacting OpenAI", async () => {
  const response = await worker.fetch(request("/v1/chat", { message: "", context: {} }), { AI_ACCESS_TOKEN: "test-gateway-token", AI_LIMITER: limiter }, {});
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /3.000 ký tự/);
});

test("chat uses server-side key and returns answer without exposing provider response", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(String(url), "https://api.openai.com/v1/responses");
    assert.match(options.headers.authorization, /^Bearer server-only-test-key$/);
    const payload = JSON.parse(options.body);
    assert.equal(payload.store, false);
    return new Response(JSON.stringify({ output_text: "Xin chào HASALE." }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const response = await worker.fetch(request("/v1/chat", { message: "Xin chào", context: { sales: { currentRevenue: 1000 } } }), { OPENAI_API_KEY: "server-only-test-key", AI_ACCESS_TOKEN: "test-gateway-token", AI_LIMITER: limiter }, {});
    assert.equal(response.status, 200);
    assert.equal((await response.json()).answer, "Xin chào HASALE.");
  } finally { globalThis.fetch = originalFetch; }
});

test("OCR returns review-required draft and never writes business data", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    const payload = JSON.parse(options.body);
    assert.equal(payload.store, false);
    return new Response(JSON.stringify({ output_text: '{"document_type":"invoice","total":120000}' }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const response = await worker.fetch(request("/v1/ocr", {
      filename: "invoice.png", mimeType: "image/png", dataUrl: "data:image/png;base64,aGVsbG8="
    }), { OPENAI_API_KEY: "server-only-test-key", AI_ACCESS_TOKEN: "test-gateway-token", AI_LIMITER: limiter }, {});
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.reviewRequired, true);
    assert.equal(body.extracted.total, 120000);
  } finally { globalThis.fetch = originalFetch; }
});

test("rejects invalid OCR mime types", async () => {
  const response = await worker.fetch(request("/v1/ocr", { filename: "bad.exe", mimeType: "application/octet-stream", dataUrl: "x" }), { AI_ACCESS_TOKEN: "test-gateway-token", AI_LIMITER: limiter }, {});
  assert.equal(response.status, 400);
});

test("rejects AI calls without the revocable gateway token", async () => {
  const response = await worker.fetch(new Request("https://gateway.test/v1/chat", {
    method: "POST", headers: { Origin: origin, "content-type": "application/json" }, body: JSON.stringify({ message: "hello", context: {} })
  }), { OPENAI_API_KEY: "server-only-test-key", AI_ACCESS_TOKEN: "expected-token", AI_LIMITER: limiter }, {});
  assert.equal(response.status, 401);
});

test("online insight endpoint returns analytics analysis", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    const payload = JSON.parse(options.body);
    assert.equal(payload.store, false);
    return new Response(JSON.stringify({ output_text: "Doanh thu tăng; cần theo dõi biên lợi nhuận." }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const response = await worker.fetch(request("/v1/insight", { kind: "analytics", context: { sales: { currentRevenue: 120000 } } }), {
      OPENAI_API_KEY: "server-only-test-key", AI_ACCESS_TOKEN: "test-gateway-token", AI_LIMITER: limiter
    }, {});
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.kind, "analytics");
    assert.match(body.insight, /Doanh thu tăng/);
  } finally { globalThis.fetch = originalFetch; }
});

test("browser health requires the configured gateway token", async () => {
  const bad = await worker.fetch(new Request("https://gateway.test/health", {
    headers: { Origin: origin, "x-hasale-token": "wrong-token" }
  }), { OPENAI_API_KEY: "server-only-test-key", AI_ACCESS_TOKEN: "expected-token" }, {});
  assert.equal(bad.status, 401);
  const good = await worker.fetch(new Request("https://gateway.test/health", {
    headers: { Origin: origin, "x-hasale-token": "expected-token" }
  }), { OPENAI_API_KEY: "server-only-test-key", AI_ACCESS_TOKEN: "expected-token" }, {});
  assert.equal(good.status, 200);
  assert.equal((await good.json()).configured, true);
});

\ntest("Gemini chat uses server-side Gemini key and provider selection", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.match(String(url), /generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-3\.8-flash:generateContent$/);
    assert.equal(options.headers["x-goog-api-key"], "server-only-gemini-key");
    const payload = JSON.parse(options.body);
    assert.equal(payload.contents[0].role, "user");
    assert.match(payload.systemInstruction.parts[0].text, /HASALE/);
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Gemini đã phân tích." }] } }] }), { status: 200 });
  };
  try {
    const response = await worker.fetch(request("/v1/chat", { provider: "gemini", message: "Phân tích", context: {} }), {
      GEMINI_API_KEY: "server-only-gemini-key", AI_ACCESS_TOKEN: "test-gateway-token", AI_LIMITER: limiter
    }, {});
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.answer, "Gemini đã phân tích.");
    assert.equal(body.provider, "gemini");
  } finally { globalThis.fetch = originalFetch; }
});

test("Gemini OCR sends inline media and still requires human review", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    const payload = JSON.parse(options.body);
    assert.equal(payload.contents[0].parts[1].inlineData.mimeType, "image/png");
    assert.equal(payload.contents[0].parts[1].inlineData.data, "aGVsbG8=");
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"total":120000}' }] } }] }), { status: 200 });
  };
  try {
    const response = await worker.fetch(request("/v1/ocr", {
      provider: "gemini", filename: "invoice.png", mimeType: "image/png", dataUrl: "data:image/png;base64,aGVsbG8="
    }), { GEMINI_API_KEY: "server-only-gemini-key", AI_ACCESS_TOKEN: "test-gateway-token", AI_LIMITER: limiter }, {});
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.reviewRequired, true);
    assert.equal(body.extracted.total, 120000);
    assert.equal(body.provider, "gemini");
  } finally { globalThis.fetch = originalFetch; }
});

test("health reports OpenAI and Gemini configuration independently", async () => {
  const response = await worker.fetch(new Request("https://gateway.test/health", {
    headers: { Origin: origin, "x-hasale-token": "test-gateway-token" }
  }), { OPENAI_API_KEY: "openai-key", GEMINI_API_KEY: "gemini-key", AI_ACCESS_TOKEN: "test-gateway-token" }, {});
  const body = await response.json();
  assert.equal(body.configured, true);
  assert.deepEqual(body.providers, { openai: true, gemini: true });
});
