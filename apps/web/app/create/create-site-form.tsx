'use client';

import { useActionState, useRef, useState, type KeyboardEvent } from 'react';
import { createSiteAction, type CreateSiteMode, type CreateSiteState } from './actions';

const initialState: CreateSiteState = { status: 'idle' };

const MODES: readonly CreateSiteMode[] = ['single', 'multi', 'user'];

const MODE_LABELS: Record<CreateSiteMode, string> = {
  single: 'Channel',
  multi: 'Multi-channel',
  user: 'User profile',
};

export function CreateSiteForm({ defaultChannel }: { defaultChannel: string }) {
  const [state, action, pending] = useActionState(createSiteAction, initialState);
  const [mode, setMode] = useState<CreateSiteMode>('single');
  const tabRefs = useRef<Partial<Record<CreateSiteMode, HTMLButtonElement | null>>>({});

  const activeMode = state.status === 'error' && state.mode ? state.mode : mode;
  const defaultTemplate =
    state.status === 'error' && state.templateId
      ? state.templateId
      : activeMode === 'user'
        ? 'index'
        : 'archive-grid';

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % MODES.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + MODES.length) % MODES.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = MODES.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextMode = MODES[nextIndex]!;
    setMode(nextMode);
    tabRefs.current[nextMode]?.focus();
  }

  return (
    <form className="create-form" action={action}>
      <input type="hidden" name="mode" value={mode} />
      <div className="create-mode-tabs" role="tablist" aria-label="Source type">
        {MODES.map((option, index) => (
          <button
            key={option}
            ref={(el) => {
              tabRefs.current[option] = el;
            }}
            id={`create-mode-tab-${option}`}
            type="button"
            role="tab"
            aria-selected={mode === option}
            aria-controls="create-source-panel"
            tabIndex={mode === option ? 0 : -1}
            className={mode === option ? 'is-active' : undefined}
            onClick={() => setMode(option)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
          >
            {MODE_LABELS[option]}
          </button>
        ))}
      </div>

      <div id="create-source-panel" role="tabpanel" aria-labelledby={`create-mode-tab-${mode}`}>
        <label htmlFor="channel">
          {mode === 'single' && 'ARE.NA CHANNEL'}
          {mode === 'multi' && 'ARE.NA CHANNELS (ONE PER LINE OR COMMA-SEPARATED)'}
          {mode === 'user' && 'ARE.NA USER PROFILE'}
        </label>
        {mode === 'multi' ? (
          <textarea
            id="channel"
            name="channel"
            required
            maxLength={2400}
            defaultValue={state.status === 'error' ? state.channel : defaultChannel}
            placeholder={'are.na/your-name/research\nare.na/your-name/notes'}
            aria-describedby={state.status === 'error' ? 'channel-help channel-error' : 'channel-help'}
            aria-invalid={state.status === 'error'}
          />
        ) : (
          <input
            id="channel"
            name="channel"
            type="text"
            required
            maxLength={300}
            defaultValue={state.status === 'error' ? state.channel : defaultChannel}
            placeholder={mode === 'user' ? 'are.na/your-name' : 'are.na/your-name/channel-name'}
            aria-describedby={state.status === 'error' ? 'channel-help channel-error' : 'channel-help'}
            aria-invalid={state.status === 'error'}
          />
        )}
        <p id="channel-help" className="field-help">
          {mode === 'multi'
            ? 'Up to 8 channels · derives a navigation bar automatically'
            : mode === 'user'
              ? 'Lists the user’s channels as a personal site index'
              : 'Public channels without a token · URL or channel slug'}
        </p>
      </div>

      <label htmlFor="templateId">LAYOUT</label>
      <select id="templateId" name="templateId" defaultValue={defaultTemplate} key={mode}>
        <option value="archive-grid">Archive Grid — visual masonry-style grid</option>
        <option value="portfolio">Portfolio — large plates &amp; captions</option>
        <option value="blog">Blog — single reading column with dates</option>
        <option value="index">Index — directory of channels</option>
      </select>

      <label htmlFor="apiToken">PERSONAL ARE.NA TOKEN (OPTIONAL · LOCAL ONLY)</label>
      <input
        id="apiToken"
        name="apiToken"
        type="password"
        autoComplete="off"
        spellCheck={false}
        placeholder="Paste only to preview private channels locally"
      />
      <p className="field-help">Used once during this fetch and never saved to disk or logs.</p>

      {state.status === 'error' && (
        <p id="channel-error" className="error" role="alert">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Fetching from Are.na…' : 'Create draft'} <span aria-hidden="true">↗</span>
      </button>
    </form>
  );
}
