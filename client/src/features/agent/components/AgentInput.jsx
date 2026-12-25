import { MicIcon, SendIcon } from '../../../components/Icons.jsx';

export function AgentInput({ value, onChange, onSubmit, onMicNotice }) {
  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="space-y-2"
    >
      <div className="flex items-end gap-2 rounded-xl border border-border-subtle bg-canvas/70 p-2 focus-within:border-accent/70 transition-colors">
        <textarea
          rows={1}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message Momentum Agent..."
          aria-label="Message Momentum Agent"
          className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent px-1.5 py-1.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
        />

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onMicNotice}
            title="Voice input (Sarvam AI milestone)"
            aria-label="Voice input coming in a future milestone"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
          >
            <MicIcon className="h-4 w-4" />
          </button>

          <button
            type="submit"
            disabled={!value.trim()}
            aria-label="Send message"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            <SendIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      <p className="px-1 text-[11px] text-ink-muted">
        Preview mode · Live Sarvam AI responses connect in the next milestone.
      </p>
    </form>
  );
}
