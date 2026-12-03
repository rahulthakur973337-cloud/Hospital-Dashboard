import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import Logo from "./Logo";
import { useSession } from "../lib/auth";
import { ThemeToggle } from "../lib/ui";
import { AnimatePresence, EASE_OUT, NavPill, motion } from "../lib/motion";

const links = [
  { to: "/doctors", label: "Doctors" },
  { to: "/#services", label: "Departments" },
  { to: "/about", label: "About" },
  { to: "/#contact", label: "Contact" },
];

const Header = () => {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState(null);
  const { enabled, isSignedIn } = useSession();
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname, location.hash]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const activeTo = links.find((l) => !l.to.includes("#") && location.pathname.startsWith(l.to))?.to;
  // The pill sits under the hovered link, falling back to the current page.
  const pillTo = hovered ?? activeTo;

  return (
    <header className={`site-header ${scrolled ? "is-scrolled" : ""} ${open ? "is-open" : ""}`}>
      <div className="container nav">
        <Logo />

        <nav className="nav-links" aria-label="Main" onMouseLeave={() => setHovered(null)}>
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`nav-link pill-host ${activeTo === l.to ? "active" : ""}`}
              aria-current={activeTo === l.to ? "page" : undefined}
              onMouseEnter={() => setHovered(l.to)}
              onFocus={() => setHovered(l.to)}
              onBlur={() => setHovered(null)}
            >
              {pillTo === l.to && <NavPill id="site-nav" className="nav-pill site-pill" />}
              <span>{l.label}</span>
            </Link>
          ))}
        </nav>

        <div className="nav-actions">
          <ThemeToggle />
          {isSignedIn ? (
            <Link to="/patient" className="btn btn-dark btn-sm">
              My portal <ArrowRight size={15} className="arrow" />
            </Link>
          ) : (
            <>
              {enabled && <Link to="/sign-in" className="nav-link hide-sm">Log in</Link>}
              <Link to="/patient/book" className="btn btn-dark btn-sm">Book a visit</Link>
            </>
          )}
          <button className="icon-btn nav-toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            className="mobile-menu"
            initial={{ opacity: 0, transform: "translateY(-8px)" }}
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            exit={{ opacity: 0, transform: "translateY(-8px)" }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
          >
            {links.map((l) => (
              <Link key={l.to} to={l.to} className="mobile-link">{l.label}</Link>
            ))}
            {!isSignedIn && enabled && <Link to="/sign-in" className="mobile-link">Log in</Link>}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Header;
