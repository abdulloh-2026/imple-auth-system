import { createContext, useContext, useEffect, useState } from "react";
import api, { getAccessToken, setAccessToken, setRefreshHandler } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const saveSession = (data) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data;
  };

  const refreshSession = async () => {
    const { data } = await api.post("/api/auth/refresh");
    saveSession(data);
    return data.accessToken;
  };

  useEffect(() => {
    setRefreshHandler(refreshSession);

    const bootstrap = async () => {
      try {
        await refreshSession();
      } catch {
        // Fallback when cross-site cookie is blocked but session token exists
        if (getAccessToken()) {
          try {
            const { data } = await api.get("/api/auth/me");
            setUser(data.user);
            return;
          } catch {
            // Token invalid or expired
          }
        }
        setAccessToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, []);

  const register = async (form) => {
    const { data } = await api.post("/api/auth/register", form);
    return saveSession(data);
  };

  const login = async (form) => {
    const { data } = await api.post("/api/auth/login", form);
    return saveSession(data);
  };

  const googleLogin = async (credential) => {
    const { data } = await api.post("/api/auth/google", { credential });
    return saveSession(data);
  };

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, register, login, googleLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
