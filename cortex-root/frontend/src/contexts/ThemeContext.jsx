import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import { config } from '../config.js';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [darkColor, setDarkColor] = useState(config.SYSTEM_LIGHT_COLOR);
  const [lightColor, setLightColor] = useState(config.SYSTEM_DARK_COLOR);

  useEffect(() => {
    document.documentElement.style.setProperty('--theme-primary', darkColor);
    document.documentElement.style.setProperty('--theme-primary-light', lightColor);
  }, [darkColor, lightColor]);

  const toggleTheme = () => {
    setIsDarkMode(prev => !prev);
  };

  const updateColors = useCallback((dark, light) => {
    if (dark) setDarkColor(dark);
    if (light) setLightColor(light);
  }, []);

  const value = useMemo(() => ({
    isDarkMode,
    toggleTheme,
    darkColor,
    lightColor,
    updateColors
  }), [isDarkMode, darkColor, lightColor, updateColors]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export default ThemeContext; 