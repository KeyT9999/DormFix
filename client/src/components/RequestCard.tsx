import { useState } from 'react';
import {
  CATEGORY_OPTIONS,
  STATUS_OPTIONS,
  type MaintenanceRequest,
  type RequestStatus,
} from '../types/request';
import { CommentsSection } from './CommentsSection';

interface RequestCardProps {
  request: MaintenanceRequest;
  isEditing: boolean;
  canModify: boolean;
  isStaff: boolean;
  onEdit: (request: MaintenanceRequest) => void;
  onStatusChange: (id: number, status: RequestStatus) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onNotesChanged: () => Promise<void>;
}

function getCategoryLabel(category: MaintenanceRequest['category']): string {
  return (
    CATEGORY_OPTIONS.find((opt) => opt.value === category)?.label ?? category
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function RequestCard({
  request,
  isEditing,
  canModify,
  isStaff,
  onEdit,
  onStatusChange,
  onDelete,
  onNotesChanged,
}: RequestCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleStatusSelect(nextStatus: RequestStatus) {
    setBusy(true);
    try {
      await onStatusChange(request.id, nextStatus);
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmDelete() {
    setBusy(true);
    try {
      await onDelete(request.id);
    } finally {
      setBusy(false);
      setConfirmingDelete(false);
    }
  }

  return (
    <article className={`request-card ${isEditing ? 'is-editing' : ''}`}>
      <div className="card-top">
        <div className="card-badges">
          <span className="badge badge-room">Room {request.room}</span>
          <span className="badge badge-category">
            {getCategoryLabel(request.category)}
          </span>
          <span className={`badge badge-priority priority-${request.priority}`}>
            {request.priority}
          </span>
        </div>
        <span className={`status-pill status-${request.status}`}>
          {STATUS_OPTIONS.find((s) => s.value === request.status)?.label ??
            request.status}
        </span>
      </div>

      <h3 className="card-title">{request.title}</h3>
      <p className="card-description">{request.description}</p>

      <div className="card-meta">
        <span>Reported by <strong>{request.reporter}</strong></span>
        <time dateTime={request.createdAt}>{formatDate(request.createdAt)}</time>
      </div>

      <div className="card-footer">
        {canModify ? (
          <>
            <label className="status-control">
              <span className="sr-only">Update status for {request.title}</span>
              <select
                value={request.status}
                disabled={busy}
                onChange={(e) =>
                  handleStatusSelect(e.target.value as RequestStatus)
                }
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Status: {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="card-buttons">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busy}
                onClick={() => onEdit(request)}
              >
                Edit
              </button>

              {confirmingDelete ? (
                <>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={busy}
                    onClick={handleConfirmDelete}
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={busy}
                    onClick={() => setConfirmingDelete(false)}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  disabled={busy}
                  onClick={() => setConfirmingDelete(true)}
                >
                  Delete
                </button>
              )}
            </div>
          </>
        ) : (
          <span className="readonly-note">
            Read-only — only the owner or Dorm Staff can edit or delete
          </span>
        )}
      </div>

      <CommentsSection
        requestId={request.id}
        currentStatus={request.status}
        isStaff={isStaff}
        onStatusUpdated={onNotesChanged}
      />
    </article>
  );
}
