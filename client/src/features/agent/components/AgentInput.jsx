import {
  AlertCircleIcon,
  CheckIcon,
  CloseIcon,
  LoaderIcon,
  MicIcon,
  SendIcon,
  StopIcon,
} from '../../../components/Icons.jsx';

export function AgentInput({ value, onChange, onSubmit, voice, isLoading = false }) {
  const {
    status,
    formattedDuration,
    errorMessage,
    startRecording,
    stopRecording,
    cancelRecording,
    resetVoiceState,
  } = voice;

  const isRecording = status === 'recording';
  const isProcessing = status === 'processing';
  const isReady = status === 'ready';
  const isError = status === 'error';

  const handleKeyDown = (event) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !isRecording &&
      !isProcessing &&
      !isLoading
    ) {
      event.preventDefault();
      onSubmit();
    }
  };

  const handleMicClick = () => {
    if (isLoading) return;
    if (isRecording) {
      stopRecording();
    } else if (!isProcessing) {
      startRecording();
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!isRecording && !isProcessing && !isLoading) {
          onSubmit();
        }
      }}
      className="space-y-2"
    >
      {/* Voice state feedback banner */}
      {isRecording && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
        >
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-rose-400 animate-pulse" />
            <span className="font-medium">Listening...</span>
            <span className="tabular-nums text-rose-300">{formattedDuration}</span>
          </div>
          <button
            type="button"
            onClick={cancelRecording}
            className="rounded px-1.5 py-0.5 text-[11px] font-medium text-rose-200 transition-colors hover:bg-rose-500/20 hover:text-white"
          >
            Cancel
          </button>
        </div>
      )}

      {isProcessing && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-sky-200"
        >
          <LoaderIcon className="h-3.5 w-3.5 animate-spin text-accent" />
          <span>Preparing audio for transcription...</span>
        </div>
      )}

      {isReady && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200"
        >
          <div className="flex items-center gap-2">
            <CheckIcon className="h-3.5 w-3.5 text-emerald-400" />
            <span>Transcript ready — review or edit before sending.</span>
          </div>
          <button
            type="button"
            onClick={resetVoiceState}
            aria-label="Dismiss transcript notice"
            className="rounded p-0.5 text-emerald-200 transition-colors hover:bg-emerald-500/20 hover:text-white"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {isError && errorMessage && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-200"
        >
          <div className="flex items-start gap-2">
            <AlertCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={resetVoiceState}
            aria-label="Dismiss voice notice"
            className="rounded p-0.5 text-amber-200 transition-colors hover:bg-amber-500/20 hover:text-white"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Composer */}
      <div
        className={`flex items-end gap-2 rounded-xl border bg-canvas/70 p-2 transition-colors ${
          isRecording
            ? 'border-rose-500/50'
            : 'border-border-subtle focus-within:border-accent/70'
        }`}
      >
        <textarea
          rows={1}
          value={value}
          disabled={isRecording || isProcessing || isLoading}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isRecording
              ? 'Recording voice input...'
              : isProcessing
                ? 'Processing audio...'
                : isLoading
                  ? 'Generating your plan...'
                  : 'Enter a goal to plan with Sarvam 105B...'
          }
          aria-label="Message Momentum Agent"
          className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent px-1.5 py-1.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none disabled:opacity-60"
        />

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Prominent microphone / stop button */}
          <button
            type="button"
            onClick={handleMicClick}
            disabled={isProcessing || isLoading}
            title={
              isRecording
                ? 'Stop recording'
                : isProcessing
                  ? 'Processing audio'
                  : 'Speak in any language (Saaras V4 integration pending)'
            }
            aria-label={
              isRecording
                ? 'Stop voice recording'
                : isProcessing
                  ? 'Processing voice input'
                  : 'Start voice recording'
            }
            aria-pressed={isRecording}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
              isRecording
                ? 'border-rose-500/60 bg-rose-500 text-white hover:bg-rose-600'
                : isProcessing
                  ? 'border-accent/40 bg-accent/15 text-accent'
                  : 'border-accent/40 bg-accent/15 text-accent hover:border-accent hover:bg-accent hover:text-white'
            }`}
          >
            {isRecording ? (
              <StopIcon className="h-4 w-4" />
            ) : isProcessing ? (
              <LoaderIcon className="h-4 w-4 animate-spin" />
            ) : (
              <MicIcon className="h-4 w-4" />
            )}
          </button>

          <button
            type="submit"
            disabled={!value.trim() || isRecording || isProcessing || isLoading}
            aria-label={isLoading ? 'Generating plan' : 'Generate plan'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading ? (
              <LoaderIcon className="h-4 w-4 animate-spin" />
            ) : (
              <SendIcon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <p className="px-1 text-[11px] text-ink-muted">
        Powered by Sarvam 105B · Voice transcription connects in the next milestone.
      </p>
    </form>
  );
}
