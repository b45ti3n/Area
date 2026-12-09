import { createSession } from './session';
import { createStandInAuthService } from './standInService';

export { AuthError, authErrorCode } from './service';
export type {
  AuthErrorCode,
  AuthService,
  SignInProvider,
  Tokens,
} from './service';
export type { Session } from './session';

/** The app's session. Swap the stand-in for the HTTP service once the server is ready. */
export const auth = createSession(createStandInAuthService());
