import { Link } from "react-router-dom";

export const LogoMark = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true" className="logo-mark">
    <rect x="0.5" y="0.5" width="33" height="33" rx="10" fill="var(--surface)" stroke="var(--line)" />
    <path d="M14 8.5h6v5.5h5.5v6H20v5.5h-6V20H8.5v-6H14z" fill="var(--accent)" />
  </svg>
);

const Logo = ({ to = "/" }) => (
  <Link to={to} className="logo" aria-label="ZeeCare home">
    <LogoMark />
    <span className="logo-word">zeecare</span>
  </Link>
);

export default Logo;
