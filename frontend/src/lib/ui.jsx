import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { AnimatePresence, NavPill, motion } from "./motion";

/* ── Theme ────────────────────────────────────────────────────── */
const THEME_KEY = "zeecare-theme";

const readTheme = () => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* storage unavailable */
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

export const applyInitialTheme = () => {
  document.documentElement.dataset.theme = readTheme();
};

// One shared store so every toggle, toaster and Clerk widget stays in sync.
const themeListeners = new Set();
const getTheme = () => document.documentElement.dataset.theme || "light";
const setThemeValue = (value) => {
  document.documentElement.dataset.theme = value;
  try {
    localStorage.setItem(THEME_KEY, value);
  } catch {
    /* ignore */
  }
  themeListeners.forEach((fn) => fn());
};

export const useTheme = () => {
  const theme = useSyncExternalStore(
    (fn) => {
      themeListeners.add(fn);
      return () => themeListeners.delete(fn);
    },
    getTheme
  );
  return [theme, () => setThemeValue(theme === "dark" ? "light" : "dark")];
};

export const ThemeToggle = ({ className = "icon-btn" }) => {
  const [theme, toggle] = useTheme();
  return (
    <button className={`${className} theme-toggle`} onClick={toggle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
      {/* Icon swap: rotate + fade so the change reads as one control turning over */}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={theme}
          initial={{ opacity: 0, transform: "rotate(-90deg) scale(0.9)" }}
          animate={{ opacity: 1, transform: "rotate(0deg) scale(1)" }}
          exit={{ opacity: 0, transform: "rotate(90deg) scale(0.9)" }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          style={{ display: "grid" }}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
};

/* ── Scroll reveal ────────────────────────────────────────────── */
/** Adds `is-visible` to every `.reveal` inside the returned ref once it scrolls into view. */
export const useReveal = (deps = []) => {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = root.querySelectorAll(".reveal:not(.is-visible)");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -60px 0px", threshold: 0.1 }
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
};

/* ── Animated number ──────────────────────────────────────────── */
export const CountUp = ({ value, duration = 900 }) => {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (value == null) return;
    const start = performance.now();
    const initial = from.current;
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(initial + (value - initial) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{value == null ? "–" : shown.toLocaleString()}</>;
};

/* ── Segmented control with sliding thumb ─────────────────────── */
export const Segmented = ({ options, value, onChange, label }) => {
  const id = useId();
  return (
    <div className="segmented" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} className="pill-host" role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}>
          {value === o.value && <NavPill id={`seg-${id}`} className="segmented-thumb" />}
          {o.icon}
          <span>{o.label}</span>
          {o.count != null && <span className="count">{o.count}</span>}
        </button>
      ))}
    </div>
  );
};

/* ── Live clock tick (for countdowns) ─────────────────────────── */
export const useNow = (intervalMs = 30_000) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
};

export const timeUntil = (iso, now = Date.now()) => {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return "now";
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `in ${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `in ${hours} hour${hours === 1 ? "" : "s"}`;
  const days = Math.round(hours / 24);
  return `in ${days} day${days === 1 ? "" : "s"}`;
};
