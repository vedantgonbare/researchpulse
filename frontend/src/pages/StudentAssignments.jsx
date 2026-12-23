// src/pages/StudentAssignments.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../api/client";
import { PageShell } from "../components/PageShell";

export default function StudentAssignments() {
  const { token } = useAuth();

  const [professor, setProfessor] = useState(null);
  const [professorError, setProfessorError] = useState(null);
  const [professorLoading, setProfessorLoading] = useState(true);

  const [assignments, setAssignments] = useState([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(true);
  const [assignmentsError, setAssignmentsError] = useState(null);

  useEffect(() => {
    async function fetchProfessor() {
      try {
        const data = await apiRequest("/professors/students/professor", { token });
        setProfessor(data);
      } catch (err) {
        // A 404 means "not linked to a professor yet" — an expected state,
        // not a failure. Checked by status, not message text, so this stays
        // correct even if the backend's wording ever changes.
        if (err.status !== 404) {
          setProfessorError(err.message || "Could not load your professor.");
        }
        setProfessor(null);
      } finally {
        setProfessorLoading(false);
      }
    }
    async function fetchAssignments() {
      try {
        const data = await apiRequest("/assignments/", { token });
        setAssignments(data);
      } catch (err) {
        setAssignmentsError(err.message || "Could not load your assignments.");
      } finally {
        setAssignmentsLoading(false);
      }
    }
    fetchProfessor();
    fetchAssignments();
  }, [token]);

  return (
    <PageShell>
      <h1 className="text-xl font-semibold text-brand-navy mb-6">My Professor</h1>

      {professorLoading ? (
        <p className="text-brand-text-muted mb-8">Loading…</p>
      ) : professorError ? (
        <p className="text-brand-text-muted mb-8">{professorError}</p>
      ) : professor ? (
        <div className="bg-brand-surface rounded-xl p-4 shadow-sm mb-8">
          <p className="font-medium">{professor.username}</p>
          <p className="text-brand-text-muted text-sm">{professor.email}</p>
        </div>
      ) : (
        <p className="text-brand-text-muted mb-8">
          You're not linked to a professor yet. Ask your professor to send you an invite.
        </p>
      )}

      <h2 className="text-lg font-semibold text-brand-navy mb-4">My Assignments</h2>

      {assignmentsLoading ? (
        <p className="text-brand-text-muted">Loading assignments…</p>
      ) : assignmentsError ? (
        <p className="text-brand-text-muted">{assignmentsError}</p>
      ) : assignments.length === 0 ? (
        <p className="text-brand-text-muted">No assignments yet.</p>
      ) : (
        <ul className="space-y-2">
          {assignments.map((a) => (
            <li key={a.id}>
              <Link
                to={`/assignments/${a.id}`}
                className="block bg-brand-surface rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow"
              >
                <span className="font-medium">{a.title}</span>
                {a.description && (
                  <p className="text-brand-text-muted text-sm mt-1">{a.description}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}