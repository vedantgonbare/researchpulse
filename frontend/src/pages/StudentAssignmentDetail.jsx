// src/pages/StudentAssignmentDetail.jsx
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../api/client";
import { PageShell } from "../components/PageShell";

const STAGES = ["proposal", "draft", "final"];

export default function StudentAssignmentDetail() {
  const { id } = useParams();
  const { token } = useAuth();

  const [assignment, setAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [stage, setStage] = useState(STAGES[0]);
  const [textContent, setTextContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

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

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, token]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      await apiRequest(`/assignments/${id}/submissions`, {
        method: "POST",
        token,
        body: {
          stage,
          text_content: textContent || null,
          file_url: null,
        },
      });
      setTextContent("");
      await fetchAll(); // refresh history from the server, don't guess locally
    } catch (err) {
      setSubmitError(err.message || "Could not submit.");
    } finally {
      setSubmitting(false);
    }
  }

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

      <h2 className="text-lg font-semibold text-brand-navy mb-4">Your submissions</h2>

      {submissions.length === 0 ? (
        <p className="text-brand-text-muted mb-8">You haven't submitted anything yet.</p>
      ) : (
        <ul className="space-y-2 mb-8">
          {submissions.map((s) => (
            <li
              key={s.id}
              className="bg-brand-surface rounded-xl p-4 shadow-sm flex justify-between items-center"
            >
              <span className="font-medium capitalize">{s.stage}</span>
              <span className="text-brand-text-muted text-sm">
                {new Date(s.submitted_at).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}

      <h2 className="text-lg font-semibold text-brand-navy mb-4">Submit work</h2>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-md">
        <select
          value={stage}
          onChange={(e) => setStage(e.target.value)}
          className="rounded-xl border border-brand-border px-4 py-2 bg-brand-field capitalize"
        >
          {STAGES.map((s) => (
            <option key={s} value={s} className="capitalize">
              {s}
            </option>
          ))}
        </select>

        <textarea
          value={textContent}
          onChange={(e) => setTextContent(e.target.value)}
          placeholder="Write your submission here"
          rows={6}
          className="rounded-xl border border-brand-border px-4 py-2 bg-brand-field"
        />

        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-brand-blue text-white px-4 py-2 disabled:opacity-50 self-start"
        >
          {submitting ? "Submitting…" : "Submit"}
        </button>
        {submitError && <p className="text-red-600">{submitError}</p>}
      </form>
    </PageShell>
  );
}