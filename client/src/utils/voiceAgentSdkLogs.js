const REDACTED_LOG_PREFIXES = [
  '[SDK] Got signed URL:',
  '[SDK] Final WebSocket URL:',
  '[SDK] Full message:',
  'Raw message:',
];
const LOG_METHODS = ['log', 'warn', 'error'];
let activeGuards = 0;
let originalMethods;
let guardedMethods;

function isSensitiveSdkLog(args) {
  const message = args[0];
  return typeof message === 'string' &&
    REDACTED_LOG_PREFIXES.some((prefix) => message.startsWith(prefix));
}

export function guardVoiceAgentSdkLogs() {
  if (activeGuards === 0) {
    originalMethods = new Map();
    guardedMethods = new Map();
    for (const method of LOG_METHODS) {
      const original = console[method];
      const guarded = function (...args) {
        if (!isSensitiveSdkLog(args)) original.apply(console, args);
      };
      originalMethods.set(method, original);
      guardedMethods.set(method, guarded);
      console[method] = guarded;
    }
  }
  activeGuards += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeGuards -= 1;
    if (activeGuards !== 0) return;
    for (const method of LOG_METHODS) {
      if (console[method] === guardedMethods.get(method)) {
        console[method] = originalMethods.get(method);
      }
    }
    originalMethods = undefined;
    guardedMethods = undefined;
  };
}
