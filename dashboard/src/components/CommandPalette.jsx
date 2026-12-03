import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, CornerDownLeft, Moon, Search, Stethoscope, UserRound } from "lucide-react";
import { api } from "../lib/api";
import { fullName } from "../lib/format";
import { formatDateTime } from "../lib/time";

/**
 * ⌘K / Ctrl+K palette. `commands` are static navigation entries: { id, label, hint, icon, to | run }.
 * When `searchData` is true it also searches appointments and doctors (admin only).
 */
const CommandPalette = ({ open, onClose, commands, searchData = false, onToggleTheme }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const [data, setData] = useState(null);
  const input = useRef(null);
  const list = useRef(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setIndex(0);
    setTimeout(() => input.current?.focus(), 0);
    if (searchData && !data) {
      Promise.all([api.get("/appointments"), api.get("/admin/doctors")])
        .then(([a, d]) => setData({ appointments: a.data.appointments, doctors: d.data.doctors }))
        .catch(() => setData({ appointments: [], doctors: [] }));
    }
  }, [open, searchData, data]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = [
      ...commands,
      { id: "theme", label: "Toggle dark mode", icon: Moon, group: "Actions", run: onToggleTheme },
    ].filter((c) => !q || c.label.toLowerCase().includes(q));
    if (!q || !data) return base;
    const doctors = data.doctors
      .filter((d) => `${d.firstName} ${d.lastName} ${d.department}`.toLowerCase().includes(q))
      .slice(0, 5)
      .map((d) => ({
        id: `doc-${d.id}`,
        label: `Dr. ${d.firstName} ${d.lastName}`,
        hint: d.department,
        icon: Stethoscope,
        group: "Doctors",
        to: `/admin/doctors/${d.id}/hours`,
      }));
    const appts = data.appointments
      .filter((a) => `${a.firstName} ${a.lastName} ${a.email} ${a.phone}`.toLowerCase().includes(q))
      .slice(0, 6)
      .map((a) => ({
        id: `appt-${a.id}`,
        label: fullName(a),
        hint: `${formatDateTime(a.startsAt)} · ${a.department}`,
        icon: a.status === "PENDING" ? CalendarDays : UserRound,
        group: "Appointments",
        to: `/admin/appointments?q=${encodeURIComponent(a.email)}`,
      }));
    return [...base, ...doctors, ...appts];
  }, [query, data, commands, onToggleTheme]);

  useEffect(() => setIndex(0), [query]);
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [index]);

  if (!open) return null;

  const run = (item) => {
    onClose();
    if (item.run) item.run();
    else if (item.to) navigate(item.to);
  };

  const onKey = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && results[index]) {
      e.preventDefault();
      run(results[index]);
    } else if (e.key === "Escape") onClose();
  };

  let lastGroup = null;

  return (
    <div className="dialog-backdrop palette-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <label className="palette-search">
          <Search size={18} />
          <input
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKey}
            placeholder={searchData ? "Search patients, doctors, or jump to…" : "Jump to…"}
            aria-label="Search"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
          />
          <kbd>esc</kbd>
        </label>
        <ul className="palette-list" id="palette-list" role="listbox" ref={list}>
          {results.length === 0 && <li className="palette-empty">No results for “{query}”</li>}
          {results.map((item, i) => {
            const Icon = item.icon;
            const group = item.group || "Go to";
            const header = group !== lastGroup;
            lastGroup = group;
            return (
              <li key={item.id} role="presentation">
                {header && <span className="palette-group">{group}</span>}
                <button
                  role="option"
                  aria-selected={i === index}
                  className="palette-item"
                  onMouseMove={() => setIndex(i)}
                  onClick={() => run(item)}
                >
                  {Icon && <Icon size={17} />}
                  <span className="palette-label">{item.label}</span>
                  {item.hint && <span className="palette-hint">{item.hint}</span>}
                  {i === index && <CornerDownLeft size={14} className="palette-enter" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

/** Opens on ⌘K / Ctrl+K and on "/" when not typing. */
export const usePaletteShortcut = (setOpen) => {
  useEffect(() => {
    const onKey = (e) => {
      const typing = /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable;
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);
};

export default CommandPalette;
