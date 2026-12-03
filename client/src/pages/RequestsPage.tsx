import { useCallback, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  getStoredToken,
  setStoredToken,
} from '../api/auth-api';
import {
  createRequest,
  deleteRequest,
  fetchRequests,
  suggestTriage,
  updateRequest,
} from '../api/requests-api';
import { AuthPanel } from '../components/AuthPanel';
import { RequestCard } from '../components/RequestCard';
import { RequestForm } from '../components/RequestForm';
import type { AuthResponse, AuthUser } from '../types/auth';
import {
  SearchFilterBar,
  type CategoryFilter,
  type StatusFilter,
} from '../components/SearchFilterBar';
import type {
  CreateRequestPayload,
  MaintenanceRequest,
  RequestStatus,
  UpdateRequestPayload,
} from '../types/request';

export function RequestsPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [requests, setRequests] = useState<MaintenanceRequest[]>([]);
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [editingRequest, setEditingRequest] =
    useState<MaintenanceRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;

    void fetchCurrentUser(token)
      .then((user) => setCurrentUser(user))
      .catch(() => {
        setStoredToken(null);
        setCurrentUser(null);
      });
  }, []);

  function handleAuthenticated(result: AuthResponse) {
    setStoredToken(result.token);
    setCurrentUser(result.user);
    setFormError(null);
    setListError(null);
  }

  function handleSignOut() {
    setStoredToken(null);
    setCurrentUser(null);
    setEditingRequest(null);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      const data = await fetchRequests({
        status: filter === 'all' ? undefined : filter,
        category: categoryFilter === 'all' ? undefined : categoryFilter,
        q: debouncedQuery || undefined,
      });
      setRequests(data);
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Failed to load requests',
      );
    } finally {
      setLoading(false);
    }
  }, [filter, categoryFilter, debouncedQuery]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  async function handleCreate(payload: CreateRequestPayload): Promise<boolean> {
    setSubmitting(true);
    setFormError(null);
    try {
      await createRequest(payload);
      await loadRequests();
      return true;
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to create request',
      );
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(
    id: number,
    payload: UpdateRequestPayload,
  ): Promise<boolean> {
    setSubmitting(true);
    setFormError(null);
    try {
      await updateRequest(id, payload);
      await loadRequests();
      return true;
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to update request',
      );
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickStatus(id: number, status: RequestStatus) {
    setListError(null);
    try {
      const updated = await updateRequest(id, { status });
      await loadRequests();
      if (editingRequest?.id === id) {
        setEditingRequest(updated);
      }
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Failed to update status',
      );
    }
  }

  async function handleDelete(id: number) {
    setListError(null);
    try {
      await deleteRequest(id);
      setRequests((prev) => prev.filter((item) => item.id !== id));
      if (editingRequest?.id === id) {
        setEditingRequest(null);
      }
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Failed to delete request',
      );
    }
  }

  const visibleRequests = requests;
  const hasActiveFilters =
    filter !== 'all' ||
    categoryFilter !== 'all' ||
    debouncedQuery.trim().length > 0;

  const openCount = requests.filter((r) => r.status === 'open').length;
  const inProgressCount = requests.filter(
    (r) => r.status === 'in_progress',
  ).length;
  const resolvedCount = requests.filter((r) => r.status === 'resolved').length;

  return (
    <div className="page-shell">
      <header className="page-header">
        <div>
          <h1>DormFix</h1>
          <p className="subtitle">
            Dormitory maintenance request tracker — submit and track room
            repairs.
          </p>
        </div>

        <div className="stats-bar" aria-label="Request summary">
          <span className="stat-chip">
            Open: <strong>{openCount}</strong>
          </span>
          <span className="stat-chip">
            In Progress: <strong>{inProgressCount}</strong>
          </span>
          <span className="stat-chip">
            Resolved: <strong>{resolvedCount}</strong>
          </span>
        </div>
      </header>

      <AuthPanel
        currentUser={currentUser}
        onAuthenticated={handleAuthenticated}
        onSignOut={handleSignOut}
      />

      <main className="layout-grid">
        <RequestForm
          editingRequest={editingRequest}
          defaultReporter={currentUser?.name ?? ''}
          isAuthenticated={Boolean(currentUser)}
          submitting={submitting}
          serverError={formError}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
          onSuggestTriage={suggestTriage}
          onCancelEdit={() => {
            setEditingRequest(null);
            setFormError(null);
          }}
        />

        <section className="panel list-panel" aria-label="Requests list">
          <div className="panel-header list-header">
            <h2>Maintenance Requests ({visibleRequests.length})</h2>
          </div>

          <SearchFilterBar
            statusFilter={filter}
            categoryFilter={categoryFilter}
            searchQuery={searchQuery}
            onStatusChange={setFilter}
            onCategoryChange={setCategoryFilter}
            onSearchChange={setSearchQuery}
            onReset={() => {
              setFilter('all');
              setCategoryFilter('all');
              setSearchQuery('');
              setDebouncedQuery('');
            }}
          />

          {listError && (
            <p className="error-banner" role="alert">
              {listError}
            </p>
          )}

          {loading && visibleRequests.length === 0 ? (
            <p className="empty-state">Loading maintenance requests...</p>
          ) : visibleRequests.length === 0 ? (
            <p className="empty-state">
              {hasActiveFilters
                ? 'No requests match your current search or filter.'
                : 'No maintenance requests yet. Submit one using the form.'}
            </p>
          ) : (
            <div className="cards-stack">
              {visibleRequests.map((item) => (
                <RequestCard
                  key={item.id}
                  request={item}
                  isEditing={editingRequest?.id === item.id}
                  canModify={Boolean(
                    currentUser &&
                      (currentUser.role === 'staff' ||
                        item.ownerId === currentUser.id),
                  )}
                  isStaff={currentUser?.role === 'staff'}
                  onEdit={(req) => {
                    setEditingRequest(req);
                    setFormError(null);
                  }}
                  onStatusChange={handleQuickStatus}
                  onDelete={handleDelete}
                  onNotesChanged={loadRequests}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
