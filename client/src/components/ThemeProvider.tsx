import { createContext, useContext, useEffect } from "react";

type ThemeContextType = {
  theme: "dark";
};

const ThemeContext = createContext<ThemeContextType>({ theme: "dark" });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.remove("light", "midnight", "amber");
    document.documentElement.classList.add("dark");
    localStorage.setItem("astragpt-theme", "dark");
  }, []);

  return (
    <ThemeContext.Provider value={{ theme: "dark" }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
