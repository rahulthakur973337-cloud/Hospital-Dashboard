import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { UserButton } from "@clerk/react";
import { ArrowLeft, CalendarDays, CalendarPlus, ExternalLink, Home, UserRound } from "lucide-react";
import Logo from "../components/Logo";
import { AuthSetupNotice } from "../components/Notice";
import { api } from "../lib/api";
import { useSession } from "../lib/auth";
import { ThemeToggle } from "../lib/ui";
import { EASE_OUT, NavPill, motion } from "../lib/motion";

const NAV = [
  { to: "/patient", label: "Home", icon: Home, end: true },
  { to: "/patient/book", label: "Book", icon: CalendarPlus },
  { to: "/patient/appointments", label: "Appointments", icon: CalendarDays },
  { to: "/patient/profile", label: "Profile", icon: UserRound },
];

const DASHBOARD_URL = import.meta.env.VITE_DASHBOARD_URL || "http://localhost:5174";

/** The signed-in patient's record from /me (profile fields + role), shared across portal pages. */
const PatientContext = createContext({ me: null, reloadMe: () => {} });
export const usePatient = () => useContext(PatientContext);

const PatientLayout = () => {
  const { enabled, isLoaded, isSignedIn, user } = useSession();
  const location = useLocation();
  const [me, setMe] = useState(null);

  const reloadMe = useCallback(() => {
    api.get("/me").then(({ data }) => setMe(data.user)).catch(() => setMe(false));
  }, []);

  useEffect(() => {
    if (isSignedIn) reloadMe();
  }, [isSignedIn, reloadMe]);

  if (!enabled) {
    return (
      <div className="portal-gate">
        <div className="float portal-gate-card">
          <Logo />
          <AuthSetupNotice />
          <Link to="/" className="btn btn-ghost btn-sm"><ArrowLeft size={15} /> Back to site</Link>
        </div>
      </div>
    );
  }
  if (!isLoaded) return <div className="portal-gate"><span className="spinner" /></div>;
  if (!isSignedIn) return <Navigate to={`/sign-in?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />;

  const isStaff = me && (me.role === "ADMIN" || me.role === "DOCTOR");

  return (
    <PatientContext.Provider value={{ me, reloadMe }}>
      <div className="portal">
        <aside className="portal-side">
          <Logo to="/patient" />
          <span className="portal-tag">Patient portal</span>
          <nav className="portal-nav" aria-label="Patient portal">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className="portal-link pill-host">
                {({ isActive }) => (
                  <>
                    {isActive && <NavPill id="portal-side" className="side-pill" />}
                    <Icon size={19} strokeWidth={1.8} />
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          {isStaff && (
            <a href={DASHBOARD_URL} className="staff-card">
              <strong>Staff dashboard</strong>
              <span>You have {me.role === "ADMIN" ? "admin" : "clinician"} access</span>
              <ExternalLink size={15} />
            </a>
          )}
          <div className="portal-side-foot">
            <UserButton />
            <div className="portal-user">
              <span className="strong">{user?.firstName || "Patient"}</span>
              <span className="sub">{user?.email}</span>
            </div>
            <ThemeToggle />
          </div>
          <Link to="/" className="back-site"><ArrowLeft size={14} /> zeecare.example</Link>
        </aside>

        <div className="portal-main">
          <header className="portal-topbar">
            <Logo to="/patient" />
            <div className="portal-topbar-actions">
              <ThemeToggle />
              <UserButton />
            </div>
          </header>
          {/* Route change: content fades up into place (enter only, so navigation is never delayed) */}
          <motion.main
            className="portal-content"
            key={location.pathname}
            initial={{ opacity: 0, transform: "translateY(8px)" }}
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            <Outlet />
          </motion.main>
        </div>

        <nav className="tabbar" aria-label="Patient portal">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className="tab-link pill-host">
              {({ isActive }) => (
                <>
                  {isActive && <NavPill id="portal-tab" className="tab-pill" />}
                  <Icon size={21} strokeWidth={1.8} />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </PatientContext.Provider>
  );
};

export default PatientLayout;
