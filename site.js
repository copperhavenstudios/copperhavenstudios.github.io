/* Click-to-start local demos. No demo is requested before an explicit Start tap. */
(() => {
  'use strict';
  const shell = document.querySelector('[data-demo-shell]');
  if (!shell) return;
  const viewport = shell.querySelector('[data-demo-viewport]');
  const poster = shell.querySelector('[data-demo-poster]');
  const startButton = shell.querySelector('[data-demo-start]');
  const expandButton = shell.querySelector('[data-demo-expand]');
  const restartButton = shell.querySelector('[data-demo-restart]');
  const closeButton = shell.querySelector('[data-demo-close]');
  const controls = shell.querySelector('[data-demo-controls]');
  const status = shell.querySelector('[data-demo-status]');
  let frame = null;
  let active = false;
  let fallbackExpanded = false;
  let fullscreenIntent = 0;
  let frameGeneration = 0;
  let expandedPreviously = false;

  function isNativeFullscreen() { return document.fullscreenElement === shell; }
  function isExpanded() { return fallbackExpanded || isNativeFullscreen(); }
  function say(text) { status.textContent = text; }
  function sync() {
    const expanded = isExpanded();
    shell.classList.toggle('is-active', active);
    shell.classList.toggle('is-expanded', expanded);
    document.body.classList.toggle('demo-expanded', expanded);
    poster.hidden = active;
    controls.hidden = !(active || expanded);
    restartButton.disabled = !active;
    expandButton.disabled = !active && !expanded;
    expandButton.textContent = expanded ? 'Minimize' : 'Expand';
    expandButton.setAttribute('aria-pressed', String(expanded));
    if (expanded) {
      shell.setAttribute('role', 'dialog');
      shell.setAttribute('aria-modal', 'true');
    } else {
      shell.removeAttribute('role');
      shell.removeAttribute('aria-modal');
    }
    if (expandedPreviously && !expanded) {
      (active ? expandButton : startButton).focus({ preventScroll: true });
    }
    expandedPreviously = expanded;
  }
  function removeFrame() {
    frameGeneration++;
    if (frame) {
      frame.removeAttribute('srcdoc');
      frame.src = 'about:blank';
      frame.remove();
      frame = null;
    }
  }
  function loadDemo() {
    removeFrame();
    active = true;
    const generation = frameGeneration;
    viewport.setAttribute('aria-busy', 'true');
    say('Loading demo…');
    const nextFrame = document.createElement('iframe');
    nextFrame.className = 'demo-frame';
    nextFrame.title = shell.dataset.demoTitle + ' — small browser demo';
    nextFrame.tabIndex = 0;
    nextFrame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    nextFrame.setAttribute('allow', 'fullscreen');
    nextFrame.setAttribute('allowfullscreen', '');
    nextFrame.setAttribute('referrerpolicy', 'no-referrer');
    nextFrame.addEventListener('load', () => {
      if (!active || frame !== nextFrame || generation !== frameGeneration) return;
      viewport.setAttribute('aria-busy', 'false');
      say('Demo loaded. You can expand it, restart, or close it at any time.');
      // These are trusted local demos. Keep Escape useful if focus is inside one.
      try {
        nextFrame.contentDocument.addEventListener('keydown', event => {
          if (event.key === 'Escape' && isExpanded()) {
            event.preventDefault();
            minimize();
          }
        });
      } catch (_) { /* The visible controls remain available in isolated previews. */ }
    });
    nextFrame.addEventListener('error', () => {
      if (frame !== nextFrame) return;
      viewport.setAttribute('aria-busy', 'false');
      say('The demo could not load. Try Restart, or close it and try again.');
    });
    // Assignment happens only in the Start/Restart handlers, never on page load.
    const bundled = window.__STUDIO_DEMO_HTML__ && window.__STUDIO_DEMO_HTML__[shell.dataset.demoSrc];
    if (typeof bundled === 'string') nextFrame.srcdoc = bundled;
    else nextFrame.src = shell.dataset.demoSrc;
    frame = nextFrame;
    viewport.appendChild(nextFrame);
    sync();
    closeButton.focus({ preventScroll: true });
  }
  function start() {
    if (active) return;
    loadDemo();
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    shell.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
  }
  function minimize() {
    fullscreenIntent++;
    fallbackExpanded = false;
    if (isNativeFullscreen() && typeof document.exitFullscreen === 'function') {
      try {
        const exit = document.exitFullscreen();
        if (exit && typeof exit.catch === 'function') exit.catch(() => say('Use your browser’s fullscreen exit control to minimize.'));
      } catch (_) { say('Use your browser’s fullscreen exit control to minimize.'); }
    }
    sync();
  }
  function fallback(intent) {
    if (!active || intent !== fullscreenIntent) return;
    fallbackExpanded = true;
    sync();
    closeButton.focus({ preventScroll: true });
    say('Expanded preview. Use Minimize or Escape to return to the page.');
  }
  function expand() {
    if (isExpanded()) { minimize(); return; }
    if (!active) return;
    const intent = ++fullscreenIntent;
    // Invoke directly inside the click handler so browser gesture requirements hold.
    if (typeof shell.requestFullscreen === 'function') {
      try {
        const request = shell.requestFullscreen();
        if (request && typeof request.then === 'function') {
          request.then(() => {
            if (intent !== fullscreenIntent && isNativeFullscreen() && typeof document.exitFullscreen === 'function') {
              const exit = document.exitFullscreen();
              if (exit && typeof exit.catch === 'function') exit.catch(() => {});
              return;
            }
            if (intent === fullscreenIntent) sync();
          }).catch(() => fallback(intent));
        } else { sync(); }
      } catch (_) { fallback(intent); }
    } else { fallback(intent); }
  }
  function stop() {
    fullscreenIntent++;
    removeFrame();
    active = false;
    viewport.setAttribute('aria-busy', 'false');
    minimize();
    sync();
    say('Demo closed. Tap Start demo to play again.');
    if (!isExpanded()) startButton.focus({ preventScroll: true });
  }
  startButton.addEventListener('click', start);
  restartButton.addEventListener('click', () => { if (active) loadDemo(); });
  closeButton.addEventListener('click', stop);
  expandButton.addEventListener('click', expand);
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('keydown', event => {
    if (!isExpanded()) return;
    if (event.key === 'Escape') { event.preventDefault(); minimize(); return; }
    if (event.key === 'Tab') {
      const focusable = [expandButton, restartButton, closeButton, frame].filter(item => item && !item.disabled && !item.hidden);
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener('focusin', event => {
    if (fallbackExpanded && !shell.contains(event.target)) closeButton.focus({ preventScroll: true });
  });
  window.addEventListener('pagehide', () => {
    fullscreenIntent++;
    removeFrame();
    active = false;
    fallbackExpanded = false;
    expandedPreviously = false;
    poster.hidden = false;
    controls.hidden = true;
    viewport.setAttribute('aria-busy', 'false');
    shell.classList.remove('is-active');
    shell.classList.remove('is-expanded');
    shell.removeAttribute('role');
    shell.removeAttribute('aria-modal');
    document.body.classList.remove('demo-expanded');
  });
  window.addEventListener('pageshow', () => { sync(); if (!active) say('Open the playable preview when you’re ready.'); });
  sync();
})();
