import type { APIRoute } from 'astro';
import { LIMITS, TEAM_SIZES, THANKS_PATH, TOPICS } from '../../data/demo-request';
import { SITE } from '../../data/site';

/**
 * Receives the /demo form and passes it on to the team, to every target that
 * is configured (set these in the Vercel project's environment variables):
 *
 * - Email, when RESEND_API_KEY is set: sent through Resend to DEMO_REQUEST_TO
 *   (default SITE.email) from DEMO_REQUEST_FROM (default
 *   website@truplexy.com; its domain must be verified in Resend). Reply-To is
 *   the visitor, so replying answers them. Plain text only.
 * - A webhook, when DEMO_REQUEST_WEBHOOK_URL is set: the request is posted as
 *   JSON with the text as `text` and as `content`, so a Slack incoming
 *   webhook, a Discord webhook, or a Zapier/Make catch hook all accept it.
 *
 * The request counts as sent when at least one target took it. With neither
 * configured the form tells visitors to email instead.
 *
 * Works with and without JS: a plain form post is redirected to the thanks
 * page (or back to the form with ?error=…); a fetch() that asks for JSON gets
 * JSON back.
 */
export const prerender = false;

const topicIds = new Set<string>(TOPICS.map((t) => t.id));
const sizes = new Set<string>(TEAM_SIZES);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** A person takes longer than this to fill in the form; bots usually don't. */
const MIN_FILL_MS = 2500;
const TIMEOUT_MS = 8000;

type Failure = 'invalid' | 'unavailable' | 'failed';

const env = (name: string): string | undefined =>
  (process.env[name] ?? (import.meta.env[name] as string | undefined))?.trim() || undefined;

export const POST: APIRoute = async ({ request, redirect }) => {
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const fail = (error: Failure, status: number) =>
    wantsJson ? Response.json({ ok: false, error }, { status }) : redirect(`/demo?error=${error}#request`, 303);
  const done = () => (wantsJson ? Response.json({ ok: true }) : redirect(THANKS_PATH, 303));

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail('invalid', 400);
  }
  const field = (name: string, max: number) => String(form.get(name) ?? '').trim().slice(0, max);

  // Bots: a hidden field people never see, and a form sent too fast. Both get a
  // normal-looking success so there's nothing to learn from the response.
  const started = Number(form.get('started'));
  if (field('fax', 200) || (Number.isFinite(started) && started > 0 && Date.now() - started < MIN_FILL_MS)) return done();

  const name = field('name', LIMITS.name);
  const email = field('email', LIMITS.email);
  const company = field('company', LIMITS.company);
  const teamSize = field('team_size', 20);
  const topic = field('topic', 20);
  const message = field('message', LIMITS.message);

  if (!name || !EMAIL.test(email) || (teamSize && !sizes.has(teamSize)) || (topic && !topicIds.has(topic))) {
    return fail('invalid', 400);
  }

  const resendKey = env('RESEND_API_KEY');
  const webhook = env('DEMO_REQUEST_WEBHOOK_URL');
  if (!resendKey && !webhook) return fail('unavailable', 503);

  const topicLabel = TOPICS.find((t) => t.id === topic)?.label ?? 'A walkthrough of Truplexy';
  const lines = [
    `New demo request: ${topicLabel}`,
    `Name: ${name}`,
    `Email: ${email}`,
    company && `Company: ${company}`,
    teamSize && `Team size: ${teamSize}`,
    message && `Message: ${message}`,
  ].filter(Boolean);
  const body = lines.join('\n');

  const deliveries: { target: string; send: () => Promise<void> }[] = [];

  if (resendKey) {
    const subject = `Demo request: ${topicLabel} — ${name}${company ? ` (${company})` : ''}`
      .replace(/[\r\n]+/g, ' ')
      .slice(0, 200);
    deliveries.push({
      target: 'email',
      send: async () => {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { authorization: `Bearer ${resendKey}`, 'content-type': 'application/json' },
          body: JSON.stringify({
            from: env('DEMO_REQUEST_FROM') ?? 'Truplexy website <website@truplexy.com>',
            to: [env('DEMO_REQUEST_TO') ?? SITE.email],
            reply_to: email,
            subject,
            text: body,
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!res.ok) throw new Error(`Resend answered ${res.status}: ${(await res.text().catch(() => '')).slice(0, 300)}`);
      },
    });
  }

  if (webhook) {
    // Discord caps a message at 2,000 characters.
    const text = body.slice(0, 1990);
    deliveries.push({
      target: 'webhook',
      send: async () => {
        const res = await fetch(webhook, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text, content: text }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!res.ok) throw new Error(`webhook answered ${res.status}`);
      },
    });
  }

  const results = await Promise.allSettled(deliveries.map((d) => d.send()));
  results.forEach((r, i) => {
    if (r.status === 'rejected') console.error(`demo-request: could not deliver by ${deliveries[i].target}`, r.reason);
  });
  return results.some((r) => r.status === 'fulfilled') ? done() : fail('failed', 502);
};
