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
});
