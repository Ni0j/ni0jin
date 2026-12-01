const still = (src, label) => ({ src, label, type: 'image' });
const film = (src, label, poster) => ({ src, label, poster, type: 'video' });
const existing = Object.fromEntries(window.PROJECTS.map(project => [project.id, project]));

function selectWork(id, title, lead = [], ratio) {
  const project = existing[id];
  const previousMedia = project.media.map(asset => ({
    ...asset,
    poster: asset.type === 'video' ? asset.poster || project.cover : undefined
  }));
  return { ...project, title, ratio, media: [...lead, ...previousMedia] };
}

const selectedWork = [
  {
    id: 'no-more-cmy',
    title: 'No More CMY',
    subtitle: 'Website, Poster, 2026',
    website: 'https://nomorecmy.de/',
    description: 'Website and poster for a new nonprofit collecting work in black, white, and gray. I designed the site around an initial collection of more than 10 works, and the collection has continued to grow since launch. The poster was shared across multiple social media platforms.',
    ratio: '4 / 3',
    media: [
      film('../newwoorklist/nomorecmy_web.mp4', 'No More CMY site recording', 'work-media/no-more-cmy.jpg'),
      film('../newwoorklist/poster_motion2.mp4', 'Open call motion poster', 'work-media/no-more-cmy-poster.jpg')
    ]
  },
  {
    ...existing['devil-return'],
    title: 'DevilReturns',
    subtitle: 'Invitation Flyer, Envelope, Tickets, 2024',
    description: 'Invitation for a private stargazing event, sent to everyone on the guest list. The featured star’s nickname, “Devil,” inspired the design’s elegant, mysterious tone.',
    media: [
      still('work-media/devilreturns-posters.jpg', 'Invitation flyer'),
      still('work-media/devilreturns-ticket.jpg', 'Ticket and envelope')
    ]
  },
  {
    ...existing.pcell,
    title: 'pcell.otf',
    subtitle: 'Typeface, 2025',
    description: 'Self-initiated typeface inspired by mechanical cells. The letterforms look as though they’ve grown wild, even though their growth follows a fixed set of rules.',
    ratio: '3 / 2',
    media: [
      still('work-media/pcell-specimen.jpg', 'Typeface specimen'),
      film('../prototype/assets/video/pcell-full.mp4', 'Responsive point cloud', 'work-media/pcell-gesture.jpg')
    ]
  },
  {
    ...selectWork('re', 'RE:', [still('assets/images--re--010.jpg', 'Editorial system')]),
    subtitle: 'Editorial Identity, Motion, 2025',
    description: 'Visual identity for the first issue of a magazine about rethinking familiar ideas. In the motion graphics, organic forms break apart into cells and come back together as one. The issue’s imagery follows the same principle, breaking down into particles.'
  },
  {
    ...selectWork('lost-horizon', 'the [Lost H]orizon', [
      still('assets/images--the_Lost_Horizon--010.jpg', 'Physical dossier')
    ]),
    subtitle: 'Publication, Interactive Website, 2024',
    description: 'Dossier on how people in different fields understand reality. Readers can find the password hidden in the files and use it to enter the project’s admin site.',
    website: 'https://ni0j.github.io/theLostHorizon/'
  },
  {
    ...existing.echoes,
    title: '井與符 Echoes of the Past',
    subtitle: 'Publication, 2024',
    description: 'Book about NYC manhole covers as fulu, protective talismans used to seal and guard. Cast-iron covers serve a similar purpose. They seal off the world beneath the street, protecting the infrastructure below and the people passing above.',
    website: undefined,
    media: [
      still('work-media/echoes-proof.jpg', 'Publication proof'),
      still('work-media/echoes-spread.jpg', 'Publication spread'),
      still('../newwoorklist/motion_book.gif', 'Animated book preview')
    ]
  },
  {
    ...existing['auto-obituary'],
    subtitle: 'Artist Book, 2025',
    description: '遺書 collects fourteen songs たなか released as ぼくのりりっくのぼうよみ, a name he retired with his January 29, 2019 performance 葬式. I bound the book by hand so the folds rise in steps, giving shape to the way a thought forms over time.',
    showings: [
      {
        name: 'Bonjour Art Book Fair, Shanghai',
        start: '2026-12-04',
        end: '2026-12-06',
        dates: 'December 4–6, 2026'
      },
      { name: 'Offset Art Book Fair, 2025' }
    ],
    ratio: '3 / 2',
    media: [0, 1, 2, 5].map(index => ({
      ...existing['auto-obituary'].media[index],
      centered: index === 5
    }))
  },
  {
    id: 'knowaboutme',
    title: 'knowaboutme.com',
    subtitle: 'Website, 2026',
    description: 'Website design and creative coding for my personal site. I share it with people who want to get to know me and my work.',
    media: [film('../newwoorklist/knowaboutme.com.mp4', 'Website recording', 'work-media/knowaboutme.jpg')]
  }
];

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

