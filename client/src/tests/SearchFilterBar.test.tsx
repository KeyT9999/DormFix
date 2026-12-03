import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SearchFilterBar } from '../components/SearchFilterBar';

describe('SearchFilterBar', () => {
  it('calls filter callbacks when status tab or category changes', async () => {
    const user = userEvent.setup();
    const onStatusChange = vi.fn();
    const onCategoryChange = vi.fn();

    render(
      <SearchFilterBar
        statusFilter="all"
        categoryFilter="all"
        searchQuery=""
        onStatusChange={onStatusChange}
        onCategoryChange={onCategoryChange}
        onSearchChange={vi.fn()}
        onReset={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: /reset/i })).toBeNull();

    await user.click(screen.getByRole('tab', { name: 'Open' }));
    expect(onStatusChange).toHaveBeenCalledWith('open');

    await user.selectOptions(
      screen.getByLabelText(/filter by category/i),
      'plumbing',
    );
    expect(onCategoryChange).toHaveBeenCalledWith('plumbing');
  });

  it('shows Reset button when a search query is active and invokes onReset', async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();

    render(
      <SearchFilterBar
        statusFilter="all"
        categoryFilter="all"
        searchQuery="A-304"
        onStatusChange={vi.fn()}
        onCategoryChange={vi.fn()}
        onSearchChange={vi.fn()}
        onReset={onReset}
      />,
    );

    const resetBtn = screen.getByRole('button', { name: /reset/i });
    await user.click(resetBtn);
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
