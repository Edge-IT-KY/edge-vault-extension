// node --test tools/cws-publish.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createVerify } from "node:crypto";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compareVersions, plan, run } from "./cws-publish.mjs";

const rev = (state, v) => ({
  state,
  distributionChannels: [{ crxVersion: v, deployPercentage: 100 }],
});

test("versions compare numerically", () => {
  assert.equal(compareVersions("0.11.0", "0.10.1"), 1);
  assert.equal(compareVersions("0.9.0", "0.10.0"), -1);
  assert.equal(compareVersions("1.0", "1.0.0"), 0);
});

test("plan: upload, skip, stop, replace a pending older one", () => {
  assert.equal(
    plan({ publishedItemRevisionStatus: rev("PUBLISHED", "0.10.0") }, "0.11.0").action,
    "upload",
  );
  assert.equal(
    plan({ publishedItemRevisionStatus: rev("PUBLISHED", "0.11.0") }, "0.11.0").action,
    "skip",
  );
  assert.equal(
    plan({ publishedItemRevisionStatus: rev("PUBLISHED", "0.12.0") }, "0.11.0").action,
    "stop",
  );
  assert.equal(
    plan({ submittedItemRevisionStatus: rev("PENDING_REVIEW", "0.11.0") }, "0.11.0").action,
    "skip",
  );
  assert.equal(
    plan({ submittedItemRevisionStatus: rev("PENDING_REVIEW", "0.12.0") }, "0.11.0").action,
    "stop",
  );
  const p = plan(
    {
      publishedItemRevisionStatus: rev("PUBLISHED", "0.9.0"),
      submittedItemRevisionStatus: rev("PENDING_REVIEW", "0.10.0"),
    },
    "0.11.0",
    true,
  );
  assert.deepEqual([p.action, p.cancelFirst], ["upload", true]);
  assert.equal(plan({ takenDown: true }, "0.11.0").action, "stop");
  assert.equal(
    plan({ submittedItemRevisionStatus: rev("REJECTED", "0.10.1") }, "0.11.0").cancelFirst,
    false,
  );
});

function setup(status) {
  const dir = mkdtempSync(join(tmpdir(), "cws-"));
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const keyFile = join(dir, "key.json"),
    zip = join(dir, "x.zip");
  writeFileSync(
    keyFile,
    JSON.stringify({
      client_email: "sa@example.iam.gserviceaccount.com",
      private_key: privateKey.export({ type: "pkcs8", format: "pem" }),
      token_uri: "https://oauth2.googleapis.com/token",
    }),
  );
  writeFileSync(zip, "PK-fake");
  const calls = [];
  const fetchFn = async (url, init = {}) => {
    calls.push([
      init.method || "GET",
      String(url).replace("https://chromewebstore.googleapis.com", ""),
    ]);
    if (String(url).startsWith("https://oauth2.googleapis.com")) {
      const a = new URLSearchParams(init.body).get("assertion").split(".");
      assert.ok(
        createVerify("RSA-SHA256")
          .update(a[0] + "." + a[1])
          .verify(publicKey, Buffer.from(a[2], "base64url")),
      );
      assert.match(Buffer.from(a[1], "base64url").toString(), /chromewebstore/);
      return new Response(JSON.stringify({ access_token: "t" }));
    }
    assert.equal(init.headers.authorization, "Bearer t");
    if (url.endsWith(":fetchStatus")) return new Response(JSON.stringify(status));
    if (url.endsWith(":upload"))
      return new Response(JSON.stringify({ uploadState: "SUCCEEDED", crxVersion: "0.11.0" }));
    if (url.endsWith(":publish")) {
      assert.equal(JSON.parse(init.body).publishType, "DEFAULT_PUBLISH");
      return new Response(JSON.stringify({ state: "PENDING_REVIEW" }));
    }
    if (url.endsWith(":cancelSubmission")) return new Response("{}");
    return new Response("{}", { status: 404 });
  };
  const env = {
    CWS_SA_KEY_FILE: keyFile,
    CWS_PUBLISHER_ID: "pub",
    CWS_ITEM_ID: "item",
    CWS_ZIP: zip,
    CWS_VERSION: "0.11.0",
  };
  return { env, fetchFn, calls };
}

test("run: leaves an older pending review alone unless told to replace it", async () => {
  const s = setup({
    publishedItemRevisionStatus: rev("PUBLISHED", "0.9.0"),
    submittedItemRevisionStatus: rev("PENDING_REVIEW", "0.10.0"),
  });
  const r = await run(s.env, s.fetchFn, () => {});
  assert.equal(r.action, "stop");
  assert.equal(s.calls.length, 2); // sign-in and status only
});

test("run: cancels an older pending review, uploads, publishes", async () => {
  const s = setup({
    publishedItemRevisionStatus: rev("PUBLISHED", "0.9.0"),
    submittedItemRevisionStatus: rev("PENDING_REVIEW", "0.10.0"),
  });
  s.env.CWS_REPLACE_PENDING = "1";
  const r = await run(s.env, s.fetchFn, () => {});
  assert.equal(r.submitted, true);
  assert.deepEqual(
    s.calls.slice(1).map((c) => c[1]),
    [
      "/v2/publishers/pub/items/item:fetchStatus",
      "/v2/publishers/pub/items/item:cancelSubmission",
      "/upload/v2/publishers/pub/items/item:upload",
      "/v2/publishers/pub/items/item:publish",
    ],
  );
});

test("run: same version already in the store uploads nothing; dry run uploads nothing", async () => {
  const s = setup({ publishedItemRevisionStatus: rev("PUBLISHED", "0.11.0") });
  assert.equal((await run(s.env, s.fetchFn, () => {})).action, "skip");
  assert.equal(s.calls.filter((c) => /:upload|:publish$/.test(c[1])).length, 0);
  const d = setup({ publishedItemRevisionStatus: rev("PUBLISHED", "0.10.0") });
  assert.equal((await run({ ...d.env, CWS_DRY_RUN: "1" }, d.fetchFn, () => {})).dryRun, true);
  assert.equal(d.calls.filter((c) => /:upload|:publish$/.test(c[1])).length, 0);
});
