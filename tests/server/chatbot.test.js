import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { once } from "node:events";
import { after, before, test } from "node:test";
import express from "express";
import { createChatbotRouter } from "../../server/chatbot.js";

let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/chatbot", createChatbotRouter({ apiKey: "" }));
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}/api/chatbot`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

async function ask(question) {
  return fetch(`${baseUrl}/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-LMS-Request": "1" },
    body: JSON.stringify({ question }),
  });
}

test("answers supported LMS questions from MCP without a model key and cites the source page", async () => {
  for (const [question, expected, page] of [
    ["What is LMS-01?", "Course details include a lesson outline.", 2],
    [
      "Can I enroll in a free course?",
      "Signed-in learners can enroll in free courses.",
      2,
    ],
    [
      "What is LMS-03?",
      "Progress is retained after a refresh and on a second device.",
      3,
    ],
    [
      "Can I change my display name?",
      "Let learners edit their display name",
      3,
    ],
    ["What is LMS-05?", "Publish the LMS support email", 3],
    [
      "What are the illustrative course prices?",
      "Illustrative prices in USD for planning.",
      2,
    ],
  ]) {
    const response = await ask(question);
    assert.equal(response.status, 200, question);
    const result = await response.json();
    assert.ok(result.answer.includes(expected), question);
    assert.deepEqual(result.pages, [page], question);
  }
});

test("returns the exact fallback for personal, unsupported, and unrelated questions", async () => {
  for (const question of [
    "What are my courses?",
    "What is the support email address?",
    "What is the approved price of SQL Essentials?",
    "Who won the World Cup?",
  ]) {
    const response = await ask(question);
    assert.equal(response.status, 200, question);
    assert.deepEqual(
      await response.json(),
      { answer: "Answer not available", pages: [] },
      question,
    );
  }
});

test("serves the same PDF that the chatbot cites", async () => {
  const response = await fetch(`${baseUrl}/source`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /^application\/pdf\b/);
  const expected = await readFile(new URL("../../LMSPrd.pdf", import.meta.url));
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), expected);
});
