// Google sign-in (access token only, lasts about one hour).
export const SCOPE = 'https://www.googleapis.com/auth/drive.appdata'; // only this app's hidden folder
let loading;

export function loadGoogle() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  loading ||= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = resolve;
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error('Could not reach Google. Check your internet.'));
    };
    document.head.append(script);
  });
  return loading;
}

// Must be called from a tap, otherwise the browser blocks the Google window.
export async function requestToken(clientId, email) {
  await loadGoogle();
  const oauth = google.accounts.oauth2;
  return new Promise((resolve, reject) => {
    oauth.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      login_hint: email || undefined,
      prompt: email ? '' : 'select_account',
      callback: res => {
        if (res.error) reject(new Error('Google sign-in failed: ' + res.error));
        else if (!oauth.hasGrantedAllScopes(res, SCOPE)) reject(new Error('Drive permission was not given. Sign in again and allow it.'));
        else resolve({ token: res.access_token, expiresAt: Date.now() + (Number(res.expires_in) - 60) * 1000 });
      },
      error_callback: err => reject(new Error(err.type === 'popup_failed_to_open'
        ? 'The Google window was blocked. Allow pop-ups and try again.'
        : 'Google sign-in was not finished.'))
    }).requestAccessToken();
  });
}
