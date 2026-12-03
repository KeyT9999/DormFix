import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RequestForm } from '../components/RequestForm';

describe('RequestForm', () => {
  it('shows a sign-in prompt and hides the form when unauthenticated', () => {
    render(
      <RequestForm
        editingRequest={null}
        isAuthenticated={false}
        submitting={false}
        serverError={null}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
        onCancelEdit={vi.fn()}
      />,
    );

    expect(
      screen.getByText(/sign in or register above/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /submit request/i })).toBeNull();
  });

  it('shows "Title is required" and does not call onCreate when submitted empty', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn().mockResolvedValue(true);

    render(
      <RequestForm
        editingRequest={null}
        defaultReporter="Lan"
        isAuthenticated={true}
        submitting={false}
        serverError={null}
        onCreate={onCreate}
        onUpdate={vi.fn()}
        onCancelEdit={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /submit request/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
    expect(onCreate).not.toHaveBeenCalled();
  });

  it('submits trimmed valid values when all required fields are filled', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn().mockResolvedValue(true);

    render(
      <RequestForm
        editingRequest={null}
        defaultReporter="Lan Nguyen"
        isAuthenticated={true}
        submitting={false}
        serverError={null}
        onCreate={onCreate}
        onUpdate={vi.fn()}
        onCancelEdit={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText(/title/i), '  Broken desk lamp  ');
    await user.type(screen.getByLabelText(/room/i), '  A-304  ');
    await user.type(
      screen.getByLabelText(/description/i),
      '  Lamp flickers continuously  ',
    );
    await user.click(screen.getByRole('button', { name: /submit request/i }));

    expect(onCreate).toHaveBeenCalledWith({
      title: 'Broken desk lamp',
      room: 'A-304',
      reporter: 'Lan Nguyen',
      category: 'electrical',
      priority: 'medium',
      description: 'Lamp flickers continuously',
    });
  });

  it('US-05 AC1: fills category and priority when Suggest Category & Priority succeeds', async () => {
    const user = userEvent.setup();
    const onSuggestTriage = vi.fn().mockResolvedValue({
      category: 'plumbing',
      priority: 'urgent',
      reason: 'Detected urgent water leak hazard.',
      source: 'llm',
    });

    render(
      <RequestForm
        editingRequest={null}
        defaultReporter="Lan"
        isAuthenticated={true}
        submitting={false}
        serverError={null}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
        onSuggestTriage={onSuggestTriage}
        onCancelEdit={vi.fn()}
      />,
    );

    await user.type(
      screen.getByLabelText(/description/i),
      'Water is leaking rapidly from the ceiling above my desk',
    );
    await user.click(
      screen.getByRole('button', { name: /suggest category & priority/i }),
    );

    expect(onSuggestTriage).toHaveBeenCalledWith(
      'Water is leaking rapidly from the ceiling above my desk',
    );
    expect(screen.getByLabelText(/^category$/i)).toHaveValue('plumbing');
    expect(screen.getByLabelText(/^priority$/i)).toHaveValue('urgent');
    expect(screen.getByRole('status')).toHaveTextContent(
      /plumbing & ac · urgent/i,
    );
  });

  it('US-05 AC2: shows non-blocking message when auto-triage fails and still allows manual submission', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn().mockResolvedValue(true);
    const onSuggestTriage = vi
      .fn()
      .mockRejectedValue(
        new Error('Auto-triage unavailable; please choose manually'),
      );

    render(
      <RequestForm
        editingRequest={null}
        defaultReporter="Lan"
        isAuthenticated={true}
        submitting={false}
        serverError={null}
        onCreate={onCreate}
        onUpdate={vi.fn()}
        onSuggestTriage={onSuggestTriage}
        onCancelEdit={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText(/title/i), 'Ceiling water leak');
    await user.type(screen.getByLabelText(/room/i), 'A-304');
    await user.type(
      screen.getByLabelText(/description/i),
      'Water is leaking rapidly from the ceiling above my desk',
    );
    await user.click(
      screen.getByRole('button', { name: /suggest category & priority/i }),
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      'Auto-triage unavailable; please choose manually',
    );

    // User can still choose manually and submit normally
    await user.selectOptions(screen.getByLabelText(/^category$/i), 'plumbing');
    await user.selectOptions(screen.getByLabelText(/^priority$/i), 'urgent');
    await user.click(screen.getByRole('button', { name: /submit request/i }));

    expect(onCreate).toHaveBeenCalledWith({
      title: 'Ceiling water leak',
      room: 'A-304',
      reporter: 'Lan',
      category: 'plumbing',
      priority: 'urgent',
      description: 'Water is leaking rapidly from the ceiling above my desk',
    });
  });

  it('US-06: shows non-blocking duplicate room warning (with overflow indicator) and still allows submission', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn().mockResolvedValue(true);

    render(
      <RequestForm
        editingRequest={null}
        existingRequests={[
          {
            id: 1,
            title: 'Leaking air conditioner',
            description: 'Dripping',
            room: 'A-304',
            category: 'plumbing',
            priority: 'high',
            status: 'open',
            reporter: 'Minh',
            ownerId: 2,
            createdAt: '2026-12-03T01:00:00.000Z',
            updatedAt: '2026-12-03T01:00:00.000Z',
          },
          {
            id: 2,
            title: 'Flickering lamp',
            description: 'Dim',
            room: 'A-304',
            category: 'electrical',
            priority: 'medium',
            status: 'in_progress',
            reporter: 'Lan',
            ownerId: 1,
            createdAt: '2026-12-03T01:05:00.000Z',
            updatedAt: '2026-12-03T01:05:00.000Z',
          },
          {
            id: 3,
            title: 'Broken chair leg',
            description: 'Wobbly',
            room: 'A-304',
            category: 'furniture',
            priority: 'low',
            status: 'open',
            reporter: 'Hoa',
            ownerId: 3,
            createdAt: '2026-12-03T01:10:00.000Z',
            updatedAt: '2026-12-03T01:10:00.000Z',
          },
          {
            id: 4,
            title: 'Already fixed sink',
            description: 'Done',
            room: 'A-304',
            category: 'plumbing',
            priority: 'low',
            status: 'resolved',
            reporter: 'Nam',
            ownerId: 4,
            createdAt: '2026-12-03T01:15:00.000Z',
            updatedAt: '2026-12-03T01:15:00.000Z',
          },
        ]}
        defaultReporter="Lan"
        isAuthenticated={true}
        submitting={false}
        serverError={null}
        onCreate={onCreate}
        onUpdate={vi.fn()}
        onCancelEdit={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText(/title/i), 'Wall outlet loose');
    await user.type(screen.getByLabelText(/room/i), 'a-304');
    await user.type(screen.getByLabelText(/description/i), 'Socket wobbles');

    expect(screen.getByRole('status')).toHaveTextContent(
      /Room a-304 already has 3 active requests: "Leaking air conditioner", "Flickering lamp" and 1 more/i,
    );

    await user.click(screen.getByRole('button', { name: /submit request/i }));
    expect(onCreate).toHaveBeenCalledTimes(1);
  });
});
