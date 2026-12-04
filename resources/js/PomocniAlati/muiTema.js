// MUI v7 tema za obe varijante. Boje su ovde upisane kao hex jer MUI iz njih
// računa nijanse i ne ume to sa var(--...). Moraju da prate tokene u resources/css/app.css.
import { createTheme } from '@mui/material/styles';

const BOJE = {
  svetla: { mode: 'light', pozadina: '#b9d3ea', list: '#ffffff', tekst: '#14161a', tekst2: '#4c515a', linija: '#d3d6db', linijaPolja: '#6f747e', uspeh: '#0d6e43', greska: '#b80d0d', veza: '#1d4ed8' },
  tamna: { mode: 'dark', pozadina: '#16222f', list: '#222429', tekst: '#f2f3f5', tekst2: '#bcc0c8', linija: '#3a3d44', linijaPolja: '#858a94', uspeh: '#5fd49b', greska: '#ff8f87', veza: '#8ab4ff' },
};

export function napraviMuiTemu(tema) {
  const b = BOJE[tema] ?? BOJE.svetla;
  return createTheme({
    palette: {
      mode: b.mode,
      primary: { main: b.veza },
      error: { main: b.greska },
      success: { main: b.uspeh },
      background: { default: b.pozadina, paper: b.list },
      text: { primary: b.tekst, secondary: b.tekst2 },
      divider: b.linija,
    },
    typography: { fontFamily: '"Sofia Sans", ui-sans-serif, system-ui, sans-serif' },
    shape: { borderRadius: 10 },
    components: {
      MuiOutlinedInput: { styleOverrides: { root: { backgroundColor: b.list }, notchedOutline: { borderColor: b.linijaPolja } } },
      MuiAutocomplete: {
        styleOverrides: {
          paper: { boxShadow: '0 20px 40px -16px rgb(0 0 0 / .5)', border: `1px solid ${b.linija}` },
          option: { minHeight: 44 },
        },
      },
      MuiTabs: { styleOverrides: { indicator: { height: 3 } } },
      MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 700, minHeight: 48 } } },
      MuiTablePagination: { styleOverrides: { toolbar: { flexWrap: 'wrap' } } },
      MuiTooltip: { styleOverrides: { tooltip: { fontSize: 14 } } },
    },
  });
}
