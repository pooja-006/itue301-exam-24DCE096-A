import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

function NavigationBar() {
  const { user, role, logout } = useAuth();

  return (
    <header className="site-header">
      <Link className="brand" to="/">
        <span className="brand-mark">M</span>
        <span>MediSlot</span>
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        {role === "patient" && (
          <>
            <Link to="/book">Book appointment</Link>
            <Link to="/appointments">My appointments</Link>
          </>
        )}
        {role === "doctor" && <Link to="/doctor">Doctor panel</Link>}
      </nav>
      <div className="header-account">
        <span className="account-name">{user?.name}</span>
        <button className="button button-quiet" onClick={logout} type="button">
          Sign out
        </button>
      </div>
    </header>
  );
}

export default NavigationBar;
