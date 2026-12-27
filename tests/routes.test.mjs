import { test } from "node:test";
import assert from "node:assert/strict";
import { authPages, protectedPath, canonical, destination } from "../src/routes.ts";
import { readFileSync } from "node:fs";
const rewrite = new RegExp("^" + JSON.parse(readFileSync("vercel.json")).rewrites[0].source + "$");
for (const path of "dashboard dashboard/progress dashboard/study-plan practice practice/reading practice/writing practice/listening practice/speaking mock-tests ai-tutor learning-library vocabulary grammar achievements settings profile login register forgot-password mock-tests/session/exam mock-tests/0/session/current practice/writing/14 practice/writing/43".split(
  " ",
))
  test(path, () => {
    assert(rewrite.test("/" + path));
    assert(authPages.includes(canonical(path)) || protectedPath(path, 8));
  });
test("unknown routes and redirects", () => {
  for (const bad of [
    "//example.org",
    "/login",
    "/dashboard/other",
    "/practice/writing/44",
    "/learn/-1",
    "/admin/sub",
    "/constructor",
  ])
    assert.equal(destination(bad, 8), "/dashboard");
  assert.equal(destination("/practice/reading/0", 8), "/practice/reading/0");
  for (const asset of ["/api/work", "/assets/script.js", "/favicon.png"])
    assert(!rewrite.test(asset));
});
