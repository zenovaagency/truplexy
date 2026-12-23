import { TruplexyClient } from './client';
import { demoTransport } from './demo';
import { BUBBLY_BODY, WORDMARK } from './brand';
import { DEFAULT_LABELS, type Labels } from './labels';
import { renderMarkdown } from './markdown';
import { shrinkPhoto } from './photo';
import { STYLES } from './styles';
import type { ChatMessage, ChatState, Product, WidgetLook } from './types';

export const TAG = 'truplexy-chat';

/** Where "Powered by Truplexy" links to; the UTM tags show widget referrals in the site's analytics. */
export const BRAND_URL = 'https://truplexy.com/?utm_source=chat-widget&utm_medium=referral';

/** How long the window takes to fade out (its closing transition in styles.ts) before it is hidden. */
const CLOSE_MS = 340;

const ICONS = {
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="4"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4 3 2 4-4 5 5"/></svg>',
  restart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>',
};

/**
 * Bubbly, the Truplexy assistant: the launcher, and the header picture when there is no other. The glossy body is a
 * pre-rendered image (its blur filters are too costly to draw live) in the art's 636 × 707 box; only the eyes are
 * vector, so they can blink and glance (styles.ts).
 */
const eye = (x: number, y: number) =>
  `<g class="eye"><ellipse cx="${x}" cy="${y}" rx="35" ry="52" fill="#1d1631" transform="rotate(8 ${x} ${y})"/><circle cx="${x + 11.2}" cy="${y - 21.8}" r="10.5" fill="#fff"/></g>`;
const BUBBLY = `<span class="bubbly"><svg viewBox="0 0 636 707" aria-hidden="true" focusable="false"><image href="${BUBBLY_BODY}" width="636" height="707"/><g transform="translate(-194 -144)"><g class="eyes">${eye(586, 470)}${eye(690, 460)}</g></g></svg></span>`;

/** Attributes the element reads. Everything is optional. */
export const ATTRIBUTES = [
  'endpoint',
  'heading',
  'subtitle',
  'greeting',
  'placeholder',
  'accent',
  'avatar',
  'theme',
  'position',
  'mode',
  'open',
  'show-sources',
  'demo',
  'storage-key',
  'closed-retention-days',
  'details',
  'suggestions',
] as const;

// Server rendering has no HTMLElement; the class is only defined in browsers.
const Base: typeof HTMLElement = typeof HTMLElement === 'undefined' ? (class {} as typeof HTMLElement) : HTMLElement;

/**
 * `<truplexy-chat endpoint="/api/truplexy"></truplexy-chat>`
 *
 * A floating chat button and panel (or, with `mode="inline"`, a chat box in
 * the page) that talks to your server route. Events bubble out of the shadow
 * root: `truplexy:open`, `truplexy:close`, `truplexy:message`,
 * `truplexy:status`, `truplexy:error`.
 */
export class TruplexyChatElement extends Base {
  static get observedAttributes() {
    return ATTRIBUTES;
  }

  private _client?: TruplexyClient;
  private _labels: Partial<Labels> = {};
  private unsubscribe: (() => void)[] = [];
  private nodes = new Map<string, HTMLElement>();
  private built = false;
  private $!: {
    root: ShadowRoot;
    launcher: HTMLButtonElement;
    badge: HTMLElement;
    panel: HTMLElement;
    avatar: HTMLElement;
    title: HTMLElement;
    subtitle: HTMLElement;
    restart: HTMLButtonElement;
    close: HTMLButtonElement;
    log: HTMLElement;
    greeting: HTMLElement;
    typing: HTMLElement;
    notice: HTMLElement;
    closed: HTMLElement;
    closedText: HTMLElement;
    closedNew: HTMLButtonElement;
    actions: HTMLElement;
    handoff: HTMLButtonElement;
    suggestions: HTMLElement;
    details: HTMLFormElement;
    detailsTitle: HTMLElement;
    detailsHint: HTMLElement;
    detailsName: HTMLInputElement;
    detailsEmail: HTMLInputElement;
    detailsError: HTMLElement;
    detailsStart: HTMLButtonElement;
    detailsCancel: HTMLButtonElement;
    form: HTMLFormElement;
    preview: HTMLElement;
    unphoto: HTMLButtonElement;
    photo: HTMLButtonElement;
    file: HTMLInputElement;
    input: HTMLTextAreaElement;
    send: HTMLButtonElement;
    brand: HTMLAnchorElement;
  };

  /** The headless client behind the widget, for advanced use. */
  get client(): TruplexyClient | undefined {
    return this._client;
  }

  /** Overrides for any UI string (see DEFAULT_LABELS). The `heading`, `subtitle`, `greeting` and `placeholder` attributes win. */
  get labels(): Partial<Labels> {
    return this._labels;
  }
  set labels(value: Partial<Labels>) {
    this._labels = { ...value };
    if (this.built) this.renderChrome();
  }

