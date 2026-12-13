(() => {
  const mouse = matchMedia('(any-hover: hover) and (any-pointer: fine)');

  const assets = new URL('assets/cursors/', document.currentScript.src);
  const cursor = document.createElement('div');
  cursor.className = 'reading-cursor';
  cursor.hidden = true;
  cursor.setAttribute('aria-hidden', 'true');
  for (const [name, file] of [['pencil', 'pencil.svg?v=11'], ['hand', 'turn-hand.svg?v=2'], ['lens', 'magnifier.svg?v=2'], ['hammer', 'hammer.svg?v=2'], ['arrow', 'arrow.svg']]) {
    const image = new Image();
    image.className = 'cursor-' + name;
    image.src = new URL(file, assets);
    image.alt = '';
    cursor.append(image);
  }

  const lens = document.createElement('div');
  lens.className = 'cursor-lens-view';
  lens.inert = true;
  cursor.prepend(lens);
  const lensContent = document.createElement('div');
  lensContent.className = 'cursor-lens-content';
  lens.append(lensContent);

  const svg = name => document.createElementNS('http://www.w3.org/2000/svg', name);
  const ink = svg('svg');
  const pageMarks = svg('g');
  ink.classList.add('reading-ink');
  ink.setAttribute('aria-hidden', 'true');
  ink.append(pageMarks);
  document.body.append(ink, cursor);

  const writingArea = '.work-page .profile, .about-page .about-layout';
  const textEntry = 'input:is(:not([type]), [type="text"], [type="email"], [type="search"], [type="tel"], [type="url"], [type="password"], [type="number"]), textarea, [contenteditable]:not([contenteditable="false"])';
  const nativeControl = 'input, textarea, select, [contenteditable], video[controls]';
  const actionable = 'a, button, summary, [role="button"], ' + nativeControl;
  const textRange = document.createRange();
  let pointer;
  let frame = 0;
  let stroke;
  let lensSource;
  let lensPairs = [];
  const lensZoom = 1.5;
  const lensStyles = [
    'display', 'box-sizing', 'font', 'font-feature-settings', 'font-kerning', 'color',
    'letter-spacing', 'word-spacing', 'white-space', 'text-align', 'text-decoration',
    'text-underline-offset', 'text-transform', 'padding', 'grid-area', 'grid-template-columns',
    'grid-template-rows', 'grid-auto-flow', 'gap', 'align-items', 'justify-items',
    'vertical-align', 'overflow', 'perspective', 'transform-style', 'backface-visibility'
  ];
  const markColors = ['#c2817b', '#c6a176', '#90a6bb', '#a4ae82', '#b6aea1'];
  let markColorIndex = 0;
  let enabled;

  function syncPersonality() {
    enabled = mouse.matches && document.documentElement.dataset.personality === 'more';
    document.body.classList.toggle('has-reading-cursor', enabled);
    if (enabled) return;

    hide();
    pageMarks.replaceChildren();
    lensSource = undefined;
    lensPairs = [];
    lensContent.replaceChildren();
  }

  function isOverText(target, x, y) {
    const caret = document.caretPositionFromPoint?.(x, y) || document.caretRangeFromPoint?.(x, y);
    const node = caret?.offsetNode || caret?.startContainer;
    if (node?.nodeType !== Node.TEXT_NODE || !target.contains(node) || !node.data.trim()) return false;

    textRange.selectNodeContents(node);
    return Array.from(textRange.getClientRects()).some(rect =>
      x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom);
  }

  function cursorMode(target, x, y) {
    if (target.closest('.profile-edit-revision')) return 'hammer';
    if (target.closest('.media-prev')) return 'previous';
    if (target.closest('.media-next')) return 'next';
    if (target.closest('.site-bar a[href]')) return 'arrow';
    const link = target.closest('a[href]');
    if (link) {
      const url = new URL(link.href, location.href);
      if (/^https?:$/.test(url.protocol) &&
          (url.origin !== location.origin || !url.pathname.startsWith('/design/'))) return 'link';
    }
    if (target.closest(textEntry)) return 'pencil';
    if (target.closest(actionable)) return 'arrow';
    return target.closest(writingArea) || isOverText(target, x, y) ? 'pencil' : 'arrow';
  }

  function magnify(link, x, y) {
    const source = link.closest('p, li, dd, h2, h3') || link;
    if (lensSource !== source) {
      lensSource = source;
      const copy = source.cloneNode(true);
      const originals = [source, ...source.querySelectorAll('*')];
      const copies = [copy, ...copy.querySelectorAll('*')];
      lensPairs = originals.map((original, index) => {
        const clone = copies[index];
        const style = getComputedStyle(original);
        clone.removeAttribute('id');
        clone.removeAttribute('href');
        for (const property of lensStyles) clone.style.setProperty(property, style.getPropertyValue(property));
        return [original, clone];
      });
      copy.style.setProperty('margin', '0', 'important');
      lensContent.replaceChildren(copy);
    }

    const bounds = source.getBoundingClientRect();
    lensContent.style.width = bounds.width + 'px';
    lensContent.style.transform = `translate(${17 + (bounds.left - x) * lensZoom}px, ${17 + (bounds.top - y) * lensZoom}px) scale(${lensZoom})`;
    for (const [original, clone] of lensPairs) {
      const style = getComputedStyle(original);
      clone.style.color = style.color;
      clone.style.transform = style.transform;
      clone.style.transformOrigin = style.transformOrigin;
      clone.style.transition = 'none';
      clone.style.opacity = style.opacity;
    }
    if (source.getAnimations({ subtree: true }).some(animation => animation.playState === 'running')) schedule();
  }

  function render() {
    frame = 0;
    if (!enabled || !pointer) return;
    const { x, y } = pointer;
    const target = document.elementFromPoint(x, y);
    const mode = target && (stroke ? 'pencil' : cursorMode(target, x, y));
    const visible = Boolean(mode);
    cursor.hidden = !visible;
    document.body.classList.toggle('cursor-visible', !!visible);
    if (!visible) return;
    cursor.dataset.mode = mode;
    if (mode === 'link') magnify(target.closest('a[href]'), x, y);
    else if (lensSource) {
      lensSource = undefined;
      lensPairs = [];
      lensContent.replaceChildren();
    }
    cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function positionMarks() {
    pageMarks.setAttribute('transform', `translate(${-scrollX} ${-scrollY})`);
    if (pointer) schedule();
  }

  function addPoint(x, y) {
    const point = ink.createSVGPoint();
    point.x = x + scrollX;
    point.y = y + scrollY;
    stroke.line.points.appendItem(point);
    return point;
  }

  document.addEventListener('pointermove', event => {
    if (!enabled || event.pointerType !== 'mouse') return;
    pointer = { x: event.clientX, y: event.clientY };
    if (stroke && !event.target.closest(writingArea)) endStroke();
    if (stroke && event.pointerId === stroke.id) {
      addPoint(pointer.x, pointer.y);
      if (!stroke.line.isConnected &&
          Math.hypot(pointer.x - stroke.x, pointer.y - stroke.y) >= 2) {
        clearTimeout(stroke.dotTimer);
        stroke.dot.remove();
        pageMarks.append(stroke.line);
      }
    }
    schedule();
  });

  document.addEventListener('pointerdown', event => {
    if (!enabled || event.pointerType !== 'mouse' || event.button !== 0) return;
    pointer = { x: event.clientX, y: event.clientY };
    schedule();
    if (event.target.closest('.media-zone')) cursor.setAttribute('data-pressed', '');
    if (!event.target.closest(writingArea) || event.target.closest(actionable) || event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    stroke = { id: event.pointerId, x: event.clientX, y: event.clientY, line: svg('polyline'), dot: svg('circle') };
    const markColor = markColors[markColorIndex];
    stroke.line.style.setProperty('--mark-color', markColor);
    stroke.dot.style.setProperty('--mark-color', markColor);
    const point = addPoint(stroke.x, stroke.y);
    stroke.dot.setAttribute('cx', point.x);
    stroke.dot.setAttribute('cy', point.y);
    stroke.dot.setAttribute('r', '1.55');
    const { dot } = stroke;
    stroke.dotTimer = setTimeout(() => pageMarks.append(dot), 240);
    schedule();
  }, { passive: false });

  document.addEventListener('dblclick', event => {
    if (!enabled || !event.target.closest(writingArea) || event.target.closest(actionable) || event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return;
    markColorIndex = (markColorIndex + 1) % markColors.length;
  });

  function endStroke() {
    cursor.removeAttribute('data-pressed');
    if (stroke) clearTimeout(stroke.dotTimer);
    stroke = undefined;
    schedule();
  }

  function hide() {
    endStroke();
    pointer = undefined;
    cursor.hidden = true;
    document.body.classList.remove('cursor-visible');
  }

  window.addEventListener('pointerup', endStroke);
  window.addEventListener('pointercancel', hide);
  window.addEventListener('blur', hide);
  document.documentElement.addEventListener('pointerleave', hide);
  document.addEventListener('dragstart', event => { if (stroke) event.preventDefault(); });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    endStroke();
    pageMarks.replaceChildren();
  });
  document.addEventListener('scroll', positionMarks, { capture: true, passive: true });
  window.addEventListener('resize', positionMarks);
  document.addEventListener('personalitychange', syncPersonality);
  mouse.addEventListener('change', syncPersonality);
  const layout = document.querySelector('main');
  if (layout) new ResizeObserver(positionMarks).observe(layout);
  syncPersonality();
  positionMarks();
})();
