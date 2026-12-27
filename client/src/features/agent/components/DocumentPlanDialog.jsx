import { useEffect, useRef, useState } from 'react';
import { CloseIcon, LoaderIcon } from '../../../components/Icons.jsx';
import { generateAgentPlan, getDocumentParseStatus, submitDocumentParse } from '../../../services/api.js';
import { formatDocumentFileSize, validateDocumentSelection } from '../../../utils/documentFile.js';
import { hoursToMinutes } from '../../../utils/planPreferences.js';
import { DOCUMENT_LANGUAGES, PLAN_OUTPUT_LANGUAGES } from '../../../utils/supportedLanguages.js';

function wait(milliseconds, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Request cancelled', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(done, milliseconds);
    function done() {
      signal.removeEventListener('abort', cancel);
      resolve();
    }
    function cancel() {
      window.clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      reject(new DOMException('Request cancelled', 'AbortError'));
    }
    signal.addEventListener('abort', cancel, { once: true });
  });
}

function friendlyError(error) {
  if (error?.retryAfterSeconds) {
    return `Document AI is busy. Please wait about ${error.retryAfterSeconds} seconds, then try again.`;
  }
  return error?.message || 'Momentum could not process this document. Please try again.';
}

export function DocumentPlanDialog({ onClose, onPlanCreated }) {
  const [file, setFile] = useState(null);
  const [documentLanguage, setDocumentLanguage] = useState('en-IN');
  const [contentType, setContentType] = useState('mixed');
  const [step, setStep] = useState('upload');
  const [parseStatus, setParseStatus] = useState('');
  const [parseWarning, setParseWarning] = useState('');
  const [documentName, setDocumentName] = useState('');
  const [extractedText, setExtractedText] = useState('');
  const [goal, setGoal] = useState('');
  const [days, setDays] = useState('5');
  const [dailyHours, setDailyHours] = useState('1');
  const [planLanguage, setPlanLanguage] = useState('en-IN');
  const [error, setError] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const requestControllerRef = useRef(null);
  const fileInputRef = useRef(null);
  const idempotencyKeyRef = useRef(null);

  useEffect(() => {
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      requestControllerRef.current?.abort();
    };
  }, []);

  const chooseFile = (nextFile) => {
    setError('');
    setParseWarning('');
    setExtractedText('');
    setStep('upload');
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!nextFile) {
      setFile(null);
      idempotencyKeyRef.current = null;
      return;
    }
    const validation = validateDocumentSelection(nextFile);
    if (!validation.valid) {
      setFile(null);
      idempotencyKeyRef.current = null;
      setError(validation.message);
      return;
    }
    setFile(nextFile);
    idempotencyKeyRef.current = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    setDocumentName(nextFile.name);
    setGoal(`Create a study plan from ${nextFile.name}`);
  };

  const handleParse = async () => {
    if (!file || isParsing) return;
    const controller = new AbortController();
    requestControllerRef.current = controller;
    setIsParsing(true);
    setError('');
    setParseWarning('');
    setParseStatus('Uploading your document securely…');
    try {
      const submitted = await submitDocumentParse(
        { file, language: documentLanguage, contentType },
        { signal: controller.signal, idempotencyKey: idempotencyKeyRef.current },
      );
      setDocumentName(submitted.filename || file.name);
      const startedAt = Date.now();
      let nextWaitSeconds = 2;
      while (!controller.signal.aborted) {
        if (Date.now() - startedAt > 5 * 60 * 1000) {
          throw new Error('Document parsing is taking longer than expected. You can try again later.');
        }
        setParseStatus('Sarvam Vision is reading the pages…');
        await wait(nextWaitSeconds * 1000, controller.signal);
        let result;
        try {
          result = await getDocumentParseStatus(submitted.jobId, { signal: controller.signal });
        } catch (statusError) {
          if (statusError?.status === 429 && statusError?.retryAfterSeconds) {
            nextWaitSeconds = Math.max(2, Math.min(30, statusError.retryAfterSeconds));
            setParseStatus(`Sarvam is busy. Checking again in ${nextWaitSeconds} seconds…`);
            continue;
          }
          throw statusError;
        }
        if (result.status === 'completed' || result.status === 'partially_completed') {
          setExtractedText(result.content || '');
          setParseWarning(result.warning || '');
          setDocumentName(result.filename || submitted.filename || file.name);
          setFile(null);
          if (fileInputRef.current) fileInputRef.current.value = '';
          setStep('review');
          setParseStatus(result.status === 'partially_completed'
            ? 'Parsing finished with some unreadable sections.'
            : 'Extraction complete. Review the text before continuing.');
          return;
        }
        nextWaitSeconds = Math.max(2, Math.min(10, Number(result.retryAfterSeconds) || 3));
        const progress = result.progress;
        setParseStatus(
          progress?.pagesTotal
            ? `Parsing document — ${progress.pagesProcessed || 0} of ${progress.pagesTotal} pages processed…`
            : 'Sarvam Vision is reading the pages…',
        );
      }
    } catch (requestError) {
      if (requestError?.name === 'AbortError') {
        setError('Waiting for parsing stopped. The submitted job may continue processing; choose the document again to restart.');
      } else {
        setError(friendlyError(requestError));
      }
    } finally {
      if (requestControllerRef.current === controller) requestControllerRef.current = null;
      setIsParsing(false);
    }
  };

  const handleGenerate = async (event) => {
    event.preventDefault();
    const dayCount = Number(days);
    const minutes = hoursToMinutes(dailyHours);
    if (isGenerating || !goal.trim() || !extractedText.trim()) return;
    if (!Number.isInteger(dayCount) || dayCount < 1 || dayCount > 30) {
      setError('Choose a plan duration from 1 to 30 days.');
      return;
    }
    if (minutes === null) {
      setError('Enter more than 0 and up to 24 hours in half-hour increments.');
      return;
    }

    setIsGenerating(true);
    setError('');
    try {
      const response = await generateAgentPlan({
        goal: `${goal.trim()} Create a study plan for exactly ${dayCount} days from the reviewed material in ${documentName}.`,
        languageCode: planLanguage,
        dailyAvailableMinutes: minutes,
        referenceMaterial: extractedText,
      });
      if (!response?.plan || !Array.isArray(response.plan.tasks)) {
        throw new Error('Momentum received an incomplete plan response. Nothing was saved.');
      }
      onPlanCreated(response);
      setStep('done');
    } catch (requestError) {
      setError(friendlyError(requestError));
    } finally {
      setIsGenerating(false);
    }
  };

  const close = () => {
    if (isGenerating) return;
    requestControllerRef.current?.abort();
    onClose();
  };

  const extractedLength = [...extractedText].length;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto overscroll-contain bg-ink/45 p-3 backdrop-blur-[2px] sm:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="document-plan-title"
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-xl"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border-subtle bg-mint-pale px-5 py-4 sm:px-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary-deep">Document to plan</p>
            <h2 id="document-plan-title" className="mt-1 text-lg font-bold text-ink">Create Plan from Notes</h2>
            <p className="mt-1 text-xs text-ink-secondary">Upload, review the extracted notes, then choose how to study them.</p>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={isGenerating}
            aria-label="Close notes to plan"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-secondary hover:bg-mint-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </header>

        <div className="scroll-region min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
          <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
            {['Upload', 'Review', 'Plan'].map((label, index) => {
              const active = (step === 'upload' && index === 0) || (step === 'review' && index === 1) || (['configure', 'generating', 'done'].includes(step) && index === 2);
              return <span key={label} className={`rounded-full px-3 py-1.5 ${active ? 'bg-mint-soft text-primary-deep' : 'bg-canvas text-ink-muted'}`}>{index + 1}. {label}</span>;
            })}
          </div>

          {step === 'upload' && (
            <div className="space-y-4">
              <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-mint-soft bg-mint-pale/50 px-5 py-6 text-center transition-colors hover:border-primary">
                <span className="text-sm font-semibold text-ink">Choose study material</span>
                <span className="mt-1 text-xs text-ink-secondary">PDF, PNG, JPG/JPEG, TIFF, or DOCX · up to 100 MiB</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff,.docx,application/pdf,image/png,image/jpeg,image/tiff,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(event) => chooseFile(event.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>

              {file && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">{file.name}</p>
                    <p className="text-[11px] text-ink-secondary">{formatDocumentFileSize(file.size)}</p>
                  </div>
                  <button type="button" onClick={() => chooseFile(null)} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-secondary hover:bg-surface">Remove</button>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="block text-[11px] font-semibold text-ink">Document language</span>
                  <select value={documentLanguage} onChange={(event) => { setDocumentLanguage(event.target.value); idempotencyKeyRef.current = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`; }} disabled={isParsing} className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-xs text-ink focus:border-primary focus:outline-none">
                    {DOCUMENT_LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="block text-[11px] font-semibold text-ink">Text type</span>
                  <select value={contentType} onChange={(event) => { setContentType(event.target.value); idempotencyKeyRef.current = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`; }} disabled={isParsing} className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-xs text-ink focus:border-primary focus:outline-none">
                    <option value="mixed">Mixed — printed and handwritten</option>
                    <option value="printed">Printed</option>
                    <option value="handwritten">Handwritten</option>
                  </select>
                </label>
              </div>

              {isParsing ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-mint-soft bg-mint-pale px-3.5 py-3" role="status" aria-live="polite">
                  <span className="flex items-center gap-2 text-xs font-medium text-primary-deep"><LoaderIcon className="h-4 w-4 animate-spin" />{parseStatus}</span>
                  <button type="button" onClick={() => requestControllerRef.current?.abort()} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-secondary hover:bg-surface">Stop waiting</button>
                </div>
              ) : (
                <button type="button" onClick={handleParse} disabled={!file} className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-50">Extract Notes</button>
              )}
            </div>
          )}

          {step === 'review' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border-subtle bg-canvas px-3.5 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-ink-muted">Document</p>
                <p className="mt-1 truncate text-xs font-semibold text-ink">{documentName}</p>
                <p className="mt-1 text-[11px] text-primary-deep">{parseStatus}</p>
              </div>
              {parseWarning && <p className="rounded-xl border border-amber-warm/30 bg-amber-warm/10 px-3.5 py-3 text-xs text-ink-secondary" role="status">{parseWarning}</p>}
              <p className="text-xs text-ink-secondary">OCR can misread unclear handwriting. Review and correct the extracted text before creating a plan.</p>
              <label className="block space-y-1.5">
                <span className="text-[11px] font-semibold text-ink">Extracted content · {extractedLength.toLocaleString()} characters</span>
                <textarea value={extractedText} onChange={(event) => setExtractedText(event.target.value)} rows={12} className="scroll-region w-full resize-y rounded-xl border border-border-subtle bg-surface px-3 py-3 font-mono text-xs leading-relaxed text-ink focus:border-primary focus:outline-none" />
              </label>
              <div className="sticky bottom-0 -mx-5 flex flex-wrap justify-between gap-2 border-t border-border-subtle bg-surface/95 px-5 pb-1 pt-3 backdrop-blur-sm sm:-mx-6 sm:px-6">
                <button type="button" onClick={() => { setStep('upload'); setFile(null); setExtractedText(''); }} className="rounded-xl border border-border-subtle px-4 py-2.5 text-xs font-semibold text-ink-secondary hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Choose another document</button>
                <button type="button" onClick={() => setStep('configure')} disabled={!extractedText.trim()} className="rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50">Continue to plan settings</button>
              </div>
            </div>
          )}

          {['configure', 'generating'].includes(step) && (
            <form onSubmit={handleGenerate} className="space-y-4">
              <div className="rounded-xl border border-border-subtle bg-canvas px-3.5 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-ink-muted">Reviewed material</p>
                <p className="mt-1 truncate text-xs font-semibold text-ink">{documentName}</p>
                <p className="mt-1 text-[11px] text-ink-secondary">{extractedLength.toLocaleString()} characters · document text is sent with the plan request and is not stored separately.</p>
              </div>
              {extractedLength > 12000 && <p className="rounded-xl border border-amber-warm/30 bg-amber-warm/10 px-3.5 py-3 text-xs text-ink-secondary">The reviewed material exceeds the planner's 12,000-character safe limit. Edit it down before generating; Momentum will not truncate it automatically.</p>}
              <label className="block space-y-1.5">
                <span className="text-[11px] font-semibold text-ink">Goal or intended outcome</span>
                <input value={goal} onChange={(event) => setGoal(event.target.value)} maxLength={700} required disabled={isGenerating} className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-xs text-ink focus:border-primary focus:outline-none disabled:opacity-60" placeholder="Complete my JavaScript study notes" />
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1.5"><span className="block text-[11px] font-semibold text-ink">Duration (days)</span><input type="number" min="1" max="30" step="1" value={days} onChange={(event) => setDays(event.target.value)} disabled={isGenerating} className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-xs text-ink" /></label>
                <label className="space-y-1.5"><span className="block text-[11px] font-semibold text-ink">Hours per day</span><input type="number" min="0.5" max="24" step="0.5" value={dailyHours} onChange={(event) => setDailyHours(event.target.value)} disabled={isGenerating} inputMode="decimal" className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-xs text-ink focus:border-primary focus:outline-none" /></label>
                <label className="space-y-1.5"><span className="block text-[11px] font-semibold text-ink">Plan language</span><select value={planLanguage} onChange={(event) => setPlanLanguage(event.target.value)} disabled={isGenerating} className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-xs text-ink focus:border-primary focus:outline-none">{PLAN_OUTPUT_LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label>
              </div>
              {isGenerating && <p className="flex items-center gap-2 rounded-xl bg-mint-pale px-3.5 py-3 text-xs font-medium text-primary-deep" role="status"><LoaderIcon className="h-4 w-4 animate-spin" />Sarvam 105B is creating and saving your study plan…</p>}
              <div className="sticky bottom-0 -mx-5 flex flex-wrap justify-between gap-2 border-t border-border-subtle bg-surface/95 px-5 pb-1 pt-3 backdrop-blur-sm sm:-mx-6 sm:px-6">
                <button type="button" onClick={() => setStep('review')} disabled={isGenerating} className="rounded-xl border border-border-subtle px-4 py-2.5 text-xs font-semibold text-ink-secondary hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50">Back to extracted text</button>
                <button type="submit" disabled={isGenerating || !goal.trim() || !extractedText.trim() || extractedLength > 12000} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50">{isGenerating && <LoaderIcon className="h-4 w-4 animate-spin" />}{isGenerating ? 'Generating…' : 'Generate Plan from Notes'}</button>
              </div>
            </form>
          )}

          {step === 'done' && (
            <div className="rounded-2xl border border-mint-soft bg-mint-pale px-5 py-6 text-center">
              <h3 className="text-sm font-bold text-primary-deep">Your plan is saved</h3>
              <p className="mt-2 text-xs leading-relaxed text-ink-secondary">The plan and tasks are now available in Saved Plans and the task dashboard. You can listen to it using the plan's audio controls.</p>
              <button type="button" onClick={onClose} className="mt-4 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-deep">Return to Momentum</button>
            </div>
          )}

          {error && <p className="rounded-xl border border-coral/30 bg-peach-soft px-3.5 py-3 text-xs text-[#a13b24]" role="alert">{error}</p>}
        </div>
      </section>
    </div>
  );
}
