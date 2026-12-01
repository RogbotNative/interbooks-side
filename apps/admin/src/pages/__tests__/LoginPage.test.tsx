import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { agent, subscriber, superAdmin } from '../../test/fakeAuthAdapter';
import { renderAdmin, signInWith } from '../../test/renderAdmin';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('LoginPage', () => {
  it('shows the app name and titles the browser tab', async () => {
    renderAdmin({ path: '/login' });

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByText('InterBooks Café')).toBeInTheDocument();
    // useDocumentTitle sets the title in an effect, which can run after the heading appears.
    await waitFor(() => expect(document.title).toBe('Sign in · InterBooks Café Admin'));
  });

  it('asks for both fields and sends nothing when they are empty', async () => {
    const { adapter } = renderAdmin({ path: '/login' });

    fireEvent.click(await screen.findByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true');
    expect(adapter.signIn).not.toHaveBeenCalled();
  });

  it('rejects an email address without an @ before sending', async () => {
    const { adapter } = renderAdmin({ path: '/login' });

    await signInWith('asha.interbooks.test');

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
    expect(adapter.signIn).not.toHaveBeenCalled();
  });

  it('says so when the email or password is wrong, and stays on the login page', async () => {
    const { pathname } = renderAdmin({ path: '/login' });

    await signInWith('nobody@interbooks.test');

    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password.');
    expect(pathname()).toBe('/login');
  });

  it.each([
    ['an agent', agent],
    ['a subscriber', subscriber],
  ])('refuses %s', async (_who, account) => {
    const { pathname } = renderAdmin({ path: '/login' });

    await signInWith(account.email);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "This account can't use the admin app.",
    );
    expect(pathname()).toBe('/login');
    expect(screen.queryByRole('navigation', { name: 'Admin sections' })).not.toBeInTheDocument();
  });

  it('signs a Super Admin in and opens the start page', async () => {
    const { adapter, pathname } = renderAdmin({ path: '/login' });

    await signInWith(` ${superAdmin.email} `, 'correct horse');

    expect(await screen.findByText('Dashboard page')).toBeInTheDocument();
    expect(pathname()).toBe('/dashboard');
    expect(adapter.signIn).toHaveBeenCalledWith({
      email: superAdmin.email,
      password: 'correct horse',
    });
  });

  it('lists the demo accounts in dev', async () => {
    vi.stubEnv('DEV', true);
    renderAdmin({ path: '/login' });

    expect(await screen.findByRole('heading', { name: 'Demo mode' })).toBeInTheDocument();
    expect(screen.getByText('admin@interbooks.test (Super Admin)')).toBeInTheDocument();
    expect(screen.getByText('staff@interbooks.test (Staff)')).toBeInTheDocument();
  });

  it('never lists the demo accounts outside dev', async () => {
    vi.stubEnv('DEV', false);
    renderAdmin({ path: '/login' });

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Demo mode' })).not.toBeInTheDocument();
    expect(screen.queryByText(/bookz\.test/)).not.toBeInTheDocument();
  });
});
