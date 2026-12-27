import { session, useStudent } from "./store";
import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

const system = matchMedia("(prefers-color-scheme: dark)");
const modes = ["System", "Light", "Dark"];
const key = "ielts-theme";
export function restoreTheme(theme: string) {
  if (modes.includes(theme)) {
    localStorage.setItem(key, theme);
    apply();
  }
}
// A theme is a device preference, not personal data, so guests keep it across refreshes too.
function preference() {
  const saved = localStorage.getItem(key);
  return saved && modes.includes(saved) ? saved : "System";
}
function apply() {
  const mode = preference();
  document.documentElement.dataset.theme =
    mode === "Dark" || (mode === "System" && system.matches) ? "dark" : "light";
  document.dispatchEvent(new Event("themechange"));
}
apply();
system.addEventListener("change", apply);
window.addEventListener("storage", (e) => {
  if (!e.key || e.key === key) apply();
});
function subscribe(callback: () => void) {
  document.addEventListener("themechange", callback);
  return () => document.removeEventListener("themechange", callback);
}
export default function Theme() {
  const student = useStudent();
  const mode = useSyncExternalStore(subscribe, preference);
  const Icon = [Monitor, Sun, Moon][modes.indexOf(mode)];
  return (
    <div className="themePicker" title={`Theme: ${mode}`}>
      <Icon size={18} />
      <select
        aria-label="Theme"
        value={mode}
        onChange={(e) => {
          localStorage.setItem(key, e.target.value);
          if (session()) student?.save({ theme: e.target.value });
          apply();
        }}
      >
        {modes.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </div>
  );
}
