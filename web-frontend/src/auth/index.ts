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

export const auth = createSession(createStandInAuthService());
