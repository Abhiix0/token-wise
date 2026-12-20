import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { execFile, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";

const run = promisify(execFile);
const suffix = randomBytes(5).toString("hex");
const network = "tokenwise-p05-" + suffix;
const database = network + "-db";
const gateway = network + "-rpc";
const secret = randomBytes(36).toString("base64url");
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let origin;

function token(role) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const data = encode({ alg: "HS256", typ: "JWT" }) + "." + encode({ role, exp: Math.floor(Date.now() / 1000) + 900 });
  return data + "." + createHmac("sha256", secret).update(data).digest("base64url");
}
const service = token("service_role");

async function docker(...args) { return (await run("docker", args, { timeout: 240_000 })).stdout.trim(); }
const sql = (command) => docker("exec", database, "psql", "-U", "postgres", "-XqAt", "-v", "ON_ERROR_STOP=1", "-c", command);
async function waitFor(check) {
  for (let index=0; index<40; index++) {
    try { if (await check()) return; } catch { /* Container is still starting. */ }
    await pause(500);
  }
  throw new Error("The isolated service failed to start.");
}
async function rpc(name, args, jwt = service) {
  return fetch(origin + "/rpc/" + name, {
    method: "POST", signal: AbortSignal.timeout(10_000),
    headers: { Authorization: "Bearer " + jwt, "Content-Type": "application/json" }, body: JSON.stringify(args),
  });
}
async function call(name, args) {
  const response = await rpc(name, args);
  if (!response.ok) throw new Error(name + " failed with HTTP " + response.status + ": " + await response.text());
  return response.json();
}
const hash = () => randomBytes(32).toString("hex");
const payload = {
  version: 1, analysisVersion: "2", catalogVersion: "synthetic", status: "complete", savingsStatus: "zero-evaluated",
  totals: null, partial: null, waterfall: [], meterline: null, workloads: [{ id: "1" }], models: {}, sources: {},
};

async function admission(fingerprint = hash()) {
  const args = { attempt_id: randomUUID(), fingerprint, digest: hash() };
  assert.equal(await call("reserve_tokenwise_report", args), "allowed");
  return args;
}
const submit = ({ attempt_id, digest }, contact = null) => ({
  attempt_id, digest, new_public_id: randomBytes(24).toString("hex"), report_payload: payload,
  intent: "save-report", contact,
});
const claimArgs = (attempt_id) => ({
  attempt_id, fingerprint: hash(), lease_id: randomUUID(), canonical_origin: "http://127.0.0.1:3100", from_address: "sender@example.invalid",
});

