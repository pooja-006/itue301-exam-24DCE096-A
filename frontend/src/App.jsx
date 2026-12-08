import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import BookAppointmentPage from "./pages/BookAppointmentPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import MyAppointmentsPage from "./pages/MyAppointmentsPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

const DoctorPanel = lazy(() => import("./pages/DoctorPanel.jsx"));

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/book"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <BookAppointmentPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-appointments"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <MyAppointmentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/appointments"
        element={<Navigate to="/my-appointments" replace />}
      />
      <Route
        path="/doctor"
        element={
          <ProtectedRoute allowedRoles={["doctor"]}>
            <Suspense fallback={<main className="page"><p>Loading doctor panel...</p></main>}>
              <DoctorPanel />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
