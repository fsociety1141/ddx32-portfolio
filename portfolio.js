(() => {
  const rail = document.querySelector('#work-rail');
  const cards = [...rail.querySelectorAll('.work-card')];
  const previous = document.querySelector('.work-prev');
  const next = document.querySelector('.work-next');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const behavior = () => reduced.matches ? 'instant' : 'smooth';

  // The preceding section can grow after fonts load, moving the fragment target.
  if (location.hash === '#work' && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    document.fonts.ready.then(() => requestAnimationFrame(() => {
      if (location.hash === '#work' && document.activeElement === document.body) {
        document.querySelector('#work').scrollIntoView({ behavior: 'instant' });
      }
    }));
  }

  function updateArrows() {
    previous.setAttribute('aria-disabled', String(rail.scrollLeft <= 1));
    next.setAttribute('aria-disabled', String(rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1));
  }

  // Several cards can fit at once. The last snap point is the end of the rail.
  function move(direction) {
    const end = rail.scrollWidth - rail.clientWidth;
    const stops = cards.map(card => Math.min(card.parentElement.offsetLeft, end));
    if (direction < 0) stops.reverse();
    const left = stops.find(x => (x - rail.scrollLeft) * direction > 1);
    if (left !== undefined) rail.scrollTo({ left, behavior: behavior() });
  }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  document.querySelector('.work-controls').addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  rail.addEventListener('scroll', updateArrows, { passive: true });
  new ResizeObserver(updateArrows).observe(rail);

  // Keep the edge of the next screenshot visible without cutting through its title.
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('is-peek', entry.intersectionRatio < .65);
    }
  }, { root: rail, threshold: .65 });
  cards.forEach(card => visibility.observe(card));

  // Tab can leave focus on a sliver of a card after native scroll snapping.
  rail.addEventListener('focusin', event => {
    const card = event.target;
    if (!card.matches('.work-card:focus-visible')) return;
    const left = card.parentElement.offsetLeft;
    if (left < rail.scrollLeft - 1 || left + card.offsetWidth > rail.scrollLeft + rail.clientWidth + 1) {
      rail.scrollTo({ left, behavior: behavior() });
    }
  });

  rail.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = cards.indexOf(event.target);
    const targets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: cards.length - 1 };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    const card = cards[targets[event.key]];
    if (!card) return;
    card.focus({ preventScroll: true });
    rail.scrollTo({ left: card.parentElement.offsetLeft, behavior: behavior() });
  });

  const dialog = document.querySelector('.work-dialog');
  const title = dialog.querySelector('h3');
  const details = dialog.querySelector('.work-details');
  const picture = dialog.querySelector('.work-picture');
  const zoom = picture.querySelector('button');
  const image = picture.querySelector('img');
  let opener;

  for (const card of cards) {
    card.addEventListener('click', () => {
      opener = card;
      const cover = card.querySelector('img');
      title.textContent = card.querySelector('strong').textContent;
      image.src = cover.src;
      image.alt = cover.alt;
      details.replaceChildren(card.nextElementSibling.content.cloneNode(true));
      zoom.setAttribute('aria-pressed', 'false');
      dialog.showModal();
      dialog.scrollTop = 0;
      picture.scrollTo(0, 0);
    });
  }

  zoom.addEventListener('click', () => {
    const enlarge = zoom.getAttribute('aria-pressed') === 'false';
    zoom.setAttribute('aria-pressed', String(enlarge));
    picture.scrollLeft = (picture.scrollWidth - picture.clientWidth) / 2;
    picture.scrollTop = (picture.scrollHeight - picture.clientHeight) / 2;
  });
  dialog.querySelector('.work-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!dialog.open) opener?.focus({ preventScroll: true });
  });

  details.addEventListener('click', event => {
    if (!event.target.closest('[data-similar]')) return;
    opener = null;
    dialog.close();
    const message = document.querySelector('#request-message');
    if (message.value === '') {
      message.value = 'Хочу сайт в стиле проекта S Parfum';
      message.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const name = document.querySelector('#request-name');
    const form = document.querySelector('#request');
    name.focus({ preventScroll: true });
    const fieldBottom = name.getBoundingClientRect().bottom - form.getBoundingClientRect().top;
    if (fieldBottom + 48 > (window.visualViewport?.height || window.innerHeight)) {
      name.scrollIntoView({ block: 'center', behavior: behavior() });
    } else {
      form.scrollIntoView({ block: 'start', behavior: behavior() });
    }
  });
})();
