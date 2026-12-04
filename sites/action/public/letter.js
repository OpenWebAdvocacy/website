(() => {
'use strict';

const letterUrl = 'https://action.open-web-advocacy.org/';
const shareTitle = 'Open letter to the European Commission on browser competition on iOS';
const suggestedPosts = [
  'Read the open letter calling on the European Commission to enforce the Digital Markets Act and open iOS to competing browser engines.',
  'Your phone, your browser, your choice.\n\nA web that can do more.\n\nRead the open letter asking the EU to open iOS to competing browser engines.',
  '“For everything else there is always the open Internet.” - Apple\n\nIt\'s time to make that a reality by giving the web a fair chance to compete with the App Store.\n\nRead the open letter asking the EU to open iOS to competing browser engines.'
];

function elapsedDays(now) {
  const day = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(now);
  return Math.max(0, Math.round((Date.parse(day) - Date.UTC(2024, 2, 7)) / 86400000));
}

function setupDayCounter() {
  const count = document.querySelector('.elapsed-count');
  if (!count) return;
  const number = count.parentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let animation;
  let total;
  let timer;
  function refresh() {
    const next = elapsedDays(Date.now());
    if (next === total) return;
    animation?.abort();
    delete number.dataset.pending;
    total = next;
    count.textContent = total.toLocaleString('en-GB');
  }
  async function animate() {
    animation = new AbortController();
    const {signal} = animation;
    try {
      if (!total || motion.matches || document.hidden) return;
      number.dataset.pending = '';
      if (document.readyState !== 'complete') {
        await new Promise(resolve => window.addEventListener('load', resolve, {once:true}));
      }
      await document.fonts.ready;
      await new Promise(resolve => setTimeout(resolve, 500));
      if (!signal.aborted && !document.hidden && !motion.matches) rollDays(count, total, signal);
    } finally {
      delete number.dataset.pending;
    }
  }
  function resume() {
    clearInterval(timer);
    refresh();
    if (!document.hidden) timer = setInterval(refresh, 60000);
    else animation?.abort();
  }
  motion.addEventListener('change', () => {
    if (motion.matches) {
      animation?.abort();
      delete number.dataset.pending;
    }
  });
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow', resume);
  window.addEventListener('pagehide', () => {clearInterval(timer); animation?.abort();});
  resume();
  void animate();
}

function setupSharing() {
  const dialog = document.querySelector('.share-kit');
  const trigger = document.querySelector('.share-kit-open');
  const copy = document.querySelector('.copy-link');
  if (!dialog || !trigger || !copy) return;
  const copyStatus = document.querySelector('.copy-link-status');
  let resetCopy;
  copy.hidden = false;
  trigger.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(letterUrl);
      copy.querySelector('span').textContent = 'Link copied';
      copy.dataset.copied = '';
      copyStatus.classList.add('sr-only');
      copyStatus.textContent = 'Link copied. Share the letter with your network.';
      clearTimeout(resetCopy);
      resetCopy = setTimeout(() => {
        copy.querySelector('span').textContent = 'Copy link';
        delete copy.dataset.copied;
      }, 2500);
    } catch {
      copyStatus.classList.remove('sr-only');
      copyStatus.textContent = `Copy this link: ${letterUrl}`;
    }
  });

  const preview = dialog.querySelector('.kit-post-text');
  const editor = dialog.querySelector('.kit-post-editor');
  const status = dialog.querySelector('.share-result');
  const device = dialog.querySelector('.share-device');
  const previous = dialog.querySelector('.kit-prev');
  const next = dialog.querySelector('.kit-next');
  const drafts = new Map();
  let index = 0;
  let shareData;
  let post;
  function updateDestinations(text) {
    shareData = {title:shareTitle, text, url:letterUrl};
    post = text ? text + '\n\n' + letterUrl : letterUrl;
    device.hidden = !navigator.share || (navigator.canShare && !navigator.canShare(shareData));
    const url = encodeURIComponent(letterUrl);
    const caption = encodeURIComponent(text);
    const fullPost = encodeURIComponent(post);
    const targets = {
      bluesky:'https://bsky.app/intent/compose?text='+fullPost,
      mastodon:'https://share.joinmastodon.org/#text='+fullPost,
      linkedin:'https://www.linkedin.com/feed/?shareActive=true&text='+fullPost,
      x:'https://twitter.com/intent/tweet?text='+fullPost,
      facebook:'https://www.facebook.com/sharer/sharer.php?u='+url,
      threads:'https://www.threads.com/intent/post?text='+fullPost,
      reddit:'https://www.reddit.com/submit?url='+url+'&title='+encodeURIComponent((text === suggestedPosts[0] ? shareTitle : text.split('\n')[0]) || shareTitle),
      whatsapp:'https://wa.me/?text='+fullPost,
      telegram:'https://t.me/share/url?url='+url+'&text='+caption,
      line:'https://line.me/R/share?text='+fullPost,
      envelope:'mailto:?subject='+encodeURIComponent(shareTitle)+'&body='+fullPost
    };
    for (const link of dialog.querySelectorAll('.kit-links a')) {
      const icon = link.querySelector('use').getAttribute('href').slice('#icon-'.length);
      link.href = targets[icon];
    }
  }
  function showPost(position) {
    index = position;
    previous.disabled = index === 0;
    next.disabled = index === suggestedPosts.length - 1;
    dialog.querySelector('.kit-post-count').textContent = `${index+1} of ${suggestedPosts.length}`;
    status.textContent = '';
    const text = drafts.get(index) ?? suggestedPosts[index];
    editor.replaceChildren(...text.split('\n\n').map(paragraph => {
      const p = document.createElement('p');
      p.textContent = paragraph;
      return p;
    }));
    updateDestinations(text);
  }
  editor.addEventListener('input', () => {
    const text = editor.innerText.trim();
    if (text === suggestedPosts[index]) drafts.delete(index);
    else drafts.set(index, text);
    status.textContent = '';
    updateDestinations(text);
  });
  previous.addEventListener('click', () => showPost(index-1));
  next.addEventListener('click', () => showPost(index+1));
  dialog.querySelector('.kit-edit-post').addEventListener('click', () => editor.focus());
  function selectPost() {
    preview.focus();
    const range = document.createRange();
    range.selectNodeContents(preview);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Select Copy to copy the highlighted post and link.';
  }
  dialog.querySelector('.copy-post').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(post);
      status.textContent = 'Post and link copied.';
    } catch {selectPost();}
  });
  device.addEventListener('click', async () => {
    try {await navigator.share(shareData);}
    catch(error) {if (error.name !== 'AbortError') selectPost();}
  });
  const open = () => {
    status.textContent = '';
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  };
  trigger.addEventListener('click', open);
  dialog.querySelector('.kit-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (['#share-campaign','#share-kit'].includes(location.hash)) {
      history.replaceState(history.state, '', location.pathname+location.search);
    }
    trigger.focus();
  });
  const openLinkedDialog = () => {
    if (['#share-campaign','#share-kit'].includes(location.hash)) open();
  };
  window.addEventListener('hashchange', openLinkedDialog);
  showPost(0);
  openLinkedDialog();
}

