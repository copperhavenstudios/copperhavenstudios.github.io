/* Static image galleries only. No game embeds, tracking or remote requests. */
(() => {
  'use strict';
  const dialog = document.getElementById('gallery-dialog');
  if (!dialog) return;
  const image = dialog.querySelector('.lightbox-image');
  const title = dialog.querySelector('.lightbox-title');
  const caption = dialog.querySelector('.lightbox-caption-text');
  const count = dialog.querySelector('.lightbox-count');
  const closeButton = dialog.querySelector('[data-gallery-close]');
  const previous = dialog.querySelector('[data-gallery-previous]');
  const next = dialog.querySelector('[data-gallery-next]');
  let group = [];
  let index = 0;
  let trigger = null;
  let isOpen = false;

  function render() {
    const item = group[index];
    if (!item) return;
    image.src = item.dataset.full || item.querySelector('img').src;
    image.alt = item.querySelector('img').alt;
    title.textContent = item.dataset.title || 'Game preview';
    caption.textContent = item.dataset.caption || '';
    count.textContent = `${index + 1} of ${group.length}`;
    previous.disabled = group.length < 2;
    next.disabled = group.length < 2;
  }
  function open(item) {
    trigger = item;
    group = Array.from(document.querySelectorAll('[data-gallery]')).filter(candidate => candidate.dataset.gallery === item.dataset.gallery);
    index = group.indexOf(item);
    render();
    isOpen = true;
    document.body.classList.add('no-scroll');
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else { dialog.setAttribute('open', ''); dialog.classList.add('fallback-modal'); }
    closeButton.focus();
  }
  function afterClose() {
    if (!isOpen) return;
    isOpen = false;
    document.body.classList.remove('no-scroll');
    dialog.classList.remove('fallback-modal');
    image.removeAttribute('src');
    if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
  }
  function close() {
    if (!isOpen) return;
    if (typeof dialog.close === 'function') dialog.close();
    else { dialog.removeAttribute('open'); afterClose(); }
  }
  function change(direction) {
    if (!isOpen || group.length < 2) return;
    index = (index + direction + group.length) % group.length;
    render();
  }
  document.querySelectorAll('[data-gallery]').forEach(item => item.addEventListener('click', () => open(item)));
  closeButton.addEventListener('click', close);
  previous.addEventListener('click', () => change(-1));
  next.addEventListener('click', () => change(1));
  dialog.addEventListener('close', afterClose);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
  document.addEventListener('keydown', event => {
    if (!isOpen) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); change(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); change(1); }
    if (event.key === 'Tab') {
      const controls = Array.from(dialog.querySelectorAll('button')).filter(control => !control.disabled);
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
})();
