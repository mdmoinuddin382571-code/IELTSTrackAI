import { PGlite } from "@electric-sql/pglite";
import { readFileSync as read } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
try {
  await db.exec(
    `create role service_role bypassrls; create role anon; create role authenticated;create schema auth; create table auth.users(id uuid primary key default gen_random_uuid(),raw_user_meta_data jsonb, raw_app_meta_data jsonb,encrypted_password text,banned_until timestamptz); create table auth.sessions(id uuid primary key);create table public.kv_store_15330f1a(key text primary key,value jsonb);insert into auth.users(raw_user_meta_data) values ('{"name":"Old"}');`,
  );
  for (let name of [
    "001_secure_workspace",
    "002_accounts",
    "003_exam_sessions",
    "004_speaking_clips",
  ])
    await db.exec(read("supabase/migrations/" + name + ".sql", "utf8"));
  const add = `insert into auth.users(raw_app_meta_data) values ('{"ielts_username":"Test_02"}')`;
  await db.exec(add);
  await assert.rejects(db.exec(add), /unique/);
  assert.equal((await db.query("select * from ielts_profiles")).rows.length, 2);
  await db.exec(
    `insert into auth.sessions values(gen_random_uuid()); insert into ielts_sessions select 'digest',p.id,s.id,now(),now()+interval '1 day' from auth.sessions s,ielts_profiles p where username='test_02'; update auth.users set encrypted_password='changed'`,
  );
  assert.equal((await db.query("select * from ielts_sessions")).rows.length, 0);
  for (let allowed of [true, false])
    assert.equal((await db.query("select ielts_allow('t',1,30) ok")).rows[0].ok, allowed);
  for (const role of ["anon", "authenticated"]) {
    await db.exec("set role " + role);
    for (const t of [
      "ielts_exams",
      "ielts_speaking_clips",
      "ielts_profiles",
      "ielts_sessions",
      "ielts_limits",
      "kv_store_15330f1a",
    ])
      await assert.rejects(db.query("select * from " + t), /permission denied/);
    await db.exec("reset role");
  }
  console.log("Postgres fixture passed");
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await db.close();
}
