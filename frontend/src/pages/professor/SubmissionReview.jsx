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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
        setGrade(null);
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, [id, token]);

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
        </div>
      ) : (
        <p className="text-brand-text-muted">Not graded yet.</p>
      )}
    </PageShell>
  );
}