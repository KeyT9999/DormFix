import type { MaintenanceRequest } from '../types/request';

interface DashboardHeroProps {
  requests: MaintenanceRequest[];
}

export function DashboardHero({ requests }: DashboardHeroProps) {
  const openCount = requests.filter((r) => r.status === 'open').length;
  const inProgressCount = requests.filter(
    (r) => r.status === 'in_progress',
  ).length;
  const resolvedCount = requests.filter((r) => r.status === 'resolved').length;
  const urgentCount = requests.filter(
    (r) => r.priority === 'urgent' && r.status !== 'resolved',
  ).length;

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
          <dd>{openCount}</dd>
        </div>
        <div className="stat-card stat-progress">
          <dt>In Progress</dt>
          <dd>{inProgressCount}</dd>
        </div>
        <div className="stat-card stat-resolved">
          <dt>Resolved</dt>
          <dd>{resolvedCount}</dd>
        </div>
        <div className="stat-card stat-urgent">
          <dt>Urgent</dt>
          <dd>{urgentCount}</dd>
        </div>
      </dl>
    </header>
  );
}
