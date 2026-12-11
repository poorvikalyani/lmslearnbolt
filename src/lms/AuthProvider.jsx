import { useCallback, useEffect, useReducer, useState } from "react";
import { lmsRequest } from "./api.js";
import { AuthContext } from "./auth-context.js";

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({
    pending: true,
    account: null,
    error: null,
  });
  const [attempt, nextAttempt] = useReducer((count) => count + 1, 0);

  useEffect(() => {
    const controller = new AbortController();
    async function restoreSession() {
      try {
        const { account } = await lmsRequest("/auth/session", {
          signal: controller.signal,
        });
        if (!controller.signal.aborted)
          setAuth({ pending: false, account, error: null });
      } catch (error) {
        if (!controller.signal.aborted)
          setAuth({
            pending: false,
            account: null,
            error: error.status === 401 ? null : error,
          });
      }
    }
    restoreSession();
    return () => controller.abort();
  }, [attempt]);

  const setAccount = useCallback((account) => {
    setAuth({ pending: false, account, error: null });
  }, []);

  function retry() {
    setAuth((current) => ({ ...current, pending: true }));
    nextAttempt();
  }

  return (
    <AuthContext.Provider value={{ ...auth, setAccount, retry }}>
      {children}
    </AuthContext.Provider>
  );
}
