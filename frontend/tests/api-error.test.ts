import assert from "node:assert/strict";
import { test } from "node:test";
import { apiErrorMessage, apiErrorStatus } from "../app/utils/api-error.ts";

// Shaped like ofetch's FetchError: `request` is always set, `response` and
// `data` only when the server answered.
const answered = (status: number, message: unknown) => ({
  request: "/api/x",
  response: { status },
  statusCode: status,
  data: { status_code: status, message, timestamp: "2026-12-15T00:00:00.000Z" },
});

test("a single server message becomes a sentence", () => {
  assert.equal(apiErrorMessage(answered(401, "Invalid email or password"), "Failed"), "Invalid email or password.");
  assert.equal(apiErrorMessage(answered(409, "Email is already registered"), "Failed"), "Email is already registered.");
});

test("a validation list (400) is joined into sentences", () => {
  const error = answered(400, ["email must be an email", "password must be longer than or equal to 8 characters"]);
  assert.equal(
    apiErrorMessage(error, "Failed"),
    "Email must be an email. Password must be longer than or equal to 8 characters.",
  );
});

test("429 gets a friendly message whatever the body says", () => {
  assert.equal(apiErrorMessage(answered(429, "ThrottlerException: Too Many Requests"), "Failed"), "Too many attempts. Please wait a minute and try again.");
});

test("no response means the server could not be reached", () => {
  assert.match(apiErrorMessage({ request: "/api/x", data: undefined }, "Failed"), /Can't reach the server/);
});

test("anything else falls back", () => {
  assert.equal(apiErrorMessage(new Error("boom"), "Failed to log in."), "Failed to log in.");
  assert.equal(apiErrorMessage(answered(500, ""), "Failed to log in."), "Failed to log in.");
  assert.equal(apiErrorMessage(null, "Failed"), "Failed");
});

test("status is read from the response", () => {
  assert.equal(apiErrorStatus(answered(404, "Not found")), 404);
  assert.equal(apiErrorStatus(new Error("x")), null);
});
