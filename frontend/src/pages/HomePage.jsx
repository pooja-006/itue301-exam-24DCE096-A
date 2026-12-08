import { Link } from "react-router-dom";

function HomePage() {
  return (
    <main className="landing-page">
      <section className="landing-copy">
        <p className="eyebrow">MediSlot Clinic</p>
        <h1>Care, scheduled around you.</h1>
        <p>
          Sign in to book an in-person or video consultation, manage your
          appointments, or update your doctor availability.
        </p>
        <Link className="button button-primary" to="/login">
          Sign in or create an account
        </Link>
      </section>
      <section className="landing-aside" aria-label="MediSlot features">
        <div className="feature-mark">M</div>
        <h2>One place for your clinic visits</h2>
        <p>Browse doctors, book a time, and keep track of your appointments.</p>
      </section>
    </main>
  );
}

export default HomePage;
