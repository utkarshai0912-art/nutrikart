export async function verifyTurnstileToken(params: {
  token?: string;
  remoteIp?: string;
}): Promise<{ ok: boolean; mode: 'turnstile_live' | 'honeypot_only'; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY || '';
  if (!secret) {
    return { ok: true, mode: 'honeypot_only' };
  }

  if (!params.token) {
    return { ok: false, mode: 'turnstile_live', error: 'CAPTCHA verification is required.' };
  }

  try {
    const body = new URLSearchParams();
    body.set('secret', secret);
    body.set('response', params.token);
    if (params.remoteIp) body.set('remoteip', params.remoteIp);

    const resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    const data = (await resp.json()) as { success?: boolean };
    if (!data.success) {
      return {
        ok: false,
        mode: 'turnstile_live',
        error: 'CAPTCHA verification failed. Please retry.',
      };
    }
    return { ok: true, mode: 'turnstile_live' };
  } catch {
    return {
      ok: false,
      mode: 'turnstile_live',
      error: 'Unable to reach CAPTCHA verification service.',
    };
  }
}
