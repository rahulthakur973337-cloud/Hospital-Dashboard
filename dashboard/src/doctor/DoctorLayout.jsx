import { useMemo, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { UserButton } from "@clerk/react";
import { CalendarClock, CalendarRange, Clock, Search } from "lucide-react";
import { useAdmin } from "../lib/auth";
import { ThemeToggle, useTheme } from "../lib/ui";
import CommandPalette, { usePaletteShortcut } from "../components/CommandPalette";
import { EASE_OUT, NavPill, motion } from "../lib/motion";

const NAV = [
  { to: "/doctor", label: "Today", icon: CalendarClock, end: true },
  { to: "/doctor/week", label: "Week", icon: CalendarRange },
  { to: "/doctor/hours", label: "Working hours", icon: Clock },
];

/** Clinician area: top navigation instead of a sidebar, focused on the day's list. */
const DoctorLayout = () => {
  const { doctor } = useAdmin();
  const location = useLocation();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [, toggleTheme] = useTheme();
  usePaletteShortcut(setPaletteOpen);

  const commands = useMemo(() => NAV.map((n) => ({ id: n.to, label: n.label, icon: n.icon, to: n.to })), []);

  return (
    <div className="doc-shell">
      <header className="doc-top">
        <div className="doc-top-inner">
          <div className="brand">
            <img src="/favicon.svg" alt="" width="30" height="30" />
            <span>zeecare</span>
            <span className="role-pill doctor">Clinician</span>
          </div>

          <nav className="doc-nav" aria-label="Clinician">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className="doc-link pill-host">
                {({ isActive }) => (
                  <>
                    {isActive && <NavPill id="doc-nav" className="doc-pill" />}
                    <Icon size={17} strokeWidth={1.8} />
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="doc-actions">
            <button className="icon-btn" onClick={() => setPaletteOpen(true)} aria-label="Search (Ctrl K)"><Search size={18} /></button>
            <ThemeToggle />
            <div className="doc-who">
              <span className="strong">Dr. {doctor?.lastName}</span>
              <span className="sub">{doctor?.department}</span>
            </div>
            <UserButton />
          </div>
        </div>
      </header>

      <motion.main
        className="doc-content"
        key={location.pathname}
        initial={{ opacity: 0, transform: "translateY(8px)" }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.25, ease: EASE_OUT }}
      >
        <Outlet />
      </motion.main>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} onToggleTheme={toggleTheme} />
    </div>
  );
};

export default DoctorLayout;
