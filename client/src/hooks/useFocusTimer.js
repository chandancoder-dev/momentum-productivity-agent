import { useCallback, useEffect, useState } from 'react';

const DEFAULT_DURATION_MINUTES = 25;

/**
 * Dedicated countdown timer hook for Momentum Focus Sessions.
 * Tracks idle/running/paused/completed states and accumulated focus seconds.
 */
export function useFocusTimer({
  initialMinutes = DEFAULT_DURATION_MINUTES,
  onSessionComplete,
} = {}) {
  const [durationMinutes, setDurationMinutes] = useState(initialMinutes);
  const [secondsLeft, setSecondsLeft] = useState(initialMinutes * 60);
  const [status, setStatus] = useState('idle'); // 'idle' | 'running' | 'paused' | 'completed'
  const [elapsedFocusSeconds, setElapsedFocusSeconds] = useState(0);
  const [completedSessions, setCompletedSessions] = useState(0);

  useEffect(() => {
    if (status !== 'running') return undefined;

    const intervalId = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setStatus('completed');
          setCompletedSessions((count) => count + 1);
          setElapsedFocusSeconds((total) => total + 1);
          if (onSessionComplete) onSessionComplete();
          return 0;
        }
        setElapsedFocusSeconds((total) => total + 1);
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [status, onSessionComplete]);

  const start = useCallback(() => {
    if (status === 'completed') {
      setSecondsLeft(durationMinutes * 60);
    }
    setStatus('running');
  }, [status, durationMinutes]);

  const pause = useCallback(() => {
    if (status === 'running') {
      setStatus('paused');
    }
  }, [status]);

  const resume = useCallback(() => {
    if (status === 'paused' && secondsLeft > 0) {
      setStatus('running');
    }
  }, [status, secondsLeft]);

  const reset = useCallback(() => {
    setStatus('idle');
    setSecondsLeft(durationMinutes * 60);
  }, [durationMinutes]);

  const selectDuration = useCallback((minutes) => {
    setDurationMinutes(minutes);
    setSecondsLeft(minutes * 60);
    setStatus('idle');
  }, []);

  const totalSeconds = durationMinutes * 60;
  const progress = totalSeconds > 0 ? Math.min(1, Math.max(0, (totalSeconds - secondsLeft) / totalSeconds)) : 0;

  const formattedTime = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60,
  ).padStart(2, '0')}`;

  return {
    durationMinutes,
    secondsLeft,
    totalSeconds,
    progress,
    formattedTime,
    status,
    elapsedFocusSeconds,
    completedSessions,
    start,
    pause,
    resume,
    reset,
    selectDuration,
  };
}
