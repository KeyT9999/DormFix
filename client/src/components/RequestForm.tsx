import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { Link } from 'react-router';
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  type CreateRequestPayload,
  type MaintenanceRequest,
  type RequestCategory,
  type RequestPriority,
  type RequestStatus,
  type TriageSuggestion,
  type UpdateRequestPayload,
} from '../types/request';

interface RequestFormProps {
  editingRequest: MaintenanceRequest | null;
  existingRequests?: MaintenanceRequest[];
  defaultReporter?: string;
  isAuthenticated: boolean;
  submitting: boolean;
  serverError: string | null;
  onCreate: (payload: CreateRequestPayload) => Promise<boolean>;
  onUpdate: (id: number, payload: UpdateRequestPayload) => Promise<boolean>;
  onSuggestTriage?: (description: string) => Promise<TriageSuggestion>;
  onCancelEdit: () => void;
}

export function RequestForm({
  editingRequest,
  existingRequests = [],
  defaultReporter = '',
  isAuthenticated,
  submitting,
  serverError,
  onCreate,
  onUpdate,
  onSuggestTriage,
  onCancelEdit,
}: RequestFormProps) {
  const [title, setTitle] = useState('');
  const [room, setRoom] = useState('');
  const [reporter, setReporter] = useState('');
  const [category, setCategory] = useState<RequestCategory>('electrical');
  const [priority, setPriority] = useState<RequestPriority>('medium');
  const [status, setStatus] = useState<RequestStatus>('open');
  const [description, setDescription] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [triaging, setTriaging] = useState(false);
  const [triageNotice, setTriageNotice] = useState<{
    kind: 'info' | 'warning';
    text: string;
  } | null>(null);
  const triageSeqRef = useRef(0);

  useEffect(() => {
    triageSeqRef.current += 1;
    setTriaging(false);
    if (editingRequest) {
      setTitle(editingRequest.title);
      setRoom(editingRequest.room);
      setReporter(editingRequest.reporter);
      setCategory(editingRequest.category);
      setPriority(editingRequest.priority);
      setStatus(editingRequest.status);
      setDescription(editingRequest.description);
      setValidationError(null);
      setTriageNotice(null);
    } else {
      setTitle('');
      setRoom('');
      setReporter(defaultReporter);
      setCategory('electrical');
      setPriority('medium');
      setStatus('open');
      setDescription('');
      setValidationError(null);
      setTriageNotice(null);
    }
  }, [editingRequest, defaultReporter]);

  async function handleSuggestTriage() {
    if (!onSuggestTriage) return;
    const cleanDescription = description.trim();
    if (cleanDescription.length < 5) {
      setTriageNotice({
        kind: 'warning',
        text: 'Enter at least 5 characters in Description to suggest category & priority.',
      });
      return;
    }
    if (cleanDescription.length > 1000) {
      setTriageNotice({
        kind: 'warning',
        text: 'Description must be at most 1000 characters for auto-triage.',
      });
      return;
    }

    const requestSeq = triageSeqRef.current + 1;
    triageSeqRef.current = requestSeq;
    setTriaging(true);
    setTriageNotice(null);
    try {
      const suggestion = await onSuggestTriage(cleanDescription);
      if (triageSeqRef.current !== requestSeq) return;
      setCategory(suggestion.category);
      setPriority(suggestion.priority);
      const catLabel =
        CATEGORY_OPTIONS.find((c) => c.value === suggestion.category)?.label ??
        suggestion.category;
      const prioLabel =
        PRIORITY_OPTIONS.find((p) => p.value === suggestion.priority)?.label ??
        suggestion.priority;
      setTriageNotice({
        kind: 'info',
        text: `Suggested ${catLabel} · ${prioLabel} — ${suggestion.reason}`,
      });
    } catch {
      if (triageSeqRef.current !== requestSeq) return;
      setTriageNotice({
        kind: 'warning',
        text: 'Auto-triage unavailable; please choose manually',
      });
    } finally {
      if (triageSeqRef.current === requestSeq) {
        setTriaging(false);
      }
    }
  }

  function validate(): string | null {
    const cleanTitle = title.trim();
    if (!cleanTitle) return 'Title is required';
    if (cleanTitle.length < 3) return 'Title must be at least 3 characters';
    if (cleanTitle.length > 100) return 'Title must be at most 100 characters';

    const cleanRoom = room.trim();
    if (!cleanRoom) return 'Room is required';
    if (cleanRoom.length < 2 || cleanRoom.length > 20) {
      return 'Room must be between 2 and 20 characters';
    }

    const cleanReporter = reporter.trim();
    if (!cleanReporter) return 'Reporter name is required';
    if (cleanReporter.length < 2) {
      return 'Reporter name must be at least 2 characters';
    }

    const cleanDescription = description.trim();
    if (!cleanDescription) return 'Description is required';

    return null;
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = validate();
    if (error) {
      setValidationError(error);
      return;
    }

    triageSeqRef.current += 1;
    setTriaging(false);
    setValidationError(null);

    if (editingRequest) {
      const ok = await onUpdate(editingRequest.id, {
        title: title.trim(),
        room: room.trim(),
        reporter: reporter.trim(),
        category,
        priority,
        status,
        description: description.trim(),
      });
      if (ok) {
        onCancelEdit();
      }
      return;
    }

    const ok = await onCreate({
      title: title.trim(),
      room: room.trim(),
      reporter: reporter.trim(),
      category,
      priority,
      description: description.trim(),
    });

    if (ok) {
      setTitle('');
      setRoom('');
      setReporter(defaultReporter);
      setCategory('electrical');
      setPriority('medium');
      setDescription('');
      setTriageNotice(null);
    }
  }

  const displayedError = validationError ?? serverError;
  const normalizedRoom = room.trim().toLowerCase();
  const duplicateRoomRequests =
    !editingRequest && normalizedRoom.length >= 2
      ? existingRequests.filter(
          (item) =>
            item.status !== 'resolved' &&
            item.room.trim().toLowerCase() === normalizedRoom,
        )
      : [];

  return (
    <section className="panel form-panel" aria-label="Maintenance request form">
      <div className="panel-header">
        <h2>
          {editingRequest
            ? `Edit Request #${editingRequest.id}`
            : 'Submit Maintenance Request'}
        </h2>
        {editingRequest && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onCancelEdit}
          >
            Cancel edit
          </button>
        )}
      </div>

      {!isAuthenticated ? (
        <div className="request-guest-gate">
          <span className="request-guest-icon" aria-hidden="true">
            ↗
          </span>
          <h3>Make your request visible</h3>
          <p>Sign in to report a repair and keep updates tied to your account.</p>
          <div className="request-guest-actions">
            <Link className="btn btn-primary btn-sm" to="/register">
              Create account
            </Link>
            <Link className="btn-link" to="/login">
              Sign in
            </Link>
          </div>
        </div>
      ) : (
      <form className="request-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="req-title">Title *</label>
          <input
            id="req-title"
            type="text"
            placeholder="e.g. Leaking air conditioner"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (validationError) setValidationError(null);
            }}
          />
        </div>

        <div className="form-row-2">
          <div className="field">
            <label htmlFor="req-room">Room *</label>
            <input
              id="req-room"
              type="text"
              placeholder="e.g. A-304"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="req-reporter">Reporter *</label>
            <input
              id="req-reporter"
              type="text"
              placeholder="e.g. Nguyen Lan"
              value={reporter}
              onChange={(e) => setReporter(e.target.value)}
            />
          </div>
        </div>

        {duplicateRoomRequests.length > 0 && (
          <p className="triage-notice triage-warning" role="status">
            Room {room.trim()} already has {duplicateRoomRequests.length} active{' '}
            {duplicateRoomRequests.length === 1 ? 'request' : 'requests'}:{' '}
            {duplicateRoomRequests
              .slice(0, 2)
              .map((item) => `"${item.title}"`)
              .join(', ')}
            {duplicateRoomRequests.length > 2
              ? ` and ${duplicateRoomRequests.length - 2} more`
              : ''}
            . Please check before submitting a duplicate.
          </p>
        )}

        <div className={editingRequest ? 'form-row-3' : 'form-row-2'}>
          <div className="field">
            <label htmlFor="req-category">Category</label>
            <select
              id="req-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as RequestCategory)}
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="req-priority">Priority</label>
            <select
              id="req-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as RequestPriority)}
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {editingRequest && (
            <div className="field">
              <label htmlFor="req-status">Status</label>
              <select
                id="req-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as RequestStatus)}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="field">
          <div className="triage-label-row">
            <label htmlFor="req-description">Description *</label>
            {onSuggestTriage && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={triaging || submitting}
                onClick={() => void handleSuggestTriage()}
              >
                {triaging ? 'Suggesting...' : 'Suggest Category & Priority'}
              </button>
            )}
          </div>
          <textarea
            id="req-description"
            rows={3}
            placeholder="Describe what is broken and when it started..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          {triageNotice && (
            <p
              className={`triage-notice triage-${triageNotice.kind}`}
              role="status"
            >
              {triageNotice.text}
            </p>
          )}
        </div>

        {displayedError && (
          <p className="error-banner" role="alert">
            {displayedError}
          </p>
        )}

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting
              ? 'Saving...'
              : editingRequest
                ? 'Save Changes'
                : 'Submit Request'}
          </button>
        </div>
      </form>
      )}
    </section>
  );
}
