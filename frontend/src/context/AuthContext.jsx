import { createContext, useContext, useEffect, useState } from "react";
import apiClient from "../api/client.js";

const AuthContext = createContext(null);

function readStoredSession() {
  try {
    const token = window.localStorage.getItem("medislot_token");
    const storedUser = window.localStorage.getItem("medislot_user");
    const user = storedUser ? JSON.parse(storedUser) : null;
    if (!token || !["patient", "doctor"].includes(user?.role)) {
      throw new Error("Stored login session is incomplete.");
    }
    return { token, user };
  } catch {
    window.localStorage.removeItem("medislot_user");
    window.localStorage.removeItem("medislot_token");
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession);
  const { token, user } = session;

  useEffect(() => {
    function handleUnauthorized() {
      window.localStorage.removeItem("medislot_token");
      window.localStorage.removeItem("medislot_user");
      setSession({ token: null, user: null });
    }

    window.addEventListener("medislot:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("medislot:unauthorized", handleUnauthorized);
    };
  }, []);

  function saveSession(session) {
    window.localStorage.setItem("medislot_token", session.token);
    window.localStorage.setItem("medislot_user", JSON.stringify(session.user));
    setSession({ token: session.token, user: session.user });
  }

  async function login(email, password) {
    const response = await apiClient.post("/v1/auth/login", { email, password });
    saveSession(response.data.data);
    return response.data.data.user;
  }

  async function register({ name, email, password, role }) {
    const response = await apiClient.post("/v1/auth/register", {
      name,
      email,
      password,
      role,
    });
    saveSession(response.data.data);
    return response.data.data.user;
  }

  function logout() {
    window.localStorage.removeItem("medislot_token");
    window.localStorage.removeItem("medislot_user");
    setSession({ token: null, user: null });
  }

  const value = { user, token, role: user?.role ?? null, login, register, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
