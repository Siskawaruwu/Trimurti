import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { Box, CircularProgress, CssBaseline } from "@mui/material";
import { theme } from "./theme";
import Layout from "./components/Layout";
import { isAuthenticated } from "./store/localStorage";

import { SnackbarProvider } from "./contexts/SnackbarContext";
import { LanguageProvider } from "./contexts/LanguageContext";

const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Customers = lazy(() => import("./pages/Customers"));
const Suppliers = lazy(() => import("./pages/Suppliers"));
const Items = lazy(() => import("./pages/Items"));
const Purchases = lazy(() => import("./pages/Purchases"));
const SupplierOrders = lazy(() => import("./pages/SupplierOrders"));
const Reports = lazy(() => import("./pages/Reports"));

const AppFallback = () => (
  <Box
    sx={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      bgcolor: "background.default",
    }}
  >
    <CircularProgress />
  </Box>
);

const PrivateRoute = ({ children }: { children: React.ReactNode }) => {
  return isAuthenticated() ? <>{children}</> : <Navigate to="/login" replace />;
};

function App() {
  return (
    <LanguageProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <SnackbarProvider>
            <BrowserRouter>
              <Suspense fallback={<AppFallback />}>
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route
                    path="/"
                    element={
                      <PrivateRoute>
                        <Layout />
                      </PrivateRoute>
                    }
                  >
                    <Route index element={<Dashboard />} />
                    <Route path="customers" element={<Customers />} />
                    <Route path="suppliers" element={<Suppliers />} />
                    <Route path="items" element={<Items />} />
                    <Route path="purchases" element={<Purchases />} />
                    <Route path="supplier-orders" element={<SupplierOrders />} />
                    <Route path="reports" element={<Reports />} />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </SnackbarProvider>
        </LocalizationProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}

export default App;
