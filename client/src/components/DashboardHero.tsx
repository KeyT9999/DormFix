import type { RequestSummary } from '../types/request';

interface DashboardHeroProps {
  summary: RequestSummary;
}

export function DashboardHero({ summary }: DashboardHeroProps) {
  return (
    <header className="page-header">
      <div className="hero-brand">
        <span className="hero-eyebrow">FPT Dormitory Support</span>
        <h1>DormFix</h1>
        <p className="subtitle">
          Report room maintenance issues in under 30 seconds and track repairs
          live.
        </p>
      </div>

      <dl className="stats-grid" aria-label="Request status summary">
        <div className="stat-card stat-open">
          <dt>Open</dt>
          <dd>{summary.open}</dd>
        </div>
        <div className="stat-card stat-progress">
          <dt>In Progress</dt>
          <dd>{summary.inProgress}</dd>
        </div>
        <div className="stat-card stat-resolved">
          <dt>Resolved</dt>
          <dd>{summary.resolved}</dd>
        </div>
        <div className="stat-card stat-urgent">
          <dt>Urgent</dt>
          <dd>{summary.urgent}</dd>
        </div>
      </dl>
    </header>
  );
}
