import {
  CATEGORY_OPTIONS,
  STATUS_OPTIONS,
  type RequestCategory,
  type RequestStatus,
} from '../types/request';

export type StatusFilter = 'all' | RequestStatus;
export type CategoryFilter = 'all' | RequestCategory;

interface SearchFilterBarProps {
  statusFilter: StatusFilter;
  categoryFilter: CategoryFilter;
  searchQuery: string;
  onStatusChange: (status: StatusFilter) => void;
  onCategoryChange: (category: CategoryFilter) => void;
  onSearchChange: (query: string) => void;
  onReset: () => void;
}

export function SearchFilterBar({
  statusFilter,
  categoryFilter,
  searchQuery,
  onStatusChange,
  onCategoryChange,
  onSearchChange,
  onReset,
}: SearchFilterBarProps) {
  const hasActiveFilters =
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    searchQuery.trim().length > 0;

  return (
    <div className="search-filter-bar" aria-label="Search and filter requests">
      <div className="search-controls">
        <div className="search-input-wrap">
          <label htmlFor="request-search" className="sr-only">
            Search by room, title, or description
          </label>
          <input
            id="request-search"
            type="search"
            className="search-input"
            placeholder="Search by room (e.g. A-304), title, or description..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <label className="category-filter">
          <span className="sr-only">Filter by category</span>
          <select
            value={categoryFilter}
            onChange={(e) =>
              onCategoryChange(e.target.value as CategoryFilter)
            }
          >
            <option value="all">All categories</option>
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onReset}
          >
            Reset
          </button>
        )}
      </div>

      <div className="filter-tabs" role="tablist" aria-label="Filter by status">
        <button
          type="button"
          role="tab"
          aria-selected={statusFilter === 'all'}
          className={`filter-tab ${statusFilter === 'all' ? 'active' : ''}`}
          onClick={() => onStatusChange('all')}
        >
          All
        </button>
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={statusFilter === opt.value}
            className={`filter-tab ${statusFilter === opt.value ? 'active' : ''}`}
            onClick={() => onStatusChange(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
