import { useCallback, useEffect, useState } from 'react';
import { checkBackendHealth } from '../services/api.js';

/**
 * Tracks real-time connectivity state against GET /api/health.
 * Possible statuses: 'checking' | 'connected' | 'unavailable'.
 */
export function useBackendHealth() {
  const [status, setStatus] = useState('checking');
  const [serviceName, setServiceName] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [lastCheckedAt, setLastCheckedAt] = useState(null);

  const verify = useCallback(async (signal) => {
    setStatus('checking');
    setErrorMessage(null);

    try {
      const payload = await checkBackendHealth({ signal });
      if (signal?.aborted) return;

      if (payload?.status === 'ok') {
        setStatus('connected');
        setServiceName(payload.service || 'momentum-api');
      } else {
        setStatus('unavailable');
        setErrorMessage('Unexpected health response');
      }
    } catch (error) {
      if (signal?.aborted || error?.name === 'AbortError') {
        if (!signal?.aborted) {
          setStatus('unavailable');
          setErrorMessage('Request timed out');
        }
        return;
      }
      setStatus('unavailable');
      setErrorMessage(error?.message || 'Unable to reach backend');
    } finally {
      if (!signal?.aborted) {
        setLastCheckedAt(new Date());
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    verify(controller.signal);
    return () => controller.abort();
  }, [verify]);

  return {
    status,
    serviceName,
    errorMessage,
    lastCheckedAt,
    retry: () => verify(),
  };
}
