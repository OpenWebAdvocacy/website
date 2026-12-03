import { now as currentTime } from './clock.js';

const letterBanner = document.querySelector('.eu-campaign--last-day');
const letterDeadline = Date.parse(document.querySelector('.campaign-banner time')?.dateTime);

if (letterBanner && Number.isFinite(letterDeadline)) {
  const clock = letterBanner.querySelector('.campaign-banner__clock');
  const countdown = clock.querySelector('[role="timer"]');
  const time = clock.querySelector('.campaign-banner__time');
  const fraction = clock.querySelector('.campaign-banner__fraction');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame;
  let timeout;
  let lastSecond;
  let inViewport = true;

  function updateLetterCountdown() {
    const remaining = letterDeadline - currentTime();
    if (remaining <= 0) {
      letterBanner.hidden = true;
      return;
    }
    if (!inViewport) {
      timeout = setTimeout(updateLetterCountdown, Math.min(remaining, 2147483647));
      return;
    }

    const seconds = Math.floor(remaining / 1000);
    if (seconds !== lastSecond) {
      lastSecond = seconds;
      const values = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
      time.textContent = values.map(value => String(value).padStart(2, '0')).join(':');
      const duration = values.map((value, index) => {
        const unit = ['hour', 'minute', 'second'][index];
        return `${value} ${unit}${value === 1 ? '' : 's'}`;
      }).join(', ');
      countdown.setAttribute('aria-label', `Time left to sign: ${duration}`);
    }
    letterBanner.hidden = false;
    clock.hidden = false;

    if (reducedMotion.matches) {
      timeout = setTimeout(updateLetterCountdown, Math.min(remaining, (remaining % 1000) + 1));
    } else {
      fraction.textContent = '.' + String(Math.floor((remaining % 1000) / 10)).padStart(2, '0');
      frame = requestAnimationFrame(updateLetterCountdown);
    }
  }

  function refreshLetterCountdown() {
    cancelAnimationFrame(frame);
    clearTimeout(timeout);
    fraction.hidden = reducedMotion.matches;
    if (!document.hidden) updateLetterCountdown();
  }

  reducedMotion.addEventListener('change', refreshLetterCountdown);
  document.addEventListener('visibilitychange', refreshLetterCountdown);
  window.addEventListener('pageshow', refreshLetterCountdown);
  refreshLetterCountdown();

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      inViewport = entries[entries.length - 1].isIntersecting;
      refreshLetterCountdown();
    });
    observer.observe(letterBanner);
  }
}
