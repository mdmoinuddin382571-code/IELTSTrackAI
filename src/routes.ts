import {resolveTopic} from "./topics/catalog.ts";
import { writing } from "./data.ts";
const aliases = new Map([
  ["dashboard/progress", "progress"],
  ["dashboard/study-plan", "study-plan"],
  ["learning-library", "learn"],
  ["practice/speaking", "speaking"],
  ["signup", "register"],
]);
export const canonical = (path: string) => aliases.get(path) ?? path;
export const authPages = [
  "login",
  "register",
  "forgot-password",
  "reset-password",
  "verify-email",
  "auth/callback",
];
const pages = new Set(
  "practice/reading/session/streets mock-tests/session/exam dashboard practice study-plan progress mock-tests speaking ai-tutor learn vocabulary grammar results achievements bookmarks notes settings profile notifications onboarding admin super-admin".split(
    " ",
  ),
);
export function protectedPath(path: string, lessonCount: number) {
  path = canonical(path);
  if (
    pages.has(path) || resolveTopic(path)>=0 ||
    /^(?:mock-tests\/[0-2]\/session\/current|results\/\d{13}|practice\/(?:reading|listening|writing))$/.test(
      path,
    )
  )
    return true;
  const match = /^(learn|practice\/writing)\/(0|[1-9]\d*)$/.exec(path);
  return (
    !!match &&
    Number(match[2]) <
      (match[1] === "learn" ? lessonCount : writing.length)
  );
}
export function destination(next: string | null, lessonCount: number) {
  return next?.startsWith("/") && protectedPath(next.slice(1), lessonCount) ? next : "/dashboard";
}
