import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, CircleStop, ExternalLink, FileText, Globe, ImagePlus, MessageSquarePlus, RefreshCw, Send, Sparkles, Wrench } from 'lucide-react';
import { isApiError } from '@/lib/api/client';
import { useCurrentPlayground, useNewPlayground, useRunPlayground } from '@/lib/api/endpoints/playground';
import type { PlaygroundConversation, PlaygroundMessage, PlaygroundRunInput, PlaygroundRunResult } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { describeError } from '@/lib/errors';
import { formatCurrency, formatMs, formatNumber } from '@/lib/format';
import { describePictureError, isPictureError } from '@/lib/images/errors';
import { usePictureFeature } from '@/lib/images/feature';
import { sendWithPictures } from '@/lib/images/send';
import { useImageRefresher } from '@/lib/images/useImageRefresher';
import { usePictures } from '@/lib/images/usePictures';
import type { ImageRefresher } from '@/lib/images/refresh';
import { qk } from '@/lib/query-keys';
import { useScopeCtx } from '@/lib/session/scope-context';
import { Badge, Button, Card, CodeBlock, DescList, EmptyState, ErrorState, Page, PageHeader, Skeleton, Switch, Tip, useConfirm } from '@/components/ui';
import { ReplyStatusBadge } from '@/components/domain/badges';
import { LocalImages, MessageImages } from '@/components/domain/MessageImages';
import { ProductCards } from '@/components/domain/ProductCards';
import { AttachButton, PictureHint, PictureTray, usePictureInput } from '@/components/domain/PictureComposer';
import { useBotDraft } from '@/features/llm/draft';
import { AssistantAvatar } from '@/components/layout/Brand';

/** "https://docs.example.com/a" → "docs.example.com". */
const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/** The API requires a value from 1 to 32768 but uses the platform's own limit. */
const MAX_OUTPUT_TOKENS = 32768;

const SUGGESTIONS = ['Where is my order?', 'Can I return something I opened?', 'Do you ship internationally?', 'I want to speak to a person'];

