import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiClient } from '../api/client';
import { AuthProvider } from '../auth/AuthContext';
import { AuthPage } from './AuthPage';

describe('AuthPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('renders accessible login form and shows server error messages', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'login').mockRejectedValueOnce(
      new ApiError('Invalid email or password', 401)
    );

    render(
      <AuthProvider>
        <AuthPage />
      </AuthProvider>
    );

    await user.type(screen.getByLabelText('Email address'), 'alice@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password'
    );
  });

  it('switches to Register tab and shows the Full name field', async () => {
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <AuthPage />
      </AuthProvider>
    );

    await user.click(screen.getByRole('tab', { name: 'Register' }));
    expect(screen.getByLabelText('Full name')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Create Account' })
    ).toBeInTheDocument();
  });
});
