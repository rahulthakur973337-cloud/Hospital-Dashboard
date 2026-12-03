import { useEffect } from "react";
import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import About from "./pages/About";
import Doctors from "./pages/Doctors";
import AuthPage from "./pages/AuthPage";
import PatientLayout from "./patient/PatientLayout";
import PatientHome from "./patient/PatientHome";
import BookWizard from "./patient/BookWizard";
import PatientAppointments from "./patient/PatientAppointments";
import PatientProfile from "./patient/PatientProfile";
import { useTheme } from "./lib/ui";

// Scroll to #hash targets (react-router doesn't) and to top on page change.
const ScrollManager = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
};

const PublicLayout = () => (
  <>
    <Header />
    <main>
      <Outlet />
    </main>
    <Footer />
  </>
);

const NotFound = () => (
  <section className="section page-top">
    <div className="container">
      <h1 className="display">404</h1>
      <p className="lede">The page you were looking for has moved or no longer exists.</p>
      <Link to="/" className="btn btn-dark">Back to home</Link>
    </div>
  </section>
);

const App = () => {
  const [theme] = useTheme();
  return (
    <>
      <ScrollManager />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/doctors" element={<Doctors />} />
          <Route path="/sign-in/*" element={<AuthPage mode="sign-in" />} />
          <Route path="/sign-up/*" element={<AuthPage mode="sign-up" />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="/patient" element={<PatientLayout />}>
          <Route index element={<PatientHome />} />
          <Route path="book" element={<BookWizard />} />
          <Route path="appointments" element={<PatientAppointments />} />
          <Route path="profile" element={<PatientProfile />} />
          <Route path="*" element={<Navigate to="/patient" replace />} />
        </Route>

        {/* Old links */}
        <Route path="/book" element={<Navigate to="/patient/book" replace />} />
        <Route path="/appointments" element={<Navigate to="/patient/appointments" replace />} />
        <Route path="/profile" element={<Navigate to="/patient/profile" replace />} />
      </Routes>
      <Toaster position="bottom-right" theme={theme} />
    </>
  );
};

export default App;
