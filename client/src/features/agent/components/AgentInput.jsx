import {
  AlertCircleIcon,
  CheckIcon,
  CloseIcon,
  LoaderIcon,
  MicIcon,
  SendIcon,
  StopIcon,
} from "../../../components/Icons.jsx";

export function AgentInput({
  value,
  onChange,
  onSubmit,
  voice,
  isLoading = false,
  inputRef,
}) {
  const {
    status,
    formattedDuration,
    errorMessage,
    languageCode,
    recordingLimitReached,
    startRecording,
    stopRecording,
    cancelRecording,
    resetVoiceState,
  } = voice;

  const isRecording = status === "recording";
  const isStopped = status === "stopped";
  const isProcessing = status === "transcribing";
  const isReady = status === "ready";
  const isError = status === "error";

  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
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
      {isRecording && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-2 rounded-xl border border-coral/30 bg-peach-soft px-3 py-2 text-xs text-[#a13b24]"
        >
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-coral" />
            <span className="font-semibold">Listening · max 00:30</span>
            <span className="tabular-nums">{formattedDuration}</span>
          </div>
          <button
            type="button"
            onClick={cancelRecording}
            className="rounded px-1.5 py-0.5 text-[11px] font-semibold transition-colors hover:bg-coral/15"
          >
            Cancel
          </button>
        </div>
      )}

      {isStopped && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-mint-soft bg-mint-pale px-3 py-2 text-xs text-primary-deep"
        >
          {recordingLimitReached
            ? "Recording limit reached at 00:30. Transcription is starting..."
            : "Recording stopped. Preparing transcription..."}
        </div>
      )}

      {isProcessing && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-mint-soft bg-mint-pale px-3 py-2 text-xs text-primary-deep"
        >
          <LoaderIcon className="h-3.5 w-3.5 animate-spin text-primary" />
          <span>Transcribing with Saaras V4...</span>
        </div>
      )}

      {isReady && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-2 rounded-xl border border-mint-soft bg-mint-pale px-3 py-2 text-xs text-primary-deep"
        >
          <div className="flex items-center gap-2">
            <CheckIcon className="h-3.5 w-3.5 text-primary" />
            <span>
              Transcript ready{languageCode ? ` · ${languageCode}` : ""} —
              review or edit before sending.
            </span>
          </div>
          <button
            type="button"
            onClick={resetVoiceState}
            aria-label="Dismiss transcript notice"
            className="rounded p-0.5 hover:bg-mint-soft"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {isError && errorMessage && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 rounded-xl border border-coral/30 bg-peach-soft px-3 py-2 text-xs leading-relaxed text-[#a13b24]"
        >
          <div className="flex items-start gap-2">
            <AlertCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-coral" />
            <div className="min-w-0">
              <span>{errorMessage}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={resetVoiceState}
            aria-label="Dismiss voice notice"
            className="rounded p-0.5 hover:bg-coral/15"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleMicClick}
          disabled={isStopped || isProcessing || isLoading}
          title={
            isRecording
              ? "Stop recording"
              : isProcessing || isStopped
                ? "Transcribing audio"
                : "Voice input with Saaras V4"
          }
          aria-label={
            isRecording
              ? "Stop voice recording"
              : isProcessing || isStopped
                ? "Processing voice input"
                : "Start voice recording"
          }
          aria-pressed={isRecording}
          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
            isRecording
              ? "border-coral bg-coral text-white hover:bg-coral-hover"
              : "border-mint-soft bg-mint-pale text-primary-deep hover:bg-mint-soft"
          }`}
        >
          {isRecording ? (
            <StopIcon className="h-4 w-4" />
          ) : isProcessing || isStopped ? (
            <LoaderIcon className="h-4 w-4 animate-spin" />
          ) : (
            <MicIcon className="h-5 w-5" />
          )}
        </button>

        <div
          className={`flex flex-1 items-center gap-2 rounded-xl border bg-surface px-3 py-1.5 transition-colors ${
            isRecording
              ? "border-coral/50"
              : "border-border-subtle focus-within:border-primary"
          }`}
        >
          <textarea
            ref={inputRef}
            rows={1}
            value={value}
            disabled={isRecording || isStopped || isProcessing || isLoading}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isRecording
                ? "Recording voice input..."
                : isProcessing || isStopped
                  ? "Processing audio..."
                  : isLoading
                    ? "Generating your plan..."
                    : "Ask Momentum anything..."
            }
            aria-label="Ask Momentum anything"
            className="max-h-24 min-h-[44px] flex-1 resize-none bg-transparent py-1.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={
              !value.trim() ||
              isRecording ||
              isStopped ||
              isProcessing ||
              isLoading
            }
            aria-label={isLoading ? "Generating plan" : "Send message"}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-white transition-colors hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading ? (
              <LoaderIcon className="h-4 w-4 animate-spin" />
            ) : (
              <SendIcon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
