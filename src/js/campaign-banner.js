import { now as currentTime } from './clock.js';

const banner = document.querySelector('.campaign-banner');

if (banner) {
  const deadline = Date.parse(banner.querySelector('time').dateTime);
  const title = banner.querySelector('.campaign-banner__title');
  const closingDate = banner.querySelector('.campaign-banner__deadline');
  const letterLink = banner.querySelector('.campaign-banner__sign');
  const clock = banner.querySelector('.campaign-banner__clock');
  const countdown = clock.querySelector('[role="timer"]');
  const label = countdown.getAttribute('aria-label');
  const time = clock.querySelector('.campaign-banner__time');
  const fraction = clock.querySelector('.campaign-banner__fraction');

  const elapsed = banner.querySelector('.campaign-banner__elapsed');
  const count = elapsed.querySelector('.campaign-banner__count');
  const start = Date.parse(elapsed.dataset.start);
  const language = document.documentElement.lang;
  const numberFormat = new Intl.NumberFormat(language);
  const units = ['hour', 'minute', 'second'].map(
    unit => new Intl.NumberFormat(language, {style: 'unit', unit, unitDisplay: 'long'})
  );
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // Use the Brussels calendar date so all visitors see the same elapsed day.
  const brusselsDate = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Brussels',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  let frame;
  let timer;
  let lastSecond;
  let inViewport = true;

  async function rollDays(total) {
    if (!total || reducedMotion.matches || document.hidden || !inViewport) return;

    // Hold at zero while the page settles, using the final number for its width.
    const number = count.parentElement;
    number.dataset.pending = '';
    if (document.readyState !== 'complete') {
      await new Promise(resolve => {
        window.addEventListener('load', resolve, {once: true});
      });
    }
    await document.fonts.ready;
    await new Promise(resolve => setTimeout(resolve, 500));
    delete number.dataset.pending;
    if (
      banner.hidden || reducedMotion.matches || document.hidden || !inViewport ||
      count.textContent !== numberFormat.format(total)
    ) return;

    const dial = document.createElement('span');
    dial.className = 'campaign-banner__dial';
    dial.setAttribute('aria-hidden', 'true');
    const wheels = [];
    const separators = [];
    for (const character of count.textContent) {
      const wheel = document.createElement('span');
      wheel.className = 'campaign-banner__wheel';
      const strip = document.createElement('span');
      wheel.append(strip);
      dial.append(wheel);
      if (/\d/.test(character)) {
        strip.textContent = '0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0';
        wheels.push(strip);
      } else {
        strip.textContent = character;
        separators.push({strip, precedingDigits: wheels.length});
      }
    }

    count.classList.add('campaign-banner__count--rolling');
    count.after(dial);
    const started = performance.now();
    function advance(now) {
      if (!dial.isConnected) return;
      const progress = document.hidden || banner.hidden || reducedMotion.matches || !inViewport
        ? 1
        : Math.min(1, Math.max(0, (now - started) / 3200));

      // Wheel speed peaks early and tapers continuously to zero.
      const remaining = (1 - progress) ** 7 * (1 + 7 * progress);
      const value = total * (1 - remaining);
      for (const {strip, precedingDigits} of separators) {
        const threshold = 10 ** (wheels.length - precedingDigits);
        // Roll the separator into view alongside the leading digit.
        const offset = Math.min(1, Math.max(0, threshold - value));
        strip.style.transform = `translateY(${offset}em)`;
      }
      wheels.forEach((strip, index) => {
        const place = 10 ** (wheels.length - index - 1);
        strip.parentElement.style.visibility =
          place === 1 || value > place - 1 ? 'visible' : 'hidden';
        strip.style.clipPath = place > 1 && value < place ? 'inset(1em 0 0)' : '';
        const digit = Math.floor(value / place) % 10;
        // The next wheel engages only during the last unit before a carry.
        const carry = Math.max(0, (value % place) - (place - 1));
        strip.style.transform = `translateY(-${digit + carry}em)`;
      });
      if (progress < 1) {
        requestAnimationFrame(advance);
      } else {
        dial.remove();
        count.classList.remove('campaign-banner__count--rolling');
      }
    }
    advance(started);
  }

  function updateDays(now) {
    const calendarDay = Date.parse(brusselsDate.format(now) + 'T00:00:00Z');
    const days = Math.max(0, (calendarDay - start) / 86400000);
    const formatted = numberFormat.format(days);
    if (count.textContent !== formatted) {
      const firstVisit = elapsed.hidden;
      if (!firstVisit) {
        elapsed.querySelector('.campaign-banner__dial')?.remove();
        count.classList.remove('campaign-banner__count--rolling');
      }
      count.textContent = formatted;
      elapsed.hidden = false;
      if (firstVisit) rollDays(days);
    }
  }

  function tick() {
    const now = currentTime();
    const remaining = deadline - now;
    if (remaining <= 0) {
      banner.classList.add('campaign-banner--expired');
      title.textContent = title.dataset.expiredTitle;
      banner.setAttribute('aria-label', title.textContent);
      closingDate.hidden = true;
      clock.hidden = true;
      letterLink.querySelector('.campaign-banner__button-label').textContent = letterLink.dataset.readLabel;
      updateDays(now);
      timer = setTimeout(tick, 60000 - (now % 60000));
      return;
    }
    if (!inViewport) {
      timer = setTimeout(tick, Math.min(remaining, 2147483647));
      return;
    }

    const seconds = Math.floor(remaining / 1000);
    if (seconds !== lastSecond) {
      lastSecond = seconds;
      const values = [
        Math.floor(seconds / 3600),
        Math.floor(seconds / 60) % 60,
        seconds % 60
      ];
      time.textContent = values.map(value => String(value).padStart(2, '0')).join(':');
      const duration = values.map((value, index) => units[index].format(value)).join(' ');
      countdown.setAttribute('aria-label', `${label} ${duration}`);
      updateDays(now);
      clock.hidden = false;
    }

    if (reducedMotion.matches) {
      timer = setTimeout(tick, Math.min(remaining, (remaining % 1000) + 1));
    } else {
      const hundredths = Math.floor((remaining % 1000) / 10);
      fraction.textContent = '.' + String(hundredths).padStart(2, '0');
      frame = requestAnimationFrame(tick);
    }
  }

  function refresh() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    fraction.hidden = reducedMotion.matches;
    if (!document.hidden) tick();
  }

  reducedMotion.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
  refresh();

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      inViewport = entries[entries.length - 1].isIntersecting;
      refresh();
    });
    observer.observe(banner);
  }
}