async function verifyDatabase() {
  const attempt = await admission();
  const contact = { email: "synthetic@example.invalid", company: "Synthetic Company", consent: false, recipientHash: hash() };
  const args = submit(attempt, contact);
  const copies = await Promise.all(Array.from({ length: 5 }, () => call("save_tokenwise_report", args)));
  for (const copy of copies) assert.deepEqual(copy, { status: "saved", publicId: args.new_public_id, email: "pending" });
  assert.equal(await sql("select count(*) from report_private.reports"), "1");
  assert.equal(await sql("select count(*) from report_private.leads"), "1");
  const saved = await call("read_tokenwise_report", { public_key: args.new_public_id });
  assert.deepEqual(saved.payload, payload);
  assert.equal(JSON.stringify(saved).includes(contact.email), false);
  assert.equal(await call("read_tokenwise_report", { public_key: randomBytes(24).toString("hex") }), null);
  await assert.rejects(sql("update report_private.reports set payload=payload"));
  assert.equal(await sql("select has_schema_privilege('anon','report_private','usage')"), "f");
  for (const role of ["anon", "authenticated"]) {
    assert.equal((await rpc("save_tokenwise_report", args, token(role))).ok, false);
    assert.equal((await rpc("read_tokenwise_report", { public_key: args.new_public_id }, token(role))).ok, false);
    assert.equal(await sql(`select has_table_privilege('${role}','report_private.leads','select')`), "f");
    assert.equal(await sql(`select has_table_privilege('${role}','intake_private.attempts','select')`), "f");
  }
  assert.equal(await sql("select has_table_privilege('service_role','report_private.leads','select')"), "f");
  assert.equal(await call("reserve_tokenwise_report", { ...attempt, digest: hash() }), "conflict");

  const bad = await admission();
  assert.equal((await rpc("save_tokenwise_report", submit(bad, { ...contact, email: "broken" }))).ok, false);
  assert.equal(await sql("select count(*) from report_private.reports"), "1");
  assert.equal(await sql("select count(*) from report_private.leads"), "1");
  assert.equal((await rpc("save_tokenwise_report", { ...submit(bad), report_payload: { ...payload, email: contact.email } })).ok, false);
  const next = await call("save_tokenwise_report", submit(bad));
  assert.notEqual(next.publicId, args.new_public_id);

  const fingerprint = hash();
  const race = await Promise.all(Array.from({ length: 8 }, () => call("reserve_tokenwise_report",
    { attempt_id: randomUUID(), fingerprint, digest: hash() })));
  assert.equal(race.filter((result) => result === "allowed").length, 5);
  assert.equal(race.filter((result) => result === "limited").length, 3);

  const claims = Array.from({ length: 6 }, () => claimArgs(attempt.attempt_id));
  const results = await Promise.all(claims.map((claim) => call("claim_tokenwise_email", claim)));
  assert.equal(results.filter(({ state }) => state === "claimed").length, 1);
  assert.equal(results.filter(({ state }) => state === "sending").length, 5);
  const acceptedIndex = results.findIndex(({ state }) => state === "claimed");
  const delivery = results[acceptedIndex].deliveryId;
  const settled = { delivery, claim: claims[acceptedIndex].lease_id, outcome: "accepted", message_id: "synthetic-id", category: null };
  assert.equal(await call("settle_tokenwise_email", { ...settled, claim: randomUUID() }), false);
  assert.equal(await call("settle_tokenwise_email", settled), true);
  assert.deepEqual(await call("claim_tokenwise_email", claimArgs(attempt.attempt_id)), { state: "accepted" });

  for (let index=0; index<2; index++) {
    const other = await admission();
    await call("save_tokenwise_report", submit(other, contact));
    const result = await call("claim_tokenwise_email", claimArgs(other.attempt_id));
    assert.equal(result.state, index === 0 ? "claimed" : "limited");
  }
  console.log("PostgreSQL and PostgREST passed persistence, privacy, permissions, rollback, replay, concurrent admission and email claims.");
}

async function verifyRecovery() {
  const historical = await sql("select public_id from report_private.reports where schema_version = 1 limit 1");
  assert.deepEqual((await call("read_tokenwise_report", { public_key: historical })).payload, payload);
  const args = { attempt_id: randomUUID(), fingerprint: hash(), digest: hash() };
  const concurrent = await Promise.all(Array.from({ length: 6 }, () => call("prepare_tokenwise_report", args)));
  assert.equal(concurrent.filter(({ status }) => status === "allowed").length, 1);
  assert.equal(concurrent.filter(({ status }) => status === "pending").length, 5);
  const save = submit(args);
  save.report_payload = { ...payload, version: 2 };
  const saved = await call("save_tokenwise_report", save);
  const recover = { attempt_id: args.attempt_id, fingerprint: args.fingerprint };
  assert.deepEqual(await call("prepare_tokenwise_report", recover),
    { status: "saved", publicId: saved.publicId, email: "none", retryable: false });
  assert.equal((await call("prepare_tokenwise_report", { ...args, digest: hash() })).status, "conflict");
  assert.equal((await call("read_tokenwise_report", { public_key: saved.publicId })).payload.version, 2);
  for (let index = 0; index < 4; index++)
    assert.equal((await call("prepare_tokenwise_report", recover)).status, "saved");
  assert.equal((await call("prepare_tokenwise_report", recover)).status, "limited");
  assert.equal((await rpc("prepare_tokenwise_report", recover, token("anon"))).ok, false);
  assert.equal((await rpc("reserve_tokenwise_report", args)).ok, false);

  const email = { email: "release@example.invalid", consent: false, recipientHash: hash() };
  const outbound = { attempt_id: randomUUID(), fingerprint: hash(), digest: hash() };
  assert.equal((await call("prepare_tokenwise_report", outbound)).status, "allowed");
  await call("save_tokenwise_report", submit(outbound, email));
  await sql("insert into report_private.attempts select 'email-global',repeat('0',64),clock_timestamp() from generate_series(1,10)");
  const claim = claimArgs(outbound.attempt_id);
  assert.equal((await call("claim_tokenwise_email", claim)).state, "limited");
  await sql("delete from report_private.attempts where bucket = 'email-global'");
  const first = await call("claim_tokenwise_email", claim);
  assert.equal(first.state, "claimed");
  assert.equal(await call("settle_tokenwise_email", { delivery: first.deliveryId, claim: claim.lease_id,
    outcome: "failed", message_id: null, category: "rejected" }), true);
  assert.deepEqual(await call("claim_tokenwise_email", claim), { state: "failed", retryable: false });
  assert.equal((await call("prepare_tokenwise_report", outbound)).retryable, false);
  console.log("P06 PostgreSQL passed historical compatibility, atomic replay admission, bearer recovery and global email safeguards.");
}

