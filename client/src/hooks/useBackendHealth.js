import { useCallback, useEffect, useState } from 'react';
import { checkBackendHealth } from '../services/api.js';
import { getHealthStatus } from '../utils/healthStatus.js';

/**
 * Tracks real-time connectivity state against GET /api/health.
 * Possible statuses: 'checking' | 'connected' | 'database-disconnected' | 'unavailable'.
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

      const healthStatus = getHealthStatus(payload);
      if (healthStatus === 'connected') {
        setStatus(healthStatus);
        setServiceName(payload.service || 'momentum-api');
      } else if (healthStatus === 'database-disconnected') {
        setStatus(healthStatus);
        setServiceName(payload.service || 'momentum-api');
        setErrorMessage(
          payload.database === 'configuration_required'
            ? 'MongoDB configuration is required.'
            : 'MongoDB is disconnected.',
        );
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
    const interval = window.setInterval(() => verify(), 30000);
    return () => {
      controller.abort();
      window.clearInterval(interval);
    };
  }, [verify]);

  return {
    status,
    serviceName,
    errorMessage,
    lastCheckedAt,
    retry: () => verify(),
  };
}
