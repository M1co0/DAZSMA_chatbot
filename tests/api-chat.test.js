const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/chat.js");

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    }
  };
}

async function invoke(method, body) {
  const response = createResponse();
  await handler({ method, body }, response);
  return response;
}

test("chat endpoint validates input and handles Groq responses safely", async () => {
  const originalKey = process.env.GROQ_API_KEY;
  const originalFetch = global.fetch;
  const originalAbortSignal = global.AbortSignal;
  const originalConsoleError = console.error;

  global.AbortSignal = { timeout: () => undefined };
  console.error = () => {};

  try {
    delete process.env.GROQ_API_KEY;
    assert.equal((await invoke("POST", { message: "Hello" })).statusCode, 500);

    process.env.GROQ_API_KEY = "test-key-not-real";
    assert.equal((await invoke("GET", {})).statusCode, 405);
    assert.equal((await invoke("POST", { message: " " })).statusCode, 400);
    assert.equal(
      (await invoke("POST", { message: "x".repeat(2001) })).statusCode,
      400
    );

    let forwardedRequest;
    global.fetch = async (url, options) => {
      forwardedRequest = { url, options };
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: "Hello from the test." } }]
        }),
        { status: 200 }
      );
    };

    const success = await invoke("POST", { message: "Hello" });
    assert.equal(success.statusCode, 200);
    assert.equal(success.body.reply, "Hello from the test.");
    assert.equal(
      forwardedRequest.options.headers.Authorization,
      "Bearer test-key-not-real"
    );
    assert.equal(
      JSON.parse(forwardedRequest.options.body).model,
      "openai/gpt-oss-20b"
    );
    assert.equal(
      JSON.parse(forwardedRequest.options.body).messages[1].content,
      "Hello"
    );
    const systemPrompt = JSON.parse(
      forwardedRequest.options.body
    ).messages[0].content;
    for (const fact of [
      "student-built information assistant prototype",
      "Inarawan, Antipolo City, Rizal",
      "formerly known as Joseph Marello Academy",
      "founded in 1978",
      "Rev. Fr. Guido Coletti, OSJ",
      "Oblates of Saint Joseph (OSJ)",
      "Mr. Osmond B. Baylen",
      "School Year 2025-2026",
      "Josephite-Marellian spirit",
      "nation-building",
      "preschool, elementary, junior high school (JHS), and senior high school (SHS)",
      "TVL (Home Economics track)",
      "Supreme Student Government (SSG)",
      "Marello Day",
      "OSJACAA",
      "OSJAA",
      "badminton, and table tennis",
      "April or May",
      "Good Moral Certificate",
      "Confirmation Certificate",
      "monthly or quarterly payment plans",
      "5% tuition discount",
      "100% discount for one of the twins",
      "10% for the second child",
      "40% for the third child",
      "70% for both the fourth and fifth child",
      "20% off tuition",
      "PHP 9,000",
      "PHP 14,000",
      "PHP 17,500",
      "Audio-Visual Room (AVR)",
      "multiple multi-story buildings",
      "Please reach out to us via our official Facebook page",
      "Do not imply authorization or endorsement"
    ]) {
      assert.ok(systemPrompt.toLowerCase().includes(fact.toLowerCase()), fact);
    }

    global.fetch = async () =>
      new Response(
        JSON.stringify({ error: { message: "private upstream detail" } }),
        { status: 401 }
      );
    const unauthorized = await invoke("POST", { message: "Hello" });
    assert.equal(unauthorized.statusCode, 502);
    assert.equal(
      JSON.stringify(unauthorized.body).includes("private upstream detail"),
      false
    );
    assert.match(unauthorized.body.error, /GROQ_API_KEY/);

    global.fetch = async () =>
      new Response(JSON.stringify({ error: { message: "model unavailable" } }), {
        status: 400
      });
    const invalidModel = await invoke("POST", { message: "Hello" });
    assert.equal(invalidModel.statusCode, 502);
    assert.match(invalidModel.body.error, /model or request is unavailable/i);

    global.fetch = async () => new Response("{}", { status: 429 });
    assert.equal((await invoke("POST", { message: "Hello" })).statusCode, 503);

    global.fetch = async () => {
      throw new Error("test network error");
    };
    assert.equal((await invoke("POST", { message: "Hello" })).statusCode, 502);
  } finally {
    if (originalKey === undefined) {
      delete process.env.GROQ_API_KEY;
    } else {
      process.env.GROQ_API_KEY = originalKey;
    }
    global.fetch = originalFetch;
    global.AbortSignal = originalAbortSignal;
    console.error = originalConsoleError;
  }
});