async function verifyBrowser() {
  const env = { ...process.env, CI: "1", TOKENWISE_REPORTS_DB_TEST: "1", TOKENWISE_ORIGIN: "http://127.0.0.1:3100/",
    REPORTS_LOCAL_RPC_ORIGIN: origin, REPORTS_LOCAL_RPC_JWT: service, REPORTS_IP_SECRET: hash(),
    INTAKE_SUPABASE_PROJECT: "", INTAKE_SUPABASE_SECRET_KEY: "", GROQ_API_KEY: "", RESEND_API_KEY: "", RESEND_FROM: "", VERCEL: "" };
  await new Promise((resolve, reject) => {
    const windows = process.platform === "win32";
    const args = ["run", "test:browser", "--", "tests/browser/reports.spec.ts"];
    const child = windows ? spawn("cmd.exe", ["/d", "/c", "npm.cmd", ...args], { stdio: "inherit", env, windowsHide: true })
      : spawn("npm", args, { stdio: "inherit", env });
    child.once("error", reject);
    child.once("exit", (code) => code === 0 ? resolve() : reject(new Error("Database browser tests failed.")));
  });
  const intents = await sql("select string_agg(distinct website_intent, ', ' order by website_intent) from report_private.leads where email like '%@example.invalid'");
  assert.match(intents, /consultation.*price-drop.*save-report/);
}

try {
  await docker("network", "create", network);
  await docker("run", "--rm", "-d", "--name", database, "--network", network,
    "-e", "POSTGRES_HOST_AUTH_METHOD=trust", "postgres:18-alpine");
  await waitFor(async () => (await docker("exec", database, "pg_isready", "-h", "127.0.0.1", "-U", "postgres")).includes("accepting"));
  await sql("create role anon; create role authenticated; create role service_role; create role authenticator login noinherit; grant anon, authenticated, service_role to authenticator;");
  for (const migration of ["20261219195000_intake_ledger.sql", "20261219212000_public_reports.sql"]) {
    await sql(readFileSync(new URL("../supabase/migrations/" + migration, import.meta.url), "utf8"));
  }
  await docker("run", "--rm", "-d", "--name", gateway, "--network", network, "-p", "127.0.0.1::3000",
    "-e", "PGRST_DB_URI=postgres://authenticator@" + database + ":5432/postgres",
    "-e", "PGRST_DB_SCHEMAS=public", "-e", "PGRST_DB_ANON_ROLE=anon", "-e", "PGRST_JWT_SECRET=" + secret,
    "public.ecr.aws/supabase/postgrest:v16.2");
  origin = "http://" + (await docker("port", gateway, "3000/tcp")).split(/\r?\n/)[0];
  await waitFor(async () => (await rpc("read_tokenwise_report", { public_key: "integration-probe" })).ok);
  await verifyDatabase();
  await sql(readFileSync(new URL("../supabase/migrations/20261219224500_report_recovery.sql", import.meta.url), "utf8"));
  await sql("notify pgrst, 'reload schema'");
  await waitFor(async () => (await rpc("prepare_tokenwise_report", { attempt_id: randomUUID(), fingerprint: hash() })).ok);
  await verifyRecovery();
  if (process.argv.includes("--browser")) await verifyBrowser();
} finally {
  await docker("stop", gateway).catch(() => undefined);
  await docker("stop", database).catch(() => undefined);
  await docker("network", "rm", network).catch(() => undefined);
}
