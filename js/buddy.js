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

  const HAIRSTYLES = [
    { name: 'short curls', rows: null },
    { name: 'buzz cut', rows: ['....................', '......HHHHHHHH......', '....HHHHHHHHHHHH....'] },
    { name: 'tall curly top', rows: ['.....hHhHhHhHhH.....', '....HHhHHhHHhHHH....', '....HHHHHHHHHHHH....'] }
  ];

  const HAIR_COLORS = [
    ['#1a1410', '#3a2c22'],
    ['#4a2e1c', '#6b4423'],
    ['#c9a24e', '#e2c27a']
  ];

  const OUTFITS = [
    { name: 'black jacket and light blue hoodie', J: '#161616', j: '#2c2c2c', Z: '#6a6a6a', T: '#e8e8e8', L: '#a9c6e6' },
    { name: 'light blue hoodie', J: '#a9c6e6', j: '#8fb0d6', Z: '#8fb0d6', T: '#a9c6e6', L: '#bcd4ee' },
    { name: 'white tee', J: '#f1f1f1', j: '#d9d9d9', Z: '#d9d9d9', T: '#f1f1f1', L: '#f1f1f1' },
    { name: 'green varsity jacket', J: '#0f6f43', j: '#138350', Z: '#e8e8e8', T: '#e8e8e8', L: '#a9c6e6' }
  ];

  const FIXED_COLORS = {
    S: '#b07a55', s: '#8f5f40', W: '#f3efe9', E: '#1b1b1b', M: '#6e3527',
    P: '#5c636e', p: '#454b55', K: '#1d1d1d', k: '#d6d6d6'
  };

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

  const savePrefs = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.prefs));
    } catch (e) {
      // Storage is optional
    }
  };

  const clampIndex = (value, length) => (Number.isInteger(value) && value >= 0 && value < length ? value : 0);
  const saved = loadPrefs();

  const state = {
    prefs: {
      hair: clampIndex(saved.hair, HAIRSTYLES.length),
      hairColor: clampIndex(saved.hairColor, HAIR_COLORS.length),
      outfit: clampIndex(saved.outfit, OUTFITS.length),
      hidden: saved.hidden === true
    },
    blink: false,
    look: 0,
    hideTimer: null,
    lastSpoken: '',
    lastSpokenAt: 0,
    seenSections: new Set()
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
        <button type="button" data-action="hair">Hair</button>
        <button type="button" data-action="outfit">Outfit</button>
        <button type="button" data-action="hide">Hide</button>
      </div>
      <button type="button" class="buddy-character" aria-label="Mini Marwan, open options" aria-expanded="false" aria-controls="buddyMenu">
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
  const reopenBtn = root.querySelector('.buddy-reopen');
  const reopenSvg = reopenBtn.querySelector('svg');
  const menu = root.querySelector('.buddy-menu');

  const buildGrid = () => {
    const grid = BASE.slice();
    const hairRows = HAIRSTYLES[state.prefs.hair].rows;
    if (hairRows) {
      grid[0] = hairRows[0];
      grid[1] = hairRows[1];
      grid[2] = hairRows[2];
    }
    if (!state.blink && state.look !== 0) {
      const eyes = grid[6].split('');
      [6, 12].forEach((i) => {
        eyes[i] = state.look > 0 ? 'W' : 'E';
        eyes[i + 1] = state.look > 0 ? 'E' : 'W';
      });
      grid[6] = eyes.join('');
    }
    return grid;
  };

  const renderInto = (target) => {
    const outfit = OUTFITS[state.prefs.outfit];
    const [hairMain, hairLight] = HAIR_COLORS[state.prefs.hairColor];
    const colors = {
      ...FIXED_COLORS,
      H: hairMain, h: hairLight, B: hairMain,
      J: outfit.J, j: outfit.j, Z: outfit.Z, T: outfit.T, L: outfit.L
    };

    const ns = 'http://www.w3.org/2000/svg';
    const fragment = document.createDocumentFragment();
    buildGrid().forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const key = row[x];
        if (key === '.') {
          x += 1;
          continue;
        }
        let width = 1;
        while (row[x + width] === key) width += 1;

        const rect = document.createElementNS(ns, 'rect');
        const isClosedEye = state.blink && y === 6 && (key === 'W' || key === 'E');
        rect.setAttribute('x', x);
        rect.setAttribute('y', isClosedEye ? 6.6 : y);
        rect.setAttribute('width', width);
        rect.setAttribute('height', isClosedEye ? 0.4 : 1);
        rect.setAttribute('fill', isClosedEye ? colors.E : colors[key]);
        fragment.appendChild(rect);
        x += width;
      }
    });
    target.replaceChildren(fragment);
  };

  const draw = () => {
    renderInto(svg);
    renderInto(reopenSvg);
  };

  const hideBubble = () => {
    bubble.classList.remove('is-visible');
  };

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

  const cleanText = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

  const setMenuOpen = (open) => {
    root.classList.toggle('menu-open', open);
    characterBtn.setAttribute('aria-expanded', String(open));
    menu.querySelectorAll('button').forEach((btn) => {
      btn.tabIndex = open ? 0 : -1;
    });
  };

  const setHidden = (hidden) => {
    state.prefs.hidden = hidden;
    root.classList.toggle('is-hidden', hidden);
    if (hidden) {
      setMenuOpen(false);
      root.classList.remove('is-dancing');
      hideBubble();
    }
    savePrefs();
  };

  const celebrate = () => {
    if (prefersReducedMotion) return;
    root.classList.remove('is-happy');
    void root.offsetWidth;
    root.classList.add('is-happy');
    setTimeout(() => root.classList.remove('is-happy'), 1000);
  };

  // Menu actions
  characterBtn.addEventListener('click', () => {
    const open = !root.classList.contains('menu-open');
    setMenuOpen(open);
    if (open) say('Want me to dance or change my look?', { force: true });
  });

  menu.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const action = button.dataset.action;

    if (action === 'dance') {
      const dancing = root.classList.toggle('is-dancing');
      say(dancing ? 'Watch these moves!' : 'Okay, back to coding.', { force: true });
    } else if (action === 'hair') {
      state.prefs.hair = (state.prefs.hair + 1) % HAIRSTYLES.length;
      if (state.prefs.hair === 0) {
        state.prefs.hairColor = (state.prefs.hairColor + 1) % HAIR_COLORS.length;
      }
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
    say("I'm back! Missed me?", { force: true });
    characterBtn.focus();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && root.classList.contains('menu-open')) {
      setMenuOpen(false);
      characterBtn.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (root.classList.contains('menu-open') && !root.contains(event.target)) {
      setMenuOpen(false);
    }
  });

  // Section messages while scrolling
  const sections = Object.keys(SECTION_LINES)
    .map((id) => document.getElementById(id))
    .filter(Boolean);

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

  // Hover and focus messages
  const hoverLineFor = (target) => {
    let el;
    if ((el = target.closest('.project-card'))) {
      const title = cleanText(el.querySelector('.project-title'));
      return title ? `${title}. Click to see how I built it.` : 'Click to see the project details.';
    }
    if ((el = target.closest('.skill-pill'))) {
      const skill = cleanText(el);
      const index = skill.length % SKILL_LINES.length;
      return SKILL_LINES[index](skill);
    }
    if ((el = target.closest('.nav-link, .mobile-nav-link, .footer-link'))) {
      return `Jump to ${cleanText(el).toLowerCase()}.`;
    }
    if (target.closest('#themeToggle')) return 'Switch the lights. I look good in both.';
    if (target.closest('#heroImageFrame')) return "That's the real me. I'm the pixel version.";
    if (target.closest('.cta-primary')) return 'My projects are this way!';
    if (target.closest('.cta-secondary')) return "Let's talk about your idea.";
    if (target.closest('#toggleProjectsBtn')) return "There's more where that came from.";
    if ((el = target.closest('.social-circle-link'))) {
      const label = el.getAttribute('aria-label') || 'there';
      return `Find me on ${label}.`;
    }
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
  const onPointerOver = (event) => {
    if (root.contains(event.target)) return;
    const line = hoverLineFor(event.target);
    if (!line) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => say(line), 180);
  };

  const canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  if (canHover) {
    document.addEventListener('mouseover', onPointerOver, { passive: true });
  }
  document.addEventListener('focusin', (event) => {
    if (root.contains(event.target)) return;
    const line = hoverLineFor(event.target);
    if (line) say(line);
  });

  // Celebrate when the contact form is sent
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

  // Eyes follow the cursor, and the buddy blinks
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
      if (document.hidden || state.prefs.hidden) return;
      state.blink = true;
      draw();
      setTimeout(() => {
        state.blink = false;
        draw();
      }, 140);
    }, 3200);
  }

  // Start
  setMenuOpen(false);
  draw();
  if (state.prefs.hidden) {
    root.classList.add('is-hidden');
  }
});
