(() => {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const sceneNames = ['hero', 'pricing', 'contact'];
  const scenes = Object.fromEntries(sceneNames.map(name => {
    const canvas = document.querySelector('[data-scene="' + name + '"]');
    return [name, { canvas, ink: canvas.getContext('2d'), level: 0, painted: false }];
  }));
  const { hero, pricing, contact } = scenes;
  const heading = document.querySelector('.wordmark');
  const letters = Array.from(heading.children);
  const priceSection = document.querySelector('.pricing');
  const pricePanel = document.querySelector('.pricing-inner');
  const priceRows = Array.from(document.querySelectorAll('.pricing-list > li'));
  const signature = document.querySelector('#contact-signature');
  const glyphSizes = [8, 11, 15];
  const atlas = makeAtlas();
  if (!atlas || sceneNames.some(name => !scenes[name].ink)) return;

  // The outline and eye cutouts share the reference's 213 × 216 coordinate system.
  const symbol = new Path2D([
    "M186,51 C180.5,54.5 158.0,66.4 153,76 C148.0,85.6 142.4,117.4 146,128 C149.6,138.6 175.0,156.1 182,161",
    "C189.0,165.9 198.6,163.6 202,167 C205.4,170.4 209.5,183.1 209,188 C208.5,192.9 201.0,204.2 198,206",
    "C195.0,207.8 188.0,204.9 185,202 C182.0,199.1 179.2,189.0 174,183 C168.8,177.0 147.4,157.5 143,154",
    "C138.6,150.5 141.1,150.9 139,155 C136.9,159.1 129.2,182.0 126,187 C122.8,192.0 116.1,194.0 113,195",
    "C109.9,196.0 104.6,196.8 101,195 C97.4,193.2 87.8,186.5 84,181 C80.2,175.5 73.6,154.5 71,151 C68.4,147.5",
    "66.6,150.4 63,153 C59.4,155.6 47.2,165.6 42,172 C36.8,178.4 24.4,200.1 21,204 C17.6,207.9 17.0,205.8",
    "15,203 C13.0,200.2 5.8,186.5 5,182 C4.2,177.5 4.9,170.6 9,167 C13.1,163.4 31.2,157.6 38,153 C44.8,148.4",
    "59.6,134.2 63,130 C66.4,125.8 65.5,125.2 65,119 C64.5,112.8 63.8,87.6 59,80 C54.2,72.4 32.5,60.9 27,58",
    "C21.5,55.1 17.2,58.2 15,57 C12.8,55.8 9.1,52.5 9,48 C8.9,43.5 11.5,24.5 14,21 C16.5,17.5 25.4,17.5 29,20",
    "C32.6,22.5 39.1,37.4 43,41 C46.9,44.6 56.4,50.9 60,49 C63.6,47.1 68.5,30.6 72,26 C75.5,21.4 83.6,14.2",
    "88,12 C92.4,9.8 104.4,7.9 107,8 C109.6,8.1 108.1,12.9 109,13 C109.9,13.1 112.4,9.1 114,9 C115.6,8.9",
    "121.2,11.1 122,12 C122.8,12.9 119.5,15.8 120,16 C120.5,16.2 124.9,13.4 126,14 C127.1,14.6 127.9,20.1",
    "129,21 C130.1,21.9 132.2,18.0 135,21 C137.8,24.0 146.2,44.5 151,45 C155.8,45.5 169.6,29.5 173,25",
    "C176.4,20.5 176.6,11.2 178,9 C179.4,6.8 181.4,5.6 184,7 C186.6,8.4 196.8,17.2 199,20 C201.2,22.8",
    "202.2,25.5 202,29 C201.8,32.5 199.0,45.2 197,48 C195.0,50.8 191.5,47.5 186,51 Z M112,101 C111.6,103.8",
    "112.8,109.1 114,111 C115.2,112.9 119.9,115.5 122,116 C124.1,116.5 129.0,116.2 131,115 C133.0,113.8",
    "137.2,108.8 138,106 C138.8,103.2 138.1,95.4 137,93 C135.9,90.6 131.5,87.5 129,87 C126.5,86.5 119.1,87.2",
    "117,89 C114.9,90.8 112.4,98.2 112,101 Z M93,89 C90.4,88.0 81.2,88.1 79,89 C76.8,89.9 75.5,93.6 75,96",
    "C74.5,98.4 74.0,105.5 75,108 C76.0,110.5 80.8,115.0 83,116 C85.2,117.0 90.9,117.1 93,116 C95.1,114.9",
    "99.1,109.4 100,107 C100.9,104.6 100.9,99.2 100,97 C99.1,94.8 95.6,90.0 93,89 Z"
  ].join(' '));
  let geometry;
  let layoutChanged = true;
  let frame = 0;
  let previousTime;
  let activePrice = -1;
  let signatureComplete = false;

  function readGeometry(scroll) {
    const viewport = window.innerHeight;
    const heroTop = alignHero(scroll);
    const heroBox = hero.canvas.parentElement.getBoundingClientRect();
    const headingBox = heading.getBoundingClientRect();
    hero.canvas.style.width = document.documentElement.clientWidth + 'px';
    hero.canvas.style.height = Math.max(1, Math.min(heroBox.height, viewport - heroTop)) + 'px';

    const panelHeight = pricePanel.getBoundingClientRect().height;
    const pinTop = Math.round(clamp((viewport - panelHeight) / 2, 12, 64));
    priceSection.style.setProperty('--pin-top', pinTop + 'px');
    priceSection.classList.toggle('is-pinned', panelHeight + 48 <= viewport);
    const section = priceSection.getBoundingClientRect();
    const pinDistance = Math.max(0, section.height - panelHeight);
    const pinStart = section.top + scroll - pinTop;
    const prelude = Math.min(115, viewport * .14);

    for (const scene of Object.values(scenes)) fit(scene);
    const wordmark = hero.canvas.getBoundingClientRect();
    hero.copy = Array.from(document.querySelectorAll('.hero-bottom > *'), element => {
      const box = element.getBoundingClientRect();
      return { left: box.left - wordmark.left, right: box.right - wordmark.left,
        top: box.top - wordmark.top, bottom: box.bottom - wordmark.top };
    });
    const steps = hero.width < 525 ? 4.2 : 7.8;
    hero.points = sampleInk(hero, steps, brush => {
      for (const letter of letters) paintWord(brush, wordmark, letter);
    });
    const letterEdges = letters.map(letter => letter.getBoundingClientRect().right - wordmark.left);
    for (const particle of hero.points) {
      const index = letterEdges.findIndex(edge => particle.x <= edge);
      particle.delay = Math.max(0, index) * .047;
    }

    const scale = Math.min(pricing.width * .94 / 213, pricing.height * .94 / 216);
    pricing.spacing = pricing.width < 170 ? 2.67 : clamp(scale * 4.65, 4.9, 7.3);
    pricing.points = sampleInk(pricing, pricing.spacing, brush => {
      brush.translate((pricing.width - 213 * scale) / 2, (pricing.height - 216 * scale) / 2);
      brush.scale(scale, scale);
      brush.fill(symbol, 'evenodd');
    }, pricing.spacing * (pricing.width < 170 ? .54 : .45));

    const contactBox = contact.canvas.getBoundingClientRect();
    contact.points = sampleInk(contact, 3.5, brush => paintWord(brush, contactBox, signature));
    const lettersBox = signature.getBoundingClientRect();
    const cloudX = lettersBox.left - contactBox.left + lettersBox.width / 2 + contact.width * .065;
    contact.cloud = { x: cloudX, y: contact.height * .52,
      width: Math.min(cloudX - 10, contact.width - cloudX - 10, contact.width * .44),
      height: contact.height * .43 };
    const contactCenter = contactBox.top + scroll + contactBox.height / 2;
    const contactStart = contactCenter - viewport * .90;
    const documentEnd = document.documentElement.scrollHeight - viewport;
    const contactEnd = Math.min(documentEnd, Math.max(contactStart + 48, contactCenter - viewport * .55));

    return {
      viewport, pinStart, pinDistance, prelude, contactStart, contactEnd,
      priceTop: section.top + scroll, priceBottom: section.bottom + scroll,
      heroTravel: clamp((headingBox.bottom + scroll) * .67, 111, 235),
    };
  }

  function alignHero(scroll) {
    const section = hero.canvas.parentElement;
    const offset = section.getBoundingClientRect().top + scroll;
    const value = offset + 'px';
    if (section.style.getPropertyValue('--hero-top') !== value) section.style.setProperty('--hero-top', value);
    return offset;
  }

  function render(now) {
    frame = 0;
    const scroll = Math.max(0, window.scrollY);
    if (preference.matches) {
      if (layoutChanged) {
        alignHero(scroll);
        layoutChanged = false;
      }
      highlightPriceInView();
      return;
    }
    if (layoutChanged) {
      geometry = readGeometry(scroll);
      layoutChanged = false;
    }
    const { viewport, pinStart, pinDistance, prelude, heroTravel, contactStart, contactEnd } = geometry;
    const elapsed = previousTime === undefined ? 16 : Math.min(40, now - previousTime);
    const easing = 1 - Math.exp(-elapsed / 126);
    const art = pricing.canvas.getBoundingClientRect();
    const priceCenter = art.top + art.height / 2;
    const priceProgress = pinDistance > 0
      ? (scroll - pinStart + prelude) / (pinDistance + prelude)
      : (viewport * .92 - priceCenter) / (viewport * .86);
    const targets = [
      unit((scroll - 4) / heroTravel),
      unit(priceProgress),
      signatureComplete ? 1 : unit((scroll - contactStart) / Math.max(1, contactEnd - contactStart)),
    ];
    const painters = [paintBreakup, paintPricing, paintSignature];
    let moving = false;

    for (const [index, name] of sceneNames.entries()) {
      const scene = scenes[name];
      const rect = scene.canvas.getBoundingClientRect();
      const visible = rect.bottom > 0 && rect.top < viewport;
      const target = targets[index];
      if (!visible) {
        clear(scene);
        if (scene !== contact) scene.level = target;
        if (scene === hero) setHeading(scene.level);
        if (scene === contact && !signatureComplete && target === 1 && rect.bottom <= 0) {
          scene.level = 1;
          finishSignature();
        }
        continue;
      }

      const next = mix(scene.level, target, easing);
      scene.level = Math.abs(next - target) < .003 ? target : next;
      scene.visibleTop = Math.max(0, -rect.top);
      scene.visibleBottom = Math.min(scene.height, viewport - rect.top);
      moving ||= scene.level !== target;
      clear(scene);
      painters[index](scene, scene.level);
    }

    if (pinDistance > 0) {
      const visible = geometry.priceTop - scroll < viewport * .72 && geometry.priceBottom - scroll > viewport * .28;
      setCurrentPrice(visible ? clamp(Math.floor((scroll - pinStart) / pinDistance * priceRows.length), 0, priceRows.length - 1) : -1);
    } else {
      highlightPriceInView();
    }

    previousTime = moving ? now : undefined;
    if (moving) queueRender();
  }

  function setHeading(level) {
    letters.forEach((letter, index) => {
      const delay = index * .047;
      const ink = 1 - smooth(delay + .02, delay + .58, level);
      letter.style.setProperty('--letter-ink', ink);
    });
  }

  function paintBreakup(scene, level) {
    setHeading(level);
    const dissolve = 1 - smooth(.69, 1, level);
    if (dissolve <= 0 || level <= 0) return;
    const spread = Math.min(scene.width * .39, scene.height * .52);
    const feather = clamp(scene.width * .085, 27, 64);
    for (const point of scene.points) {
      const { x, y, depth, drift, angle, delay } = point;
      const travel = smooth(delay, delay + .76, level);
      const release = smooth(delay, delay + .25, level);
      const distance = spread * (.15 + .85 * drift ** .58) * mix(.65, 1, depth) * travel;
      const heading = angle + (drift - .5) * .38 * Math.sin(travel * Math.PI);
      const movedX = x + Math.cos(heading) * distance;
      const movedY = y + Math.sin(heading) * distance;
      const size = mix(.68, mix(.74, 1.53, depth), travel);
      const boundary = boundaryOpacity(scene, movedX, movedY, size, feather);
      if (!boundary) continue;
      const copy = scene.copy.reduce((opacity, box) => Math.min(opacity, smooth(4, 33,
        Math.max(box.left - movedX, movedX - box.right, box.top - movedY, movedY - box.bottom))), 1);
      const distanceFade = 1 - smooth(.59, 1, drift * travel) * .73;
      drawGlyph(scene, point, movedX, movedY, size,
        release * dissolve * mix(.28, .96, depth) * boundary * copy * distanceFade);
    }
  }

  function paintPricing(scene, level) {
    const opacity = smooth(.025, .24, level) * (1 - smooth(.72, 1, level));
    if (opacity < .013) return;
    const gather = smooth(.075, .40, level);
    const leave = smooth(.71, 1, level);
    const formed = gather * (1 - leave);
    const compact = scene.width < 170;
    for (const point of scene.points) {
      const { depth, drift, angle } = point;
      const turn = angle + .65 * (1 - gather) - .45 * leave;
      const scatteredX = scene.width * (.5 + Math.cos(turn) * (.13 + drift * .34));
      const scatteredY = scene.height * (.5 + Math.sin(turn) * (.13 + drift * .34));
      const scale = scene.spacing / glyphSizes[point.size] * mix(.78, 1.13, depth) * (compact ? 1.24 : 1);
      drawGlyph(scene, point, mix(scatteredX, point.x, formed), mix(scatteredY, point.y, formed),
        scale, opacity * mix(compact ? .66 : .57, 1, depth));
    }
  }

  function paintSignature(scene, level) {
    const ink = smooth(.70, .97, level);
    signature.style.setProperty('--signature-ink', ink);
    if (level >= .995) {
      finishSignature();
      return;
    }
    const rise = smooth(.03, .31, level);
    if (rise < .013) return;
    const cloud = scene.cloud;
    for (const point of scene.points) {
      const { angle, depth, drift } = point;
      const settle = smooth(.09 + drift * .14, .83, level);
      const radius = Math.sqrt(drift);
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const originX = cloud.x + dx * radius * cloud.width;
      const originY = cloud.y + dy * radius * cloud.height;
      const arc = Math.sin(settle * Math.PI) * (6 + depth * 12) * (drift < .5 ? -1 : 1);
      const x = mix(originX, point.x, settle) - dy * arc;
      const y = mix(originY, point.y, settle) + dx * arc * .62;
      const size = mix(.43, .9, depth);
      const rim = mix(1 - smooth(.51, 1, radius), 1, settle);
      const opacity = rise * (1 - ink) * mix(.27, .93, depth) * rim * boundaryOpacity(scene, x, y, size, 15);
      drawGlyph(scene, point, x, y, size, opacity, 1);
    }
  }

  function finishSignature() {
    signatureComplete = true;
    signature.style.setProperty('--signature-ink', 1);
  }

  function drawGlyph(scene, point, x, y, scale, alpha, tone = 0) {
    if (alpha < .013) return;
    const extent = atlas.size * scale;
    scene.ink.globalAlpha = alpha;
    scene.ink.drawImage(atlas.canvas, point.glyph * atlas.tile, (tone * 3 + point.size) * atlas.tile,
      atlas.tile, atlas.tile, x - extent / 2, y - extent / 2, extent, extent);
    scene.painted = true;
  }

  function boundaryOpacity(scene, x, y, scale, feather) {
    const distance = Math.min(x, y - scene.visibleTop, scene.width - x, scene.visibleBottom - y);
    const margin = 4 + atlas.size * scale * .36;
    return smooth(margin, margin + feather, distance);
  }

  function setCurrentPrice(index) {
    if (index === activePrice) return;
    priceRows[activePrice]?.classList.remove('is-current');
    priceRows[index]?.classList.add('is-current');
    activePrice = index;
  }

  function highlightPriceInView() {
    const sightline = window.innerHeight * .5;
    const box = priceSection.getBoundingClientRect();
    if (box.top > sightline || box.bottom <= sightline) {
      setCurrentPrice(-1);
      return;
    }
    let index = 0;
    for (let row = 1; row < priceRows.length; row += 1) {
      if (priceRows[row].getBoundingClientRect().top <= sightline) index = row;
    }
    setCurrentPrice(index);
  }

  function queueRender() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  }

  function refreshLayout() {
    layoutChanged = true;
    queueRender();
  }

  function updatePreference() {
    document.documentElement.classList.toggle('has-glyph-stream', !preference.matches);
    if (preference.matches) {
      priceSection.classList.remove('is-pinned');
      for (const scene of Object.values(scenes)) clear(scene);
    }
    previousTime = undefined;
    refreshLayout();
  }

  preference.addEventListener('change', updatePreference);
  window.addEventListener('scroll', queueRender, { passive: true });
  window.addEventListener('resize', refreshLayout);
  window.addEventListener('pageshow', refreshLayout);
  document.addEventListener('visibilitychange', refreshLayout);
  const observer = new ResizeObserver(refreshLayout);
  observer.observe(document.body);
  observer.observe(pricePanel);
  observer.observe(contact.canvas.closest('.contact-email'));
  document.fonts.ready.then(refreshLayout);
  updatePreference();

  function makeAtlas() {
    const canvas = document.createElement('canvas');
    const ink = canvas.getContext('2d');
    if (!ink) return null;
    const size = 23;
    const tile = size * 2;
    const characters = 'DDx3201+/:<>~^·∷=';
    canvas.width = characters.length * tile;
    canvas.height = glyphSizes.length * 2 * tile;
    ink.textAlign = 'center';
    ink.textBaseline = 'middle';
    for (const [tone, [face, edge]] of [['#deded8', '#6f6f6b'], ['#232323', '#5a5a57']].entries()) {
      glyphSizes.forEach((fontSize, row) => {
        ink.font = '600 ' + fontSize * 2 + 'px Consolas, monospace';
        Array.from(characters).forEach((character, column) => {
          const x = (column + .5) * tile;
          const y = (tone * glyphSizes.length + row + .52) * tile;
          ink.fillStyle = edge;
          ink.fillText(character, x + 1.6, y + 1.9);
          ink.fillStyle = face;
          ink.fillText(character, x, y);
        });
      });
    }
    return { canvas, size, tile, columns: characters.length };
  }

  function fit(scene) {
    const box = scene.canvas.getBoundingClientRect();
    scene.width = Math.max(1, box.width);
    scene.height = Math.max(1, box.height);
    scene.ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    scene.canvas.width = Math.round(scene.width * scene.ratio);
    scene.canvas.height = Math.round(scene.height * scene.ratio);
    scene.ink.setTransform(scene.ratio, 0, 0, scene.ratio, 0, 0);
    scene.painted = false;
  }

  function clear(scene) {
    if (!scene.painted) return;
    scene.ink.clearRect(0, 0, scene.width, scene.height);
    scene.ink.globalAlpha = 1;
    scene.painted = false;
  }

  function paintWord(brush, canvasBox, word) {
    const text = word.firstChild;
    const style = getComputedStyle(word);
    brush.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    const range = document.createRange();
    for (let index = 0; index < text.length; index += 1) {
      range.setStart(text, index);
      range.setEnd(text, index + 1);
      const box = range.getBoundingClientRect();
      const character = text.data[index];
      const metrics = brush.measureText(character);
      const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
      const descent = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent;
      brush.fillText(character, box.left - canvasBox.left, box.top - canvasBox.top + (box.height + ascent - descent) / 2);
    }
  }

  function sampleInk(scene, spacing, paint, margin = 0) {
    const mask = document.createElement('canvas');
    mask.width = Math.ceil(scene.width);
    mask.height = Math.ceil(scene.height);
    const brush = mask.getContext('2d', { willReadFrequently: true });
    if (!brush) return [];
    paint(brush);
    const pixels = brush.getImageData(0, 0, mask.width, mask.height).data;
    const contains = (x, y) => x >= 0 && x < mask.width && y >= 0 && y < mask.height
      && pixels[(Math.floor(y) * mask.width + Math.floor(x)) * 4 + 3] >= 170;
    const points = [];
    for (let y = spacing / 2; y < mask.height; y += spacing) {
      for (let x = spacing / 2; x < mask.width; x += spacing) {
        const seed = salt => fraction(Math.sin(x * 127.1 + y * 57.7 + salt * 311.7) * 43758.5453);
        const px = x + (seed(1) - .5) * spacing * .73;
        const py = y + (seed(2) - .5) * spacing * .73;
        if (!contains(px, py)) continue;
        // Fit a glyph inside the sampling mask before it becomes a particle.
        if (margin > 0 && (!contains(px - margin * .68, py - margin) || !contains(px + margin * .68, py - margin)
          || !contains(px - margin * .68, py + margin) || !contains(px + margin * .68, py + margin))) continue;
        const depth = seed(3);
        points.push({ x: px, y: py, depth, drift: seed(4), angle: seed(5) * Math.PI * 2,
          glyph: Math.floor(seed(6) * atlas.columns), size: Math.min(2, Math.floor(depth * 3)) });
      }
    }
    return points.sort((a, b) => a.depth - b.depth);
  }

  function fraction(value) { return value - Math.floor(value); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function unit(value) { return clamp(value, 0, 1); }
  function smooth(from, to, value) {
    const t = unit((value - from) / (to - from));
    return t * t * (3 - 2 * t);
  }
})();
