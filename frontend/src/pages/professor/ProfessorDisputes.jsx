// src/pages/professor/ProfessorDisputes.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../api/client";
import { PageShell } from "../../components/PageShell";

export default function ProfessorDisputes() {
  const { token } = useAuth();
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchDisputes() {
      try {
        const data = await apiRequest("/disputes", { token });
        setDisputes(data);
      } catch (err) {
        setError(err.message || "Could not load disputes.");
      } finally {
        setLoading(false);
      }
    }
    fetchDisputes();
  }, [token]);

  if (loading) {
    return <PageShell><p className="text-brand-text-muted">Loading disputes…</p></PageShell>;
  }
  if (error) {
    return <PageShell><p className="text-brand-text-muted">{error}</p></PageShell>;
  }

  return (
    <PageShell>
      <h1 className="text-xl font-semibold text-brand-navy mb-4">Open disputes</h1>

      {disputes.length === 0 ? (
        <p className="text-brand-text-muted">No open disputes right now.</p>
      ) : (
        <ul className="space-y-2">
          {disputes.map((d) => (
            <li key={d.id}>
              <Link
                to={`/professor/submissions/${d.submission_id}`}
                className="block bg-brand-surface rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow"
              >
                <p className="text-brand-text-muted text-sm mb-1">
                  Filed {new Date(d.created_at).toLocaleString()}
                </p>
                <p>{d.reason}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}