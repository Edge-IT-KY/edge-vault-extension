// node --test tools/edge-publish.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { operationId, publishOutcome, uploadOutcome, run, API } from "./edge-publish.mjs";

test("operation id from a Location header", () => {
  assert.equal(
    operationId(
      "https://api.addons.microsoftedge.microsoft.com/v1/products/p/submissions/operations/abc-123",
    ),
    "abc-123",
  );
  assert.equal(operationId("abc-123"), "abc-123");
  assert.throws(() => operationId(null));
});

test("outcomes", () => {
  assert.equal(publishOutcome({ status: "Succeeded" }).result, "ok");
  assert.equal(
    publishOutcome({ status: "Failed", errorCode: "InProgressSubmission" }).result,
    "warn",
  );
  assert.equal(publishOutcome({ status: "Failed", errorCode: "NoModulesUpdated" }).result, "warn");
  assert.equal(
    publishOutcome({ status: "Failed", errorCode: "SubmissionValidationError", errors: ["x"] })
      .result,
    "fail",
  );
  assert.equal(uploadOutcome({ status: "Succeeded" }).result, "ok");
  assert.equal(
    uploadOutcome({
      status: "Failed",
      message: "The version must be greater than the current version",
    }).result,
    "warn",
  );
  assert.equal(uploadOutcome({ status: "Failed", message: "Manifest is invalid" }).result, "fail");
});

function setup(uploadOp, publishOp) {
  const dir = mkdtempSync(join(tmpdir(), "edge-"));
  const zip = join(dir, "x.zip");
  writeFileSync(zip, "PK-fake");
  const calls = [];
  let polls = 0;
  const res = (status, json, location) => ({
    status,
    ok: status < 300,
    headers: { get: (h) => (h.toLowerCase() === "location" ? location : null) },
    json: async () => json,
    text: async () => JSON.stringify(json || ""),
  });
  const fetchFn = async (url, init = {}) => {
    const path = String(url).replace(API, "");
    calls.push([init.method || "GET", path, init.headers]);
    if (init.method === "POST" && path.endsWith("/draft/package")) return res(202, null, "up-1");
    if (init.method === "POST") return res(202, null, `${API}${path}/operations/pub-1`);
    if (path.endsWith("/up-1"))
      return res(200, polls++ === 0 ? { status: "InProgress" } : uploadOp);
    return res(200, publishOp);
  };
  const env = {
    EDGE_PRODUCT_ID: "prod",
    EDGE_CLIENT_ID: "cid",
    EDGE_API_KEY: "key",
    EDGE_ZIP: zip,
    EDGE_VERSION: "0.12.1",
  };
  return { env, fetchFn, calls };
}
const quiet = () => {},
  nosleep = async () => {};

test("uploads, waits, submits", async () => {
  const { env, fetchFn, calls } = setup(
    { status: "Succeeded" },
    { status: "Succeeded", message: "ok" },
  );
  const r = await run(env, fetchFn, quiet, nosleep);
  assert.equal(r.result, "ok");
  assert.deepEqual(
    calls.map((c) => c[0] + " " + c[1]),
    [
      "POST /v1/products/prod/submissions/draft/package",
      "GET /v1/products/prod/submissions/draft/package/operations/up-1",
      "GET /v1/products/prod/submissions/draft/package/operations/up-1",
      "POST /v1/products/prod/submissions",
      "GET /v1/products/prod/submissions/operations/pub-1",
    ],
  );
  assert.equal(calls[0][2].Authorization, "ApiKey key");
  assert.equal(calls[0][2]["X-ClientID"], "cid");
});

test("review still running: warns, does not fail", async () => {
  const { env, fetchFn } = setup(
    { status: "Succeeded" },
    { status: "Failed", errorCode: "InProgressSubmission" },
  );
  assert.equal((await run(env, fetchFn, quiet, nosleep)).result, "warn");
});

test("bad package fails, no submit", async () => {
  const { env, fetchFn, calls } = setup(
    { status: "Failed", errorCode: "x", message: "Manifest is invalid" },
    null,
  );
  await assert.rejects(run(env, fetchFn, quiet, nosleep), /Manifest is invalid/);
  assert.ok(!calls.some((c) => c[0] === "POST" && c[1].endsWith("/submissions")));
});

test("dry run touches nothing", async () => {
  const { env, fetchFn, calls } = setup(null, null);
  assert.equal(
    (await run({ ...env, EDGE_DRY_RUN: "1" }, fetchFn, quiet, nosleep)).result,
    "dry-run",
  );
  assert.equal(calls.length, 0);
});
