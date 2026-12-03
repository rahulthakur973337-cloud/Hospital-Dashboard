import { Info } from "lucide-react";

const Notice = ({ title, children }) => (
  <div className="notice" role="note">
    <Info size={18} aria-hidden="true" />
    <div>
      <strong>{title}</strong>
      <div>{children}</div>
    </div>
  </div>
);

export const AuthSetupNotice = () => (
  <Notice title="Sign-in isn't configured yet">
    Add your Clerk publishable key to <code>frontend/.env</code> as <code>VITE_CLERK_PUBLISHABLE_KEY</code> and
    restart the dev server.
  </Notice>
);

export default Notice;
