import { Link } from "react-router-dom";
import Logo from "./Logo";
import { CONTACT, DEPARTMENTS, HOURS } from "../lib/data";

const Footer = () => (
  <footer className="site-footer">
    <div className="container">
      <div className="footer-card">
        <div className="footer-brand">
          <Logo />
          <p className="muted">Specialist care, booked in minutes. A teaching hospital since 1998.</p>
          <span className="status-pill">
            <span className="dot-live" /> Emergency department open now
          </span>
        </div>

        <div>
          <h3 className="footer-heading">Patients</h3>
          <ul className="footer-list">
            <li><Link to="/patient/book">Book an appointment</Link></li>
            <li><Link to="/patient/appointments">My appointments</Link></li>
            <li><Link to="/doctors">Find a doctor</Link></li>
            <li><Link to="/about">About ZeeCare</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="footer-heading">Departments</h3>
          <ul className="footer-list">
            {DEPARTMENTS.slice(0, 5).map((d) => (
              <li key={d.name}><Link to={`/doctors?department=${encodeURIComponent(d.name)}`}>{d.name}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="footer-heading">Visit</h3>
          <ul className="footer-list">
            <li className="muted">{CONTACT.address.join(", ")}</li>
            <li><a href={`tel:${CONTACT.phone}`}>{CONTACT.phone}</a></li>
            <li><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
            <li className="muted">{HOURS[0][1]}</li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} ZeeCare Medical Institute</span>
        <span>
          Emergency? Call <a href={`tel:${CONTACT.emergency}`}>{CONTACT.emergency}</a>
        </span>
      </div>
    </div>
  </footer>
);

export default Footer;
