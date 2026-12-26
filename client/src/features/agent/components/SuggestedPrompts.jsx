export function SuggestedPrompts({ prompts, onSelectPrompt }) {
  const visiblePrompts = prompts.slice(0, 2);

  if (visiblePrompts.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label="Suggested prompts">
      {visiblePrompts.map((prompt) => (
        <button
          key={prompt}
          type="button"
          onClick={() => onSelectPrompt(prompt)}
          className="rounded-full border border-border-subtle bg-canvas px-3 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:border-primary/40 hover:bg-mint-pale hover:text-primary-deep"
        >
          {prompt}
        </button>
      ))}
    </div>
  );
}
