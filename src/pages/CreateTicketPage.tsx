import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { categoriesApi, ticketsApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { Category, TicketPriority } from "../types";

export function CreateTicketPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("Medium");
  const [categoryId, setCategoryId] = useState<number>(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const backTo = user?.role === "Admin" ? "/admin/tickets" : user?.role === "Agent" ? "/agent/queue" : "/tickets";

  useEffect(() => {
    categoriesApi
      .list(false)
      .then((list) => {
        setCategories(list);
        if (list.length > 0) setCategoryId(list[0].id);
      })
      .catch((err) => setError((err as Error).message));
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!categoryId) {
      setError("Please select a category.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const created = await ticketsApi.create({
        title: title.trim(),
        description: description.trim(),
        priority,
        categoryId,
      });
      notify(`Ticket #${created.id} created.`, "success");
      navigate(`/tickets/${created.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="form-page">
      <Link to={backTo} className="back-link">
        <ArrowLeft size={16} /> Back to tickets
      </Link>

      <section className="card pad-lg">
        <h1>Create Support Ticket</h1>
        <p className="muted" style={{ marginBottom: 20 }}>
          New tickets begin in Open status. Share clear details so the support team can resolve your issue faster.
        </p>

        {error && (
          <div className="alert alert-danger" role="alert" style={{ marginBottom: 18 }}>
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit}>
          <label>
            <div className="label-row">
              <span>Title</span>
              <span className="muted">{title.length}/150</span>
            </div>
            <input
              required
              minLength={5}
              maxLength={150}
              placeholder="e.g., Unable to download billing invoice PDF"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          <div className="form-grid-2">
            <label>
              Category
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
              >
                {categories.length === 0 && <option value={0}>Loading categories…</option>}
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Priority
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </label>
          </div>

          <label>
            <div className="label-row">
              <span>Description</span>
              <span className="muted">{description.length}/2000</span>
            </div>
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={7}
              placeholder="Describe the issue, steps to reproduce, and any error message shown…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>

          <div className="form-actions">
            <Link className="btn btn-secondary" to={backTo}>
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={busy || categories.length === 0}>
              {busy ? "Creating…" : "Create Ticket"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
