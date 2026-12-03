import { SignIn, SignUp } from "@clerk/react";
import { CalendarCheck, Mail, RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { AuthSetupNotice } from "../components/Notice";
import { clerkEnabled } from "../lib/auth";

const safeRedirect = (value) => (value && value.startsWith("/") && !value.startsWith("//") ? value : "/patient");

const perks = [
  [CalendarCheck, "Book real time slots with any consultant"],
  [Mail, "Get confirmations and reminders by email"],
  [RefreshCw, "Reschedule or cancel online"],
];

const AuthPage = ({ mode }) => {
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));
  const isSignIn = mode === "sign-in";

  return (
    <section className="section page-top auth">
      <div className="container auth-grid">
        <div className="auth-copy animate-in">
          <h1 className="h1">{isSignIn ? "Welcome back" : "Create your patient account"}</h1>
          <p className="lede">Your ZeeCare account is where your appointments live.</p>
          <ul className="perks">
            {perks.map(([Icon, text]) => (
              <li key={text}>
                <span className="perk-icon"><Icon size={18} /></span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div className="auth-box animate-in" style={{ animationDelay: "80ms" }}>
          {!clerkEnabled ? (
            <AuthSetupNotice />
          ) : isSignIn ? (
            <SignIn routing="path" path="/sign-in" signUpUrl={`/sign-up?redirect=${redirect}`} forceRedirectUrl={redirect} />
          ) : (
            <SignUp routing="path" path="/sign-up" signInUrl={`/sign-in?redirect=${redirect}`} forceRedirectUrl={redirect} />
          )}
        </div>
      </div>
    </section>
  );
};

export default AuthPage;
