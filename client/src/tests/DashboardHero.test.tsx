import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DashboardHero } from '../components/DashboardHero';

describe('DashboardHero', () => {
  it('renders DormFix heading and displays global KPI summary counts', () => {
    render(
      <DashboardHero
        summary={{ open: 3, inProgress: 2, resolved: 5, urgent: 1, total: 10 }}
      />,
    );

    expect(
      screen.getByRole('heading', { name: /^DormFix$/ }),
    ).toBeVisible();
    const summary = screen.getByLabelText('Request status summary');
    expect(summary).toHaveTextContent('Open3');
    expect(summary).toHaveTextContent('In Progress2');
    expect(summary).toHaveTextContent('Resolved5');
    expect(summary).toHaveTextContent('Urgent1');
  });
});
