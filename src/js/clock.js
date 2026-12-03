// Local preview: add ?daysAhead=1 to the URL for tomorrow; remove it for real time.
const daysAhead = Number(new URLSearchParams(location.search).get('daysAhead'));

const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

export function now() {
  return Date.now() + (isLocal && Number.isFinite(daysAhead) ? daysAhead * 86400000 : 0);
}
