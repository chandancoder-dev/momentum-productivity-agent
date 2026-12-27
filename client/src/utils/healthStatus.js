export function getHealthStatus(payload) {
  if (payload?.status !== 'ok') return 'unavailable';
  return payload.database === 'connected' ? 'connected' : 'database-disconnected';
}
