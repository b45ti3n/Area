import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../test/renderApp';

describe('protected routes', () => {
  it('sends a logged-out visitor to /login, then back to the page they wanted', async () => {
    const { router } = renderApp('/services');

    expect(
      await screen.findByRole('heading', { name: 'Log in' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toEqual({ redirect: '/services' });

    await userEvent.type(screen.getByLabelText(/Username/), 'eva');
    await userEvent.type(screen.getByLabelText(/Password/), 'secret');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(
      await screen.findByRole('heading', { name: 'Services' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/services');
  });

  it('does not log in with empty fields', async () => {
    const { auth } = renderApp('/login');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Log in' }),
    );
    expect(auth.isAuthenticated()).toBe(false);
    expect(screen.getAllByText('This field is required.')).toHaveLength(2);
  });

  it('redirects / to /workflows when logged in', async () => {
    const { router } = renderApp('/', { loggedIn: true });
    expect(
      await screen.findByRole('heading', { name: 'My workflows' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/workflows');
  });

  it('shows a not-found page for unknown URLs', async () => {
    renderApp('/nope', { loggedIn: true });
    expect(
      await screen.findByText("This page doesn't exist."),
    ).toBeInTheDocument();
  });
});

describe('app shell', () => {
  it('has a header with the main navigation', async () => {
    renderApp('/workflows', { loggedIn: true });
    const nav = await screen.findByRole('navigation', {
      name: 'Main navigation',
    });
    expect(nav).toHaveTextContent('Workflows');
    expect(nav).toHaveTextContent('Services');
  });

  it('navigates between pages', async () => {
    const { router } = renderApp('/workflows', { loggedIn: true });
    await userEvent.click(
      await screen.findByRole('link', { name: 'Services' }),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/services'),
    );
  });

  it('logs out and returns to /login', async () => {
    const { auth, router } = renderApp('/workflows', { loggedIn: true });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Log out' }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(auth.isAuthenticated()).toBe(false);
  });
});

describe('language switcher', () => {
  it('switches the UI to French and updates <html lang>', async () => {
    renderApp('/workflows', { loggedIn: true });
    await userEvent.click(
      await screen.findByRole('button', { name: /Language/ }),
    );
    await userEvent.click(
      await screen.findByRole('option', { name: 'Français' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Mes workflows' }),
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('fr');
    expect(localStorage.getItem('hooked.language')).toBe('fr');
  });
});
