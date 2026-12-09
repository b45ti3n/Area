import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthError, type AuthService } from '../auth/service';
import { renderApp } from '../test/renderApp';

async function fillLogin(
  email = 'ada@example.com',
  password = 'correct horse battery',
) {
  await userEvent.type(await screen.findByLabelText(/Email/), email);
  await userEvent.type(screen.getByLabelText(/Password/), password);
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('sign in', () => {
  it('shows the server error for wrong credentials', async () => {
    const { auth } = renderApp('/login', {
      service: {
        login: vi.fn<() => Promise<never>>(() =>
          Promise.reject(new AuthError('invalid_credentials')),
        ),
      },
    });
    await fillLogin();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Wrong email or password.',
    );
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('asks to confirm the email first when it is not verified', async () => {
    renderApp('/login', {
      service: {
        login: vi.fn<() => Promise<never>>(() =>
          Promise.reject(new AuthError('email_not_verified')),
        ),
      },
    });
    await fillLogin();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Confirm your email first',
    );
  });

  it('rejects an email without @ before calling the server', async () => {
    const { service } = renderApp('/login');
    await fillLogin('not-an-email');
    expect(
      await screen.findByText('Enter a valid email address.'),
    ).toBeInTheDocument();
    expect(service.login).not.toHaveBeenCalled();
  });

  it('keeps you signed in after a reload, thanks to the refresh cookie', async () => {
    const { router, service } = renderApp('/workflows', { loggedIn: true });
    expect(
      await screen.findByRole('heading', { name: 'My workflows' }),
    ).toBeInTheDocument();
    expect(service.refresh).toHaveBeenCalledOnce();
    expect(router.state.location.pathname).toBe('/workflows');
  });

  it('logs out on the server too', async () => {
    const { service, router } = renderApp('/workflows', { loggedIn: true });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Log out' }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(service.logout).toHaveBeenCalledOnce();
  });
});

describe('sign in with a provider', () => {
  const assign = vi.fn<(url: string) => void>();
  const realLocation = window.location;

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      value: realLocation,
      configurable: true,
    });
  });

  it('shows one button per provider and opens the provider page', async () => {
    Object.defineProperty(window, 'location', {
      value: { ...realLocation, assign },
      configurable: true,
    });
    const { service } = renderApp('/login', {
      service: {
        providers: vi.fn<AuthService['providers']>(async () => [
          { id: 'google', name: 'Google' },
        ]),
      },
    });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Sign in with Google' }),
    );

    expect(service.authorizeProvider).toHaveBeenCalledWith('google');
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith('https://accounts.example/authorize'),
    );
  });

  it('shows no provider buttons when there are none', async () => {
    renderApp('/login');
    await screen.findByRole('heading', { name: 'Sign in' });
    expect(
      screen.queryByRole('button', { name: /Sign in with/ }),
    ).not.toBeInTheDocument();
  });

  it('signs in with the code from the callback and goes to the app', async () => {
    const { router, service, auth } = renderApp('/auth/callback?code=one-time');
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/workflows'),
    );
    expect(service.exchangeCode).toHaveBeenCalledWith('one-time');
    expect(auth.isAuthenticated()).toBe(true);
  });

  it('explains a refused sign-in', async () => {
    const { service } = renderApp('/auth/callback?error=access_denied');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Sign-in was cancelled.',
    );
    expect(service.exchangeCode).not.toHaveBeenCalled();
  });

  it('explains an expired code', async () => {
    renderApp('/auth/callback?code=old', {
      service: {
        exchangeCode: vi.fn<() => Promise<never>>(() =>
          Promise.reject(new AuthError('invalid_code')),
        ),
      },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This sign-in has expired.',
    );
  });
});

describe('register', () => {
  async function fillRegister({
    email = 'ada@example.com',
    password = 'correct horse battery',
    confirm = undefined as string | undefined,
  } = {}) {
    confirm ??= password;
    await userEvent.type(await screen.findByLabelText(/^Email/), email);
    await userEvent.type(screen.getByLabelText(/^Password/), password);
    await userEvent.type(screen.getByLabelText(/^Confirm password/), confirm);
    await userEvent.click(
      screen.getByRole('button', { name: 'Create account' }),
    );
  }

  it('creates the account in the current language and asks to check the inbox', async () => {
    const { service } = renderApp('/register');
    await fillRegister();

    expect(service.register).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'correct horse battery',
      locale: 'en',
    });
    expect(
      await screen.findByRole('heading', { name: 'Check your inbox' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('ada@example.com');
  });

  it('checks the password length and the confirmation before calling the server', async () => {
    const { service } = renderApp('/register');
    await fillRegister({ password: 'short', confirm: 'other' });

    expect(
      await screen.findByText('Use at least 10 characters.'),
    ).toBeInTheDocument();
    expect(screen.getByText("The passwords don't match.")).toBeInTheDocument();
    expect(service.register).not.toHaveBeenCalled();
  });

  it('shows the server field errors under the fields', async () => {
    renderApp('/register', {
      service: {
        register: vi.fn<() => Promise<never>>(() =>
          Promise.reject(
            new AuthError('validation_failed', [
              { path: '/password', code: 'too_short', params: { min: 10 } },
            ]),
          ),
        ),
      },
    });
    await fillRegister();
    expect(
      await screen.findByText('Use at least 10 characters.'),
    ).toBeInTheDocument();
  });

  it('says when the server is not ready', async () => {
    renderApp('/register', {
      service: {
        register: vi.fn<() => Promise<never>>(() =>
          Promise.reject(new AuthError('not_connected')),
        ),
      },
    });
    await fillRegister();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "This isn't available yet",
    );
  });
});

describe('email confirmation', () => {
  it('confirms the email with the token from the link, once', async () => {
    const { service } = renderApp('/verify-email?token=abc');
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Your email is confirmed.',
    );
    expect(service.verifyEmail).toHaveBeenCalledExactlyOnceWith('abc');
  });

  it('explains an expired link', async () => {
    renderApp('/verify-email?token=old', {
      service: {
        verifyEmail: vi.fn<() => Promise<never>>(() =>
          Promise.reject(new AuthError('invalid_token')),
        ),
      },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This link is invalid or has expired.',
    );
  });

  it('explains a link without token', async () => {
    const { service } = renderApp('/verify-email');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This confirmation link is incomplete.',
    );
    expect(service.verifyEmail).not.toHaveBeenCalled();
  });
});
