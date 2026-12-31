import { Link } from "react-router-dom";
import { ShieldAlert, Compass } from "lucide-react";

export function UnauthorizedPage() {
  return (
    <section className="card empty-state pad-lg">
      <div className="empty-icon"><ShieldAlert size={28} /></div>
      <h1>Access Denied</h1>
      <p className="muted">Your account role does not have permission to view this page.</p>
      <Link to="/dashboard" className="btn btn-primary">Go to Dashboard</Link>
    </section>
  );
}

export function NotFoundPage() {
  return (
    <section className="card empty-state pad-lg">
      <div className="empty-icon"><Compass size={28} /></div>
      <h1>Page Not Found</h1>
      <p className="muted">The page you requested does not exist.</p>
      <Link to="/dashboard" className="btn btn-primary">Go to Dashboard</Link>
    </section>
  );
}
