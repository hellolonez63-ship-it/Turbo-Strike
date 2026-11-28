import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithRedirect,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { RedirectAuthSession } from './redirectAuth';
export { googleAuthErrorMessage } from './redirectAuth';

export const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
for (const scope of SCOPES) provider.addScope(scope);
provider.setCustomParameters({ prompt: 'select_account' });

// Only a boolean marker is stored by our code. OAuth tokens stay in memory.
const REDIRECT_ATTEMPT_KEY = 'ts3d_google_redirect_pending';
const session = new RedirectAuthSession<User>({
  restore: async () => {
    const result = await getRedirectResult(auth);
    if (!result) return null;
    const credential = GoogleAuthProvider.credentialFromResult(result);
    return { user: result.user, accessToken: credential?.accessToken ?? '' };
  },
  start: () => signInWithRedirect(auth, provider),
  watch: (callback) => onAuthStateChanged(auth, callback),
  signOut: () => auth.signOut(),
  isEmbedded: () => {
    try { return window.self !== window.top; } catch { return true; }
  },
  readAttempt: () => {
    try { return sessionStorage.getItem(REDIRECT_ATTEMPT_KEY) === 'true'; } catch { return false; }
  },
  writeAttempt: (pending) => {
    try {
      if (pending) sessionStorage.setItem(REDIRECT_ATTEMPT_KEY, 'true');
      else sessionStorage.removeItem(REDIRECT_ATTEMPT_KEY);
    } catch { /* Firebase will report if required auth storage is unavailable. */ }
  },
});

export function initGoogleAuth(
  onAuthSuccess: (user: User, token: string) => void = () => {},
  onAuthFailure: () => void = () => {},
  onAuthError: (error: unknown) => void = () => {},
): () => void {
  return session.subscribe(onAuthSuccess, onAuthFailure, onAuthError);
}

/** Full-page navigation, deliberately not a popup. */
export async function googleSignIn(): Promise<void> { await session.signIn(); }
export async function getAccessToken(): Promise<string | null> { return session.getAccessToken(); }
export async function googleSignOut(): Promise<void> { await session.signOut(); }
