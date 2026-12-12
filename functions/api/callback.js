const ALLOWED_ORIGIN = 'https://iwakero.com';
const REDIRECT_URI = 'https://iwakero.com/api/callback';
const STATE_COOKIE = 'cms_oauth_state';

function getCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

function renderHandshakeHtml(status, payload) {
  const serialized = JSON.stringify(payload).replace(/</g, '\\u003c');
  const originLiteral = JSON.stringify(ALLOWED_ORIGIN);
  const messagePrefix = `authorization:github:${status}:`;

  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>Authorizing...</title></head>
  <body>
    <script>
      (function () {
        var allowedOrigin = ${originLiteral};
        var payload = ${serialized};
        function sendResult(e) {
          if (e.origin !== allowedOrigin) return;
          window.opener.postMessage(${JSON.stringify(messagePrefix)} + JSON.stringify(payload), allowedOrigin);
          window.removeEventListener('message', sendResult, false);
          window.close();
        }
        if (!window.opener) {
          document.body.textContent = 'Authorization finished. You can close this window.';
          return;
        }
        window.addEventListener('message', sendResult, false);
        window.opener.postMessage('authorizing:github', allowedOrigin);
      })();
    </script>
  </body>
</html>`;
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const expectedState = getCookie(request.headers.get('Cookie'), STATE_COOKIE);

  const clearCookie = `${STATE_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/api/callback; Max-Age=0`;
  const baseHeaders = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Set-Cookie': clearCookie,
  };

  if (!code || !state || !expectedState || state !== expectedState) {
    return new Response(
      renderHandshakeHtml('error', { error: 'Invalid OAuth state or missing code' }),
      { status: 400, headers: baseHeaders }
    );
  }

  const clientId = env.GITHUB_CLIENT_ID;
  const clientSecret = env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return new Response(
      renderHandshakeHtml('error', { error: 'Server OAuth credentials not configured' }),
      { status: 500, headers: baseHeaders }
    );
  }

  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': 'iwakero-web-cms-auth',
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: REDIRECT_URI,
    }),
  });

  if (!tokenRes.ok) {
    return new Response(
      renderHandshakeHtml('error', { error: 'GitHub token exchange failed' }),
      { status: 502, headers: baseHeaders }
    );
  }

  const data = await tokenRes.json();
  if (!data.access_token) {
    return new Response(
      renderHandshakeHtml('error', { error: data.error_description || data.error || 'No access token' }),
      { status: 400, headers: baseHeaders }
    );
  }

  return new Response(
    renderHandshakeHtml('success', { token: data.access_token, provider: 'github' }),
    { status: 200, headers: baseHeaders }
  );
}
