import React, { useState, useEffect } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import BranchList from './common/BranchList';

// Create a theme instance for the CRM module
const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
        },
      },
    },
  },
});

const Branch = () => {
  const [menuItem, setMenuItem] = useState(null);

  useEffect(() => {
    const storedMenuItem = sessionStorage.getItem('menuData');
    if (storedMenuItem) {
      setMenuItem(JSON.parse(storedMenuItem));
    }
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {menuItem && <BranchList menuItem={menuItem} />}
    </ThemeProvider>
  );
};

export default Branch; 