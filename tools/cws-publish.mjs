// Uploads the Chrome zip to the Chrome Web Store and submits it for review (Chrome Web Store API v2).
// Run by .github/workflows/publish-chrome.yml after every successful Build on main (Jeff, 2026-12-08: "every time we
// build one, we always upload it"). Uses no packages.
//
// Env: CWS_SA_KEY_FILE (service-account JSON key; read from R2 by the workflow, never in the repo),
//      CWS_PUBLISHER_ID, CWS_ITEM_ID, CWS_ZIP (path to dist/edge-it-vault-<version>-chrome.zip),
//      CWS_VERSION (the manifest version in that zip), CWS_DRY_RUN=1 (decide only, upload nothing).
// What it does:
//   - Store already has this version (published, or waiting for review): nothing to do.
//   - Store has a newer version: stop (never goes backwards).
//   - An older version is waiting for review: leaves it alone (CWS_REPLACE_PENDING=1 cancels it first).
//   - Uploads, waits for the upload to finish, then publishes (goes live by itself once Google approves it).
import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";

const API = "https://chromewebstore.googleapis.com";
const SCOPE = "https://www.googleapis.com/auth/chromewebstore";

/** -1, 0 or 1, comparing dotted versions like 0.10.1 and 0.11.0 numerically. */
export function compareVersions(a, b) {
  const pa = String(a || "0")
    .split(".")
    .map((x) => parseInt(x, 10) || 0);
  const pb = String(b || "0")
    .split(".")
    .map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d < 0 ? -1 : 1;
  }
  return 0;
}

const versionOf = (rev) =>
  ((rev && rev.distributionChannels) || [])
    .map((c) => c.crxVersion)
    .filter(Boolean)
    .sort(compareVersions)
    .pop() || null;

/**
 * Decides what to do from the store's status. Returns { action: "skip" | "upload" | "stop", cancelFirst, reason }.
 */
export function plan(status, version, replacePending = false) {
  const published = versionOf(status && status.publishedItemRevisionStatus);
  const sub = status && status.submittedItemRevisionStatus;
  const submitted = versionOf(sub);
  const pending = sub && (sub.state === "PENDING_REVIEW" || sub.state === "STAGED");
  if (status && status.takenDown)
    return { action: "stop", reason: "the item is taken down in the store" };
  if (pending && submitted && compareVersions(submitted, version) === 0)
    return { action: "skip", reason: `${version} is already waiting for review` };
  if (pending && submitted && compareVersions(submitted, version) > 0)
    return {
      action: "stop",
      reason: `a newer version (${submitted}) is already waiting for review`,
    };
  if (published && compareVersions(published, version) >= 0)
    return {
      action: compareVersions(published, version) === 0 ? "skip" : "stop",
      reason: `the store already has ${published}`,
    };
  if (pending && !replacePending)
    return {
      action: "stop",
      reason: `${submitted || "an older version"} is still waiting for review; left alone`,
    };
  return {
    action: "upload",
    cancelFirst: !!pending,
    reason: pending
      ? `replacing ${submitted || "an older version"} that is waiting for review`
      : `store has ${published || "nothing"}`,
  };
}

const b64u = (b) => Buffer.from(b).toString("base64url");

/** Access token for the service account (JWT bearer grant). */
export async function accessToken(key, fetchFn = fetch, now = Math.floor(Date.now() / 1000)) {
  const head = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64u(
    JSON.stringify({
      iss: key.client_email,
      scope: SCOPE,
      aud: key.token_uri || "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const sig = createSign("RSA-SHA256")
    .update(head + "." + claims)
    .sign(key.private_key);
  const r = await fetchFn(key.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: head + "." + claims + "." + b64u(sig),
    }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token)
    throw new Error(
      `Google sign-in for the service account failed (${r.status}: ${d.error_description || d.error || "no token"})`,
    );
  return d.access_token;
}

export async function run(
  env,
  fetchFn = fetch,
  log = console.log,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
) {
  const { CWS_PUBLISHER_ID: pub, CWS_ITEM_ID: item, CWS_ZIP: zip, CWS_VERSION: version } = env;
  if (!pub || !item || !zip || !version)
    throw new Error("CWS_PUBLISHER_ID, CWS_ITEM_ID, CWS_ZIP and CWS_VERSION are required");
  const name = `publishers/${pub}/items/${item}`;
  const token = await accessToken(JSON.parse(readFileSync(env.CWS_SA_KEY_FILE, "utf8")), fetchFn);
  const call = async (method, url, body, headers = {}) => {
    const r = await fetchFn(url, {
      method,
      headers: { authorization: `Bearer ${token}`, ...headers },
      body,
    });
    const text = await r.text();
    let d = {};
    try {
      d = text ? JSON.parse(text) : {};
    } catch {
      d = { raw: text.slice(0, 300) };
    }
    if (!r.ok)
      throw new Error(
        `${method} ${url.replace(API, "")} -> ${r.status}: ${(d.error && d.error.message) || d.raw || "error"}`,
      );
    return d;
  };
  const status = () => call("GET", `${API}/v2/${name}:fetchStatus`);

  const p = plan(await status(), version, env.CWS_REPLACE_PENDING === "1");
  log(`Chrome Web Store: ${version}: ${p.action} (${p.reason})`);
  if (p.action !== "upload") return p;
  if (env.CWS_DRY_RUN === "1") {
    log("Dry run: nothing uploaded.");
    return { ...p, dryRun: true };
  }

  if (p.cancelFirst) {
    await call("POST", `${API}/v2/${name}:cancelSubmission`);
    log("Cancelled the older submission.");
  }
  let up = await call("POST", `${API}/upload/v2/${name}:upload`, readFileSync(zip), {
    "content-type": "application/zip",
  });
  let state = up.uploadState;
  for (let i = 0; state === "IN_PROGRESS" && i < 30; i++) {
    await sleep(10000);
    state = (await status()).lastAsyncUploadState;
  }
  if (state !== "SUCCEEDED") throw new Error(`upload did not finish (state ${state})`);
  if (up.crxVersion && compareVersions(up.crxVersion, version) !== 0)
    throw new Error(`store read version ${up.crxVersion}, expected ${version}`);
  log(`Uploaded ${version}.`);
  const pr = await call(
    "POST",
    `${API}/v2/${name}:publish`,
    JSON.stringify({ publishType: "DEFAULT_PUBLISH" }),
    { "content-type": "application/json" },
  );
  log(
    `Submitted for review: state ${pr.state || "?"}. It goes live by itself once Google approves it.`,
  );
  return { ...p, submitted: true, state: pr.state };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  run(process.env).catch((e) => {
    console.error(`::error::Chrome Web Store: ${e.message}`);
    process.exit(1);
  });
}
