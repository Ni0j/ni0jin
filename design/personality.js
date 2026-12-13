(() => {
  const root = document.documentElement;
  const preference = 'nio-design-personality';
  const cursorScript = new URL('reading-cursor.js?v=21', document.currentScript.src);
  const mouse = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let cursorLoading = false;
  let changingView = false;

  function loadCursor() {
    if (root.dataset.personality !== 'more' || !mouse.matches || cursorLoading) return;

    const script = document.createElement('script');
    script.src = cursorScript.href;
    cursorLoading = true;
    script.addEventListener('error', () => { cursorLoading = false; }, { once: true });
    document.head.append(script);
  }

  function setPersonality(mode) {
    if (root.dataset.personality === mode) return;
    root.dataset.personality = mode;
    syncAddOn();
    document.dispatchEvent(new Event('personalitychange'));
    loadCursor();
  }

  function syncAddOn() {
    document.querySelector('.addon-toggle')?.setAttribute(
      'aria-pressed', String(root.dataset.personality === 'more')
    );
  }

  function restorePersonality() {
    try {
      setPersonality(sessionStorage.getItem(preference) === 'more' ? 'more' : 'minimal');
    } catch {
      if (!root.dataset.personality) setPersonality('minimal');
    }
  }

  restorePersonality();
  document.addEventListener('DOMContentLoaded', () => {
    syncAddOn();
    document.querySelectorAll('[data-editor-draft]').forEach(prepareDraft);
  }, { once: true });
  window.addEventListener('pageshow', restorePersonality);
  mouse.addEventListener('change', loadCursor);

  function savePersonality(mode) {
    setPersonality(mode);
    try {
      sessionStorage.setItem(preference, mode);
    } catch {
      // The switch still works on the current page.
    }
  }

  function drawChalk(index) {
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 24;
    canvas.className = 'chalk-mark';
    canvas.setAttribute('aria-hidden', 'true');
    const brush = canvas.getContext('2d');
    if (!brush) return;

    let seed = 2161 + index * 541;
    function grain() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    brush.fillStyle = '#d4d4d4';
    for (let x = 4; x < 356; x += 1.4) {
      const progress = x / 360;
      const middle = 14 - 5 * progress + Math.sin(progress * 8 + index) * 2;
      const pressure = .3 + Math.sin(Math.PI * progress) * .7;
      for (let fleck = 0; fleck < 7; fleck += 1) {
        brush.globalAlpha = grain() * pressure * .82;
        brush.fillRect(
          x + grain() * 3,
          middle + (grain() - grain()) * (5 + 4 * pressure),
          1 + grain() * 5,
          .5 + grain() * 2.3
        );
      }
    }
    return canvas;
  }

  function prepareDraft(draft) {
    function wrapPieces(element) {
      for (const node of Array.from(element.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
          const piece = document.createElement('span');
          piece.className = 'copy-revision';
          node.before(piece);
          piece.append(node);
        } else if (node.nodeType === Node.ELEMENT_NODE && !node.hasAttribute('data-copy-keep')) {
          if (node.matches('.profile-edit')) node.classList.add('copy-revision');
          else wrapPieces(node);
        }
      }
    }
    wrapPieces(draft);
  }

  function chalkLines(draft, pieces) {
    const frame = draft.closest('[data-editor-copy]').getBoundingClientRect();
    const lines = [];
    for (const piece of pieces) {
      const range = document.createRange();
      range.selectNodeContents(piece);
      for (const rect of range.getClientRects()) {
        if (rect.width < 32 || rect.bottom <= frame.top || rect.top + 8 >= Math.min(frame.bottom, innerHeight)) continue;
        lines.push(rect);
      }
      if (lines.length >= 4) break;
    }
    return lines.slice(0, 4).flatMap((rect, index) => {
      const canvas = drawChalk(index);
      if (!canvas) return [];
      canvas.style.top = `${rect.top + rect.height * .54 - 4}px`;
      canvas.style.left = `${rect.left}px`;
      canvas.style.width = `${rect.width}px`;
      document.body.append(canvas);
      return [canvas];
    });
  }

  const wordDuration = 100;
  const wordInterval = 19;
  const lastWordStep = 16;

  function writeWords(piece, start) {
    const text = piece.textContent;
    const words = [];
    const fragment = document.createDocumentFragment();
    for (const token of text.match(/\s+|\S+/gu)) {
      if (!token.trim()) {
        fragment.append(token);
        continue;
      }
      const word = document.createElement('span');
      word.textContent = token;
      words.push(word);
      fragment.append(word);
    }
    piece.replaceChildren(fragment);
    return Promise.allSettled(words.map((word, index) => word.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      {
        duration: wordDuration,
        delay: start + Math.min(index, lastWordStep) * wordInterval,
        easing: 'ease-out',
        fill: 'backwards',
      }
    ).finished)).finally(() => { piece.textContent = text; });
  }

  function revealEdits(draft) {
    let start = 110;
    return Array.from(draft.children).flatMap(block => {
      const pieces = Array.from(block.querySelectorAll('.copy-revision'));
      if (!pieces.length) return [];

      const fadeDuration = block.matches('h2') ? 145 : 190;
      let writtenPiece;
      let wordCount = 1;
      for (const piece of pieces) {
        if (piece.childNodes.length !== 1 || piece.firstChild.nodeType !== Node.TEXT_NODE) continue;
        const count = piece.textContent.match(/\S+/gu)?.length ?? 0;
        if (count > wordCount) {
          writtenPiece = piece;
          wordCount = count;
        }
      }

      const reveals = pieces.map(piece => piece === writtenPiece ? writeWords(piece, start) : piece.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: fadeDuration, delay: start, easing: 'ease-out', fill: 'backwards' }
      ).finished);
      const writingDuration = writtenPiece ? wordDuration + Math.min(wordCount - 1, lastWordStep) * wordInterval : 0;
      start += Math.max(fadeDuration, writingDuration) + 45;
      return reveals;
    });
  }

  document.addEventListener('click', async event => {
    if (!event.target.closest('.addon-toggle') || changingView) return;

    const mode = root.dataset.personality === 'more' ? 'minimal' : 'more';
    const copy = document.querySelector('[data-editor-copy]');
    const minimal = copy?.querySelector(':scope > [data-editor-draft][data-minimal]');
    const personal = copy?.querySelector(':scope > [data-editor-draft][data-personal]');
    if (!copy?.animate || !minimal || !personal || reducedMotion.matches) {
      savePersonality(mode);
      return;
    }

    const [current, target] = mode === 'more' ? [minimal, personal] : [personal, minimal];
    const edits = Array.from(current.querySelectorAll('.copy-revision'));
    const shared = new Map(Array.from(current.querySelectorAll('[data-copy-keep]'), element => [
      element.dataset.copyKeep, element,
    ]));
    const marks = chalkLines(current, edits);
    const outgoing = [];
    changingView = true;

    try {
      await Promise.allSettled(marks.map((mark, index) => mark.animate(
        [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }],
        { duration: 315, delay: index * 48, easing: 'ease-out', fill: 'both' }
      ).finished));

      edits.forEach((piece, index) => {
        outgoing.push(piece.animate(
          [{ opacity: 1 }, { opacity: 0 }],
          { duration: 205, delay: (index % 3) * 22, fill: 'forwards' }
        ));
      });
      await Promise.allSettled(outgoing.map(animation => animation.finished));

      const retained = Array.from(target.querySelectorAll('[data-copy-keep]'), next => {
        const element = shared.get(next.dataset.copyKeep);
        return { element, next, position: element.getBoundingClientRect() };
      });
      const sharedBlocks = Array.from(copy.querySelectorAll('[data-copy-static]'), element => ({
        element, position: element.getBoundingClientRect(),
      }));
      retained.forEach(({ element, next }) => {
        const placeholder = element.cloneNode(true);
        element.replaceWith(placeholder);
        next.replaceWith(element);
      });
      marks.forEach(mark => mark.remove());
      savePersonality(mode);
      outgoing.forEach(animation => animation.cancel());

      const moves = [...retained, ...sharedBlocks].flatMap(({ element, position }) => {
        const destination = element.getBoundingClientRect();
        const x = position.left - destination.left;
        const y = position.top - destination.top;
        const inView = rect => rect.bottom > 0 && rect.top < innerHeight;
        if (Math.abs(x) + Math.abs(y) < 1 || !inView(position) || !inView(destination)) return [];
        const frames = element.hasAttribute('data-copy-flow')
          ? [{ left: `${x}px`, top: `${y}px` }, { left: '0px', top: '0px' }]
          : [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }];
        return [element.animate(
          frames,
          { duration: 750, easing: 'cubic-bezier(.22, .61, .36, 1)' }
        ).finished];
      });
      const reveals = revealEdits(target);
      await Promise.allSettled([...moves, ...reveals]);
    } finally {
      outgoing.forEach(animation => animation.cancel());
      marks.forEach(mark => mark.remove());
      changingView = false;
    }
  });
})();
