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
  fetchRequestSummary,
  suggestTriage,
  updateRequest,
} from '../api/requests-api';
import { AuthPanel } from '../components/AuthPanel';
import { DashboardHero } from '../components/DashboardHero';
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
  RequestSummary,
  UpdateRequestPayload,
} from '../types/request';

const EMPTY_SUMMARY: RequestSummary = {
  open: 0,
  inProgress: 0,
  resolved: 0,
  urgent: 0,
  total: 0,
};

export function RequestsPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [requests, setRequests] = useState<MaintenanceRequest[]>([]);
  const [allRequests, setAllRequests] = useState<MaintenanceRequest[]>([]);
  const [summary, setSummary] = useState<RequestSummary>(EMPTY_SUMMARY);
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

  const loadGlobalMetadata = useCallback(async () => {
    try {
      const [summaryData, unfiltered] = await Promise.all([
        fetchRequestSummary(),
        fetchRequests(),
      ]);
      setSummary(summaryData);
      setAllRequests(unfiltered);
    } catch {
      // Keep previous global metadata if transient refresh fails
    }
  }, []);

  useEffect(() => {
    void loadGlobalMetadata();
  }, [loadGlobalMetadata]);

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

  const refreshBoard = useCallback(async () => {
    await Promise.all([loadRequests(), loadGlobalMetadata()]);
  }, [loadRequests, loadGlobalMetadata]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  async function handleCreate(payload: CreateRequestPayload): Promise<boolean> {
    setSubmitting(true);
    setFormError(null);
    try {
      await createRequest(payload);
      await refreshBoard();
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
      await refreshBoard();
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
      await refreshBoard();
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
      await loadGlobalMetadata();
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

  return (
    <div className="page-shell">
      <a className="skip-link" href="#main-content">
        Skip to maintenance board
      </a>

      <DashboardHero summary={summary} />

      <AuthPanel
        currentUser={currentUser}
        onAuthenticated={handleAuthenticated}
        onSignOut={handleSignOut}
      />

      <main id="main-content" className="layout-grid">
        <RequestForm
          editingRequest={editingRequest}
          existingRequests={allRequests}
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
                  onNotesChanged={refreshBoard}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
