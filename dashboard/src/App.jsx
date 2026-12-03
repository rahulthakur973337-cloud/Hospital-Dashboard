import { Navigate, Route, Routes } from "react-router-dom";
import { SignIn } from "@clerk/react";
import { Toaster } from "sonner";
import { useAdmin } from "./lib/auth";
import { ThemeToggle, useTheme } from "./lib/ui";
import AdminLayout from "./admin/AdminLayout";
import Overview from "./admin/Overview";
import Appointments from "./admin/Appointments";
import Doctors from "./admin/Doctors";
import AddDoctor from "./admin/AddDoctor";
import Messages from "./admin/Messages";
import Admins from "./admin/Admins";
import DoctorLayout from "./doctor/DoctorLayout";
import Today from "./doctor/Today";
import Week from "./doctor/Week";
import HoursEditor from "./components/HoursEditor";

const HOME = { admin: "/admin", doctor: "/doctor" };

const Centered = ({ children }) => (
  <div className="centered">
    <div className="centered-theme"><ThemeToggle /></div>
    <div className="centered-inner animate-in">
      <div className="brand brand-lg">
        <img src="/favicon.svg" alt="" width="34" height="34" />
        <span>zeecare</span>
        <span className="role-pill">Staff</span>
      </div>
      {children}
    </div>
  </div>
);

const Message = ({ title, children, actions }) => (
  <Centered>
    <div className="float gate-card">
      <h1>{title}</h1>
      <div className="muted">{children}</div>
      {actions && <div className="gate-actions">{actions}</div>}
    </div>
  </Centered>
);

const Gate = () => {
  const { status, error, signOut } = useAdmin();

  if (status === "unconfigured") {
    return (
      <Message title="Sign-in isn't configured">
        Set <code>VITE_CLERK_PUBLISHABLE_KEY</code> in <code>dashboard/.env</code> and restart the dev server.
      </Message>
    );
  }

  if (status === "loading") {
    return (
      <Centered>
        <div className="spinner" aria-label="Loading" />
      </Centered>
    );
  }

  if (status === "signed-out") {
    return (
      <Routes>
        <Route
          path="/sign-in/*"
          element={
            <Centered>
              <SignIn routing="path" path="/sign-in" forceRedirectUrl="/" />
              <p className="fine">Staff only. Patients sign in on the main website.</p>
            </Centered>
          }
        />
        <Route path="*" element={<Navigate to="/sign-in" replace />} />
      </Routes>
    );
  }

  if (status === "forbidden" || status === "error") {
    return (
      <Message
        title={status === "forbidden" ? "No staff access" : "Couldn't load your account"}
        actions={
          <>
            {status === "error" && (
              <button className="btn btn-primary" onClick={() => window.location.reload()}>Try again</button>
            )}
            <button className="btn btn-ghost" onClick={() => signOut()}>Sign out</button>
          </>
        }
      >
        {status === "forbidden"
          ? "This dashboard is for ZeeCare staff. If you're a doctor, ask an admin to add you with this email address."
          : error}
      </Message>
    );
  }

  const home = HOME[status];

  return (
    <Routes>
      <Route path="/admin" element={status === "admin" ? <AdminLayout /> : <Navigate to={home} replace />}>
        <Route index element={<Overview />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="doctors" element={<Doctors />} />
        <Route path="doctors/new" element={<AddDoctor />} />
        <Route path="doctors/:id/hours" element={<HoursEditor />} />
        <Route path="messages" element={<Messages />} />
        <Route path="admins" element={<Admins />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>

      <Route path="/doctor" element={status === "doctor" ? <DoctorLayout /> : <Navigate to={home} replace />}>
        <Route index element={<Today />} />
        <Route path="week" element={<Week />} />
        <Route path="hours" element={<HoursEditor />} />
        <Route path="*" element={<Navigate to="/doctor" replace />} />
      </Route>

      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  );
};

const App = () => {
  const [theme] = useTheme();
  return (
    <>
      <Gate />
      <Toaster position="bottom-right" theme={theme} />
    </>
  );
};

export default App;
