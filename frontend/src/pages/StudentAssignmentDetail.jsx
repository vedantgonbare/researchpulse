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

  // grade/dispute state, keyed by submission id
  const [gradeInfo, setGradeInfo] = useState({}); // { [subId]: { grade, dispute } }

  const [stage, setStage] = useState(STAGES[0]);
  const [textContent, setTextContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  // per-submission dispute form state
  const [disputeReason, setDisputeReason] = useState({}); // { [subId]: string }
  const [disputing, setDisputing] = useState({}); // { [subId]: bool }
  const [disputeError, setDisputeError] = useState({}); // { [subId]: string }

  async function fetchGradeAndDispute(subId) {
    let grade = null;
    let dispute = null;

    try {
      grade = await apiRequest(`/submissions/${subId}/grade`, { token });
    } catch {
      // no grade yet — leave null
    }

    if (grade) {
      try {
        dispute = await apiRequest(`/submissions/${subId}/dispute`, { token });
      } catch {
        // no dispute yet — leave null
      }
    }

    setGradeInfo((prev) => ({ ...prev, [subId]: { grade, dispute } }));
  }

  async function fetchAll() {
    try {
      const [a, subs] = await Promise.all([
        apiRequest(`/assignments/${id}`, { token }),
        apiRequest(`/assignments/${id}/submissions`, { token }),
      ]);
      setAssignment(a);
      setSubmissions(subs);

      // fetch grade + dispute state per submission, in parallel
      await Promise.all(subs.map((s) => fetchGradeAndDispute(s.id)));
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
      await fetchAll(); // refresh history + grade/dispute state from the server
    } catch (err) {
      setSubmitError(err.message || "Could not submit.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDispute(subId, e) {
    e.preventDefault();
    const reason = disputeReason[subId];
    if (!reason || !reason.trim()) return;

    setDisputing((prev) => ({ ...prev, [subId]: true }));
    setDisputeError((prev) => ({ ...prev, [subId]: null }));

    try {
      await apiRequest(`/submissions/${subId}/dispute`, {
        method: "POST",
        token,
        body: { reason },
      });
      setDisputeReason((prev) => ({ ...prev, [subId]: "" }));
      await fetchGradeAndDispute(subId); // refresh just this submission's state
    } catch (err) {
      setDisputeError((prev) => ({
        ...prev,
        [subId]: err.message || "Could not file dispute.",
      }));
    } finally {
      setDisputing((prev) => ({ ...prev, [subId]: false }));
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
          {submissions.map((s) => {
            const info = gradeInfo[s.id] || {};
            const { grade, dispute } = info;

            return (
              <li key={s.id} className="bg-brand-surface rounded-xl p-4 shadow-sm">
                <div className="flex justify-between items-center">
                  <span className="font-medium capitalize">{s.stage}</span>
                  <span className="text-brand-text-muted text-sm">
                    {new Date(s.submitted_at).toLocaleString()}
                  </span>
                </div>

                {grade && (
                  <div className="mt-3 pt-3 border-t border-brand-border">
                    <p className="font-medium">{grade.score} / 100</p>
                    {grade.feedback && (
                      <p className="text-brand-text-muted mt-1">{grade.feedback}</p>
                    )}

                    {dispute ? (
                      dispute.status === "resolved" ? (
                        <div className="mt-2">
                          <p className="text-status-read-text font-medium">
                            Dispute resolved
                          </p>
                          {dispute.resolution_note && (
                            <p className="text-brand-text-muted text-sm mt-1">
                              {dispute.resolution_note}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="mt-2">
                          <p className="text-status-unread-text font-medium">
                            Dispute filed — pending review
                          </p>
                          <p className="text-brand-text-muted text-sm mt-1">
                            {dispute.reason}
                          </p>
                        </div>
                      )
                    ) : (
                      <form
                        onSubmit={(e) => handleDispute(s.id, e)}
                        className="mt-3 flex flex-col gap-2 max-w-md"
                      >
                        <textarea
                          required
                          value={disputeReason[s.id] || ""}
                          onChange={(e) =>
                            setDisputeReason((prev) => ({
                              ...prev,
                              [s.id]: e.target.value,
                            }))
                          }
                          placeholder="Explain why you're disputing this grade"
                          rows={2}
                          className="rounded-xl border border-brand-border px-3 py-2 bg-brand-field text-sm"
                        />
                        <button
                          type="submit"
                          disabled={disputing[s.id]}
                          className="rounded-xl bg-brand-blue text-white px-3 py-1.5 text-sm disabled:opacity-50 self-start"
                        >
                          {disputing[s.id] ? "Submitting…" : "Dispute this grade"}
                        </button>
                        {disputeError[s.id] && (
                          <p className="text-status-error-text text-sm">
                            {disputeError[s.id]}
                          </p>
                        )}
                      </form>
                    )}
                  </div>
                )}
              </li>
            );
          })}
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
          required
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
        {submitError && <p className="text-status-error-text">{submitError}</p>}
      </form>
    </PageShell>
  );
}
