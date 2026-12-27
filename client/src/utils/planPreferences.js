export function hoursToMinutes(value) {
  const hours = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(hours) || hours <= 0 || hours > 24 || !Number.isInteger(hours * 2)) {
    return null;
  }
  return hours * 60;
}
