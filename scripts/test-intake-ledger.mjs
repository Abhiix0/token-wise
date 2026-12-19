import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const container = process.env.TOKENWISE_TEST_PG_CONTAINER;
if (!container) throw new Error("Set TOKENWISE_TEST_PG_CONTAINER to a fresh disposable PostgreSQL container.");

async function sql(statement) {
  const { stdout } = await run("docker", ["exec", container, "psql", "-U", "postgres", "-XAt", "-v", "ON_ERROR_STOP=1", "-c", statement]);
  return stdout.trim().split(/\r?\n/).at(-1);
}

const migration = readFileSync(new URL("../supabase/migrations/20261219195000_intake_ledger.sql", import.meta.url), "utf8");
await sql("create role anon; create role authenticated; create role service_role;");
await sql(migration);

const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const fingerprint = (n) => n.toString(16).padStart(64, "0");
const reserve = (n, ip) => sql(`select public.reserve_intake('${id(n)}', '${fingerprint(ip)}', 23020)`);
const settle = (n, amount) => sql(`select public.settle_intake('${id(n)}', ${amount})`);

assert.equal(await sql("select has_function_privilege('anon','public.reserve_intake(uuid,text,integer)','execute')"), "f");
assert.equal(await sql("select has_function_privilege('service_role','public.reserve_intake(uuid,text,integer)','execute')"), "t");
assert.equal(await reserve(1, 1), "reserved");
assert.equal(await reserve(1, 1), "duplicate");
assert.equal(await settle(1, 22), "t");
assert.equal(await settle(1, 22), "t");
assert.equal(await settle(1, 23), "f");
const minute = await Promise.all(Array.from({ length: 5 }, (_, index) => reserve(index + 2, 1)));
assert.equal(minute.filter((value) => value === "reserved").length, 4);
assert.equal(minute.filter((value) => value === "rate-limited").length, 1);

await sql(`insert into intake_private.attempts
  select md5('minute' || n)::uuid, '${fingerprint(2)}',
  date_trunc('day', now(), 'UTC'), 23020, now(), 0 from generate_series(1,20) n`);
assert.equal(await reserve(20, 2), "rate-limited");

await sql("truncate intake_private.attempts");
await sql(`insert into intake_private.attempts (id, ip_hash, reserved_at, reserved_micros)
  select md5('prior' || n)::uuid, md5(n::text) || md5(n::text), now() - interval '1 day', 23020
  from generate_series(1,172) n`);
const concurrent = await Promise.all(Array.from({ length: 8 }, (_, index) => reserve(index + 30, index + 30)));
assert.equal(concurrent.filter((value) => value === "reserved").length, 1);
assert.equal(concurrent.filter((value) => value === "budget-exhausted").length, 7);
assert.equal(await sql("select sum(reserved_micros) from intake_private.attempts"), "3982460");
const winner = concurrent.indexOf("reserved") + 30;
assert.equal(await settle(winner, 22), "t");
assert.equal(await reserve(50, 50), "reserved");
assert.equal(await sql("select sum(coalesce(settled_micros, reserved_micros)) from intake_private.attempts"), "3982482");
console.log("PostgreSQL ledger passed concurrent cap and rate limits, prior-day holds, settlement, replay, and role access.");
