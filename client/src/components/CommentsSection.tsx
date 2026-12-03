import { useEffect, useState, type SubmitEvent } from 'react';
import { fetchComments, postStaffComment } from '../api/comments-api';
import type { RequestComment } from '../types/comment';
import { STATUS_OPTIONS, type RequestStatus } from '../types/request';

interface CommentsSectionProps {
  requestId: number;
  currentStatus: RequestStatus;
  isStaff: boolean;
  onStatusUpdated: () => Promise<void>;
}

function formatNoteTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function CommentsSection({
  requestId,
  currentStatus,
  isStaff,
  onStatusUpdated,
}: CommentsSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const [comments, setComments] = useState<RequestComment[]>([]);
  const [loading, setLoading] = useState(false);
  const [body, setBody] = useState('');
  const [nextStatus, setNextStatus] = useState<RequestStatus>(currentStatus);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setNextStatus(currentStatus);
  }, [currentStatus]);

  useEffect(() => {
    if (!expanded) return;
    setLoading(true);
    setError(null);
    void fetchComments(requestId)
      .then((data) => setComments(data))
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load notes'),
      )
      .finally(() => setLoading(false));
  }, [expanded, requestId]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) {
      setError('Comment cannot be empty');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await postStaffComment(requestId, {
        body: trimmed,
        status: nextStatus,
      });
      setComments((prev) => [...prev, created]);
      setBody('');
      if (nextStatus !== currentStatus) {
        await onStatusUpdated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post note');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="comments-section">
      <button
        type="button"
        className="btn-link notes-toggle"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
      >
        {expanded ? 'Hide Technician Notes' : 'Technician Notes'}
      </button>

      {expanded && (
        <div className="notes-panel">
          {loading ? (
            <p className="notes-empty">Loading notes...</p>
          ) : comments.length === 0 ? (
            <p className="notes-empty">No technician notes yet.</p>
          ) : (
            <ul className="notes-list">
              {comments.map((note) => (
                <li key={note.id} className="note-item">
                  <div className="note-meta">
                    <strong>{note.authorName}</strong>
                    <time dateTime={note.createdAt}>
                      {formatNoteTime(note.createdAt)}
                    </time>
                  </div>
                  <p className="note-body">{note.body}</p>
                </li>
              ))}
            </ul>
          )}

          {isStaff && (
            <form className="note-form" onSubmit={handleSubmit} noValidate>
              <label htmlFor={`note-body-${requestId}`} className="sr-only">
                Technician note
              </label>
              <input
                id={`note-body-${requestId}`}
                type="text"
                placeholder="Add technician note (e.g. Scheduled at 14:00)..."
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  if (error) setError(null);
                }}
              />
              <select
                aria-label="Update status with note"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as RequestStatus)}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={submitting}
              >
                {submitting ? 'Posting...' : 'Post Note'}
              </button>
            </form>
          )}

          {error && (
            <p className="error-banner notes-error" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
