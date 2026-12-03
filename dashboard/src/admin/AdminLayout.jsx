import { useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { UserButton } from "@clerk/react";
import { CalendarDays, LayoutGrid, Mail, Menu, Plus, Search, ShieldCheck, Stethoscope, X } from "lucide-react";
import { useAdmin } from "../lib/auth";
import { fullName } from "../lib/format";
import { ThemeToggle, useTheme } from "../lib/ui";
import { api } from "../lib/api";
import { EASE_OUT, NavPill, motion } from "../lib/motion";
import CommandPalette, { usePaletteShortcut } from "../components/CommandPalette";

const NAV = [
  { to: "/admin", label: "Overview", icon: LayoutGrid, end: true },
  { to: "/admin/appointments", label: "Appointments", icon: CalendarDays, badge: "pending" },
  { to: "/admin/doctors", label: "Doctors", icon: Stethoscope },
  { to: "/admin/messages", label: "Messages", icon: Mail, badge: "unreadMessages" },
  { to: "/admin/admins", label: "Admins", icon: ShieldCheck },
];

const isMac = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform);

const AdminLayout = () => {
  const { admin } = useAdmin();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [counts, setCounts] = useState({});
  const [, toggleTheme] = useTheme();
  usePaletteShortcut(setPaletteOpen);

  // Sidebar badges refresh on every navigation.
  useEffect(() => {
    setMenuOpen(false);
    api.get("/stats").then(({ data }) => setCounts(data.stats)).catch(() => {});
  }, [location.pathname]);

  const commands = useMemo(
    () => [
      ...NAV.map((n) => ({ id: n.to, label: n.label, icon: n.icon, to: n.to })),
      { id: "new-doc", label: "Add a doctor", icon: Plus, group: "Actions", to: "/admin/doctors/new" },
      { id: "pending", label: "Review pending requests", icon: CalendarDays, group: "Actions", to: "/admin/appointments?status=PENDING" },
    ],
    []
  );

  return (
    <div className="shell">
      <aside className={`sidebar ${menuOpen ? "is-open" : ""}`}>
        <div className="sidebar-top">
          <div className="brand">
            <img src="/favicon.svg" alt="" width="30" height="30" />
            <span>zeecare</span>
          </div>
          <button className="icon-btn sidebar-close" onClick={() => setMenuOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>
        <span className="role-pill admin">Administrator</span>

        <button className="palette-trigger" onClick={() => setPaletteOpen(true)}>
          <Search size={16} />
          <span>Search</span>
          <kbd>{isMac ? "⌘" : "Ctrl"} K</kbd>
        </button>

        <nav className="side-nav" aria-label="Admin">
          {NAV.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} className="side-link pill-host">
              {({ isActive }) => (
                <>
                  {isActive && <NavPill id="admin-side" className="side-pill" />}
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{label}</span>
                  {badge && counts[badge] > 0 && <span className="side-badge" key={counts[badge]}>{counts[badge]}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="side-user">
          <UserButton />
          <div className="side-user-meta">
            <span className="side-user-name">{fullName(admin)}</span>
            <span className="side-user-email">{admin?.email}</span>
          </div>
          <ThemeToggle />
        </div>
      </aside>
      {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)} />}

      <div className="main">
        <div className="mobile-bar">
          <button className="icon-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <span className="brand"><img src="/favicon.svg" alt="" width="26" height="26" /><span>zeecare</span></span>
          <button className="icon-btn" onClick={() => setPaletteOpen(true)} aria-label="Search"><Search size={18} /></button>
        </div>
        <motion.main
          className="content"
          key={location.pathname}
          initial={{ opacity: 0, transform: "translateY(8px)" }}
          animate={{ opacity: 1, transform: "translateY(0px)" }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
        >
          <Outlet />
        </motion.main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        commands={commands}
        searchData
        onToggleTheme={toggleTheme}
      />
    </div>
  );
};

export default AdminLayout;
