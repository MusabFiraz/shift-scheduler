import { createTheme } from '@mui/material/styles';

// One place to set the app's look. Every MUI component reads from this.
const theme = createTheme({
  palette: { primary: { main: '#00695c' } },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: '"Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif',
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { textTransform: 'none' } }, // MUI shouts in ALL CAPS by default
    },
  },
});

export default theme;