export default function PlaygroundPage() {
  const { draft, dirty } = useBotDraft();
  const { scope, bot, href, isPlatformAdmin } = useScopeCtx();
  const qc = useQueryClient();
  const current = useCurrentPlayground();
  const fresh = useNewPlayground();
  const run = useRunPlayground();
  const confirm = useConfirm();
  const [text, setText] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [debug, setDebug] = useState(false);
  const [lastDebug, setLastDebug] = useState<PlaygroundRunResult['debug'] | null>(null);
  // Image input: all of it hangs off the feature check, and does nothing while that says "off".
  const { feature, turnOff } = usePictureFeature();
  const { set: pictureSet, pictures } = usePictures(feature, turnOff);
  const pic = usePictureInput(pictureSet, feature, run.isPending);
  const refresher = useImageRefresher(() => current.refetch());
  /** The pictures of the message on its way, shown from the local files until the stored message arrives. */
  const [pendingPics, setPendingPics] = useState<{ key: string; name: string; previewUrl: string }[]>([]);
  const abort = useRef<AbortController | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const b = draft.bot;
  const conv = current.data;
  const messages = useMemo(() => conv?.messages ?? [], [conv]);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, pending, error]);
  useEffect(() => () => abort.current?.abort(), []);

  const input = (extra: Partial<PlaygroundRunInput>): PlaygroundRunInput => ({
    max_output_tokens: MAX_OUTPUT_TOKENS,
    assistant_name: b.name,
    // The model, temperature and passages per message are the platform's; only its admins could set them.
    rag_enabled: true,
    tools_enabled: b.toolsEnabled || undefined,
    // Sent only when it was turned off: an older API refuses fields it doesn't know.
    ...(b.productSuggestions === false && { product_suggestions: false }),
    tools: b.toolsEnabled ? (b.tools ?? []) : undefined,
    debug: debug || undefined,
    ...extra,
  });

  /** Puts the stored messages into the cached conversation. */
  const store = (r: PlaygroundRunResult, resend: boolean) =>
    qc.setQueryData<PlaygroundConversation | null>(qk.bot(scope, 'playground'), (c) => {
      const base: PlaygroundConversation = c ?? { id: r.conversation_id ?? 'local', created_at: new Date().toISOString(), messages: [] };
      let msgs = [...base.messages];
      if (resend) {
        if (msgs.at(-1)?.role === 'assistant') msgs = msgs.slice(0, -1);
      } else if (r.user_message) msgs.push(r.user_message);
      if (r.reply) msgs.push({ ...r.reply, tool_calls: r.reply.tool_calls ?? r.tool_calls, sources: r.reply.sources ?? r.sources, products: r.reply.products ?? r.products });
      return { ...base, id: r.conversation_id ?? base.id, messages: msgs };
    });

  const send = async (message?: string, resend = false) => {
    const content = (message ?? text).trim();
    // Pictures go with the message written in the composer, never with a suggestion or a regenerate.
    const withPictures = !resend && message === undefined && pictures.length > 0;
    if (run.isPending) return;
    if (!content && !resend && !withPictures) return;
    if (withPictures && pictures.some((p) => p.phase !== 'ready')) return; // Send is disabled until every upload is done
    // A conversation is needed so both messages are stored and shared with the team.
    let convId = conv?.id;
    if (!convId) convId = (await fresh.mutateAsync()).id;
    setError(null);
    setPending(resend ? '' : content);
    if (!resend) setText('');
    const previews = withPictures ? pictures.map(({ key, name, previewUrl }) => ({ key, name, previewUrl })) : [];
    setPendingPics(previews);
    abort.current = new AbortController();
    const signal = abort.current.signal;
    let sent = false;
    try {
      const r = await sendWithPictures(pictureSet, (ids) =>
        run.mutateAsync({
          input: input({ message: resend ? undefined : content, conversation_id: convId, resend: resend || undefined, attachments: withPictures && ids.length ? ids : undefined }),
          signal,
        }),
      );
      store(r, resend);
      setLastDebug(r.debug ?? null);
      if (withPictures) {
        sent = true;
        pictureSet.take(); // the pictures belong to the sent message now; their previews are revoked below
      }
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') {
        if (!resend) setText(content);
        return;
      }
      if (isPictureError(e)) {
        // Rejected before anything was stored or paid for: the message can go again as it was.
        const p = describePictureError(e);
        if (!resend) setText(content);
        if (p.action === 'hide' && p.offReason) turnOff(p.offReason);
        else if (p.action === 'remove') {
          const now = pictureSet.getSnapshot();
          if (now.length === 1) pictureSet.remove(now[0]!.key);
          else pictureSet.invalidate(); // the error doesn't say which file it was
        }
      }
      setError(e);
    } finally {
      setPending(null);
      setPendingPics([]);
      if (sent) pictureSet.release(previews);
    }
  };

  const reset = () =>
    confirm({
      title: 'Start a new conversation?',
      description: 'This clears the current conversation and its messages. Earlier playground chats are not kept.',
      confirmLabel: 'New conversation',
      tone: 'danger',
      onConfirm: () =>
        fresh.mutateAsync().then(() => {
          // The earlier chats and their pictures are gone on the server; drop what is held here too.
          pictureSet.clear();
          setPendingPics([]);
          setError(null);
          setLastDebug(null);
        }),
    });

  // Send waits for every picture to finish uploading; a message may be pictures alone. With the feature off there are no pictures and this is just "has text".
  const blocked = pictures.some((p) => p.phase !== 'ready');
  const canSend = !run.isPending && !blocked && (Boolean(text.trim()) || pictures.length > 0);

  return (
    <Page>
      <PageHeader
        title="Playground"
        description="Uses your unsaved changes, and makes real model and tool calls."
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card flush className="flex h-[min(760px,calc(100dvh-220px))] min-h-[520px] flex-col overflow-hidden" bodyClassName="flex min-h-0 flex-col">
          <div className="relative flex min-h-0 flex-1 flex-col" {...pic.dropProps}>
          {pic.dragging && (
            <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center border-2 border-dashed border-brand bg-accent-soft/80 text-sm font-semibold text-accent">
              <span className="inline-flex items-center gap-2">
                <ImagePlus className="size-5" aria-hidden /> Drop pictures to attach
              </span>
            </div>
          )}
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <AssistantAvatar size={32} />
            <div className="grid min-w-0 flex-1">
              <span className="truncate text-[0.875rem] font-bold text-ink">{b.name}</span>
              <span className="truncate text-xs text-ink-faint">
                Best model per message · {dirty ? <span className="text-warn">testing unsaved changes</span> : 'saved settings'}
              </span>
            </div>
            <Tip content="New conversation">
              <Button size="xs" icon variant="quiet" onClick={() => void reset()} disabled={!messages.length || run.isPending} aria-label="New conversation">
                <MessageSquarePlus />
              </Button>
            </Tip>
          </div>

          <div ref={scroller} className="flex-1 overflow-y-auto bg-paper px-4 py-5">
            {current.isPending ? (
              <div className="grid gap-3">
                <Skeleton className="h-12 w-1/2 justify-self-end" />
                <Skeleton className="h-20 w-2/3" />
              </div>
            ) : current.isError ? (
              <ErrorState error={current.error} onRetry={() => current.refetch()} />
            ) : !messages.length && pending === null && !pendingPics.length && !error ? (
              <EmptyState
                icon={<Sparkles />}
                title={`Chat with ${b.name}`}
                description="Write as a customer would, or start with one of these."
                action={
                  <div className="flex max-w-md flex-wrap justify-center gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button key={s} type="button" onClick={() => void send(s)} className="chip border border-line bg-surface text-ink-muted transition-colors hover:border-brand hover:text-violet-ink">
                        {s}
                      </button>
                    ))}
                  </div>
                }
              />
            ) : (
              <div className="mx-auto flex max-w-[720px] flex-col gap-3">
                {messages.map((m, i) => (
                  <Bubble key={m.id} m={m} last={i === messages.length - 1 && pending === null} onResend={() => void send(undefined, true)} busy={run.isPending} refresher={refresher} />
                ))}
                {pending !== null && (
                  <>
                    <LocalImages pictures={pendingPics} />
                    {pending && <div className="bubble bubble-me">{pending}</div>}
                    <div className="flex items-center gap-3 self-start">
                      <div className="bubble bubble-bot">
                        <span className="typing" aria-label="The assistant is writing">
                          <span />
                          <span />
                          <span />
                        </span>
                      </div>
                      <Button size="xs" variant="ghost" leading={<CircleStop />} onClick={() => abort.current?.abort()}>
                        Stop
                      </Button>
                    </div>
                  </>
                )}
                {Boolean(error) && <RunError error={error} onRetry={() => void send(undefined, true)} />}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
            className="grid gap-2 border-t border-line bg-surface p-3"
          >
            {pic.notice && (
              <p role="status" className="flex items-start gap-2 rounded-[10px] bg-warn-soft px-3 py-2 text-xs text-warn">
                <span className="flex-1">{pic.notice}</span>
                <button type="button" onClick={pic.dismissNotice} className="font-semibold underline [@media(pointer:coarse)]:min-h-0">
                  Dismiss
                </button>
              </p>
            )}
            <PictureTray pictures={pictures} set={pictureSet} disabled={run.isPending} />
            {pictureSet.busy && (
              <p id="picture-status" role="status" className="px-1 text-xs text-ink-faint">
                Uploading pictures… you can send once they are done.
              </p>
            )}
            <div className="flex items-end gap-2">
            <AttachButton feature={feature} onFiles={pic.addFiles} disabled={run.isPending} />
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 4000))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              onPaste={pic.onPaste}
              rows={1}
              placeholder="Message as a customer… (Shift + Enter for a new line)"
              className="input max-h-40 min-h-[42px] flex-1 resize-none py-2.5"
              aria-label="Message"
            />
            <Button type="submit" variant="accent" icon size="sm" className="h-[42px] w-[42px]" disabled={!canSend} aria-label="Send" aria-describedby={blocked ? 'picture-status' : undefined}>
              <Send />
            </Button>
            </div>
            <PictureHint feature={feature} upgradeTo={href('settings/plan')} platformAdmin={isPlatformAdmin} modelsTo="/platform/models" />
          </form>
          </div>
        </Card>

        <div className="grid content-start gap-5">
          <Card title="Settings in use">
            <DescList
              items={[
                { label: 'Assistant', value: b.name },
                { label: 'Model', value: 'Chosen by Truplexy for each message' },
                { label: 'Knowledge', value: 'On' },
                { label: 'Tools', value: b.toolsEnabled ? (b.tools?.length ? b.tools.join(', ') : 'On, none chosen') : 'Off' },
              ]}
            />
            {dirty && <p className="mt-4 rounded-[10px] bg-warn-soft px-3 py-2 text-xs text-warn">Includes changes not yet saved for {bot.name}'s customers.</p>}
          </Card>
          <Card title="Debugging">
            <div className="grid gap-4">
              <Switch checked={debug} onCheckedChange={setDebug} label="Include retrieval trace" description="Adds each retrieval stage and its timings to the next reply." />
              {lastDebug && <CodeBlock title="debug" code={JSON.stringify(lastDebug, null, 2)} maxHeight={320} />}
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}

