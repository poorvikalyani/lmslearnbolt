import { createContext, useContext } from "react";

export const AuthContext = createContext(null);
export const dashboardPath = (role) => `#/${role}/dashboard`;

export function useAuth() {
  return useContext(AuthContext);
}
