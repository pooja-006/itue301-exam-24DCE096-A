import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppointmentCard from "./components/AppointmentCard.jsx";
import NavigationBar from "./components/NavigationBar.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import BookAppointmentPage from "./pages/BookAppointmentPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import MyAppointmentsPage from "./pages/MyAppointmentsPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

const DoctorPanel = lazy(() => import("./pages/DoctorPanel.jsx"));

function ProtectedRoute({ allowedRoles, children }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/login" replace />;
  }
  if (!allowedRoles.includes(role)) {
    return <Navigate to={role === "doctor" ? "/doctor" : "/appointments"} replace />;
  }

  return (
    <>
      <NavigationBar />
      {children}
    </>
  );
}

function HomeRoute() {
  const { token, role } = useAuth();

  if (token) {
    return <Navigate to={role === "doctor" ? "/doctor" : "/appointments"} replace />;
  }
  return <HomePage />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRoute />} />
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
        path="/appointments"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <MyAppointmentsPage />
          </ProtectedRoute>
        }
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
