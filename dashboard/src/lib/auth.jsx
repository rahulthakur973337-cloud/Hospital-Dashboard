import { createContext, useContext, useEffect, useState } from "react";
import { ClerkProvider, useAuth } from "@clerk/react";
import { useNavigate } from "react-router-dom";
import { api, errorMessage, setTokenGetter } from "./api";
import { useTheme } from "./ui";

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

export const clerkEnabled = Boolean(
  publishableKey && publishableKey.startsWith("pk_") && !publishableKey.includes("placeholder")
);

/**
 * status: "loading" | "signed-out" | "forbidden" | "error" | "admin" | "doctor"
 */
const AdminContext = createContext({ status: "loading", admin: null, doctor: null, error: "" });
export const useAdmin = () => useContext(AdminContext);

const appearance = (theme) => {
  const dark = theme === "dark";
  return {
    variables: {
      colorPrimary: "#16b9cf",
      colorText: dark ? "#f3f3f3" : "#111111",
      colorTextSecondary: dark ? "#9a9a9e" : "#747474",
      colorBackground: dark ? "#141416" : "#ffffff",
      colorInputBackground: dark ? "#171719" : "#f4f4f4",
      colorInputText: dark ? "#f3f3f3" : "#111111",
      colorNeutral: dark ? "#ffffff" : "#000000",
      borderRadius: "14px",
      fontFamily: '"Inter", system-ui, sans-serif',
      fontSize: "14px",
    },
    elements: {
      cardBox: { boxShadow: "0 14px 36px rgba(25,25,25,.12)", border: "none", borderRadius: "24px" },
      card: { boxShadow: "none" },
      headerTitle: { fontWeight: 700, letterSpacing: "-0.02em" },
      formButtonPrimary: { textTransform: "none", boxShadow: "none", height: "42px" },
    },
  };
};

const AdminBridge = ({ children }) => {
  const { isLoaded, isSignedIn, getToken, signOut, userId } = useAuth();
  const [state, setState] = useState({ status: "loading", admin: null, error: "" });

  setTokenGetter(isSignedIn ? () => getToken() : null);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setState({ status: "signed-out", admin: null, error: "" });
      return;
    }
    let cancelled = false;
    setState((s) => ({ ...s, status: "loading" }));
    api
      .get("/me")
      .then(({ data }) => {
        if (cancelled) return;
        setState({
          status: data.user.role === "ADMIN" ? "admin" : data.user.role === "DOCTOR" ? "doctor" : "forbidden",
          doctor: data.doctor,
          admin: data.user,
          error: "",
        });
      })
      .catch((err) => {
        if (cancelled) return;
        const status = err?.response?.status === 403 ? "forbidden" : "error";
        setState({ status, admin: null, error: errorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, userId]);

  return <AdminContext.Provider value={{ ...state, signOut }}>{children}</AdminContext.Provider>;
};

export const AuthProvider = ({ children }) => {
  const [theme] = useTheme();
  const navigate = useNavigate();
  if (!clerkEnabled) {
    return (
      <AdminContext.Provider value={{ status: "unconfigured", admin: null, error: "" }}>
        {children}
      </AdminContext.Provider>
    );
  }
  return (
    <ClerkProvider
      publishableKey={publishableKey}
      appearance={appearance(theme)}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      afterSignOutUrl="/sign-in"
      signInFallbackRedirectUrl="/"
    >
      <AdminBridge>{children}</AdminBridge>
    </ClerkProvider>
  );
};
