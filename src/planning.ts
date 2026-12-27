import { lessons, levels } from "./lessons.ts";
export const modules = ["Reading", "Writing", "Listening", "Speaking"];
export const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const shift = (date: string, n: number) =>
  new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
export const weekday = (date: string) => new Date(date).getUTCDay();
export const monday = (date: string) => shift(date, -((weekday(date) + 6) % 7));
export function limits(s: any) {
  return {
    type: s.type || "Academic",
    minutes: Number(s.minutes) || 30,
    target: s.target || "",
    current: s.current || "",
    exam: s.exam || "",
    weak: (s.weak || []) as string[],
    days: (s.days || [1, 2, 3, 4, 5, 6, 0]) as number[],
    intensity: s.intensity || "Balanced",
  };
}
export function schedule(s: any, date: string) {
  const prefs = limits(s),
    seed = Math.floor(Date.parse(date) / 86400000);
  const count = Math.min(
    4,
    Math.max(
      1,
      Math.floor(prefs.minutes / ({ Gentle: 30, Focused: 10 }[prefs.intensity as string] || 15)),
    ),
  );
  const active = prefs.days.includes(weekday(date)) && (!prefs.exam || date < prefs.exam);
  const order = [...new Set([...prefs.weak, ...modules])];
  const first = prefs.weak.length ? prefs.weak[seed % prefs.weak.length] : modules[seed % 4];
  const skills = [
    first,
    ...Array.from({ length: 4 }, (_, i) => order[(seed + i) % 4]).filter((t) => t !== first),
  ];
  const selected: number[] = s.planChoices?.[date] || [];
  const normal = Array.from({ length: active ? count : 0 }, (_, i) => {
    const skill = skills[i],
      module = modules.indexOf(skill);
    const pool = lessons.filter((l) => l.module === module);
    const preferred = pool.filter(
      (l) => l.level === (Number(prefs.current) >= 6.5 ? 2 : Number(prefs.current) >= 5 ? 1 : 0),
    );
    const candidates = preferred.length && seed % 2 === 0 ? preferred : pool;
    const lesson =
      pool.find((l) => l.id === selected[i]) || candidates[(seed + i) % candidates.length];
    const key = `done:${date}:${i}:${skill}`;
    return {
      key,
      skill,
      module,
      lesson,
      level: levels[lesson.level],
      minutes: Math.floor(prefs.minutes / count) + (i === 0 ? prefs.minutes % count : 0),
      date,
    };
  });
  const moved = Object.values(s.moves || {}) as typeof normal;
  return [...normal.filter((t) => !s.moves?.[t.key]), ...moved.filter((t) => t.date === date)];
}
export function validateChoices(text: string, tasks: ReturnType<typeof schedule>) {
  let result;
  try {
    result = JSON.parse(text.trim().replace(/^```(?:json)?|```$/g, ""));
  } catch {
    throw Error("The planner returned an unreadable schedule. Retry to generate another.");
  }
  if (
    !Array.isArray(result?.ids) ||
    result.ids.length !== tasks.length ||
    tasks.some((t, i) => !lessons.some((l) => l.id === result.ids[i] && l.module === t.module)) ||
    typeof result.tip !== "string" ||
    !result.tip.trim() ||
    result.tip.length > 500
  )
    throw Error("The plan did not match the available lessons. Please retry.");
  return result as { ids: number[]; tip: string };
}