function RunError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  // The image error codes also mean something else for avatars, so pictures get their own wording.
  const d = isPictureError(error) ? describePictureError(error) : describeError(error);
  const retryable = isApiError(error) && ['LLM_RATE_LIMITED', 'LLM_TIMEOUT', 'TIMEOUT', 'LLM_PROVIDER_ERROR', 'NETWORK_ERROR'].includes(error.code);
  return (
    <div className="self-start rounded-[14px] border border-danger/30 bg-danger-soft px-4 py-3 text-[0.8125rem]">
      <p className="font-semibold text-danger">{d.title}</p>
      {d.detail && <p className="text-ink-muted">{d.detail}</p>}
      {d.requestId && <p className="mt-1 text-[0.68rem] text-ink-faint">Request {d.requestId}</p>}
      {retryable && (
        <Button size="xs" className="mt-2" leading={<RefreshCw />} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

function Bubble({ m, last, onResend, busy, refresher }: { m: PlaygroundMessage; last: boolean; onResend: () => void; busy: boolean; refresher: ImageRefresher }) {
  const [open, setOpen] = useState(false);
  // Which model answered and what it cost is the platform's business, not the customer's.
  const { seesTokens } = useScopeCtx();
  if (m.role === 'user') {
    // A message may be pictures alone: no empty text bubble then.
    return (
      <div className="flex flex-col items-end gap-1.5 self-end">
        {m.attachments?.length ? <MessageImages images={m.attachments} refresher={refresher} align="end" /> : null}
        {(m.content || !m.attachments?.length) && <div className="bubble bubble-me">{m.content}</div>}
      </div>
    );
  }
  const hasDetails = Boolean(m.sources?.length || m.tool_calls?.length);
  return (
    <div className="flex flex-col items-start gap-1.5">
      <div className="bubble bubble-bot">{m.content || <span className="italic text-ink-faint">No reply: a person has the conversation.</span>}</div>
      <ProductCards products={m.products} />
      <div className="flex flex-wrap items-center gap-1.5 px-1 text-[0.7rem] text-ink-faint">
        {m.status && <ReplyStatusBadge status={m.status} />}
        {seesTokens && m.model && <span className="">{m.model.split('/').pop()}</span>}
        {seesTokens && m.usage && (
          <span>
            · {formatNumber(m.usage.total_tokens)} tokens · {formatCurrency(m.usage.cost)}
          </span>
        )}
        {m.latency_ms != null && <span>· {formatMs(m.latency_ms)}</span>}
        {hasDetails && (
          <button type="button" onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-0.5 font-semibold text-accent [@media(pointer:coarse)]:min-h-0" aria-expanded={open}>
            {m.sources?.length ? `${m.sources.length} sources` : ''}
            {m.sources?.length && m.tool_calls?.length ? '· ' : ''}
            {m.tool_calls?.length ? `${m.tool_calls.length} tool calls` : ''}
            <ChevronDown className={cn('size-3 transition-transform', open && 'rotate-180')} />
          </button>
        )}
        {last && (
          <button type="button" disabled={busy} onClick={onResend} className="inline-flex items-center gap-1 font-semibold text-ink-muted hover:text-ink disabled:opacity-50 [@media(pointer:coarse)]:min-h-0">
            <RefreshCw className="size-3" /> Regenerate
          </button>
        )}
      </div>
      {open && (
        <div className="grid w-full max-w-[640px] gap-2 animate-fade-in">
          {m.sources?.map((s, i) =>
            s.kind === 'web' && s.url ? (
              <a
                key={`${s.url}-${i}`}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-[10px] border border-line bg-surface px-3 py-2 text-xs hover:border-brand/40"
              >
                <Globe className="size-3.5 shrink-0 text-accent" />
                <span className="truncate font-semibold text-ink">{s.title || s.url}</span>
                <span className="truncate text-ink-faint">{hostOf(s.url)}</span>
                <ExternalLink className="ml-auto size-3 shrink-0 text-ink-faint" />
              </a>
            ) : (
              <div key={`${s.document_id ?? s.title}-${i}`} className="flex items-center gap-2 rounded-[10px] border border-line bg-surface px-3 py-2 text-xs">
                <FileText className="size-3.5 shrink-0 text-accent" />
                <span className="truncate font-semibold text-ink">{s.title}</span>
                {s.section && <span className="truncate text-ink-faint">› {s.section}</span>}
                {s.score != null && <span className="ml-auto tabular-nums text-ink-faint">{s.score.toFixed(2)}</span>}
              </div>
            ),
          )}
          {m.tool_calls?.map((t, i) => (
            <div key={i} className="grid gap-1.5 rounded-[10px] border border-line bg-surface px-3 py-2 text-xs">
              <div className="flex items-center gap-2">
                <Wrench className="size-3.5 text-accent" />
                <span className="font-semibold text-ink">{t.name}</span>
                <Badge tone={t.status === 'ok' ? 'live' : 'danger'} dot>{t.status}</Badge>
                <span className="ml-auto text-ink-faint">{formatMs(t.latency_ms)}</span>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap rounded-[8px] bg-surface-2 p-2 text-[0.68rem] text-ink-muted">
                {JSON.stringify(t.arguments)} → {t.output.slice(0, 600)}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

