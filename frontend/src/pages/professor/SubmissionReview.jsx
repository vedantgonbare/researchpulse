// src/pages/professor/SubmissionReview.jsx
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../api/client";
import { PageShell } from "../../components/PageShell";

export default function SubmissionReview() {
  const { id } = useParams();
  const { token } = useAuth();

  const [submission, setSubmission] = useState(null);
  const [grade, setGrade] = useState(null);
  const [dispute, setDispute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [submittingGrade, setSubmittingGrade] = useState(false);
  const [gradeError, setGradeError] = useState(null);

  const [resolutionNote, setResolutionNote] = useState("");
  const [newScore, setNewScore] = useState("");
  const [newFeedback, setNewFeedback] = useState("");
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState(null);

  useEffect(() => {
    async function fetchAll() {
      try {
        const sub = await apiRequest(`/submissions/${id}`, { token });
        setSubmission(sub);
      } catch (err) {
        setError(err.message || "Could not load this submission.");
        setLoading(false);
        return;
      }

      try {
        const g = await apiRequest(`/submissions/${id}/grade`, { token });
        setGrade(g);
      } catch (err) {
        // A 404 means "not graded yet" — expected, not a failure. Any
        // other status is a real error and should stop the page here
        // rather than silently proceeding as if nothing were wrong.
        if (err.status !== 404) {
          setError(err.message || "Could not load the grade for this submission.");
          setLoading(false);
          return;
        }
        setGrade(null);
      }

      // Check whether this submission has an open dispute. /disputes is a
      // plain list endpoint — it never 404s for "no disputes," it just
      // returns an empty list — so any failure here is a real error.
      try {
        const disputes = await apiRequest("/disputes", { token });
        const match = disputes.find((d) => d.submission_id === Number(id));
        setDispute(match || null);
      } catch (err) {
        setError(err.message || "Could not load dispute information.");
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, [id, token]);

  async function handleGrade(e) {
    e.preventDefault();
    setSubmittingGrade(true);
    setGradeError(null);

    try {
      const newGrade = await apiRequest(`/submissions/${id}/grade`, {
        method: "POST",
        token,
        body: { score: Number(score), feedback: feedback || null },
      });
      setGrade(newGrade);
    } catch (err) {
      setGradeError(err.message || "Could not submit grade.");
    } finally {
      setSubmittingGrade(false);
    }
  }

  async function handleResolve(e) {
    e.preventDefault();
    setResolving(true);
    setResolveError(null);

    try {
      await apiRequest(`/disputes/${dispute.id}/resolve`, {
        method: "POST",
        token,
        body: {
          resolution_note: resolutionNote,
          new_score: newScore ? Number(newScore) : null,
          new_feedback: newFeedback || null,
        },
      });
      // The resolve endpoint returns the dispute, not the grade — refetch
      // the grade directly so the screen reflects whatever actually changed.
      const updatedGrade = await apiRequest(`/submissions/${id}/grade`, { token });
      setGrade(updatedGrade);
      setDispute(null);
    } catch (err) {
      setResolveError(err.message || "Could not resolve dispute.");
    } finally {
      setResolving(false);
    }
  }

  if (loading) {
    return <PageShell><p className="text-brand-text-muted">Loading submission…</p></PageShell>;
  }
  if (error) {
    return <PageShell><p className="text-brand-text-muted">{error}</p></PageShell>;
  }

  return (
    <PageShell>
      <h1 className="text-xl font-semibold text-brand-navy mb-1 capitalize">
        {submission.stage} submission
      </h1>
      <p className="text-brand-text-muted text-sm mb-6">
        Submitted {new Date(submission.submitted_at).toLocaleString()}
      </p>

      {submission.text_content && (
        <div className="bg-brand-surface rounded-xl p-4 shadow-sm mb-6 whitespace-pre-wrap">
          {submission.text_content}
        </div>
      )}

      {submission.file_url && (
        <a
          href={submission.file_url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand-blue font-medium mb-6 inline-block"
        >
          View attached file →
        </a>
      )}

      <h2 className="text-lg font-semibold text-brand-navy mb-4">Grade</h2>

      {grade ? (
        <div className="bg-brand-surface rounded-xl p-4 shadow-sm">
          <p className="font-medium">{grade.score} / 100</p>
          {grade.feedback && <p className="text-brand-text-muted mt-2">{grade.feedback}</p>}

          {dispute && (
            <div className="mt-4 pt-4 border-t border-brand-border">
              <p className="font-medium text-status-error-text mb-1">Disputed</p>
              <p className="text-brand-text-muted mb-4">{dispute.reason}</p>

              <form onSubmit={handleResolve} className="flex flex-col gap-3 max-w-md">
                <textarea
                  required
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Resolution note (required)"
                  rows={3}
                  className="rounded-xl border border-brand-border px-4 py-2 bg-brand-field"
                />
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={newScore}
                  onChange={(e) => setNewScore(e.target.value)}
                  placeholder="New score (optional — leave blank to keep original)"
                  className="rounded-xl border border-brand-border px-4 py-2 bg-brand-field"
                />
                <textarea
                  value={newFeedback}
                  onChange={(e) => setNewFeedback(e.target.value)}
                  placeholder="New feedback (optional)"
                  rows={3}
                  className="rounded-xl border border-brand-border px-4 py-2 bg-brand-field"
                />
                <button
                  type="submit"
                  disabled={resolving}
                  className="rounded-xl bg-brand-blue text-white px-4 py-2 disabled:opacity-50 self-start"
                >
                  {resolving ? "Resolving…" : "Resolve dispute"}
                </button>
                {resolveError && <p className="text-status-error-text">{resolveError}</p>}
              </form>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleGrade} className="flex flex-col gap-4 max-w-md">
          <input
            type="number"
            required
            min="0"
            max="100"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            placeholder="Score (0–100)"
            className="rounded-xl border border-brand-border px-4 py-2 bg-brand-field"
          />
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Feedback (optional)"
            rows={4}
            className="rounded-xl border border-brand-border px-4 py-2 bg-brand-field"
          />
          <button
            type="submit"
            disabled={submittingGrade}
            className="rounded-xl bg-brand-blue text-white px-4 py-2 disabled:opacity-50 self-start"
          >
            {submittingGrade ? "Submitting…" : "Submit grade"}
          </button>
          {gradeError && <p className="text-status-error-text">{gradeError}</p>}
        </form>
      )}
    </PageShell>
  );
}