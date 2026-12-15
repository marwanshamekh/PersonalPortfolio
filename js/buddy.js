// Mini Marwan: a pixel-art buddy that guides visitors around the portfolio
document.addEventListener('DOMContentLoaded', () => {
  // 20 x 30 pixel map. Each letter is a color key, "." is empty.
  const BASE = [
    '......hHhHhHhH......',
    '.....HHHHHHHHHH.....',
    '....HHHHHHHHHHHH....',
    '....HHSSSSSSSSHH....',
    '....HSSSSSSSSSSH....',
    '....SSBBSSSSBBSS....',
    '...sSSWESSSSWESSs...',
    '....SSSSSSSSSSSS....',
    '....SSSSSssSSSSS....',
    '....sSSSMMMMSSSs....',
    '.....sSSSSSSSSs.....',
    '......LsSSSSsL......',
    '....LLLLSSSSLLLL....',
    '..JJJLLLLLLLLLLJJJ..',
    '.JJJJJJJLZLJJJJJJJJ.',
    '.JJjJJJJLLLJTTTJjJJ.',
    '.JJjJJJJLLLJJTTJjJJ.',
    '.JJjJJJJJLLJJJJJjJJ.',
    '.JJjJJJJJZJJJJJJjJJ.',
    '.JJjJJJJJZJJJJJJjJJ.',
    '..JJJJJJJZJJJJJJJJ..',
    '...JJJJJJjJJJJJJJ...',
    '....PPPPPPPPPPPP....',
    '....PPPPPpPPPPPP....',
    '....PPPPP..PPPPP....',
    '....PPPPp..pPPPP....',
    '....PPPPP..PPPPP....',
    '....PPPPP..PPPPP....',
    '...KKKKKK..KKKKKK...',
    '...kkkkkk..kkkkkk...'
  ];

  // Sitting poses: the head and chest move down 2 rows, the lower body is replaced
  const EMPTY_ROW = '....................';
  const LAPTOP_BOTTOM = [
    '.JJGGGGGGGGGGGGGGJJ.',
    '.JJGGGGGGGGGGGGGGJJ.',
    '.JJGGGGGGggGGGGGGJJ.',
    '.JJGGGGGGggGGGGGGJJ.',
    '.SSGGGGGGGGGGGGGGSS.',
    '..GGGGGGGGGGGGGGGG..',
    '.kkkkkkkkkkkkkkkkkk.',
    'PPPPPPPPPPPPPPPPPPPP',
    'KKPPPPPPPPPPPPPPPPKK',
    'kk................kk',
    EMPTY_ROW
  ];
  const SLEEP_BOTTOM = [
    '.JJjJJJJJLLJJJJJjJJ.',
    '.JJjJJJJJZJJJJJJjJJ.',
    '.JJjJJJJJZJJJJJJjJJ.',
    '..JJJJJJJZJJJJJJJJ..',
    '...JJJJJJjJJJJJJJ...',
    '....PPPPPPPPPPPP....',
    '..PPPPPPPPPPPPPPPP..',
    'PPPPPPPPPPPPPPPPPPPP',
    'KKPPPPPPPPPPPPPPPPKK',
    'kk................kk',
    EMPTY_ROW
  ];

  const HAIRSTYLES = [
    { name: 'curly', rows: null },
    { name: 'buzz cut', rows: [EMPTY_ROW, '......HHHHHHHH......', '....HHHHHHHHHHHH....'] }
  ];

  const OUTFITS = [
    { name: 'black jacket and light blue hoodie', J: '#161616', j: '#2c2c2c', Z: '#6a6a6a', T: '#e8e8e8', L: '#a9c6e6' },
    { name: 'light blue hoodie', J: '#a9c6e6', j: '#8fb0d6', Z: '#8fb0d6', T: '#a9c6e6', L: '#bcd4ee' },
    { name: 'white tee', J: '#f1f1f1', j: '#d9d9d9', Z: '#d9d9d9', T: '#f1f1f1', L: '#f1f1f1' },
    { name: 'green varsity jacket', J: '#0f6f43', j: '#138350', Z: '#e8e8e8', T: '#e8e8e8', L: '#a9c6e6' }
  ];

  const FIXED_COLORS = {
    H: '#1a1410', h: '#3a2c22', B: '#1a1410',
    S: '#b07a55', s: '#8f5f40', W: '#f3efe9', E: '#1b1b1b', M: '#6e3527',
    P: '#5c636e', p: '#454b55', K: '#1d1d1d', k: '#d6d6d6',
    G: '#8a9099', g: '#c8ccd2'
  };

  const DANCES = [
    { id: 'groove', pose: 'stand', line: 'Groove time!' },
    { id: 'cheer', pose: 'cheer', line: 'Hands up!' },
    { id: 'spin', pose: 'stand', line: 'Watch me spin!' },
    { id: 'shuffle', pose: 'shuffle', line: 'Little shuffle!' }
  ];

  const SECTION_LINES = {
    hero: "Hi! I'm mini Marwan. Scroll down and I'll show you around.",
    about: 'This is me: a CS and AI student who loves building for the web.',
    works: 'My favorite projects live here. Click any card for the full story.',
    services: "Here's how we'd work together, step by step.",
    contact: 'Got an idea? Send me a message, it lands straight in my inbox.'
  };

  const SKILL_LINES = [
    (s) => `${s}? Yep, I use that a lot.`,
    (s) => `${s}, one of my favorite tools.`,
    (s) => `I've built real projects with ${s}.`
  ];

  const IDLE_LAPTOP_MS = 20000;
  const IDLE_SLEEP_MS = 60000;
  const DANCE_MS = 6000;
  const STORAGE_KEY = 'buddyPrefs';
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const loadPrefs = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch (e) {
      return {};
    }
  };

  const clampIndex = (value, length) => (Number.isInteger(value) && value >= 0 && value < length ? value : 0);
  const saved = loadPrefs();
  const savedPos = saved.pos && Number.isFinite(saved.pos.x) && Number.isFinite(saved.pos.y) ? saved.pos : null;

  const state = {
    prefs: {
      hair: clampIndex(saved.hair, HAIRSTYLES.length),
      outfit: clampIndex(saved.outfit, OUTFITS.length),
      hidden: saved.hidden === true,
      pos: savedPos ? { x: savedPos.x, y: savedPos.y, left: savedPos.left === true } : null
    },
    pose: 'stand',
    frame: 0,
    blink: false,
    look: 0,
    danceIndex: -1,
    poseTimer: null,
    hideTimer: null,
    lastSpoken: '',
    lastSpokenAt: 0,
    lastActive: Date.now(),
    seenSections: new Set()
  };

  const savePrefs = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.prefs));
    } catch (e) {
      // Storage is optional
    }
  };

  // Build the widget
  const root = document.createElement('div');
  root.className = 'buddy';
  root.setAttribute('aria-label', 'Site guide');
  root.innerHTML = `
    <div class="buddy-bubble" role="status" aria-live="polite"></div>
    <div class="buddy-row">
      <div class="buddy-menu" id="buddyMenu">
        <button type="button" data-action="dance">Dance</button>
        <button type="button" data-action="hi">Say hi</button>
        <button type="button" data-action="hair">Hair</button>
        <button type="button" data-action="outfit">Outfit</button>
        <button type="button" data-action="hide">Hide</button>
      </div>
      <button type="button" class="buddy-character" aria-label="Mini Marwan. Click for options, or drag to move him." aria-expanded="false" aria-controls="buddyMenu">
        <span class="buddy-fx" aria-hidden="true"></span>
        <svg viewBox="0 0 20 30" shape-rendering="crispEdges" aria-hidden="true" focusable="false"></svg>
      </button>
    </div>
    <button type="button" class="buddy-reopen" aria-label="Show mini Marwan">
      <svg viewBox="0 0 20 30" width="22" height="33" shape-rendering="crispEdges" aria-hidden="true" focusable="false"></svg>
    </button>
  `;
  document.body.appendChild(root);

  const bubble = root.querySelector('.buddy-bubble');
  const characterBtn = root.querySelector('.buddy-character');
  const svg = characterBtn.querySelector('svg');
  const fx = characterBtn.querySelector('.buddy-fx');
  const reopenBtn = root.querySelector('.buddy-reopen');
  const reopenSvg = reopenBtn.querySelector('svg');
  const menu = root.querySelector('.buddy-menu');

  // ---------- Drawing ----------
  const setCell = (grid, row, col, key) => {
    const line = grid[row];
    if (!line || col < 0 || col >= line.length) return;
    grid[row] = line.slice(0, col) + key + line.slice(col + 1);
  };

  const raiseArm = (grid, side, tilt, off) => {
    const outer = side === 'right' ? [17, 18] : [1, 2];
    const inner = side === 'right' ? 16 : 3;
    const step = side === 'right' ? 1 : -1;

    for (let r = off + 14; r <= off + 20; r += 1) {
      outer.forEach((c) => setCell(grid, r, c, '.'));
      if (grid[r][inner] === 'j') setCell(grid, r, inner, 'J');
    }

    const handCols = tilt ? outer.map((c) => c + step) : outer;
    const upperCols = tilt ? outer.map((c) => c + step) : outer;
    [off + 7, off + 8].forEach((r) => handCols.forEach((c) => setCell(grid, r, c, 'S')));
    [off + 9, off + 10].forEach((r) => upperCols.forEach((c) => setCell(grid, r, c, 'J')));
    [off + 11, off + 12].forEach((r) => outer.forEach((c) => setCell(grid, r, c, 'J')));
  };

  const liftFoot = (grid, side) => {
    if (side === 'left') {
      grid[27] = '...KKKKKK..PPPPP....';
      grid[28] = '...kkkkkk..KKKKKK...';
      grid[29] = '...........kkkkkk...';
    } else {
      grid[27] = '....PPPPP..KKKKKK...';
      grid[28] = '...KKKKKK..kkkkkk...';
      grid[29] = '...kkkkkk...........';
    }
  };

  const buildGrid = () => {
    const { pose, frame } = state;
    const sitting = pose === 'laptop' || pose === 'sleep';
    const off = sitting ? 2 : 0;
    const grid = sitting
      ? [EMPTY_ROW, EMPTY_ROW, ...BASE.slice(0, 17), ...(pose === 'laptop' ? LAPTOP_BOTTOM : SLEEP_BOTTOM)]
      : BASE.slice();

    const hairRows = HAIRSTYLES[state.prefs.hair].rows;
    if (hairRows) hairRows.forEach((row, i) => { grid[off + i] = row; });

    const armsUp = pose === 'held' || pose === 'stretch' || (pose === 'cheer' && frame % 2 === 1);
    if (pose === 'wave') raiseArm(grid, 'right', frame % 2 === 1, off);
    if (armsUp) {
      raiseArm(grid, 'right', false, off);
      raiseArm(grid, 'left', false, off);
    }
    if (pose === 'shuffle') liftFoot(grid, frame % 2 === 0 ? 'left' : 'right');
    if (pose === 'laptop' && frame % 2 === 1) grid[off + 21] = '.sSGGGGGGGGGGGGGGSs.';

    const eyeRow = off + 6;
    const eyeCols = [6, 7, 12, 13];
    if (pose === 'sleep' || state.blink) {
      eyeCols.forEach((c) => setCell(grid, eyeRow, c, 'C'));
    } else if (pose === 'laptop') {
      eyeCols.forEach((c) => setCell(grid, eyeRow, c, 'D'));
    } else if (state.look !== 0) {
      setCell(grid, eyeRow, 6, state.look > 0 ? 'W' : 'E');
      setCell(grid, eyeRow, 7, state.look > 0 ? 'E' : 'W');
      setCell(grid, eyeRow, 12, state.look > 0 ? 'W' : 'E');
      setCell(grid, eyeRow, 13, state.look > 0 ? 'E' : 'W');
    }

    if (pose === 'sleep' || pose === 'held' || pose === 'stretch') {
      grid[off + 9] = '....sSSSSMMSSSSs....';
    }
    return grid;
  };

  const NS = 'http://www.w3.org/2000/svg';
  const addRect = (fragment, x, y, w, h, fill) => {
    const rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('x', x);
    rect.setAttribute('y', y);
    rect.setAttribute('width', w);
    rect.setAttribute('height', h);
    rect.setAttribute('fill', fill);
    fragment.appendChild(rect);
  };

  const renderInto = (target, grid) => {
    const outfit = OUTFITS[state.prefs.outfit];
    const colors = { ...FIXED_COLORS, J: outfit.J, j: outfit.j, Z: outfit.Z, T: outfit.T, L: outfit.L };
    const fragment = document.createDocumentFragment();

    grid.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const key = row[x];
        if (key === '.') { x += 1; continue; }
        if (key === 'C') {
          addRect(fragment, x, y, 1, 1, colors.S);
          addRect(fragment, x, y + 0.55, 1, 0.35, colors.E);
          x += 1;
          continue;
        }
        if (key === 'D') {
          addRect(fragment, x, y, 1, 0.5, colors.W);
          addRect(fragment, x, y + 0.5, 1, 0.5, colors.E);
          x += 1;
          continue;
        }
        let width = 1;
        while (row[x + width] === key) width += 1;
        addRect(fragment, x, y, width, 1, colors[key]);
        x += width;
      }
    });
    target.replaceChildren(fragment);
  };

  const draw = () => {
    const grid = buildGrid();
    renderInto(svg, grid);
    renderInto(reopenSvg, grid);
  };

  // ---------- Effects above the head ----------
  const setFx = (pose) => {
    fx.replaceChildren();
    fx.className = 'buddy-fx';
    if (pose === 'sleep') {
      fx.classList.add('is-sleep');
      ['z', 'z', 'Z'].forEach((letter) => {
        const span = document.createElement('span');
        span.textContent = letter;
        fx.appendChild(span);
      });
    } else if (pose === 'laptop') {
      fx.classList.add('is-code');
      ['</>', '{ }', ';'].forEach((sign) => {
        const span = document.createElement('span');
        span.textContent = sign;
        fx.appendChild(span);
      });
    }
  };

  // ---------- Speech ----------
  const hideBubble = () => bubble.classList.remove('is-visible');

  const say = (text, { force = false, duration = 5500 } = {}) => {
    if (state.prefs.hidden || !text) return;
    const now = Date.now();
    if (!force && text === state.lastSpoken && now - state.lastSpokenAt < 8000) return;
    state.lastSpoken = text;
    state.lastSpokenAt = now;
    bubble.textContent = text;
    bubble.classList.add('is-visible');
    clearTimeout(state.hideTimer);
    state.hideTimer = setTimeout(hideBubble, duration);
  };

  // ---------- Poses ----------
  const setPose = (pose, { ms = 0, dance = '' } = {}) => {
    clearTimeout(state.poseTimer);
    state.pose = pose;
    state.frame = 0;
    if (dance) root.dataset.dance = dance;
    else delete root.dataset.dance;
    root.classList.toggle('is-sitting', pose === 'laptop');
    root.classList.toggle('is-sleeping', pose === 'sleep');
    setFx(pose);
    draw();
    if (ms) state.poseTimer = setTimeout(() => setPose('stand'), ms);
  };

  const startNextDance = () => {
    state.danceIndex = (state.danceIndex + 1) % DANCES.length;
    const dance = DANCES[state.danceIndex];
    setPose(dance.pose, { ms: DANCE_MS, dance: dance.id });
    say(dance.line, { force: true, duration: 2500 });
  };

  // Waving says hi without words
  const wave = ({ quiet = true } = {}) => {
    if (quiet) hideBubble();
    setPose('wave', { ms: 2400 });
  };

  const celebrate = () => {
    setPose('cheer', { ms: 1800, dance: 'cheer' });
  };

  // Animation frames (waving hand, dancing arms and feet, typing)
  const ANIMATED = new Set(['wave', 'cheer', 'shuffle', 'laptop']);
  setInterval(() => {
    if (document.hidden || state.prefs.hidden || !ANIMATED.has(state.pose)) return;
    state.frame += 1;
    draw();
  }, 260);

  // ---------- Menu ----------
  const setMenuOpen = (open) => {
    root.classList.toggle('menu-open', open);
    characterBtn.setAttribute('aria-expanded', String(open));
    menu.querySelectorAll('button').forEach((btn) => { btn.tabIndex = open ? 0 : -1; });
  };

  const setHidden = (hidden) => {
    state.prefs.hidden = hidden;
    root.classList.toggle('is-hidden', hidden);
    if (hidden) {
      setMenuOpen(false);
      setPose('stand');
      hideBubble();
    }
    savePrefs();
  };

  menu.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const action = button.dataset.action;

    if (action === 'dance') {
      startNextDance();
    } else if (action === 'hi') {
      wave();
    } else if (action === 'hair') {
      state.prefs.hair = (state.prefs.hair + 1) % HAIRSTYLES.length;
      savePrefs();
      draw();
      say(`New look: ${HAIRSTYLES[state.prefs.hair].name}. What do you think?`, { force: true });
    } else if (action === 'outfit') {
      state.prefs.outfit = (state.prefs.outfit + 1) % OUTFITS.length;
      savePrefs();
      draw();
      say(`Switched to my ${OUTFITS[state.prefs.outfit].name}.`, { force: true });
    } else if (action === 'hide') {
      setHidden(true);
      reopenBtn.focus();
    }
  });

  reopenBtn.addEventListener('click', () => {
    setHidden(false);
    wave();
    characterBtn.focus();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && root.classList.contains('menu-open')) {
      setMenuOpen(false);
      characterBtn.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (root.classList.contains('menu-open') && !root.contains(event.target)) setMenuOpen(false);
  });

  // ---------- Dragging ----------
  const EDGE = 8;

  // Mirrors the layout on the left half of the screen and keeps the character in place.
  // Returns how far the widget box moved, so a drag in progress can follow it.
  const updateSide = () => {
    const before = characterBtn.getBoundingClientRect();
    const rootRect = root.getBoundingClientRect();
    const onLeft = before.left + before.width / 2 < window.innerWidth / 2;
    if (onLeft === root.classList.contains('on-left')) return { dx: 0, dy: 0 };
    root.classList.toggle('on-left', onLeft);
    const after = characterBtn.getBoundingClientRect();
    const target = placeAt(rootRect.left + (before.left - after.left), rootRect.top + (before.top - after.top));
    return { dx: target.left - rootRect.left, dy: target.top - rootRect.top };
  };

  function placeAt(x, y) {
    const maxX = window.innerWidth - root.offsetWidth - EDGE;
    const maxY = window.innerHeight - root.offsetHeight - EDGE;
    const left = Math.round(Math.min(Math.max(EDGE, x), Math.max(EDGE, maxX)));
    const top = Math.round(Math.min(Math.max(EDGE, y), Math.max(EDGE, maxY)));
    root.style.left = `${left}px`;
    root.style.top = `${top}px`;
    root.style.right = 'auto';
    root.style.bottom = 'auto';
    return { left, top };
  }

  let drag = null;
  let suppressClick = false;

  characterBtn.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const rect = root.getBoundingClientRect();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, moved: false };
    try { characterBtn.setPointerCapture(event.pointerId); } catch (e) { /* not supported */ }
  });

  characterBtn.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      root.classList.add('is-dragging');
      setMenuOpen(false);
      hideBubble();
      setPose('held');
    }
    placeAt(drag.left + dx, drag.top + dy);
    const shift = updateSide();
    drag.left += shift.dx;
    drag.top += shift.dy;
  });

  const endDrag = (event) => {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    const moved = drag.moved;
    drag = null;
    if (!moved) return;
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    root.classList.remove('is-dragging');
    updateSide();
    const rect = root.getBoundingClientRect();
    state.prefs.pos = { x: Math.round(rect.left), y: Math.round(rect.top), left: root.classList.contains('on-left') };
    savePrefs();
    setPose('stand');
    root.classList.remove('is-landing');
    void root.offsetWidth;
    root.classList.add('is-landing');
    setTimeout(() => root.classList.remove('is-landing'), 500);
  };

  characterBtn.addEventListener('pointerup', endDrag);
  characterBtn.addEventListener('pointercancel', endDrag);

  characterBtn.addEventListener('click', (event) => {
    if (suppressClick) {
      event.preventDefault();
      return;
    }
    const open = !root.classList.contains('menu-open');
    setMenuOpen(open);
    if (open) say('Want me to dance or change my look?', { force: true });
  });

  window.addEventListener('resize', () => {
    if (!state.prefs.pos) return;
    const rect = root.getBoundingClientRect();
    placeAt(rect.left, rect.top);
  });

  // ---------- Idle: laptop, then sleep ----------
  const markActive = () => {
    state.lastActive = Date.now();
    if (state.pose === 'laptop') {
      setPose('stand');
    } else if (state.pose === 'sleep') {
      setPose('stretch', { ms: 1100 });
      say("Huh? I'm up, I'm up!", { force: true, duration: 2500 });
    }
  };

  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach((type) => {
    window.addEventListener(type, markActive, { passive: true });
  });

  setInterval(() => {
    if (document.hidden || state.prefs.hidden || drag) return;
    const idle = Date.now() - state.lastActive;
    if (idle >= IDLE_SLEEP_MS && state.pose === 'laptop') {
      hideBubble();
      setPose('sleep');
    } else if (idle >= IDLE_LAPTOP_MS && state.pose === 'stand') {
      hideBubble();
      setPose('laptop');
    }
  }, 1000);

  // ---------- Section messages while scrolling ----------
  const sections = Object.keys(SECTION_LINES).map((id) => document.getElementById(id)).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        if (state.seenSections.has(id)) return;
        state.seenSections.add(id);
        say(SECTION_LINES[id]);
      });
    }, { threshold: 0.35 });
    sections.forEach((section) => sectionObserver.observe(section));
  }

  // ---------- Hover and focus messages ----------
  const cleanText = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

  const hoverLineFor = (target) => {
    let el;
    if ((el = target.closest('.project-card'))) {
      const title = cleanText(el.querySelector('.project-title'));
      return title ? `${title}. Click to see how I built it.` : 'Click to see the project details.';
    }
    if ((el = target.closest('.skill-pill'))) {
      const skill = cleanText(el);
      return SKILL_LINES[skill.length % SKILL_LINES.length](skill);
    }
    if ((el = target.closest('.nav-link, .mobile-nav-link, .footer-link'))) return `Jump to ${cleanText(el).toLowerCase()}.`;
    if (target.closest('#themeToggle')) return 'Switch the lights. I look good in both.';
    if (target.closest('#heroImageFrame')) return "That's the real me. I'm the pixel version.";
    if (target.closest('.cta-primary')) return 'My projects are this way!';
    if (target.closest('.cta-secondary')) return "Let's talk about your idea.";
    if (target.closest('#toggleProjectsBtn')) return "There's more where that came from.";
    if ((el = target.closest('.social-circle-link'))) return `Find me on ${el.getAttribute('aria-label') || 'there'}.`;
    if ((el = target.closest('.process-step'))) {
      const number = cleanText(el.querySelector('.process-step-number'));
      const title = cleanText(el.querySelector('.process-step-title'));
      return number && title ? `Step ${number}: ${title.toLowerCase()}.` : '';
    }
    if (target.closest('#contactSubmitBtn')) return 'Ready when you are!';
    if (target.closest('.contact-form-input, .contact-form-textarea')) return 'Tell me about your idea, I read every message.';
    if (target.closest('.brand-logo')) return 'Back to the top!';
    return '';
  };

  let hoverTimer = null;
  const canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  if (canHover) {
    document.addEventListener('mouseover', (event) => {
      if (root.contains(event.target) || drag) return;
      const line = hoverLineFor(event.target);
      if (!line) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => say(line), 180);
    }, { passive: true });
  }

  document.addEventListener('focusin', (event) => {
    if (root.contains(event.target)) return;
    const line = hoverLineFor(event.target);
    if (line) say(line);
  });

  // ---------- Contact form reactions ----------
  const contactStatus = document.getElementById('contactFormStatus');
  if (contactStatus && 'MutationObserver' in window) {
    new MutationObserver(() => {
      if (contactStatus.classList.contains('is-success')) {
        celebrate();
        say("Got it! I'll get back to you soon.", { force: true });
      } else if (contactStatus.classList.contains('is-error')) {
        say('Hmm, something is missing. Check the fields above.', { force: true });
      }
    }).observe(contactStatus, { attributes: true, attributeFilter: ['class'] });
  }

  // ---------- Eyes follow the cursor, and he blinks ----------
  let lookFrame = null;
  document.addEventListener('mousemove', (event) => {
    if (lookFrame) return;
    lookFrame = requestAnimationFrame(() => {
      lookFrame = null;
      const rect = svg.getBoundingClientRect();
      if (!rect.width) return;
      const dx = event.clientX - (rect.left + rect.width / 2);
      const look = dx < -80 ? -1 : dx > 80 ? 1 : 0;
      if (look !== state.look) {
        state.look = look;
        draw();
      }
    });
  }, { passive: true });

  if (!prefersReducedMotion) {
    setInterval(() => {
      if (document.hidden || state.prefs.hidden || state.pose === 'sleep') return;
      state.blink = true;
      draw();
      setTimeout(() => {
        state.blink = false;
        draw();
      }, 140);
    }, 3200);
  }

  // ---------- Start ----------
  setMenuOpen(false);
  if (state.prefs.pos) {
    root.classList.toggle('on-left', state.prefs.pos.left);
    placeAt(state.prefs.pos.x, state.prefs.pos.y);
  }
  if (state.prefs.hidden) {
    root.classList.add('is-hidden');
    draw();
  } else {
    setPose('stand');
    setTimeout(() => wave({ quiet: false }), 700);
  }
});
