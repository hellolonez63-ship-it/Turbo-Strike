/** Redirect orchestration separated from Firebase so lifecycle/race handling is testable. */
export interface RedirectIdentity<U> { user: U; accessToken: string }

export interface RedirectAuthAdapter<U> {
  restore(): Promise<RedirectIdentity<U> | null>;
  start(): Promise<void>;
  watch(callback: (user: U | null) => void): () => void;
  signOut(): Promise<void>;
  isEmbedded(): boolean;
  readAttempt(): boolean;
  writeAttempt(pending: boolean): void;
}

export class RedirectAuthSession<U> {
  private token: string | null = null;
  private restoration: Promise<void> | null = null;
  private starting = false;
  private generation = 0;

  constructor(private readonly adapter: RedirectAuthAdapter<U>) {}

  private restoreOnce(): Promise<void> {
    if (!this.restoration) {
      const generation = this.generation;
      this.restoration = (async () => {
        const attempted = this.adapter.readAttempt();
        try {
          const result = await this.adapter.restore();
          if (generation !== this.generation) return;
          if (result) {
            if (!result.accessToken) throw new Error('Google did not return Drive access. Please sign in again and approve Drive read access.');
            this.token = result.accessToken;
          } else if (attempted) {
            throw new Error('Google sign-in returned without a usable result. The browser may have blocked cross-site sign-in storage, or sign-in was cancelled. Try a standalone browser tab; the app may need an auth-domain configuration fix.');
          }
        } finally {
          this.adapter.writeAttempt(false);
        }
      })();
    }
    return this.restoration;
  }

  subscribe(
    success: (user: U, accessToken: string) => void,
    failure: () => void,
    error: (error: unknown) => void,
  ): () => void {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    // Consume the redirect result before observing Firebase user state. A persisted
    // Firebase user alone does not imply that we have a Drive OAuth access token.
    void this.restoreOnce().then(() => {
      if (!active) return;
      unsubscribe = this.adapter.watch((user) => {
        if (!active) return;
        if (user && this.token) success(user, this.token);
        else if (!this.starting) {
          this.token = null;
          failure();
        }
      });
    }).catch((reason) => {
      if (!active) return;
      failure();
      error(reason);
    });
    return () => { active = false; unsubscribe?.(); };
  }

  async signIn(): Promise<void> {
    if (this.starting) return;
    if (this.adapter.isEmbedded()) {
      throw new Error('Open the game in a new tab using the link below, then sign in there. Google cannot complete same-tab sign-in inside this embedded preview.');
    }
    this.starting = true;
    this.adapter.writeAttempt(true);
    try {
      await this.adapter.start();
    } catch (error) {
      this.adapter.writeAttempt(false);
      throw error;
    } finally {
      this.starting = false;
    }
  }

  getAccessToken(): string | null { return this.token; }

  async signOut(): Promise<void> {
    this.generation++;
    this.token = null;
    this.adapter.writeAttempt(false);
    await this.adapter.signOut();
  }
}

export function googleAuthErrorMessage(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  switch (code) {
    case 'auth/unauthorized-domain':
      return 'Google sign-in is not authorized for this game hostname. The app owner must add it to Firebase Authentication authorized domains; no new Drive API key is needed.';
    case 'auth/operation-not-allowed':
      return 'Google sign-in is disabled in the existing Firebase project. The app owner must enable the Google sign-in provider.';
    case 'auth/redirect-cancelled-by-user':
    case 'auth/redirect-canceled-by-user':
      return 'Google sign-in was cancelled. You can try again.';
    case 'auth/web-storage-unsupported':
      return 'This browser blocks storage required for Google sign-in. Try a standalone browser tab with site storage enabled.';
    case 'auth/network-request-failed':
      return 'The browser could not reach Google sign-in. Check your connection or network restrictions and try again.';
    default:
      return error instanceof Error ? error.message : 'Google sign-in could not be completed. Please try again.';
  }
}