setupDayCounter();
setupSharing();
const letter = document.querySelector('.letter-content');
if (letter) {
  bindLogoScroll(letter);
  letter.classList.add('presentation-ready');
}

function rollDays(count, total, signal) {
  if (!total || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const dial = document.createElement("span");
  dial.className = "dial";
  dial.setAttribute("aria-hidden", "true");
  const wheels = [];
  const separators = [];
  for (const character of total.toLocaleString('en-GB')) {
    if (!/\d/.test(character)) {
      const separator = document.createElement("span");
      separator.textContent = character;
      dial.append(separator);
      separators.push({ separator, precedingDigits: wheels.length });
      continue;
    }
    const wheel = document.createElement("span");
    wheel.className = "wheel";
    const strip = document.createElement("span");
    strip.textContent = "0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0";
    wheel.append(strip);
    dial.append(wheel);
    wheels.push(strip);
  }

  count.classList.add("count--rolling");
  count.after(dial);
  const started = performance.now();
  let frame;
  function finish() {
    cancelAnimationFrame(frame);
    dial.remove();
    count.classList.remove('count--rolling');
    signal.removeEventListener('abort', finish);
  }
  signal.addEventListener('abort', finish, { once: true });
  function advance(now) {
    if (!dial.isConnected) return finish();
    const progress = document.hidden ? 1 : Math.min(1, Math.max(0, (now - started) / 3200));

    // Wheel speed peaks early and tapers continuously to zero.
    const remaining = (1 - progress) ** 7 * (1 + 7 * progress);
    const value = total * (1 - remaining);
    for (const { separator, precedingDigits } of separators) {
      const threshold = 10 ** (wheels.length - precedingDigits);
      separator.style.visibility = value >= threshold ? "visible" : "hidden";
    }
    wheels.forEach((strip, index) => {
      const place = 10 ** (wheels.length - index - 1);
      strip.parentElement.style.visibility = place === 1 || value > place - 1 ? "visible" : "hidden";
      strip.style.clipPath = place > 1 && value < place ? "inset(1em 0 0)" : "";
      const digit = Math.floor(value / place) % 10;
      // The next wheel engages only during the last unit before a carry.
      const carry = Math.max(0, value % place - (place - 1));
      strip.style.transform = `translateY(-${digit + carry}em)`;
    });
    if (progress < 1) frame = requestAnimationFrame(advance);
    else finish();
  }
  advance(started);
}

function bindLogoScroll(root) {
  const grid = root.querySelector('.supporter-logo-grid');
  if (!grid?.firstElementChild?.matches('.logo-slot')) return;

  const motion = matchMedia('screen and (prefers-reduced-motion: no-preference)');
  const desktop = matchMedia('(min-width: 768px)');
  let stop;
  function configure() {
    stop?.();
    stop = undefined;
    if (!motion.matches) return;
    if (!desktop.matches) stop = bindMobileLogoZip(grid);
    else if (!(CSS.supports('animation-timeline: view(block)') && CSS.supports('animation-range: 12% 28%'))) {
      stop = bindDesktopLogoFade(grid);
    }
  }
  configure();
  motion.addEventListener('change', configure);
  desktop.addEventListener('change', configure);
  return () => {
    motion.removeEventListener('change', configure);
    desktop.removeEventListener('change', configure);
    stop?.();
  };
}

function bindMobileLogoZip(grid) {
  const controller = new AbortController();
  const {signal} = controller;
  const nativeTimeline = CSS.supports('view-timeline: --logo-row block') &&
    CSS.supports('animation-timeline: --logo-row') && CSS.supports('animation-range: 0% 28dvh');
  const stopScroll = nativeTimeline ? null : bindMobileLogoPosition(grid, signal);
  const preload = new IntersectionObserver(entries => {
    for (const {target: slot, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      preload.unobserve(slot);
      const img = slot.querySelector('img');
      const ready = () => slot.classList.add('logo-ready');
      const decode = async () => {
        try { await img.decode(); }
        catch {
          // A responsive source can change during decode. Its load event retries.
          if (!img.complete) return;
        }
        if (!signal.aborted) ready();
      };
      img.addEventListener('load', decode, {signal});
      img.addEventListener('error', ready, {signal}); // Allow the alt text to enter too.
      img.loading = 'eager';
      if (img.complete) decode();
    }
  }, {rootMargin: '1800px 0px'});

  for (const slot of grid.children) preload.observe(slot);
  return () => {
    controller.abort();
    preload.disconnect();
    stopScroll?.();
    for (const slot of grid.children) slot.classList.remove('logo-ready');
  };
}

// Safari versions without view timelines use the same 28%-of-viewport entry range.
function bindMobileLogoPosition(grid, signal) {
  const slots = [...grid.children];
  const previous = [];
  const viewport = window.visualViewport;
  let rowPitch = 0;

  function update() {
    const height = viewport?.height ?? window.innerHeight;
    if (!height) return;
    const entered = height + (viewport?.offsetTop ?? 0) - grid.getBoundingClientRect().top;
    for (let i = 0; i < slots.length; i += 2) {
      const progress = Math.max(0, Math.min(1, (entered - i / 2 * rowPitch) / (height * 0.28)));
      if (progress === previous[i]) continue;
      previous[i] = progress;
      const remaining = String(1 - progress * progress * (3 - 2 * progress));
      slots[i].style.setProperty('--logo-remaining', remaining);
      slots[i + 1]?.style.setProperty('--logo-remaining', remaining);
    }
  }
  function measure() {
    if (slots[2]) rowPitch = slots[2].getBoundingClientRect().top - slots[0].getBoundingClientRect().top;
    update();
  }
  const resize = new ResizeObserver(measure);
  resize.observe(grid);
  resize.observe(document.body);
  const options = {passive: true, signal};
  window.addEventListener('scroll', update, options);
  viewport?.addEventListener('scroll', update, options);
  viewport?.addEventListener('resize', update, options);
  measure();
  return () => {
    resize.disconnect();
    for (const slot of slots) slot.style.removeProperty('--logo-remaining');
  };
}

function bindDesktopLogoFade(grid) {
  const tiles = grid.children;
  const columns = 4;
  let frame = 0;
  let gridTop, rowHeight, tileHeight, viewportHeight;

  function draw() {
    frame = 0;
    if (!rowHeight || !viewportHeight) return;
    const distance = window.scrollY - gridTop;
    const first = Math.max(0, Math.floor(distance / rowHeight));
    const last = Math.min(Math.ceil(tiles.length / columns) - 1, Math.ceil((distance + viewportHeight) / rowHeight));
    for (let row = first; row <= last; row++) {
      const entered = viewportHeight + distance - row * rowHeight;
      for (let column = 0; column < columns; column++) {
        const tile = tiles[row * columns + column];
        if (!tile) break;
        // Match the desktop CSS ranges: 12–28%, 15–31%, 18–34%, and 21–37%.
        const phase = (entered / (viewportHeight + tileHeight) - 0.12 - column * 0.03) / 0.16;
        const progress = Math.max(0, Math.min(1, phase));
        const eased = progress * progress * (3 - 2 * progress);
        const opacity = progress === 1 ? '' : String(Math.round(1000 * eased) / 1000);
        if (tile.style.opacity !== opacity) tile.style.opacity = opacity;
      }
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function measure() {
    const bounds = grid.getBoundingClientRect();
    tileHeight = tiles[0].getBoundingClientRect().height;
    viewportHeight = document.documentElement.clientHeight;
    gridTop = bounds.top + window.scrollY;
    rowHeight = tiles[columns] ? tiles[columns].getBoundingClientRect().top - bounds.top : bounds.height;
    schedule();
  }
  const resize = new ResizeObserver(measure);
  const visibility = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', measure);
      resize.observe(grid);
      resize.observe(document.body);
      measure();
    } else {
      suspend();
    }
  }, { rootMargin: '200px 0px' });

  function suspend() {
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', measure);
    resize.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
  }
  visibility.observe(grid);
  return () => {
    visibility.disconnect();
    suspend();
    for (const tile of tiles) tile.style.removeProperty('opacity');
  };
}

})();