  get isOpen(): boolean {
    return this.getAttribute('mode') === 'inline' || this.hasAttribute('open');
  }

  open(): void {
    this.toggleAttribute('open', true);
  }
  close(): void {
    this.toggleAttribute('open', false);
  }
  toggle(): void {
    this.toggleAttribute('open');
  }
  /** Opens the chat and sends `text` as the visitor. */
  async send(text: string): Promise<void> {
    this.open();
    await this.connect().send(text);
  }
  /** Forgets the conversation; the next message starts a new one. */
  reset(): void {
    this._client?.reset();
  }

  connectedCallback() {
    if (!this.built) this.build();
    this.connect();
    this.renderChrome();
    this.syncOpen(false);
  }

  disconnectedCallback() {
    this.teardown();
  }

  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (!this.built || old === value) return;
    if (name === 'endpoint' || name === 'demo' || name === 'storage-key' || name === 'details' || name === 'closed-retention-days') {
      if (this.isConnected) {
        this.teardown();
        this.connect();
      }
    } else if (name === 'open') {
      this.syncOpen(true);
    } else {
      this.renderChrome();
      if (this._client && (name === 'show-sources' || name === 'mode' || name === 'suggestions')) this.render(this._client.getState());
    }
  }

  /* ---------------------------------------------------------------- */

  private label<K extends keyof Labels>(key: K): string {
    // `heading`, not `title`: a title attribute would show as a tooltip over the whole widget.
    const attr = key === 'title' ? this.getAttribute('heading') : key === 'subtitle' || key === 'greeting' || key === 'placeholder' ? this.getAttribute(key) : null;
    // The business's own wording from the dashboard comes after yours: an attribute, then the labels property.
    const look = this.look();
    const set = key === 'title' ? look.heading : key === 'subtitle' || key === 'greeting' || key === 'placeholder' ? look[key as 'subtitle' | 'greeting' | 'placeholder'] : undefined;
    // Without a title anywhere, the header shows the business's name from Truplexy.
    const profile = key === 'title' ? this.profileTitle() : undefined;
    return attr ?? this._labels[key] ?? set ?? profile ?? DEFAULT_LABELS[key];
  }

  /**
   * How the business set the window to look in the dashboard: the profile's `widget`, else the last one this
   * browser saw, so a page that loads again looks right from the first paint.
   */
  private look(): WidgetLook {
    return this._client?.getState().profile?.widget ?? this.cachedLook ?? {};
  }

  private cachedLook?: WidgetLook;
  private pendingTimer?: ReturnType<typeof setTimeout>;

  private lookKey() {
    return `truplexy:look:${this.getAttribute('endpoint') || ''}`;
  }

  private readCachedLook(): WidgetLook | undefined {
    try {
      const saved = JSON.parse(sessionStorage.getItem(this.lookKey()) || 'null');
      return saved && typeof saved === 'object' ? (saved as WidgetLook) : undefined;
    } catch {
      return undefined;
    }
  }

  private saveLook(look: WidgetLook | undefined) {
    try {
      if (look) sessionStorage.setItem(this.lookKey(), JSON.stringify(look));
    } catch {
      // Storage is blocked: the next page waits for the profile instead.
    }
  }

  /** The launcher stays hidden until the look is known (or a moment has passed), so it doesn't change colour or side as the page loads. */
  private holdLauncher() {
    clearTimeout(this.pendingTimer);
    clearTimeout(this.waitTimer);
    if (this.hasAttribute('demo') || this.cachedLook) return this.toggleAttribute('data-tx-pending', false);
    this.toggleAttribute('data-tx-pending', true);
    this.pendingTimer = setTimeout(() => this.toggleAttribute('data-tx-pending', false), 1200);
  }

  private shownProfile: ChatState['profile'] = null;
  private shownSuggestions?: string;

  /** Questions to tap before the first message: the `suggestions` attribute (a JSON array), else the dashboard's. */
  private suggestionList(): string[] {
    let list: unknown = this.look().suggestions;
    const attr = this.getAttribute('suggestions');
    if (attr !== null) {
      try {
        list = JSON.parse(attr);
      } catch {
        list = [];
      }
    }
    return Array.isArray(list) ? list.filter((q): q is string => typeof q === 'string' && Boolean(q.trim())).map((q) => q.trim()).slice(0, 4) : [];
  }

  private profileTitle(): string | undefined {
    const p = this._client?.getState().profile;
    return p?.business?.name?.trim() || p?.bot?.name?.trim() || undefined;
  }

  /** The header picture: the `avatar` attribute, else the one uploaded in the dashboard, else the business logo, else the bot's picture. */
  private avatarUrl(): string | undefined {
    const p = this._client?.getState().profile;
    return this.getAttribute('avatar') || this.look().picture_url || p?.business?.logo_url || p?.bot?.avatar_url || undefined;
  }

  private connect(): TruplexyClient {
    if (this._client) return this._client;
    const demo = this.hasAttribute('demo');
    const endpoint = this.getAttribute('endpoint') || undefined;
    // details="off" skips the name and email form; without the attribute, the dashboard's choice applies.
    this.cachedLook = demo ? undefined : this.readCachedLook();
    this.holdLauncher();
    const details = this.detailsMode();
    const client = new TruplexyClient(
      demo
        ? { transport: demoTransport(), store: false, details }
        : { endpoint, storageKey: this.getAttribute('storage-key') || undefined, details, closedRetentionDays: this.retentionDays() },
    );
    this._client = client;
    this.nodes.clear();
    this.$.log.replaceChildren(this.$.greeting, this.$.typing);
    this.unsubscribe = [
      client.subscribe((s) => {
        // The profile arrives after the first render: redraw the header with it.
        if (s.profile !== this.shownProfile) {
          this.shownProfile = s.profile;
          if (s.profile?.widget) this.saveLook(s.profile.widget);
          this.cachedLook = undefined;
          this._client?.setDetails(this.detailsMode());
          this.toggleAttribute('data-tx-pending', false);
          this.renderChrome();
          if (this._client) this.render(this._client.getState());
        }
        this.render(s);
      }),
      client.on('message', (messages) => this.fire('message', { messages })),
      client.on('status', (status) => this.fire('status', { status })),
      client.on('error', (error) => this.fire('error', { error })),
    ];
    client.setOpen(this.isOpen);
    this.render(client.getState());
    void client.start();
    return client;
  }

  /** How many days a closed conversation stays in the browser: the attribute, else the client's default (3). */
  private retentionDays(): number | undefined {
    const days = Number.parseFloat(this.getAttribute('closed-retention-days') ?? '');
    return Number.isFinite(days) && days >= 0 ? days : undefined;
  }

  private detailsMode(): 'ask' | 'off' {
    const attr = this.getAttribute('details');
    return (attr ?? this.look().details) === 'off' ? 'off' : 'ask';
  }

  private teardown() {
    clearTimeout(this.pendingTimer);
    clearTimeout(this.waitTimer);
    this.unsubscribe.forEach((u) => u());
    this.unsubscribe = [];
    this._client?.destroy();
    this._client = undefined;
  }

  private fire(name: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(`truplexy:${name}`, { detail, bubbles: true, composed: true }));
  }

  private build() {
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${STYLES}</style>
<button class="launcher" part="launcher" type="button" aria-expanded="false" aria-controls="panel">${BUBBLY}<span class="badge" hidden></span></button>
<section class="panel" id="panel" part="panel" role="dialog" aria-labelledby="title" hidden>
  <header part="header">
    <div class="avatar" aria-hidden="true"></div>
    <div class="heading"><h2 class="title" id="title"></h2><p class="subtitle"></p></div>
    <button class="icon restart" type="button" hidden>${ICONS.restart}</button>
    <button class="icon close" type="button">${ICONS.close}</button>
  </header>
  <div class="log" part="log" role="log" aria-live="polite" tabindex="0">
    <div class="msg assistant greeting"><div class="bubble"></div></div>
  </div>
  <div class="msg assistant typing" hidden><div class="bubble"><span class="dots"><i></i><i></i><i></i></span></div></div>
  <p class="notice" role="status" hidden></p>
  <div class="closed" part="closed" hidden>
    <p class="closed-text" role="status"></p>
    <button class="closed-new" part="closed-new" type="button"></button>
  </div>
  <div class="actions" hidden><button class="handoff" part="handoff" type="button"></button></div>
  <div class="suggestions" part="suggestions" role="group" hidden></div>
  <form class="details" part="details" hidden novalidate>
    <p class="details-title"></p>
    <p class="details-hint"></p>
    <input class="details-name" name="name" type="text" autocomplete="name" maxlength="120" required>
    <input class="details-email" name="email" type="email" autocomplete="email" maxlength="254" required>
    <p class="details-error" role="alert" hidden></p>
    <div class="details-buttons"><button class="details-cancel" type="button"></button><button class="details-start" type="submit"></button></div>
  </form>
  <form class="composer" part="composer">
    <div class="preview" hidden><img alt=""><button class="icon unphoto" type="button">${ICONS.close}</button></div>
    <div class="field" part="field">
      <button class="icon photo" part="photo" type="button" hidden>${ICONS.photo}</button>
      <input class="file" type="file" accept="image/*" hidden>
      <textarea rows="1" maxlength="4000" enterkeyhint="send"></textarea>
      <button class="send" type="submit" disabled>${ICONS.send}</button>
    </div>
  </form>
  <a class="brand" href="${BRAND_URL}" target="_blank" rel="noopener"></a>
</section>`;
    const q = <T extends Element>(s: string) => root.querySelector(s) as unknown as T;
    this.$ = {
      root,
      launcher: q('.launcher'),
      badge: q('.badge'),
      panel: q('.panel'),
      avatar: q('.avatar'),
      title: q('.title'),
      subtitle: q('.subtitle'),
      restart: q('.restart'),
      close: q('.close'),
      log: q('.log'),
      greeting: q('.greeting'),
      typing: q('.typing'),
      notice: q('.notice'),
      closed: q('.closed'),
      closedText: q('.closed-text'),
      closedNew: q('.closed-new'),
      actions: q('.actions'),
      handoff: q('.handoff'),
      suggestions: q('.suggestions'),
      details: q('.details'),
      detailsTitle: q('.details-title'),
      detailsHint: q('.details-hint'),
      detailsName: q('.details-name'),
      detailsEmail: q('.details-email'),
      detailsError: q('.details-error'),
      detailsStart: q('.details-start'),
      detailsCancel: q('.details-cancel'),
      form: q('.composer'),
      preview: q('.preview'),
      unphoto: q('.unphoto'),
      photo: q('.photo'),
      file: q('.file'),
      input: q('textarea'),
      send: q('.send'),
      brand: q('.brand'),
    };
    // The typing indicator lives in the log, after the messages.
    this.$.log.append(this.$.typing);

    this.$.launcher.addEventListener('click', () => this.toggle());
    this.$.close.addEventListener('click', () => {
      this.close();
      this.$.launcher.focus();
    });
    this.$.restart.addEventListener('click', () => this.reset());
    this.$.closedNew.addEventListener('click', () => {
      this.reset();
      this.$.input.focus({ preventScroll: true });
    });
    this.$.handoff.addEventListener('click', () => void this._client?.handoff());
    this.$.panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.getAttribute('mode') !== 'inline') {
        this.close();
        this.$.launcher.focus();
      }
    });
    this.$.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submit();
    });
    this.$.details.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submitDetails();
    });
    this.$.detailsCancel.addEventListener('click', () => this.cancelDetails());
    this.$.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        this.submit();
      }
    });
    this.$.input.addEventListener('input', () => {
      this.grow();
      this.syncSend();
    });
    this.$.photo.addEventListener('click', () => this.$.file.click());
    this.$.file.addEventListener('change', () => {
      void this.attach(this.$.file.files?.[0]);
      // The same file can be picked again after it was removed.
      this.$.file.value = '';
    });
    this.$.unphoto.addEventListener('click', () => {
      this.setPhoto('');
      this.$.input.focus({ preventScroll: true });
    });
    this.$.panel.addEventListener('paste', (e) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
      if (!file || this.$.photo.hidden) return;
      e.preventDefault();
      void this.attach(file);
    });
    this.built = true;
  }

  private submit() {
    const text = this.$.input.value.trim();
    const photo = this.photo;
    const client = this.connect();
    if (this.attaching || (!text && !photo) || client.getState().sending || Date.now() < client.getState().waitUntil) return;
    this.$.input.value = '';
    this.setPhoto('');
    this.grow();
    this.$.send.disabled = true;
    void client.send(text, photo);
    // A new conversation first asks who is writing; the message waits for the answer.
    if (client.getState().needsDetails) [this.pendingText, this.pendingPhoto] = [text, photo];
  }

  /** The photo waiting to be sent, as a data URL, or ''. */
  private photo = '';
  private photoFailed = false;
  private attaching = false;

  private async attach(file?: File) {
    if (!file) return;
    // Sending waits for the photo, or it would go with the next message.
    this.attaching = true;
    this.syncSend();
    const photo = await shrinkPhoto(file);
    this.attaching = false;
    this.photoFailed = !photo;
    this.setPhoto(photo ?? '');
    if (this._client) this.render(this._client.getState());
    this.$.input.focus({ preventScroll: true });
  }

  private setPhoto(photo: string) {
    this.photo = photo;
    this.$.preview.hidden = !photo;
    if (photo) {
      this.photoFailed = false;
      this.$.preview.querySelector('img')!.src = photo;
    }
    this.syncSend();
  }

  private syncSend() {
    const s = this._client?.getState();
    this.$.send.disabled = this.attaching || (!this.$.input.value.trim() && !this.photo) || Boolean(s?.sending) || Date.now() < (s?.waitUntil ?? 0);
  }

  private pendingText = '';
  private pendingPhoto = '';
  private waitTimer?: ReturnType<typeof setTimeout>;
  private askedDetails = false;

  private submitDetails() {
    const $ = this.$;
    const client = this.connect();
    if (!client.setCustomer($.detailsName.value, $.detailsEmail.value)) {
      $.detailsError.textContent = this.label('invalidDetails');
      $.detailsError.hidden = false;
      ($.detailsName.value.trim() ? $.detailsEmail : $.detailsName).focus();
      return;
    }
    $.detailsError.hidden = true;
    const [text, photo] = [this.pendingText, this.pendingPhoto];
    this.pendingText = this.pendingPhoto = '';
    if (text || photo) void client.send(text, photo);
  }

  private cancelDetails() {
    this._client?.cancelDetails();
    this.$.input.value = this.pendingText;
    this.setPhoto(this.pendingPhoto);
    this.pendingText = this.pendingPhoto = '';
    this.grow();
    this.syncSend();
    this.$.input.focus();
  }

  private grow() {
    const el = this.$.input;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }

  private closeTimer?: ReturnType<typeof setTimeout>;
  private morph?: Animation;

  /** Reflects the `open` attribute onto the panel, the client and events. Only a change after the first render animates. */
  private syncOpen(announce: boolean) {
    const open = this.isOpen;
    const panel = this.$.panel;
    clearTimeout(this.closeTimer);
    if (open) {
      panel.hidden = false;
      // Lay out the closed state first, so its contents have something to fade in from.
      if (announce) void panel.offsetWidth;
      panel.dataset.state = 'open';
    } else {
      delete panel.dataset.state;
      // The window stays while it shrinks back into the launcher; reopening before then cancels this.
      if (announce) this.closeTimer = setTimeout(() => (panel.hidden = true), CLOSE_MS);
      else panel.hidden = true;
    }
    if (announce && panel.animate && this.getAttribute('mode') !== 'inline') {
      // The launcher's circle grows into the window, which takes its place, and back: one animation, so it can turn round halfway.
      // The shadow lies outside the window, so it comes last. The sizes are in the styles.
      this.morph ??= panel.animate(
        {
          clipPath: ['var(--from)', 'inset(0 round var(--tx-radius))', 'inset(-120px round 144px)'],
          offset: [0, 0.85, 1],
          easing: ['cubic-bezier(0.5, 0, 0.15, 1)', 'ease'],
        },
        { duration: 560, fill: 'both' },
      );
      this.morph.playbackRate = open ? 1 : -1.7;
      this.morph.play();
    }
    this.$.launcher.setAttribute('aria-expanded', String(open));
    this.$.launcher.setAttribute('aria-label', this.label(open ? 'close' : 'open'));
    this._client?.setOpen(open);
    if (open) {
      this.scrollToEnd();
      if (announce && this.getAttribute('mode') !== 'inline') {
        requestAnimationFrame(() => this.$.input.focus({ preventScroll: true }));
      }
    }
    if (announce) this.fire(open ? 'open' : 'close', null);
  }

  /** Header, labels, colours: everything that doesn't depend on the conversation. */
  private renderChrome() {
    const $ = this.$;
    $.title.textContent = this.label('title');
    const subtitle = this.label('subtitle');
    $.subtitle.textContent = subtitle;
    $.subtitle.hidden = !subtitle;
    const avatar = this.avatarUrl();
    if (avatar) {
      const img = document.createElement('img');
      img.src = avatar;
      img.alt = '';
      img.onerror = () => ($.avatar.innerHTML = BUBBLY);
      $.avatar.replaceChildren(img);
    } else $.avatar.innerHTML = BUBBLY;
    const greeting = this.label('greeting');
    $.greeting.hidden = !greeting;
    $.greeting.firstElementChild!.innerHTML = renderMarkdown(greeting);
    $.input.placeholder = this.label('placeholder');
    $.input.setAttribute('aria-label', this.label('placeholder'));
    $.send.setAttribute('aria-label', this.label('send'));
    $.photo.title = this.label('photo');
    $.photo.setAttribute('aria-label', this.label('photo'));
    $.unphoto.setAttribute('aria-label', this.label('removePhoto'));
    $.close.setAttribute('aria-label', this.label('close'));
    $.restart.setAttribute('aria-label', this.label('newConversation'));
    $.restart.title = this.label('newConversation');
    $.handoff.textContent = this.label('handoff');
    $.suggestions.setAttribute('aria-label', this.label('suggestions'));
    const questions = this.suggestionList();
    // Rebuilt only when the list changes, so the chips don't replay their entrance on every redraw.
    const shown = JSON.stringify(questions);
    if (shown !== this.shownSuggestions) {
      this.shownSuggestions = shown;
      $.suggestions.replaceChildren(
        ...questions.map((q, i) => {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'chip';
          chip.setAttribute('part', 'suggestion');
          chip.style.setProperty('--i', String(i));
          chip.textContent = q;
          chip.addEventListener('click', () => {
            $.input.value = q;
            this.submit();
          });
          return chip;
        }),
      );
    }
    $.closedText.textContent = this.label('closed');
    $.closedNew.textContent = this.label('startNewChat');
    $.detailsTitle.textContent = this.label('detailsTitle');
    $.detailsHint.textContent = this.label('detailsHint');
    $.detailsName.placeholder = this.label('name');
    $.detailsName.setAttribute('aria-label', this.label('name'));
    $.detailsEmail.placeholder = this.label('email');
    $.detailsEmail.setAttribute('aria-label', this.label('email'));
    $.detailsStart.textContent = this.label('startChat');
    $.detailsCancel.textContent = this.label('cancel');
    // The wordmark takes the place of the name in any language: "Powered by [Truplexy]".
    const [before, ...after] = this.label('poweredBy').split('Truplexy');
    const logo = document.createElement('img');
    logo.className = 'wordmark';
    logo.src = WORDMARK.src;
    logo.width = WORDMARK.width / 2;
    logo.height = WORDMARK.height / 2;
    logo.alt = 'Truplexy';
    $.brand.replaceChildren(before, ...(after.length ? [logo, after.join('Truplexy')] : []));
    $.launcher.setAttribute('aria-label', this.label(this.isOpen ? 'close' : 'open'));
    const look = this.look();
    const accent = this.getAttribute('accent') || look.accent;
    if (accent) this.style.setProperty('--truplexy-accent', accent);
    else this.style.removeProperty('--truplexy-accent');
    // White needs dark text and icons on it.
    this.toggleAttribute('data-tx-light', /^#(fff){1,2}$/i.test(accent ?? ''));
    // The styles read these two, which are the attribute's value, else the dashboard's, else the default.
    this.dataset.txTheme = this.getAttribute('theme') || look.theme || 'light';
    this.dataset.txPosition = this.getAttribute('position') || look.position || 'right';
  }

  private render(state: ChatState) {
    if (!this.built) return;
    const $ = this.$;
    const nearEnd = $.log.scrollHeight - $.log.scrollTop - $.log.clientHeight < 80;
    const lastCount = this.nodes.size;
    // The typing bubble's size: the reply grows out of it.
    const bubble = $.typing.firstElementChild as HTMLElement;
    const dots = $.typing.hidden ? null : [bubble.offsetWidth, bubble.offsetHeight];
    let reply: HTMLElement | undefined;

    // Keyed by content, so a message keeps its node when its local ID becomes the server's.
    const seen = new Map<string, number>();
    const next = new Map<string, HTMLElement>();
    let anchor: Element = $.greeting;
    for (const m of state.messages) {
      const base = `${m.notice ? 'notice' : m.role}|${m.agent ?? ''}|${m.content}`;
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      const key = `${base}|${n}`;
      let node = this.nodes.get(key);
      if (!node) {
        node = this.createMessage(m);
        // Only what arrives while the visitor is here moves; a restored conversation is just there.
        if (m.pending || lastCount) {
          if (dots && m.role === 'assistant' && !m.notice) reply = node;
          else settle(node, 'in');
        }
      }
      this.updateMessage(node, m);
      next.set(key, node);
      if (anchor.nextElementSibling !== node) anchor.after(node);
      anchor = node;
    }
    for (const [key, node] of this.nodes) if (!next.has(key)) node.remove();
    this.nodes = next;

    $.typing.hidden = !state.sending || state.escalated;
    $.restart.hidden = state.messages.length === 0;
    $.actions.hidden = !state.offerHandoff || state.closed;
    // Suggestions start a conversation, so they go once it has begun.
    $.suggestions.hidden = !this.suggestionList().length || state.messages.length > 0 || state.sending || state.needsDetails || state.closed;
    $.handoff.disabled = state.sending;
    // Taking over is announced in the transcript (a notice line), not here.
    // Told to wait: count down, and keep the send button off until then.
    const wait = Math.ceil((state.waitUntil - Date.now()) / 1000);
    clearTimeout(this.waitTimer);
    if (wait > 0) this.waitTimer = setTimeout(() => this._client && this.render(this._client.getState()), 1000);
    const notice = state.closed ? '' : wait > 0 ? this.label('wait').replace('{s}', String(wait)) : this.photoFailed ? this.label('photoFailed') : state.handoff && !state.escalated ? this.label('handoffDone') : '';
    $.notice.textContent = notice;
    $.notice.hidden = !notice;
    // Only when the bot reads pictures.
    $.photo.hidden = !state.profile?.attachments?.enabled;
    $.form.classList.toggle('photos', !$.photo.hidden);
    this.syncSend();
    // Name and email replace the message box until the visitor has given them.
    $.details.hidden = !state.needsDetails || state.closed;
    // A closed conversation is read-only: the message box gives way to "Start a new chat".
    $.closed.hidden = !state.closed;
    $.form.hidden = state.needsDetails || state.closed;
    if (state.needsDetails && !this.askedDetails) requestAnimationFrame(() => $.detailsName.focus({ preventScroll: true }));
    this.askedDetails = state.needsDetails;
    $.badge.hidden = state.unread === 0 || this.isOpen;
    $.badge.textContent = state.unread > 9 ? '9+' : String(state.unread);

    const last = state.messages[state.messages.length - 1];
    if (nearEnd || state.sending || (next.size > lastCount && last?.role === 'user')) this.scrollToEnd();
    if (reply && dots) grow(reply, dots, nearEnd ? $.log : undefined);
  }

  private createMessage(m: ChatMessage): HTMLElement {
    const node = document.createElement('div');
    if (m.notice) {
      node.setAttribute('part', 'message notice-line');
      node.setAttribute('role', 'status');
      node.className = 'msg notice-line';
      node.textContent = m.content;
      return node;
    }
    node.setAttribute('part', `message ${m.role}`);
    node.className = `msg ${m.role}${m.agent ? ' agent' : ''}`;
    if (m.agent) {
      const who = document.createElement('span');
      who.className = 'who';
      who.textContent = `${m.agent} · ${this.label('team')}`;
      node.append(who);
    }
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    // A photo sent without words has no bubble.
    bubble.hidden = !m.content;
    if (m.role === 'user') bubble.textContent = m.content;
    else bubble.innerHTML = renderMarkdown(m.content); // escaped by renderMarkdown
    node.append(bubble);
    return node;
  }

  private updateMessage(node: HTMLElement, m: ChatMessage) {
    node.classList.toggle('pending', Boolean(m.pending));
    node.querySelector('.failed')?.remove();
    node.querySelector('.sources')?.remove();
    const sources = this.hasAttribute('show-sources') || this.look().show_sources ? (m.sources ?? []).filter((s) => s.url && /^https?:\/\//.test(s.url)) : [];
    this.updateMedia(node, m);
    if (sources.length) {
      const list = document.createElement('ul');
      list.className = 'sources';
      list.setAttribute('aria-label', this.label('sources'));
      for (const s of sources.slice(0, 4)) {
        const a = document.createElement('a');
        a.href = s.url!;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        // The badge names the part of the page it opens; the whole path is its tooltip and accessible name.
        const full = s.section ? `${s.title} · ${s.section}` : s.title;
        const name = document.createElement('span');
        name.textContent = s.section?.split(' › ').pop()?.trim() || s.title.split(' | ')[0]!.trim() || s.title;
        a.title = full;
        a.setAttribute('aria-label', full);
        a.innerHTML = ICONS.link;
        a.prepend(name);
        const li = document.createElement('li');
        li.append(a);
        list.append(li);
      }
      node.append(list);
    }
    if (m.error) {
      const row = document.createElement('div');
      row.className = 'failed';
      row.setAttribute('role', 'alert');
      const text = document.createElement('span');
      text.textContent = `${this.label('notSent')} ${m.error.message}`;
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = this.label('retry');
      retry.addEventListener('click', () => void this._client?.retry(m.id));
      row.append(text, retry);
      node.append(row);
    }
  }

  private media = new WeakMap<HTMLElement, string>();

  /** The visitor's photo above their words, and the suggested products under the reply. Drawn once: a redraw would reload the pictures. */
  private updateMedia(node: HTMLElement, m: ChatMessage) {
    const photo = m.pictures?.[0]?.url;
    const products = (m.products ?? []).slice(0, 5);
    const shown = JSON.stringify([photo, products]);
    if (this.media.get(node) === shown) return;
    this.media.set(node, shown);
    node.querySelector('.photo-sent')?.remove();
    node.querySelector('.products')?.remove();
    const bubble = node.querySelector('.bubble');
    if (photo && bubble && /^(https:\/\/|data:image\/)/.test(photo)) {
      const img = picture(photo, this.label('photoSent'));
      img.className = 'photo-sent';
      img.onload = () => this.$.log.scrollHeight - this.$.log.scrollTop - this.$.log.clientHeight < 400 && this.scrollToEnd();
      bubble.before(img);
    }
    node.classList.toggle('wide', products.length > 0);
    if (!products.length || !bubble) return;
    const list = document.createElement('ul');
    list.className = 'products';
    list.setAttribute('part', 'products');
    list.setAttribute('aria-label', this.label('products'));
    list.append(...products.map((p) => this.productCard(p)));
    bubble.after(list);
  }

  private productCard(p: Product): HTMLElement {
    const li = document.createElement('li');
    const link = p.url && /^https?:\/\//.test(p.url);
    const card = document.createElement(link ? 'a' : 'div');
    card.className = 'product';
    card.setAttribute('part', 'product');
    if (link) Object.assign(card, { href: p.url, target: '_blank', rel: 'noopener noreferrer' });
    if (p.image_url && /^https:\/\//.test(p.image_url)) card.append(picture(p.image_url, ''));
    const line = (name: string, text?: string) => {
      if (!text) return;
      const el = document.createElement('span');
      el.className = name;
      el.textContent = text;
      card.append(el);
    };
    line('p-name', p.name);
    line('p-price', price(p));
    line('p-stock', p.in_stock === false ? this.label('outOfStock') : '');
    line('p-text', p.description);
    li.append(card);
    return li;
  }

  private scrollToEnd() {
    const log = this.$.log;
    requestAnimationFrame(() => (log.scrollTop = log.scrollHeight));
  }
}

/** A picture that leaves no broken frame when it can't be loaded, and tells its host nothing about the page. */
function picture(src: string, alt: string): HTMLImageElement {
  const img = document.createElement('img');
  img.referrerPolicy = 'no-referrer';
  img.decoding = 'async';
  img.alt = alt;
  img.onerror = () => img.remove();
  img.src = src;
  return img;
}

/** "$19.90" or "$12.00 – $15.00", as the visitor's language writes it. Without a currency, the bare number. */
function price(p: Product): string {
  const one = (value: string) => {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: p.currency! }).format(+value);
    } catch {
      return `${value} ${p.currency ?? ''}`.trim();
    }
  };
  if (!p.price) return '';
  return p.price_max && p.price_max !== p.price ? `${one(p.price)} – ${one(p.price_max)}` : one(p.price);
}

/** Plays a message's entrance. The class then goes, so nothing replays when the window is closed and opened again. */
function settle(node: HTMLElement, name: 'in' | 'grow') {
  node.classList.add(name);
  setTimeout(() => node.classList.remove(name), 2200);
}

/**
 * The reply the visitor was waiting for: the typing bubble grows into it where it stands, and the words fade in, in
 * order, as it opens (a character at a time in Chinese and Japanese). The whole text is there from the start, so screen
 * readers and copying get all of it.
 */
function grow(node: HTMLElement, from: number[], log?: HTMLElement) {
  const bubble = node.querySelector<HTMLElement>('.bubble')!;
  let n = 0;
  const at = (el: HTMLElement) => {
    el.classList.add('w');
    el.style.setProperty('--w', `${n}`);
    return el;
  };
  const split = (parent: Element) => {
    for (const child of [...parent.childNodes]) {
      if (child instanceof HTMLElement) {
        // Bullets and code boxes wait for their first word.
        if (child.matches('li, pre, code')) at(child);
        split(child);
      } else {
        const words = child.textContent!.match(/[\u3040-\u9fff]|[^\s\u3040-\u9fff]+\s*|\s+/g) ?? [];
        child.replaceWith(
          ...words.map((word) => {
            const span = at(document.createElement('span'));
            span.textContent = word;
            n++;
            return span;
          }),
        );
      }
    }
  };
  split(bubble);
  // However long the reply, it is all there within two seconds.
  const step = Math.min(45, 1600 / n);
  node.style.setProperty('--step', `${step}ms`);
  settle(node, 'grow');

  // The lines keep their final width while the bubble opens, so no word moves once it shows.
  const { width, height } = bubble.getBoundingClientRect();
  // No size: the window is closed.
  if (!height || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  node.style.setProperty('--full', `${width - 28}px`);
  bubble.animate({ width: [`${from[0]}px`, `${width}px`] }, { duration: 450, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  const opening = bubble.animate({ height: [`${from[1]}px`, `${height}px`] }, { duration: Math.max(450, n * step), easing: 'ease-out' });
  if (!log) return;
  // The log follows, but never pushes the start of the reply out of view, and stops if the visitor scrolls up.
  let top = 0;
  const follow = () => {
    if (log.scrollTop < top - 2) return;
    log.scrollTop += node.getBoundingClientRect().top - log.getBoundingClientRect().top - 14;
    top = log.scrollTop;
    if (opening.playState === 'running') requestAnimationFrame(follow);
  };
  follow();
}

/** Registers `<truplexy-chat>`. Runs on import; safe to call again and on the server. */
export function defineTruplexyChat(tag = TAG): void {
  if (typeof window === 'undefined' || !window.customElements || customElements.get(tag)) return;
  customElements.define(tag, tag === TAG ? TruplexyChatElement : class extends TruplexyChatElement {});
}
