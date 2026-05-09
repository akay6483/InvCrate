"use client";

import { useState, useEffect } from 'react';

export function useAuth() {
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    // Read the non-HttpOnly user_role cookie
    const cookies = Object.fromEntries(
      document.cookie.split(';').map(c => c.trim().split('='))
    );
    setRole(cookies['user_role'] ?? null);
  }, []);

  return { role, isLoggedIn: !!role };
}