import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <main>
      <h1>Page not found</h1>
      <p>The requested page does not exist.</p>
      <Link to="/">Return to the home page</Link>
    </main>
  );
}

export default NotFoundPage;
