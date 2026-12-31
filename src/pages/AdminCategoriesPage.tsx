import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Pencil } from "lucide-react";
import { categoriesApi, formatDateTime } from "../services/api";
import { useToast } from "../context/ToastContext";
import type { Category } from "../types";

export function AdminCategoriesPage() {
  const { notify } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setCategories(await categoriesApi.list(true));
    } catch (err) {
      notify((err as Error).message, "error");
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  function startEdit(c: Category) {
    setEditing(c);
    setName(c.name);
    setDescription(c.description);
  }

  function resetForm() {
    setEditing(null);
    setName("");
    setDescription("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) {
        await categoriesApi.update(editing.id, { name: name.trim(), description: description.trim() });
        notify("Category updated.", "success");
      } else {
        await categoriesApi.create({ name: name.trim(), description: description.trim() });
        notify("Category created.", "success");
      }
      resetForm();
      await load();
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(c: Category) {
    try {
      await categoriesApi.setActive(c.id, !c.isActive);
      notify(c.isActive ? `Deactivated '${c.name}'.` : `Activated '${c.name}'.`, "success");
      await load();
    } catch (err) {
      notify((err as Error).message, "error");
    }
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Category Management</h1>
          <p className="muted">Configure ticket categories available to customers and staff.</p>
        </div>
      </div>

      <section className="card pad-lg">
        <h2>{editing ? `Edit Category: ${editing.name}` : "Add New Category"}</h2>
        <form className="form-inline-grid" onSubmit={handleSubmit}>
          <input
            required
            minLength={2}
            maxLength={80}
            placeholder="Category name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            maxLength={300}
            placeholder="Short description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="inline-btns">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <Plus size={15} /> {editing ? "Save" : "Add"}
            </button>
            {editing && (
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Active Tickets</th>
                <th>Status</th>
                <th>Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong></td>
                  <td className="muted">{c.description || "—"}</td>
                  <td>{c.ticketCount}</td>
                  <td>
                    <span className={`badge ${c.isActive ? "status-Resolved" : "status-Closed"}`}>
                      {c.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="nowrap muted">{formatDateTime(c.updatedAt)}</td>
                  <td className="nowrap">
                    <div className="inline-btns">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEdit(c)}>
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${c.isActive ? "btn-danger-outline" : "btn-secondary"}`}
                        onClick={() => toggleActive(c)}
                      >
                        {c.isActive ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
