import { Navigate } from "react-router-dom";
import NavBar from "./NavBar.jsx";
import { useAuth } from "../context/AuthContext.jsx";

function ProtectedRoute({ allowedRoles, children }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }
  if (!allowedRoles.includes(role)) {
    return <Navigate to={role === "doctor" ? "/doctor" : "/my-appointments"} replace />;
  }

  return (
    <>
      <NavBar />
      {children}
    </>
  );
}

export default ProtectedRoute;
