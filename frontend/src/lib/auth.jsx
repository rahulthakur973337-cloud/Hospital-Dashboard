import { createContext, useContext } from "react";
import { ClerkProvider, useAuth, useUser } from "@clerk/react";
import { useNavigate } from "react-router-dom";
import { setTokenGetter } from "./api";
import { useTheme } from "./ui";

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

export const clerkEnabled = Boolean(
  publishableKey && publishableKey.startsWith("pk_") && !publishableKey.includes("placeholder")
);

const SessionContext = createContext({ enabled: false, isLoaded: true, isSignedIn: false, user: null });

export const useSession = () => useContext(SessionContext);

export const clerkAppearance = (theme) => {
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
      fontSize: "15px",
    },
    elements: {
      rootBox: { width: "100%" },
      cardBox: { width: "100%", boxShadow: "0 14px 36px rgba(25,25,25,.12)", border: "none", borderRadius: "24px" },
      card: { boxShadow: "none" },
      headerTitle: { fontWeight: 700, letterSpacing: "-0.02em", fontSize: "22px" },
      formButtonPrimary: { textTransform: "none", fontSize: "15px", boxShadow: "none", height: "44px" },
    },
  };
};

const ClerkBridge = ({ children }) => {
  const { isLoaded, isSignedIn, getToken, signOut } = useAuth();
  const { user } = useUser();

  // Assigned during render (not in an effect) so child effects that fetch on mount already have it.
  setTokenGetter(isSignedIn ? () => getToken() : null);

  const value = {
    enabled: true,
    isLoaded,
    isSignedIn: Boolean(isSignedIn),
    user: user
      ? {
          firstName: user.firstName || "",
          lastName: user.lastName || "",
          email: user.primaryEmailAddress?.emailAddress || "",
          imageUrl: user.imageUrl,
        }
      : null,
    signOut,
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();
  const [theme] = useTheme();

  if (!clerkEnabled) {
    return (
      <SessionContext.Provider value={{ enabled: false, isLoaded: true, isSignedIn: false, user: null }}>
        {children}
      </SessionContext.Provider>
    );
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      appearance={clerkAppearance(theme)}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignOutUrl="/"
    >
      <ClerkBridge>{children}</ClerkBridge>
    </ClerkProvider>
  );
};
