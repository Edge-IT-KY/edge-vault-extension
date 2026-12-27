// Uploads the Edge zip to Microsoft Edge Add-ons and submits it for certification (Edge Add-ons API v1.1).
// Run by .github/workflows/publish-edge.yml, which is started by the once-a-day release or by hand, like the Chrome one.
// Uses no packages.
// The very first version must be submitted by hand in Partner Center; this only updates an existing product.
//
// Env: EDGE_PRODUCT_ID (Partner Center > the extension > Extension overview > Product ID; not a secret),
//      EDGE_CLIENT_ID + EDGE_API_KEY (Partner Center > Microsoft Edge > Publish API; GitHub secrets, never in the repo),
//      EDGE_ZIP (dist/edge-it-vault-<version>-edge.zip), EDGE_VERSION, EDGE_NOTES (certification notes, optional),
//      EDGE_DRY_RUN=1 (check the settings only, upload nothing).
// What it does: uploads the zip as the new draft, waits for it to be processed, then submits the draft.
//   - A submission is still in review (InProgressSubmission): warns and stops; run the workflow again once it is out.
//   - Nothing new to publish (NoModulesUpdated, or the store already has this version): warns, nothing to do.
//   - Anything else that fails: the run fails with Microsoft's message.
import { readFileSync } from "node:fs";

export const API = "https://api.addons.microsoftedge.microsoft.com";

/** The operation id from a 202's Location header (a full URL or a path ending in the id). */
export function operationId(location) {
  const id = String(location || "")
    .split("?")[0]
    .replace(/\/+$/, "")
    .split("/")
    .pop();
  if (!id) throw new Error("Microsoft did not return an operation id (no Location header)");
  return id;
}

const SOFT_PUBLISH = {
  InProgressSubmission:
    "an earlier version is still in Microsoft's review; run this workflow again once that review ends",
  NoModulesUpdated: "nothing new to publish (Edge Add-ons already has this package)",
  UnpublishInProgress: "the extension is being unpublished in Partner Center",
};

/** "ok", "warn" or "fail" for a finished publish operation. */
export function publishOutcome(op) {
  if (op.status === "Succeeded") return { result: "ok", reason: op.message || "submitted" };
  if (SOFT_PUBLISH[op.errorCode]) return { result: "warn", reason: SOFT_PUBLISH[op.errorCode] };
  return {
    result: "fail",
    reason:
      `${op.errorCode || "error"}: ${op.message || ""} ${(op.errors || []).join("; ")}`.trim(),
  };
}

/** Same for the draft upload; a version that is not newer than the store's is not an error. */
export function uploadOutcome(op) {
  if (op.status === "Succeeded") return { result: "ok", reason: op.message || "uploaded" };
  const text = `${op.message || ""} ${(op.errors || []).map((e) => (typeof e === "string" ? e : JSON.stringify(e))).join("; ")}`;
  if (/version/i.test(text) && /(greater|higher|already|same|exist)/i.test(text))
    return {
      result: "warn",
      reason: `the store already has this version or a newer one (${text.trim()})`,
    };
  if (/in ?progress|in review|under review/i.test(text))
    return {
      result: "warn",
      reason: `an earlier version is still in Microsoft's review (${text.trim()})`,
    };
  return { result: "fail", reason: `${op.errorCode || "error"}: ${text.trim()}` };
}

async function poll(url, headers, fetchFn, sleep, label, log) {
  for (let i = 0; i < 60; i++) {
    const r = await fetchFn(url, { headers });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`${label}: status check failed (${r.status} ${JSON.stringify(d)})`);
    if (d.status && d.status !== "InProgress") return d;
    if (i % 6 === 0) log(`${label}: still in progress...`);
    await sleep(10000);
  }
  throw new Error(`${label}: Microsoft did not finish within 10 minutes`);
}

export async function run(
  env,
  fetchFn = fetch,
  log = console.log,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
) {
  const {
    EDGE_PRODUCT_ID: product,
    EDGE_CLIENT_ID: client,
    EDGE_API_KEY: key,
    EDGE_ZIP: zip,
    EDGE_VERSION: version,
  } = env;
  if (!product || !client || !key || !zip || !version)
    throw new Error(
      "EDGE_PRODUCT_ID, EDGE_CLIENT_ID, EDGE_API_KEY, EDGE_ZIP and EDGE_VERSION are required",
    );
  const auth = { Authorization: `ApiKey ${key}`, "X-ClientID": client };
  const base = `${API}/v1/products/${encodeURIComponent(product)}/submissions`;
  const body = readFileSync(zip);
  if (env.EDGE_DRY_RUN === "1") {
    log(
      `Dry run: would upload ${zip} (${version}, ${body.length} bytes) to Edge Add-ons product ${product} and submit it.`,
    );
    return { result: "dry-run" };
  }

  log(`Uploading ${version} to Edge Add-ons...`);
  const up = await fetchFn(`${base}/draft/package`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/zip" },
    body,
  });
  if (up.status !== 202)
    throw new Error(`Upload refused (${up.status}: ${await up.text().catch(() => "")})`);
  const upOp = await poll(
    `${base}/draft/package/operations/${operationId(up.headers.get("location"))}`,
    auth,
    fetchFn,
    sleep,
    "Upload",
    log,
  );
  const u = uploadOutcome(upOp);
  if (u.result !== "ok") {
    if (u.result === "fail") throw new Error(`Upload failed: ${u.reason}`);
    log(`::warning::Edge Add-ons: ${u.reason}`);
    return u;
  }
  log(u.reason);

  const notes =
    env.EDGE_NOTES || `Edge IT Vault ${version}. Same code as the Chrome Web Store version.`;
  const pub = await fetchFn(base, {
    method: "POST",
    headers: { ...auth, "Content-Type": "text/plain" },
    body: notes,
  });
  if (pub.status !== 202)
    throw new Error(`Submit refused (${pub.status}: ${await pub.text().catch(() => "")})`);
  const p = publishOutcome(
    await poll(
      `${base}/operations/${operationId(pub.headers.get("location"))}`,
      auth,
      fetchFn,
      sleep,
      "Submit",
      log,
    ),
  );
  if (p.result === "fail") throw new Error(`Submit failed: ${p.reason}`);
  log(
    p.result === "ok"
      ? `Submitted ${version} for Microsoft certification: ${p.reason}`
      : `::warning::Edge Add-ons: ${p.reason}`,
  );
  return p;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  run(process.env).catch((e) => {
    console.error(`::error::${e.message}`);
    process.exit(1);
  });
}
