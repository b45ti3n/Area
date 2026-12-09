import { config } from '../config';
import { createHttpAuthService } from './httpService';
import { createSession } from './session';

export { AuthError, authErrorCode } from './service';
export type {
  AuthErrorCode,
  AuthService,
  SignInProvider,
  Tokens,
} from './service';
export type { Session } from './session';

export const auth = createSession(createHttpAuthService(config.apiBaseUrl));