const videoViewport = new IntersectionObserver(entries => {
  for (const { target: video, intersectionRatio } of entries) {
    if (!video.isConnected) continue;
    if (intersectionRatio >= 0.2 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }
}, { threshold: 0.2 });

function mountProject(project, index) {
  const section = element('article', 'work');
  section.id = project.id;
  const copy = element('div', 'work-copy');
  const title = element('h2', null, project.title);
  title.id = project.id + '-title';
  section.setAttribute('aria-labelledby', title.id);
  copy.append(title);
  const meta = project.subtitle && element('p', 'work-meta', project.subtitle);
  if (project.website) {
    const label = 'Website';
    const start = project.subtitle?.indexOf(label) ?? -1;
    const link = element('a', 'work-website', start >= 0 ? label : project.title);
    link.href = project.website;
    link.setAttribute('aria-label', 'Visit website for ' + project.title);
    if (start >= 0) {
      meta.replaceChildren(project.subtitle.slice(0, start), link, project.subtitle.slice(start + label.length));
    } else {
      title.replaceChildren(link);
    }
  }
  if (meta) copy.append(meta);
  if (project.description) copy.append(element('p', 'work-description', project.description));
  if (project.showings) {
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
    for (const showing of project.showings) {
      let prefix = 'Previously exhibited at';
      if (showing.start && today < showing.start) prefix = 'Upcoming exhibition at';
      else if (showing.end && today <= showing.end) prefix = 'Currently exhibited at';
      const text = prefix + ' ' + showing.name + (showing.dates ? ' · ' + showing.dates : '');
      copy.append(element('p', 'work-meta', text));
    }
  }
  if (project.exhibition) {
    const event = project.exhibition;
    const state = window.publicEventState(event);
    const label = { next: 'Upcoming exhibition', 'on show': 'On view at', recent: 'Exhibited at' }[state];
    const credit = element('p', 'work-exhibition');
    const link = element('a', null, event.title);
    link.href = event.source;
    credit.append(label, document.createElement('br'), link, document.createElement('br'), event.dates);
    copy.append(credit);
  }
  const isPlay = project.id.startsWith('play-');

  const figure = element('figure');
  const stage = element('div', 'work-media');
  if (project.ratio) stage.style.setProperty('--ratio', project.ratio);
  const tools = element('figcaption', 'work-tools');
  const status = element('span', 'media-announcement');
  status.setAttribute('aria-live', 'polite');
  const play = element('button', 'work-play', 'Play');
  play.type = 'button';
  play.hidden = true;
  play.addEventListener('click', async () => {
    const video = stage.querySelector('video');
    if (!video) return;
    video.controls = true;
    try {
      await video.play();
      if (stage.contains(video)) {
        video.focus({ preventScroll: true });
        play.hidden = true;
      }
    } catch {
      if (stage.contains(video)) video.focus({ preventScroll: true });
    }
  });
  const legend = element('div', 'work-legend');
  legend.append(play);
  tools.append(copy);
  if (isPlay) tools.append(legend);
  figure.append(stage, tools, status);
  section.append(figure);

  const media = [...new Map(project.media.map(asset => [asset.src, asset])).values()];
  if (!media.length) {
    stage.append(element('p', 'media-status', 'Documentation coming soon.'));
    legend.hidden = true;
    return section;
  }

  let current = 0;
  function show(direction = 0) {
    current = (current + direction + media.length) % media.length;
    const asset = media[current];
    const isVideo = asset.type === 'video';
    const node = element(isVideo ? 'video' : 'img', direction ? 'switched' : null);
    const label = asset.label || project.title;
    if (asset.centered) node.style.objectPosition = 'center';
    stage.style.setProperty('--slide-from', direction < 0 ? '-8px' : '8px');
    if (isVideo) {
      node.muted = true;
      node.defaultMuted = true;
      node.playsInline = true;
      node.loop = !isPlay;
      node.addEventListener('playing', () => { play.textContent = 'Video controls'; });
      node.addEventListener('pause', () => { if (stage.contains(node)) play.textContent = 'Play'; });
      node.addEventListener('ended', () => { play.textContent = 'Replay'; });
      node.preload = 'none';
      if (asset.poster) node.poster = asset.poster;
      node.setAttribute('aria-label', label);
    } else {
      node.alt = label;
      node.loading = index < 2 || direction ? 'eager' : 'lazy';
    }
    node.addEventListener('error', () => {
      if (stage.contains(node)) {
        if (isVideo) videoViewport.unobserve(node);
        node.replaceWith(element('p', 'media-status', 'This media could not load.'));
        play.hidden = true;
      }
    }, { once: true });
    const previousVideo = stage.querySelector('video');
    if (previousVideo) {
      videoViewport.unobserve(previousVideo);
      previousVideo.pause();
    }
    if (stage.firstElementChild?.matches('img, video, .media-status')) {
      stage.firstElementChild.replaceWith(node);
    } else {
      stage.prepend(node);
    }
    node.src = asset.src;
    status.textContent = media.length > 1 ? label + ', item ' + (current + 1) + ' of ' + media.length : '';
    play.textContent = 'Play';
    play.hidden = !isVideo;
    if (isVideo) videoViewport.observe(node);
  }

  if (media.length > 1) {
    for (const [direction, label] of [[-1, 'Previous'], [1, 'Next']]) {
      const button = element('button', direction < 0 ? 'media-zone media-prev' : 'media-zone media-next', direction < 0 ? '<---' : '--->');
      button.type = 'button';
      button.setAttribute('aria-label', label + ' media for ' + project.title);
      button.addEventListener('click', () => show(direction));
      stage.append(button);
    }
    figure.addEventListener('keydown', event => {
      if (event.target.tagName !== 'BUTTON') return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        show(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
  }

  show();
  return section;
}

const work = document.getElementById('work');
if (work.classList.contains('play-field')) {
  const studies = [
    ['jellyfish', 0, 'Jellyfish'],
    ['prototypes', 1, 'Asc11'],
    ['photoetching', 0, 'Den Haag photo etching'],
    ['music', 4, 'Tru'],
    ['prototypes', 0, 'Pre:no:post', 'https://ni0j.github.io/prenopost/'],
    ['music', 6, 'Klepto'],
    ['music', 0, 'GALA'],
    ['the-one', 1, 'The One'],
    ['music', 7, 'Deep Learning'],
    ['music', 1, 'Zombie'],
    ['music', 3, 'KOCAINE CASTLE'],
    ['music', 5, 'I’ll be alone'],
    ['music', 8, 'Pu(ff)']
  ];
  for (const [id, mediaIndex, title, website] of studies) {
    const project = selectWork(id, title);
    const asset = project.media[mediaIndex];
    if (id === 'music') asset.poster = window.NODE_PREVIEWS['music:' + mediaIndex];
    const exhibition = window.PUBLIC_UPDATES.events.find(event => event.project === id);
    work.append(mountProject({
      id: 'play-' + id + '-' + mediaIndex,
      title,
      exhibition,
      website,
      ratio: asset.width && asset.height ? asset.width + ' / ' + asset.height : id === 'jellyfish' ? '1 / 1' : '16 / 9',
      media: [id === 'music' ? asset : { ...asset, label: title }]
    }));
  }

  const photoStudies = [
    ['print-study', 'Tomorrow Does Not Exist', [
      ['1325', '3 / 4', 'Small print held with tweezers'],
      ['1333', '3 / 4', 'Close-up of the print'],
      ['5027', '9 / 16', 'Printed sheets on a cutting mat']
    ]],
    ['offset-2026', 'Shown at Offset Art Book Fair', [
      ['5109', '1 / 1', 'Etching on the display table'],
      ['5111', '1 / 1', 'Small prints on acrylic display stands'],
      ['5112', '1 / 1', 'Metallic prints on a plate']
    ]]
  ];
  for (const [group, title, photos] of photoStudies) {
    for (const [id, ratio, alt] of photos) {
      work.append(mountProject({
        id: 'play-' + group + '-' + id,
        title,
        ratio,
        media: [still('work-media/play/img_' + id + '.jpg?v=2', alt)]
      }, work.children.length));
    }
  }

  const viewport = work.parentElement;
  let drag;
  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('button, a, video[controls]')) return;
    drag = { x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('is-dragging');
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag) return;
    viewport.scrollLeft = drag.left - (event.clientX - drag.x);
    viewport.scrollTop = drag.top - (event.clientY - drag.y);
  });
  viewport.addEventListener('lostpointercapture', () => {
    drag = undefined;
    viewport.classList.remove('is-dragging');
  });
  viewport.addEventListener('dragstart', event => event.preventDefault());
} else {
  work.append(...selectedWork.map(mountProject));
}

const profileEdit = document.querySelector('.profile-edit');
if (profileEdit) {
  const block = profileEdit.querySelector('button');
  const original = profileEdit.querySelector('.profile-edit-original');
  const status = profileEdit.querySelector('.profile-edit-status');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let hits = 0;
  let impact;
  block.addEventListener('click', event => {
    hits += 1;
    profileEdit.dataset.hits = hits;
    if (hits < 4) {
      status.textContent = `Block cracked. ${4 - hits} hits left.`;
      if (!reducedMotion.matches) {
        impact?.cancel();
        impact = block.animate([
          { translate: '-2px 0' }, { translate: '2px 0' }, { translate: '0 0' }
        ], { duration: 140 });
      }
      return;
    }

    profileEdit.classList.add('is-broken');
    original.removeAttribute('aria-hidden');
    const moveFocus = event.detail === 0 && document.activeElement === block;
    block.hidden = true;
    if (moveFocus) original.focus();
    else status.textContent = 'Block broken. An alien.';

    function restoreHuman() {
      const restoreFocus = document.activeElement === original;
      hits = 0;
      delete profileEdit.dataset.hits;
      profileEdit.classList.add('has-returned');
      profileEdit.classList.remove('is-broken', 'is-revising');
      original.setAttribute('aria-hidden', 'true');
      block.hidden = false;
      if (restoreFocus) block.focus();
      else status.textContent = 'A human, breakable block.';
    }

    setTimeout(() => {
      if (reducedMotion.matches) {
        restoreHuman();
        return;
      }
      profileEdit.classList.add('is-revising');
      setTimeout(restoreHuman, 250);
    }, 2000);

    if (reducedMotion.matches) return;
    for (const [index, travel] of [[-28, -16], [-18, 16], [4, -26], [10, 22], [24, -15], [32, 16]].entries()) {
      const fragment = element('span', 'profile-edit-fragment');
      fragment.setAttribute('aria-hidden', 'true');
      fragment.style.left = `${18 + index * 12}%`;
      fragment.style.top = index % 2 ? '55%' : '24%';
      profileEdit.append(fragment);
      const [x, y] = travel;
      const burst = fragment.animate([
        { opacity: 1, transform: 'translate(0, 0)' },
        { opacity: 0, transform: `translate(${x}px, ${y}px) rotate(${x * 5}deg)` }
      ], { duration: 340, easing: 'ease-out' });
      burst.onfinish = () => fragment.remove();
    }
  });
}

const linkedProject = new URLSearchParams(location.search).get('project');
if (linkedProject) {
  const section = document.getElementById(linkedProject);
  if (section?.parentElement === work) section.scrollIntoView();
  else if (existing[linkedProject]) location.replace('../name/' + location.search + location.hash);
}
