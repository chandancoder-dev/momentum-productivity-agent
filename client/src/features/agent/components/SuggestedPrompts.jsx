export function SuggestedPrompts({ prompts, onSelectPrompt }) {
  return (
    <div>
      <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
        Suggested prompts
      </p>
      <div className="flex flex-wrap gap-1.5">
        {prompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onSelectPrompt(prompt)}
            className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-left text-xs text-ink-secondary transition-colors hover:border-accent/60 hover:bg-surface-elevated hover:text-ink"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}
