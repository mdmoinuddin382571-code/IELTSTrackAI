// Runs supabase/setup.sql on real Postgres (PGlite) from an empty project and over migrations 001-004.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync as read } from "node:fs";
import assert from "node:assert/strict";
const setup = read("supabase/setup.sql", "utf8");
const stubs = `create role service_role bypassrls; create role anon; create role authenticated;
 create schema auth;
 create table auth.users(id uuid primary key default gen_random_uuid(),raw_user_meta_data jsonb,raw_app_meta_data jsonb,encrypted_password text,banned_until timestamptz);
 create table auth.sessions(id uuid primary key);
 insert into auth.users(raw_user_meta_data) values ('{"name":"Existing Learner"}');`;
async function check(db, label) {
  const tables = [
    "kv_store_15330f1a",
    "ielts_profiles",
    "ielts_sessions",
    "ielts_limits",
    "ielts_exams",
    "ielts_speaking_clips",
  ];
  for (const t of tables)
    assert.equal(
      (await db.query(`select to_regclass('public.${t}') r`)).rows[0].r,
      t,
      label + " " + t,
    );
  assert.equal((await db.query("select ielts_allow('probe',1,30) ok")).rows[0].ok, true);
  assert.equal((await db.query("select ielts_allow('probe',1,30) ok")).rows[0].ok, false);
  // A registration inserts an Auth user with a reserved username; the profile follows in the same transaction.
  await db.exec(
    `insert into auth.users(raw_user_meta_data,raw_app_meta_data) values ('{"name":"New"}','{"ielts_username":"New_User1"}')`,
  );
  assert.equal(
    (await db.query("select username from ielts_profiles where full_name='New'")).rows[0].username,
    "new_user1",
  );
  await assert.rejects(
    db.exec(
      `insert into auth.users(raw_user_meta_data,raw_app_meta_data) values ('{"name":"Dup"}','{"ielts_username":"new_user1"}')`,
    ),
    /unique/,
  );
  assert.equal(
    (
      await db.query(
        "select count(*)::int n from ielts_profiles where full_name='Existing Learner'",
      )
    ).rows[0].n,
    1,
    label + " existing user keeps a profile",
  );
  // Google sign-up: no reserved username, display name arrives as full_name.
  await db.exec(
    `insert into auth.users(raw_user_meta_data,raw_app_meta_data) values ('{"full_name":"Gina Learner"}','{"provider":"google"}')`,
  );
  const g = (
    await db.query("select username,full_name from ielts_profiles where full_name='Gina Learner'")
  ).rows;
  assert.deepEqual(g, [{ username: null, full_name: "Gina Learner" }], label + " google profile");
  for (const role of ["anon", "authenticated"]) {
    await db.exec("set role " + role);
    for (const t of tables)
      await assert.rejects(db.query("select * from " + t), /permission denied/);
    await assert.rejects(db.query("select ielts_allow('x',1,1)"), /permission denied/);
    await db.exec("reset role");
  }
  assert.equal(
    (
      await db.query(
        "select relrowsecurity r from pg_class where oid='public.ielts_profiles'::regclass",
      )
    ).rows[0].r,
    true,
  );
}
const fresh = new PGlite();
await fresh.exec(stubs);
await fresh.exec(setup);
await fresh.exec(setup);
await check(fresh, "fresh x2");
const migrated = new PGlite();
await migrated.exec(
  stubs + "create table public.kv_store_15330f1a(key text primary key,value jsonb not null);",
);
for (const n of ["001_secure_workspace", "002_accounts", "003_exam_sessions", "004_speaking_clips"])
  await migrated.exec(read(`supabase/migrations/${n}.sql`, "utf8"));
await migrated.exec(`insert into public.kv_store_15330f1a values('keep','{"a":1}')`);
await migrated.exec(read("supabase/migrations/005_oauth_profiles.sql", "utf8"));
await migrated.exec(setup);
assert.equal(
  (await migrated.query("select value->>'a' a from kv_store_15330f1a where key='keep'")).rows[0].a,
  "1",
);
await check(migrated, "over migrations");
console.log("setup.sql verified: empty project, repeat run, and over migrations 001-004");
