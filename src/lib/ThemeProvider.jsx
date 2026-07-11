import { createContext, useContext } from "react";

const ThemeContext = createContext({ theme: "light" });

export function ThemeProvider({ children }) {
  // Always use light theme for a uniform look across all platforms and
  // device settings. The .dark class is never applied.
  return <ThemeContext.Provider value={{ theme: "light" }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);