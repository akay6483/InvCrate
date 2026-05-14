"use client";

import { createContext, useContext, useEffect, useState } from "react";

// Cleaned Auth Context - ZERO references to secure_mode
interface AuthContextType {
  isLoggedIn: boolean;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  isLoggedIn: false,
  checkAuth: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/v1/shop-settings");
      if (!res.ok) throw new Error("Backend unreachable"); // Use 'res' to verify the ping
      setIsLoggedIn(document.cookie.includes("access_token")); 
    } catch {
      setIsLoggedIn(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ isLoggedIn, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);