# Same-tab Google Drive sign-in

Google sign-in now uses Firebase `signInWithRedirect`, not `signInWithPopup`, for the ball library and music player. It uses the existing Firebase project/configuration and Drive read scope; no new Drive API key is needed for this signed-in path.

## Player steps

1. Open the live game preview as a standalone browser tab. Google sign-in pages cannot be displayed inside the embedded preview. The game includes an explicit new-tab link and does not try to force navigation of Arena's parent page.
2. Before starting a match, select **Sign in with Google — Same Tab (No Popup)**.
3. Complete Google's account/consent screens. Google redirects back to the game, which reloads.
4. After the game engine is ready, it automatically searches for `converted_glb` and samples models. You do not need to load the entire collection onto the device.

Redirecting reloads the game: in-progress matches and locally selected files/playlists are not preserved. If sign-in is initiated from the music player, select Drive music again after returning. An ordinary later reload can retain a Firebase user but lose the in-memory Drive OAuth token; sign in again if asked.

## Lifecycle and security

- `getRedirectResult` is consumed once before subscribing to Firebase user state.
- A Firebase user alone is not treated as Drive-authorized; a usable OAuth access token must also be restored.
- Application code keeps the OAuth access token in memory. It writes only a boolean pending-redirect marker to session storage, and clears that marker after the return or a startup error.
- During restoration, the default public-folder scan is held back so it cannot replace the authenticated library or obscure a redirect error.
- Signed-out or unmounted subscribers do not receive stale restoration updates.

## Limits and remaining configuration

This removes the popup requirement; it does not bypass Google's security checks. Firebase must already authorize the game hostname, have Google sign-in enabled, and use a valid OAuth client/consent configuration. Some mobile browsers block cross-site auth storage: if Firebase returns no redirect result after an attempted login, the game reports it rather than pretending sign-in succeeded. The existing auth domain may need a supported same-site hosting/auth-domain setup by the app owner. Adding a redirect button alone cannot guarantee successful sign-in in every browser.

Live Google authentication cannot be verified in the restricted sandbox. `npm test` verifies restoration ordering, cancellation/unmount handling, duplicate submissions, missing credentials, sign-out races, embedded-preview behavior, and actionable errors using an injected adapter. Final authentication and Drive sampling must be checked from the player's actual browser.
