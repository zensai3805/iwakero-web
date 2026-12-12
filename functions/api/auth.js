const REDIRECT_URI = 'https://iwakero.com/api/callback';
const STATE_COOKIE = 'cms_oauth_state';

function generateState() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequestGet({ env }) {
  const clientId = env.GITHUB_CLIENT_ID;
  if (!clientId) {
    return new Response('Missing GITHUB_CLIENT_ID', { status: 500 });
  }

  const state = generateState();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    scope: 'repo',
    state,
  });

  const headers = new Headers({
    Location: `https://github.com/login/oauth/authorize?${params.toString()}`,
    'Cache-Control': 'no-store',
    'Set-Cookie': `${STATE_COOKIE}=${state}; HttpOnly; Secure; SameSite=Lax; Path=/api/callback; Max-Age=600`,
  });

  return new Response(null, { status: 302, headers });
}
