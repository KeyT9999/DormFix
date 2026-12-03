import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DashboardHero } from '../components/DashboardHero';
import type { MaintenanceRequest } from '../types/request';

const sampleRequests: MaintenanceRequest[] = [
  {
    id: 1,
    title: 'Ceiling water leak',
    description: 'Leaking rapidly',
    room: 'A-304',
    category: 'plumbing',
    priority: 'urgent',
    status: 'open',
    reporter: 'Lan',
    ownerId: 1,
    createdAt: '2026-12-03T01:00:00.000Z',
    updatedAt: '2026-12-03T01:00:00.000Z',
  },
  {
    id: 2,
    title: 'Fixed lamp',
    description: 'Done',
    room: 'B-205',
    category: 'electrical',
    priority: 'urgent',
    status: 'resolved',
    reporter: 'Minh',
    ownerId: 2,
    createdAt: '2026-12-03T01:00:00.000Z',
    updatedAt: '2026-12-03T01:00:00.000Z',
  },
];

describe('DashboardHero', () => {
  it('renders DormFix heading and counts urgent non-resolved tickets accurately', () => {
    render(<DashboardHero requests={sampleRequests} />);

    expect(
      screen.getByRole('heading', { name: /^DormFix$/ }),
    ).toBeVisible();
    const summary = screen.getByLabelText('Request status summary');
    expect(summary).toHaveTextContent('Open1');
    expect(summary).toHaveTextContent('In Progress0');
    expect(summary).toHaveTextContent('Resolved1');
    expect(summary).toHaveTextContent('Urgent1');
  });
});
