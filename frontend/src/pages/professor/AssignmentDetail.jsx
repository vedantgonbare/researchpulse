// src/pages/professor/AssignmentDetail.jsx
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../api/client";
import { PageShell } from "../../components/PageShell";

export default function AssignmentDetail() {
  const { id } = useParams();
  const { token } = useAuth();

  const [assignment, setAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchAll() {
      try {
        const [a, subs] = await Promise.all([
          apiRequest(`/assignments/${id}`, { token }),
          apiRequest(`/assignments/${id}/submissions`, { token }),
        ]);
        setAssignment(a);
        setSubmissions(subs);
      } catch (err) {
        setError(err.message || "Could not load this assignment.");
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, [id, token]);

  if (loading) {
    return <PageShell><p className="text-brand-text-muted">Loading assignment…</p></PageShell>;
  }
  if (error) {
    return <PageShell><p className="text-brand-text-muted">{error}</p></PageShell>;
  }

  return (
    <PageShell>
      <h1 className="text-xl font-semibold text-brand-navy mb-1">{assignment.title}</h1>
      {assignment.description && (
        <p className="text-brand-text-muted mb-6">{assignment.description}</p>
      )}

      <h2 className="text-lg font-semibold text-brand-navy mb-4">Submissions</h2>

      {submissions.length === 0 ? (
        <p className="text-brand-text-muted">No submissions yet for this assignment.</p>
      ) : (
        <ul className="space-y-2">
          {submissions.map((s) => (
            <li key={s.id} className="bg-brand-surface rounded-xl p-4 shadow-sm flex justify-between items-center">
              <div>
                <span className="font-medium capitalize">{s.stage}</span>
                <span className="text-brand-text-muted text-sm ml-3">
                  {new Date(s.submitted_at).toLocaleString()}
                </span>
              </div>
              <Link
                to={`/professor/submissions/${s.id}`}
                className="text-brand-blue font-medium"
              >
                Review →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}