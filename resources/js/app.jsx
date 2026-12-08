import './bootstrap';
import React from "react";
import { createRoot } from "react-dom/client";
import { createInertiaApp } from "@inertiajs/react";
import '../css/app.css';
import { GlobalniProvider } from './Konteksti';
import { ToastContainer } from 'react-toastify';
import { ThemeProvider } from '@mui/material/styles';
import { useTema } from './PomocniAlati/Hooks/useTema';
import { napraviMuiTemu } from './PomocniAlati/muiTema';
import Podnozje from './Komponente/Podnozje';

function OmotacTeme({ children }) {
  const { tema } = useTema();
  const muiTema = React.useMemo(() => napraviMuiTemu(tema), [tema]);

  return <ThemeProvider theme={muiTema}>{children}</ThemeProvider>;
}

createInertiaApp({
  resolve: name => {
    const pages = import.meta.glob('./Stranice/**/*.jsx', { eager: true })
    const stranica = pages[`./Stranice/${name}.jsx`]
    // Svaka stranica dobija podnožje (osim ako ima svoj raspored).
    stranica.default.layout ??= (sadrzaj) => <>{sadrzaj}<Podnozje /></>
    return stranica
  },
  setup({ el, App, props }) {
    createRoot(el).render(
      <React.StrictMode>
        <OmotacTeme>
        <GlobalniProvider>
          <App {...props} />
          <ToastContainer   
                position="bottom-right"
                autoClose={5000}
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme="colored"
            />
        </GlobalniProvider>
        </OmotacTeme>
      </React.StrictMode>
    );
  },
});
