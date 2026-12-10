/* ASCEND 3.1 — local-first personal workspace. No API calls or AI features. */
'use strict';

const STORAGE_KEY = 'ascend-progress-v1';
const LEGACY_KEY = 'pulse-home-training-v1';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const todayKey = () => new Date().toLocaleDateString('en-CA');
const makeId = () => (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`);
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const formatDate = (date = new Date(), options = { weekday: 'long', month: 'long', day: 'numeric' }) => new Intl.DateTimeFormat('en', options).format(date);

const NAV_ITEMS = [
  { id: 'home', label: 'Overview', icon: '⌂', short: 'Home' },
  { id: 'routines', label: 'Daily routines', icon: '◷', short: 'Routines' },
  { id: 'skincare', label: 'Skincare', icon: '✧', short: 'Care' },
  { id: 'grooming', label: 'Grooming', icon: '✂', short: 'Grooming' },
  { id: 'style', label: 'Wardrobe & style', icon: '◈', short: 'Style' },
  { id: 'wellness', label: 'Wellness', icon: '◌', short: 'Wellness' },
  { id: 'progress', label: 'Progress', icon: '↗', short: 'Progress' },
  { id: 'goals', label: 'Goals', icon: '◎', short: 'Goals' },
  { id: 'collection', label: 'Collection', icon: '▤', short: 'Saved' },
];

// Editorial image library. Images are served by Unsplash and load when online.
const PHOTO_LIBRARY = {
  hero: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1400&q=85',
  skincare: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1200&q=82',
  style: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=82',
  grooming: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1200&q=82',
  trail: 'https://images.unsplash.com/photo-1699959381686-2bb76f9a64c7?auto=format&fit=crop&w=1400&q=82',
  mountains: 'https://images.unsplash.com/photo-1556861460-7d38b2955d05?auto=format&fit=crop&w=1400&q=82',
  wardrobe: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=82',
  workspace: 'https://images.unsplash.com/photo-1677658991675-485a63fe10b5?auto=format&fit=crop&w=1200&q=82',
};

function defaultState() {
  return {
    version: '3.1',
    profile: { name: '', style: 'Minimal', budget: 'Mid-range' },
    preferences: { theme: 'light', reducedMotion: false },
    tasks: [
      { id: 'task-1', text: 'Moisturize and get ready', area: 'Morning', detail: 'Keep the basics simple.', done: false },
      { id: 'task-2', text: 'Take a short movement break', area: 'Anytime', detail: 'A walk or a stretch both count.', done: false },
      { id: 'task-3', text: 'Set tomorrow’s first priority', area: 'Evening', detail: 'Make the next day easier.', done: false },
    ],
    goals: [
      { id: 'goal-1', title: 'Build a steady daily rhythm', target: 30, current: 12, period: '30 days', note: 'Small actions, repeated consistently.' },
      { id: 'goal-2', title: 'Make my wardrobe easier to use', target: 8, current: 3, period: '90 days', note: 'Plan outfits from what I already own.' },
    ],
    products: [],
    outfits: [],
    notes: '',
    barberNotes: '',
    wellness: { sleepTarget: 8, activityNotes: '', training: null },
    activity: [],
    dailyLogs: {},
    lastResetDate: todayKey(),
    migratedFromPulse: false,
  };
}

function loadState() {
  const base = defaultState();
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (error) { console.warn('ASCEND data could not be parsed. Using a clean workspace.', error); }

  if (saved && typeof saved === 'object') {
    const merged = {
      ...base,
      ...saved,
      version: '3.1',
      profile: { ...base.profile, ...(saved.profile || {}) },
      preferences: { ...base.preferences, ...(saved.preferences || {}) },
      wellness: { ...base.wellness, ...(saved.wellness || {}) },
      tasks: Array.isArray(saved.tasks) ? saved.tasks.map((task) => ({ ...task, area: task.area === 'Custom' ? 'Anytime' : (['Morning', 'Anytime', 'Evening'].includes(task.area) ? task.area : 'Anytime') })) : base.tasks,
      goals: Array.isArray(saved.goals) ? saved.goals : base.goals,
      products: Array.isArray(saved.products) ? saved.products : [],
      outfits: Array.isArray(saved.outfits) ? saved.outfits.map((outfit, index) => typeof outfit === 'string' ? ({ id: `legacy-outfit-${index}`, name: outfit, description: '', occasion: 'Everyday' }) : outfit) : [],
      activity: Array.isArray(saved.activity) ? saved.activity : [],
      dailyLogs: saved.dailyLogs && typeof saved.dailyLogs === 'object' ? saved.dailyLogs : {},
    };
    // Keep the older training plan/history under Wellness, without keeping the old AI settings or chat.
    merged.wellness.training = saved.wellness?.training || saved.wellness?.trainingData || null;
    delete merged.aiHistory;
    delete merged.recommendations;
    delete merged.settings;
    if (!merged.lastResetDate) merged.lastResetDate = todayKey();
    return merged;
  }

  // Import the earlier Pulse training data if ASCEND has not been used yet.
  try {
    const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null');
    if (legacy?.profile || legacy?.program || legacy?.history) {
      base.profile.name = legacy.profile?.name || '';
      base.wellness.training = {
        profile: legacy.profile || {},
        program: legacy.program || [],
        history: legacy.history || [],
        favorites: legacy.favorites || [],
      };
      base.migratedFromPulse = true;
    }
  } catch (error) { console.warn('Legacy training data could not be migrated.', error); }
  return base;
}

let state = loadState();
let activePage = 'home';
let modalReturnFocus = null;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    toast('Could not save. Your browser storage may be full.');
    console.error('ASCEND save failed', error);
    return false;
  }
}

function ensureToday() {
  const today = todayKey();
  if (state.lastResetDate !== today) {
    state.tasks = state.tasks.map((task) => ({ ...task, done: false }));
    state.lastResetDate = today;
    saveState();
  }
  if (!state.dailyLogs[today]) {
    state.dailyLogs[today] = { completed: state.tasks.filter((task) => task.done).map((task) => task.id), updatedAt: new Date().toISOString() };
  }
}

function addActivity(label, type = 'routine') {
  state.activity.unshift({ id: makeId(), label, type, date: todayKey(), at: new Date().toISOString() });
  state.activity = state.activity.slice(0, 80);
}

function recordTaskChange(task) {
  const today = todayKey();
  if (!state.dailyLogs[today]) {
    state.dailyLogs[today] = { completed: state.tasks.filter((task) => task.done).map((task) => task.id), updatedAt: new Date().toISOString() };
  }
  const completed = new Set(state.dailyLogs[today].completed || []);
  if (task.done) {
    completed.add(task.id);
    addActivity(`Completed: ${task.text}`, 'routine');
  } else {
    completed.delete(task.id);
    addActivity(`Reopened: ${task.text}`, 'routine');
  }
  state.dailyLogs[today].completed = [...completed];
  state.dailyLogs[today].updatedAt = new Date().toISOString();
}

function toast(message) {
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  $('#toastRegion').append(node);
  window.setTimeout(() => node.remove(), 3100);
}

function setTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  state.preferences.theme = next;
  document.documentElement.dataset.theme = next;
  saveState();
}

function renderNav() {
  const desktop = NAV_ITEMS.map((item) => `
    <button class="nav-button ${activePage === item.id ? 'active' : ''}" data-page="${item.id}" ${activePage === item.id ? 'aria-current="page"' : ''}>
      <span class="nav-icon" aria-hidden="true">${item.icon}</span><span>${item.label}</span>
    </button>`).join('');
  const mobileIds = NAV_ITEMS.map((item) => item.id);
  const mobile = NAV_ITEMS.filter((item) => mobileIds.includes(item.id)).map((item) => `
    <button class="nav-button ${activePage === item.id ? 'active' : ''}" data-page="${item.id}" ${activePage === item.id ? 'aria-current="page"' : ''}>
      <span class="nav-icon" aria-hidden="true">${item.icon}</span><span>${item.short}</span>
    </button>`).join('');
  $('#sideNav').innerHTML = desktop;
  $('#mobileNav').innerHTML = mobile;
  const name = state.profile.name.trim() || 'Your space';
  $('#sidebarName').textContent = name;
  $('#sidebarAvatar').textContent = (name === 'Your space' ? 'A' : name.charAt(0)).toUpperCase();
  $('#topAvatar').textContent = (name === 'Your space' ? 'A' : name.charAt(0)).toUpperCase();
  $('#todayLabel').textContent = formatDate(new Date(), { month: 'short', day: 'numeric' }).toUpperCase();
  $('#currentSection').textContent = (NAV_ITEMS.find((item) => item.id === activePage)?.label || 'OVERVIEW').toUpperCase();
}

function navigate(page) {
  if (!NAV_ITEMS.some((item) => item.id === page) && page !== 'settings') return;
  activePage = page;
  renderNav();
  renderPage();
  $('#appMain').focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: state.preferences.reducedMotion ? 'auto' : 'smooth' });
}

function pageHeader(kicker, title, description, actions = '') {
  return `<header class="page-head"><div><div class="kicker">${kicker}</div><h1>${title}</h1><p>${description}</p></div>${actions ? `<div class="page-actions">${actions}</div>` : ''}</header>`;
}

function panel(title, body, subtitle = '', extraClass = '') {
  return `<section class="panel ${extraClass}"><div class="panel-head"><div><h2 class="panel-title">${title}</h2>${subtitle ? `<p class="panel-subtitle">${subtitle}</p>` : ''}</div></div>${body}</section>`;
}

function emptyState(icon, title, description, action = '') {
  return `<div class="empty-state"><div><div class="empty-icon">${icon}</div><strong>${title}</strong><p>${description}</p>${action}</div></div>`;
}

function progressBar(value, target) {
  const percent = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0;
  return `<div class="progress-track" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100" aria-label="${percent}% complete"><span class="progress-fill" style="width:${percent}%"></span></div>`;
}

function dailyTasks(limit = 4) {
  const sorted = [...state.tasks].sort((a, b) => ['Morning', 'Anytime', 'Evening'].indexOf(a.area) - ['Morning', 'Anytime', 'Evening'].indexOf(b.area));
  const visible = sorted.slice(0, limit);
  if (!visible.length) return emptyState('◷', 'Nothing on the list yet', 'Add one small action to give today a starting point.', '<button class="button-secondary" data-action="add-task">Add a task</button>');
  return `<div class="today-list">${visible.map((task) => `
    <label class="task-row ${task.done ? 'done' : ''}">
      <input class="task-check" type="checkbox" data-task-check="${escapeHTML(task.id)}" ${task.done ? 'checked' : ''} aria-label="Mark ${escapeHTML(task.text)} complete">
      <span class="task-copy"><strong>${escapeHTML(task.text)}</strong><small>${escapeHTML(task.detail || task.area)}</small></span>
      <span class="tag">${escapeHTML(task.area)}</span>
    </label>`).join('')}</div>`;
}

function goalRows(limit = 2) {
  if (!state.goals.length) return emptyState('◎', 'No goals added', 'Give something you care about a clear next step.', '<button class="button-secondary" data-action="add-goal">Create a goal</button>');
  return `<div class="list-stack">${state.goals.slice(0, limit).map((goal, index) => `
    <div class="goal-row"><span class="goal-index">0${index + 1}</span><div class="goal-info"><strong>${escapeHTML(goal.title)}</strong><small>${goal.current} / ${goal.target} steps · ${escapeHTML(goal.period)}</small>${progressBar(goal.current, goal.target)}</div><button class="icon-action" data-goal-step="${escapeHTML(goal.id)}" title="Add one step" aria-label="Add one step to ${escapeHTML(goal.title)}">+</button></div>`).join('')}</div>`;
}

function statCard(icon, title, value, foot) {
  return `<article class="panel stat-card"><div class="stat-top"><span>${title}</span><span class="stat-icon">${icon}</span></div><strong class="stat-value">${value}</strong><span class="stat-foot">${foot}</span></article>`;
}

function editorialCard(image, kicker, title, description, page, alt) {
  return `<button class="editorial-card" data-page="${page}" aria-label="Open ${escapeHTML(title)}"><div class="editorial-image"><img src="${image}" alt="${escapeHTML(alt)}" loading="lazy" decoding="async" onerror="this.closest('.editorial-card')?.classList.add('image-failed')"></div><div class="editorial-copy"><small>${kicker}</small><strong>${title}</strong><span>${description}</span></div><span class="editorial-arrow" aria-hidden="true">↗</span></button>`;
}

function photoGallery(title, description, items) {
  return `<section class="photo-gallery-section"><div class="section-row"><div><h2>${title}</h2><p>${description}</p></div><span class="tag">THE ASCEND EDIT</span></div><div class="photo-gallery">${items.map((item, index) => `<button class="photo-tile photo-tile-${index + 1}" data-page="${item.page}" aria-label="Open ${escapeHTML(item.title)}"><img src="${item.image}" alt="${escapeHTML(item.alt)}" loading="lazy" decoding="async" onerror="this.closest('.photo-tile')?.classList.add('image-failed')"><span class="photo-overlay"></span><span class="photo-caption"><small>${item.kicker}</small><strong>${item.title}</strong></span><span class="photo-arrow" aria-hidden="true">↗</span></button>`).join('')}</div></section>`;
}

let revealObserver = null;
function animatePageContent() {
  revealObserver?.disconnect();
  const nodes = $$('#appMain .panel, #appMain .stat-card, #appMain .editorial-card, #appMain .photo-tile, #appMain .split-feature, #appMain .dashboard-hero');
  if (state.preferences.reducedMotion || !('IntersectionObserver' in window)) {
    nodes.forEach((node) => node.classList.add('is-visible'));
    return;
  }
  revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
  nodes.forEach((node, index) => {
    node.classList.add('reveal-on-scroll');
    node.style.setProperty('--reveal-delay', `${Math.min(index % 5, 4) * 55}ms`);
    revealObserver.observe(node);
  });
}

function pageHome() {
  const completed = state.tasks.filter((task) => task.done).length;
  const total = state.tasks.length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  const activeGoals = state.goals.filter((goal) => goal.current < goal.target).length;
  const focus = state.goals[0]?.title || 'Choose one thing to focus on';
  return `<div class="page-view">
    ${pageHeader('A LITTLE BETTER, AT YOUR OWN PACE', 'Make room for <em>better.</em>', `A clear space for the things you want to keep up with. ${formatDate(new Date())}.`, '<button class="button" data-action="add-task">＋ Add today’s task</button>')}
    <section class="dashboard-hero">
      <div class="hero-copy"><div class="kicker">YOUR SPACE · YOUR PACE</div><h2>Build a life that feels <span>like yours.</span></h2><p>Less pressure. Better systems. Keep the habits and details that make everyday life feel a little more intentional.</p><button class="button" data-page="routines">Go to today’s routine <span aria-hidden="true">↗</span></button></div>
      <div class="hero-image"><img src="${PHOTO_LIBRARY.hero}" alt="Editorial street-style portrait in soft natural light" fetchpriority="high" decoding="async"><span class="hero-index">01 / YOUR EVERYDAY</span></div>
    </section>
    <div class="section-row"><div><h2>Your day, in focus</h2><p>Useful signals, not another scoreboard.</p></div><span class="tag">${formatDate(new Date(), { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase()}</span></div>
    <div class="grid grid-3">
      ${statCard('✓', 'Today’s routine', `${completed}<span style="font-size:13px;color:var(--muted)"> / ${total}</span>`, `${percent}% of today’s tasks complete`)}
      ${statCard('◎', 'Active goals', String(activeGoals).padStart(2, '0'), `${state.goals.length} saved in your space`)}
      ${statCard('▤', 'Your collection', String(state.products.length + state.outfits.length).padStart(2, '0'), 'Products and outfits saved')}
    </div>
    <div class="section-row"><div><h2>Today’s rhythm</h2><p>Check things off as they happen. No streak pressure.</p></div><button class="button-link" data-page="routines">Open all routines ↗</button></div>
    <div class="grid grid-2">
      ${panel('A few things to do', dailyTasks(4), 'Small actions are easier to return to.')}
      ${panel('A direction to move in', goalRows(3), 'Keep goals clear and flexible.')}
    </div>
    <div class="section-row"><div><h2>Explore your space</h2><p>Separate places for the parts of your everyday.</p></div></div>
    <div class="grid grid-3 explore-grid">
      ${editorialCard(PHOTO_LIBRARY.skincare, 'CARE ROUTINE', 'Skincare, simplified', 'Keep useful notes and the basics that work for you.', 'skincare', 'Minimal skincare products on a clean surface')}
      ${editorialCard(PHOTO_LIBRARY.style, 'PERSONAL STYLE', 'Make getting dressed easier', 'Save outfits and build around what you already own.', 'style', 'Editorial clothing and personal style')}
      ${editorialCard(PHOTO_LIBRARY.grooming, 'GROOMING NOTES', 'Your next barber visit', 'Keep preferences and appointment notes in one place.', 'grooming', 'Barber tools arranged on a counter')}
      ${editorialCard(PHOTO_LIBRARY.workspace, 'DAILY SYSTEMS', 'Make space to focus', 'A calmer place to plan what matters today.', 'routines', 'Minimal desk and workspace in natural light')}
      ${editorialCard(PHOTO_LIBRARY.trail, 'EVERYDAY MOVEMENT', 'Find your own rhythm', 'Make room for walks, movement, and time outside.', 'wellness', 'A person walking along a quiet green trail')}
      ${editorialCard(PHOTO_LIBRARY.mountains, 'LONG VIEW', 'Small steps add up', 'Notice progress without turning it into pressure.', 'progress', 'Misty mountain ridges in soft morning light')}
    </div>
  </div>`;
}

function pageRoutines() {
  const groups = ['Morning', 'Anytime', 'Evening'];
  const completed = state.tasks.filter((task) => task.done).length;
  const percent = state.tasks.length ? Math.round(completed / state.tasks.length * 100) : 0;
  const content = groups.map((group) => {
    const tasks = state.tasks.filter((task) => task.area === group);
    return `<section class="panel routine-group"><div class="routine-group-head"><h3>${group}</h3><span>${tasks.filter((task) => task.done).length} / ${tasks.length} DONE</span></div>${tasks.length ? tasks.map((task) => `
      <label class="task-row ${task.done ? 'done' : ''}"><input class="task-check" type="checkbox" data-task-check="${escapeHTML(task.id)}" ${task.done ? 'checked' : ''}><span class="task-copy"><strong>${escapeHTML(task.text)}</strong><small>${escapeHTML(task.detail || 'A small step in your routine.')}</small></span><button class="icon-action" type="button" data-delete-task="${escapeHTML(task.id)}" aria-label="Delete ${escapeHTML(task.text)}">×</button></label>`).join('') : '<p class="form-help">No tasks in this section yet.</p>'}</section>`;
  }).join('');
  return `<div class="page-view">${pageHeader('HABITS THAT FIT REAL LIFE', 'Daily <em>routines.</em>', 'Build a rhythm that supports your day. Move tasks around, keep it flexible, and start again whenever you need to.', '<button class="button" data-action="add-task">＋ Add a task</button>')}
    <div class="grid grid-2" style="margin-bottom:16px">
      ${panel('Today at a glance', `<div class="progress-summary"><div class="ring" style="--value:${percent * 3.6}deg"><strong>${percent}%</strong></div><div class="progress-summary-copy"><strong>${completed} of ${state.tasks.length} complete</strong><p>Your routine is a guide, not a rulebook. It is okay to leave room for life.</p></div></div>`)}
      ${panel('A useful reminder', '<div class="note-card"><p>“Consistency is easier when the next step is small enough to actually do.”</p><small>YOUR ASCEND SPACE</small></div>')}
    </div>
    <div class="grid grid-3">${content}</div>
    ${photoGallery('Keep the day moving', 'A little structure, a little fresh air, and space to reset.', [
      { image: PHOTO_LIBRARY.workspace, kicker: 'START WITH SPACE', title: 'A clear place to begin', alt: 'A calm workspace in daylight', page: 'routines' },
      { image: PHOTO_LIBRARY.trail, kicker: 'MOVE YOUR WAY', title: 'Step outside for a while', alt: 'A person walking on an open grassy trail', page: 'wellness' },
      { image: PHOTO_LIBRARY.mountains, kicker: 'SLOW PROGRESS', title: 'Keep the long view', alt: 'Misty mountain landscape', page: 'progress' },
    ])}
  </div>`;
}

function pageSkincare() {
  return `<div class="page-view">${pageHeader('CARE, NOT COMPLEXITY', 'Skincare, <em>kept simple.</em>', 'A place for the routine you follow, the products you use, and notes about what feels comfortable.', '<button class="button-secondary" data-page="collection">Open collection ↗</button>')}
    <section class="panel split-feature" style="margin-bottom:16px"><div class="split-feature-image"><img src="https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1000&q=85" alt="Simple skincare products arranged in soft daylight" loading="lazy"></div><div class="split-feature-copy"><div class="kicker">THE EVERYDAY EDIT</div><h2>Keep the routine kind to your skin.</h2><p>A gentle cleanser, moisturizer, and daytime sun protection are enough for many simple routines. Add new products slowly and pay attention to irritation.</p><button class="button-secondary" data-action="add-product">Save a product</button></div></section>
    <div class="grid grid-2">
      ${panel('Morning basics', `<div class="list-stack">${['Rinse or use a gentle cleanser if needed','Moisturizer that feels comfortable','Broad-spectrum SPF 30+ during the day'].map((x, i) => `<div class="list-item"><span class="goal-index">0${i + 1}</span><div class="list-item-main"><strong>${x}</strong><p>${['Avoid scrubbing or over-cleansing.','Comfort and consistency matter more than a long ingredient list.','Follow the product label and reapply as directed.'][i]}</p></div></div>`).join('')}</div>`)}
      ${panel('Evening basics', `<div class="list-stack">${['Gently remove the day','Moisturize','Keep optional treatments simple'].map((x, i) => `<div class="list-item"><span class="goal-index">0${i + 1}</span><div class="list-item-main"><strong>${x}</strong><p>${['Use a cleanser that does not leave skin feeling stripped.','A comfortable moisturizer can help support the skin barrier.','Introduce one new product at a time and stop if it irritates.'][i]}</p></div></div>`).join('')}</div>`)}
    </div>
    <div class="section-row"><div><h2>Your skincare notes</h2><p>Keep track of products and personal observations.</p></div><span class="tag">SAVED ON THIS DEVICE</span></div>
    ${panel('Personal notes', `<div class="form-field"><textarea id="skincareNotes" placeholder="Products you use, what feels comfortable, ingredients you want to remember…">${escapeHTML(state.notes)}</textarea><p class="form-help">Avoid recording sensitive medical details. This is a simple personal notes area, not a diagnostic tool.</p></div><button class="button" data-action="save-skincare-notes">Save notes</button>`) }
    <p class="form-help" style="margin-top:13px">For persistent irritation, pain, or other concerns, ask a qualified healthcare professional rather than relying on an app.</p>
  </div>`;
}

function pageGrooming() {
  return `<div class="page-view">${pageHeader('DETAILS THAT FEEL LIKE YOU', 'Grooming & <em>hair.</em>', 'Keep practical maintenance notes and arrive at your next barber appointment knowing what you want to explain.', '<button class="button" data-action="save-barber">Save notes</button>')}
    <section class="panel split-feature" style="margin-bottom:16px"><div class="split-feature-image"><img src="https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1000&q=85" alt="Barber tools and grooming setup" loading="lazy"></div><div class="split-feature-copy"><div class="kicker">YOUR BARBER BRIEF</div><h2>Know what to ask for.</h2><p>Describe the length, shape, texture, and how much styling you want to do each morning. A reference photo can help explain the idea.</p><button class="button-secondary" data-action="edit-barber">Edit barber notes</button></div></section>
    <div class="grid grid-3">
      ${panel('Hair care', '<div class="list-stack"><div class="list-item"><span class="goal-index">01</span><div class="list-item-main"><strong>Wash based on your hair</strong><p>Adjust frequency to your scalp and activity, not a fixed internet rule.</p></div></div><div class="list-item"><span class="goal-index">02</span><div class="list-item-main"><strong>Use conditioner when helpful</strong><p>Focus on the lengths if that works better for your hair.</p></div></div><div class="list-item"><span class="goal-index">03</span><div class="list-item-main"><strong>Keep styling manageable</strong><p>One product you understand beats a shelf of random products.</p></div></div></div>')}
      ${panel('Everyday basics', '<div class="list-stack"><div class="list-item"><span class="goal-index">01</span><div class="list-item-main"><strong>Oral care</strong><p>Brush twice daily and follow your dentist’s advice.</p></div></div><div class="list-item"><span class="goal-index">02</span><div class="list-item-main"><strong>Nail care</strong><p>Keep nails clean and trimmed comfortably.</p></div></div><div class="list-item"><span class="goal-index">03</span><div class="list-item-main"><strong>Keep tools clean</strong><p>Clean brushes and personal grooming tools regularly.</p></div></div></div>')}
      ${panel('Appointment checklist', '<div class="list-stack"><div class="list-item"><span class="goal-index">✓</span><div class="list-item-main"><strong>Bring a reference</strong><p>Choose a style reference that shows the shape you mean.</p></div></div><div class="list-item"><span class="goal-index">✓</span><div class="list-item-main"><strong>Explain maintenance</strong><p>Say how much time you want to spend styling it.</p></div></div><div class="list-item"><span class="goal-index">✓</span><div class="list-item-main"><strong>Ask before big changes</strong><p>Talk through length and upkeep first.</p></div></div></div>')}
    </div>
    <div class="section-row"><div><h2>Barber notes</h2><p>Describe the cut in your own words.</p></div></div>
    ${panel('Your next appointment', `<div class="form-field"><label for="barberNotes">Preferred cut, length, shape, styling, and maintenance</label><textarea id="barberNotes" placeholder="Example: Keep the top longer, clean up around the ears, and make the sides easy to maintain…">${escapeHTML(state.barberNotes)}</textarea></div><button class="button" data-action="save-barber">Save barber notes</button>`) }
  </div>`;
}

function pageStyle() {
  const outfits = state.outfits;
  return `<div class="page-view">${pageHeader('YOUR CLOTHES, YOUR COMBINATIONS', 'Wardrobe & <em>style.</em>', 'Plan outfits around what you already own. Save combinations, note missing basics, and make getting dressed simpler.', '<button class="button" data-action="add-outfit">＋ Save an outfit</button>')}
    <section class="panel split-feature" style="margin-bottom:16px"><div class="split-feature-image"><img src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1000&q=85" alt="Editorial streetwear styling in neutral colours" loading="lazy"></div><div class="split-feature-copy"><div class="kicker">THE WARDROBE EDIT</div><h2>Wear what works for your day.</h2><p>Start with fit, comfort, weather, and the places you go. A good wardrobe is one that makes everyday decisions easier.</p><button class="button-secondary" data-action="add-outfit">Save a combination</button></div></section>
    <div class="grid grid-2">
      ${panel('Saved outfits', outfits.length ? `<div class="list-stack">${outfits.map((outfit) => `<div class="outfit-row"><span class="outfit-swatch"></span><div class="list-item-main"><strong>${escapeHTML(outfit.name)}</strong><p>${escapeHTML(outfit.description || 'Saved outfit')} · ${escapeHTML(outfit.occasion || 'Everyday')}</p></div><button class="icon-action" data-delete-outfit="${escapeHTML(outfit.id)}" aria-label="Delete outfit">×</button></div>`).join('')}</div>` : emptyState('◈', 'No outfits saved yet', 'Save one combination you already like. Keep it simple and useful.', '<button class="button-secondary" data-action="add-outfit">Save your first outfit</button>') )}
      ${panel('A thoughtful wardrobe', `<div class="list-stack"><div class="list-item"><span class="goal-index">01</span><div class="list-item-main"><strong>Start with repeatable basics</strong><p>Choose clothes that work together and suit your everyday life.</p></div></div><div class="list-item"><span class="goal-index">02</span><div class="list-item-main"><strong>Notice what you actually wear</strong><p>Comfort and usefulness are better guides than trends.</p></div></div><div class="list-item"><span class="goal-index">03</span><div class="list-item-main"><strong>Make a list before shopping</strong><p>Save a budget and check what you already own first.</p></div></div></div><button class="button-secondary" data-page="collection">Open saved products</button>`) }
    </div>
    <div class="section-row"><div><h2>Style notes</h2><p>Colours, combinations, ideas, and things to remember.</p></div></div>
    ${panel('Your personal style notes', `<div class="form-field"><textarea id="styleNotes" placeholder="Colours you like, outfits that work, pieces you want to style differently…">${escapeHTML(state.styleNotes || '')}</textarea></div><button class="button" data-action="save-style-notes">Save notes</button>`) }
    ${photoGallery('Wardrobe references', 'Use images as visual reminders, not rules. Build combinations that feel comfortable and practical.', [
      { image: PHOTO_LIBRARY.wardrobe, kicker: 'THE CLOSET EDIT', title: 'Pieces that work together', alt: 'Clothing arranged in a simple wardrobe flat lay', page: 'style' },
      { image: PHOTO_LIBRARY.style, kicker: 'PERSONAL STYLE', title: 'Make it your own', alt: 'Editorial street style inspiration', page: 'style' },
      { image: PHOTO_LIBRARY.workspace, kicker: 'PLAN AHEAD', title: 'A little preparation', alt: 'A tidy workspace with natural light', page: 'routines' },
    ])}
  </div>`;
}

function pageWellness() {
  const training = state.wellness.training;
  const history = Array.isArray(training?.history) ? training.history.length : 0;
  return `<div class="page-view">${pageHeader('ENERGY, REST & EVERYDAY MOVEMENT', 'Wellness, <em>without pressure.</em>', 'A practical place for sleep intentions, movement notes, and the small things that help you feel steady.', '<button class="button" data-action="add-wellness-note">＋ Add a note</button>')}
    <section class="wellness-visual"><img src="${PHOTO_LIBRARY.mountains}" alt="Misty mountain landscape at sunrise" loading="lazy" decoding="async"><div class="wellness-visual-shade"></div><div class="wellness-visual-copy"><small>ROOM TO RESET</small><strong>Rest is part of the rhythm.</strong><span>Make space for movement, quiet, and recovery.</span></div><span class="wellness-visual-index">08 / WELLNESS</span></section>
    <div class="grid grid-3">
      ${statCard('☾', 'Sleep intention', `${Number(state.wellness.sleepTarget) || 8}h`, 'A flexible target, not a score')}
      ${statCard('↗', 'Saved activity notes', String(state.activity.filter((x) => x.type === 'wellness').length).padStart(2, '0'), 'Moments you chose to record')}
      ${statCard('◷', 'Past training entries', String(history).padStart(2, '0'), training ? 'Earlier training data preserved' : 'No imported training history')}
    </div>
    <div class="section-row"><div><h2>Keep the basics in view</h2><p>There is no single perfect routine for everyone.</p></div></div>
    <div class="grid grid-2">
      ${panel('Rest & recovery', `<div class="form-field"><label for="sleepTarget">Sleep intention (hours)</label><input id="sleepTarget" type="number" min="1" max="14" step="0.5" value="${Number(state.wellness.sleepTarget) || 8}"><p class="form-help">Use this as a reminder of your preferred routine, not a target you need to hit perfectly.</p></div><button class="button" data-action="save-sleep">Save intention</button>`)}
      ${panel('Movement & notes', `<div class="form-field"><label for="activityNotes">What helps you feel good?</label><textarea id="activityNotes" placeholder="Walks, sports, stretching, time outside, or anything you enjoy…">${escapeHTML(state.wellness.activityNotes || '')}</textarea></div><button class="button" data-action="save-activity-notes">Save notes</button>`) }
    </div>
    ${training ? `<div class="section-row"><div><h2>Earlier training data</h2><p>Your existing information was carried forward from the older version.</p></div></div>${panel('Preserved training information', `<div class="list-stack"><div class="list-item"><div class="list-item-main"><strong>Program entries</strong><p>${Array.isArray(training.program) ? training.program.length : 0} saved entries</p></div></div><div class="list-item"><div class="list-item-main"><strong>Training history</strong><p>${history} saved entries</p></div></div><div class="list-item"><div class="list-item-main"><strong>Favorites</strong><p>${Array.isArray(training.favorites) ? training.favorites.length : 0} saved items</p></div></div></div>`)}` : ''}
    ${photoGallery('Outside the checklist', 'The app is here to support everyday life, not take it over.', [
      { image: PHOTO_LIBRARY.trail, kicker: 'FRESH AIR', title: 'A change of scenery', alt: 'A person walking on a quiet trail', page: 'wellness' },
      { image: PHOTO_LIBRARY.mountains, kicker: 'SLOW DOWN', title: 'Take the long view', alt: 'Misty mountain landscape', page: 'progress' },
      { image: PHOTO_LIBRARY.workspace, kicker: 'RESET YOUR SPACE', title: 'Make room to think', alt: 'A calm workspace', page: 'routines' },
    ])}
  </div>`;
}

function lastSevenDays() {
  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    const key = date.toLocaleDateString('en-CA');
    const completed = state.dailyLogs[key]?.completed?.length || 0;
    days.push({ label: new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date).slice(0, 1), key, completed });
  }
  return days;
}

function pageProgress() {
  const days = lastSevenDays();
  const weeklyTotal = days.reduce((sum, day) => sum + day.completed, 0);
  const bestDay = Math.max(0, ...days.map((day) => day.completed));
  const max = Math.max(1, bestDay);
  const allGoalSteps = state.goals.reduce((sum, goal) => sum + (Number(goal.current) || 0), 0);
  const recent = state.activity.slice(0, 6);
  const bars = days.map((day) => `<div class="chart-day"><div class="chart-bar-wrap"><div class="chart-bar" style="height:${Math.max(3, day.completed / max * 100)}%"></div></div><small>${day.label}</small></div>`).join('');
  return `<div class="page-view">${pageHeader('NOTICE WHAT YOU ARE BUILDING', 'Progress, <em>over time.</em>', 'A simple record of the actions you choose to take. No appearance ratings, comparisons, or arbitrary scores.', '<button class="button-secondary" data-action="export">Export backup ↗</button>')}
    <div class="grid grid-3">
      ${statCard('✓', 'Completed this week', String(weeklyTotal).padStart(2, '0'), 'Routine actions recorded')}
      ${statCard('◎', 'Goal steps logged', String(allGoalSteps).padStart(2, '0'), `${state.goals.length} goals in your space`)}
      ${statCard('↗', 'Best day this week', String(bestDay).padStart(2, '0'), 'Completed routine actions')}
    </div>
    <div class="section-row"><div><h2>Your weekly rhythm</h2><p>Completed routine actions, by day.</p></div><span class="tag">LAST 7 DAYS</span></div>
    <div class="grid grid-2">
      ${panel('Activity overview', `<div class="chart">${bars}</div><div class="chart-legend"><span>Quiet days count too.</span><span>${weeklyTotal} ACTIONS</span></div>`)}
      ${panel('Your goal progress', state.goals.length ? `<div class="list-stack">${state.goals.map((goal) => `<div class="goal-row"><span class="goal-index">◎</span><div class="goal-info"><strong>${escapeHTML(goal.title)}</strong><small>${goal.current} / ${goal.target} steps</small>${progressBar(goal.current, goal.target)}</div></div>`).join('')}</div>` : emptyState('◎', 'No goals yet', 'Create a goal to keep a useful direction in view.', '<button class="button-secondary" data-page="goals">Create a goal</button>'))}
    </div>
    <div class="section-row"><div><h2>Recent activity</h2><p>A small timeline of actions saved on this device.</p></div></div>
    ${panel('Activity log', recent.length ? `<div class="list-stack">${recent.map((item) => `<div class="list-item"><span class="goal-index">${item.type === 'wellness' ? '◌' : item.type === 'goal' ? '◎' : '✓'}</span><div class="list-item-main"><strong>${escapeHTML(item.label)}</strong><p>${escapeHTML(item.date || '')}</p></div><span class="list-item-meta">${item.type.toUpperCase()}</span></div>`).join('')}</div>` : emptyState('↗', 'Your timeline starts here', 'Complete a routine task or record a small win and it will appear here.') )}
  </div>`;
}

function pageGoals() {
  const goals = state.goals;
  return `<div class="page-view">${pageHeader('GIVE YOUR EFFORT A DIRECTION', 'Goals & <em>milestones.</em>', 'Choose a realistic direction and split it into steps. You can change the plan as life changes.', '<button class="button" data-action="add-goal">＋ Create a goal</button>')}
    ${goals.length ? `<div class="grid grid-2">${goals.map((goal, index) => {
      const percent = goal.target ? Math.min(100, Math.round(goal.current / goal.target * 100)) : 0;
      return `<article class="panel"><div class="panel-head"><div><div class="kicker">GOAL 0${index + 1} · ${escapeHTML(goal.period).toUpperCase()}</div><h2 class="panel-title" style="margin-top:7px">${escapeHTML(goal.title)}</h2><p class="panel-subtitle">${escapeHTML(goal.note || 'A direction you chose for yourself.')}</p></div><button class="icon-action" data-delete-goal="${escapeHTML(goal.id)}" aria-label="Delete goal">×</button></div><div class="progress-summary" style="margin:18px 0"><div class="ring" style="--value:${percent * 3.6}deg"><strong>${percent}%</strong></div><div class="progress-summary-copy"><strong>${goal.current} of ${goal.target} steps</strong><p>Progress at a pace that works for you.</p></div></div><div class="page-actions"><button class="button" data-goal-step="${escapeHTML(goal.id)}">＋ Add one step</button><button class="button-secondary" data-edit-goal="${escapeHTML(goal.id)}">Edit goal</button></div></article>`;
    }).join('')}</div>` : emptyState('◎', 'Make space for a new goal', 'Keep it personal, realistic, and easy to break into small actions.', '<button class="button" data-action="add-goal">Create your first goal</button>')}
  </div>`;
}

function pageCollection() {
  const products = state.products;
  return `<div class="page-view">${pageHeader('THE THINGS YOU CHOOSE TO KEEP', 'Your <em>collection.</em>', 'Save products you actually use or want to research, with notes you can verify later.', '<button class="button" data-action="add-product">＋ Add a product</button>')}
    <div class="grid grid-2">
      ${panel('Saved products', products.length ? `<div class="list-stack">${products.map((product) => `<div class="product-card"><div class="product-symbol">${product.category === 'Hair' ? '✂' : product.category === 'Style' ? '◈' : '✧'}</div><div class="product-copy"><strong>${escapeHTML(product.name)}</strong><p>${escapeHTML(product.category)} · ${escapeHTML(product.budget || 'No budget set')}</p>${product.note ? `<p>${escapeHTML(product.note)}</p>` : ''}</div><button class="icon-action" data-delete-product="${escapeHTML(product.id)}" aria-label="Remove product">×</button></div>`).join('')}</div>` : emptyState('▤', 'Your collection is empty', 'Add products you have checked out. Notes and prices are yours to verify.', '<button class="button-secondary" data-action="add-product">Add a product</button>') )}
      ${panel('Before you add something', `<div class="list-stack"><div class="list-item"><span class="goal-index">01</span><div class="list-item-main"><strong>Check the details</strong><p>Save the product name and information from a source you trust.</p></div></div><div class="list-item"><span class="goal-index">02</span><div class="list-item-main"><strong>Set a budget first</strong><p>Keep a wishlist separate from things you already own.</p></div></div><div class="list-item"><span class="goal-index">03</span><div class="list-item-main"><strong>Buy less, use more</strong><p>Only add something when it fills a real gap.</p></div></div></div>`) }
    </div>
  </div>`;
}

function pageSettings() {
  const name = state.profile.name || '';
  return `<div class="page-view">${pageHeader('MAKE THIS SPACE YOURS', 'Settings & <em>privacy.</em>', 'Your routines and notes stay in this browser. Export a backup whenever you need one.', '<button class="button-secondary" data-action="export">Export backup ↗</button>')}
    <div class="grid grid-2">
      ${panel('Personal preferences', `<div class="form-field"><label for="profileName">Display name</label><input type="text" id="profileName" maxlength="40" value="${escapeHTML(name)}" placeholder="What should we call your space?"></div><div class="form-grid"><div class="form-field"><label for="profileStyle">Style preference</label><select id="profileStyle"><option ${state.profile.style === 'Minimal' ? 'selected' : ''}>Minimal</option><option ${state.profile.style === 'Classic' ? 'selected' : ''}>Classic</option><option ${state.profile.style === 'Streetwear' ? 'selected' : ''}>Streetwear</option><option ${state.profile.style === 'Creative' ? 'selected' : ''}>Creative</option><option ${state.profile.style === 'Not set' ? 'selected' : ''}>Not set</option></select></div><div class="form-field"><label for="profileBudget">Product budget</label><select id="profileBudget"><option ${state.profile.budget === 'Affordable' ? 'selected' : ''}>Affordable</option><option ${state.profile.budget === 'Mid-range' ? 'selected' : ''}>Mid-range</option><option ${state.profile.budget === 'Premium' ? 'selected' : ''}>Premium</option><option ${state.profile.budget === 'Not set' ? 'selected' : ''}>Not set</option></select></div></div><button class="button" data-action="save-profile">Save preferences</button>`) }
      ${panel('Appearance & comfort', `<div class="setting-row"><div class="setting-copy"><strong>Dark theme</strong><p>Switch between light and dark appearance.</p></div><input class="switch" type="checkbox" id="darkTheme" ${state.preferences.theme === 'dark' ? 'checked' : ''} aria-label="Enable dark theme"></div><div class="setting-row"><div class="setting-copy"><strong>Reduce motion</strong><p>Limit page transitions and small animations.</p></div><input class="switch" type="checkbox" id="reduceMotion" ${state.preferences.reducedMotion ? 'checked' : ''} aria-label="Reduce animations"></div>`) }
      ${panel('Your data', `<div class="setting-row"><div class="setting-copy"><strong>Export a backup</strong><p>Download your ASCEND data as a JSON file.</p></div><button class="button-secondary" data-action="export">Export</button></div><div class="setting-row"><div class="setting-copy"><strong>Import a backup</strong><p>Restore data from an ASCEND JSON backup.</p></div><button class="button-secondary" data-action="import">Import</button></div><div class="setting-row"><div class="setting-copy"><strong>Storage</strong><p>Saved locally in this browser using localStorage.</p></div><span class="tag">LOCAL</span></div>`) }
      ${panel('About ASCEND 3.1', `<div class="note-card"><p>“A calmer space for routines, style, goals, and everyday progress.”</p><small>LOCAL-FIRST · NO ACCOUNT · NO SERVER</small></div><p class="form-help" style="margin-top:13px">Images are loaded from Unsplash when connected to the internet. Your personal notes and app data are not uploaded by ASCEND.</p><div style="margin-top:17px"><button class="button-secondary" data-action="reset-data" style="color:var(--danger)">Reset local ASCEND data</button></div>`) }
    </div>
  </div>`;
}

function renderPage() {
  const renderers = { home: pageHome, routines: pageRoutines, skincare: pageSkincare, grooming: pageGrooming, style: pageStyle, wellness: pageWellness, progress: pageProgress, goals: pageGoals, collection: pageCollection, settings: pageSettings };
  const renderer = renderers[activePage] || pageHome;
  $('#appMain').innerHTML = renderer();
  bindPageActions();
  animatePageContent();
}

function openModal(title, body, onSubmit, submitLabel = 'Save') {
  modalReturnFocus = document.activeElement;
  $('#modal').innerHTML = `<div class="modal-head"><div><div class="kicker">ASCEND · YOUR SPACE</div><h2 id="modalTitle">${title}</h2></div><button class="modal-close" type="button" id="closeModal" aria-label="Close dialog">×</button></div><form id="modalForm">${body}<div class="modal-actions"><button class="button-secondary" type="button" id="cancelModal">Cancel</button><button class="button" type="submit">${submitLabel}</button></div></form>`;
  $('#modal').classList.remove('hidden');
  $('#modalBackdrop').classList.remove('hidden');
  $('#closeModal').onclick = closeModal;
  $('#cancelModal').onclick = closeModal;
  $('#modalBackdrop').onclick = closeModal;
  $('#modalForm').addEventListener('submit', (event) => {
    event.preventDefault();
    if (typeof onSubmit === 'function') onSubmit(new FormData(event.currentTarget));
  });
  window.setTimeout(() => $('input, textarea, select', $('#modal'))?.focus(), 30);
}

function closeModal() {
  $('#modal').classList.add('hidden');
  $('#modalBackdrop').classList.add('hidden');
  if (modalReturnFocus && typeof modalReturnFocus.focus === 'function') modalReturnFocus.focus();
}

function addTaskModal() {
  openModal('Add a routine task', `
    <div class="form-field"><label for="taskText">Task name</label><input id="taskText" name="text" type="text" maxlength="90" required placeholder="A small action you want to remember"></div>
    <div class="form-grid"><div class="form-field"><label for="taskArea">Time of day</label><select id="taskArea" name="area"><option>Morning</option><option>Anytime</option><option>Evening</option></select></div><div class="form-field"><label for="taskDetail">Short note</label><input id="taskDetail" name="detail" type="text" maxlength="100" placeholder="Optional"></div></div>`, (form) => {
    const text = String(form.get('text') || '').trim();
    if (!text) return;
    state.tasks.push({ id: makeId(), text, area: form.get('area'), detail: String(form.get('detail') || '').trim(), done: false });
    saveState(); closeModal(); renderPage(); toast('Task added to your routine.');
  }, 'Add task');
}

function addGoalModal(goal = null) {
  const editing = Boolean(goal);
  openModal(editing ? 'Edit your goal' : 'Create a goal', `
    <div class="form-field"><label for="goalTitle">Goal</label><input id="goalTitle" name="title" type="text" maxlength="90" required value="${escapeHTML(goal?.title || '')}" placeholder="Something you want to work toward"></div>
    <div class="form-grid"><div class="form-field"><label for="goalTarget">Number of steps</label><input id="goalTarget" name="target" type="number" min="1" max="999" required value="${goal?.target || 12}"></div><div class="form-field"><label for="goalPeriod">Timeframe</label><select id="goalPeriod" name="period"><option ${goal?.period === '30 days' ? 'selected' : ''}>30 days</option><option ${goal?.period === '60 days' ? 'selected' : ''}>60 days</option><option ${goal?.period === '90 days' ? 'selected' : ''}>90 days</option><option ${goal?.period === 'Ongoing' ? 'selected' : ''}>Ongoing</option></select></div></div>
    <div class="form-field"><label for="goalNote">Why it matters (optional)</label><textarea id="goalNote" name="note" maxlength="220" placeholder="A reminder for future you">${escapeHTML(goal?.note || '')}</textarea></div>`, (form) => {
    const title = String(form.get('title') || '').trim();
    const target = Math.max(1, Math.min(999, Number(form.get('target')) || 1));
    if (!title) return;
    if (editing) Object.assign(goal, { title, target, current: Math.min(goal.current, target), period: form.get('period'), note: String(form.get('note') || '').trim() });
    else state.goals.push({ id: makeId(), title, target, current: 0, period: form.get('period'), note: String(form.get('note') || '').trim() });
    saveState(); closeModal(); renderPage(); toast(editing ? 'Goal updated.' : 'Goal created.');
  }, editing ? 'Save changes' : 'Create goal');
}

function addProductModal() {
  openModal('Add to your collection', `
    <div class="form-field"><label for="productName">Product name</label><input id="productName" name="name" type="text" maxlength="90" required placeholder="Name of the product"></div>
    <div class="form-grid"><div class="form-field"><label for="productCategory">Category</label><select id="productCategory" name="category"><option>Skincare</option><option>Hair</option><option>Grooming</option><option>Style</option><option>Other</option></select></div><div class="form-field"><label for="productBudget">Budget</label><select id="productBudget" name="budget"><option>Affordable</option><option>Mid-range</option><option>Premium</option><option>Already owned</option><option>Wishlist</option></select></div></div>
    <div class="form-field"><label for="productNote">Notes</label><textarea id="productNote" name="note" maxlength="220" placeholder="Price, source, ingredients, size, or why you saved it"></textarea></div>`, (form) => {
    const name = String(form.get('name') || '').trim();
    if (!name) return;
    state.products.push({ id: makeId(), name, category: form.get('category'), budget: form.get('budget'), note: String(form.get('note') || '').trim(), createdAt: new Date().toISOString() });
    addActivity(`Saved product: ${name}`, 'collection');
    saveState(); closeModal(); renderPage(); toast('Product saved to your collection.');
  }, 'Save product');
}

function addOutfitModal() {
  openModal('Save an outfit', `
    <div class="form-field"><label for="outfitName">Outfit name</label><input id="outfitName" name="name" type="text" maxlength="70" required placeholder="e.g. Everyday layers"></div>
    <div class="form-grid"><div class="form-field"><label for="outfitOccasion">Where it works</label><select id="outfitOccasion" name="occasion"><option>Everyday</option><option>School</option><option>Work</option><option>Weekend</option><option>Event</option><option>Other</option></select></div><div class="form-field"><label for="outfitDescription">Pieces / notes</label><input id="outfitDescription" name="description" maxlength="120" placeholder="Top, trousers, shoes…"></div></div>`, (form) => {
    const name = String(form.get('name') || '').trim();
    if (!name) return;
    state.outfits.push({ id: makeId(), name, occasion: form.get('occasion'), description: String(form.get('description') || '').trim(), createdAt: new Date().toISOString() });
    addActivity(`Saved outfit: ${name}`, 'style');
    saveState(); closeModal(); renderPage(); toast('Outfit saved.');
  }, 'Save outfit');
}

function addWellnessNoteModal() {
  openModal('Add a wellness note', `<div class="form-field"><label for="wellnessNote">What would you like to remember?</label><textarea id="wellnessNote" name="note" required maxlength="240" placeholder="A walk, a rest day, something that helped you reset…"></textarea></div>`, (form) => {
    const note = String(form.get('note') || '').trim();
    if (!note) return;
    addActivity(note, 'wellness'); saveState(); closeModal(); renderPage(); toast('Note added to your activity.');
  }, 'Save note');
}

function exportBackup() {
  const payload = { app: 'ASCEND', version: '3.1', exportedAt: new Date().toISOString(), data: state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = `ascend-backup-${todayKey()}.json`;
  document.body.append(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
  toast('Your backup has been exported.');
}

function importBackup() { $('#importFile').click(); }

function handleImport(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ''));
      const incoming = parsed?.data || parsed;
      if (!incoming || typeof incoming !== 'object' || (!Array.isArray(incoming.tasks) && !Array.isArray(incoming.goals))) throw new Error('This file does not look like an ASCEND backup.');
      const fresh = defaultState();
      state = {
        ...fresh, ...incoming, version: '3.1',
        profile: { ...fresh.profile, ...(incoming.profile || {}) },
        preferences: { ...fresh.preferences, ...(incoming.preferences || {}) },
        wellness: { ...fresh.wellness, ...(incoming.wellness || {}) },
        tasks: Array.isArray(incoming.tasks) ? incoming.tasks : [],
        goals: Array.isArray(incoming.goals) ? incoming.goals : [],
        products: Array.isArray(incoming.products) ? incoming.products : [],
        outfits: Array.isArray(incoming.outfits) ? incoming.outfits : [],
        activity: Array.isArray(incoming.activity) ? incoming.activity : [],
        dailyLogs: incoming.dailyLogs && typeof incoming.dailyLogs === 'object' ? incoming.dailyLogs : {},
      };
      delete state.aiHistory; delete state.settings; delete state.recommendations;
      document.documentElement.dataset.theme = state.preferences.theme === 'dark' ? 'dark' : 'light';
      document.documentElement.classList.toggle('reduced-motion', Boolean(state.preferences.reducedMotion));
      saveState(); renderNav(); renderPage(); toast('ASCEND backup imported.');
    } catch (error) {
      toast(error.message || 'That backup could not be read.');
    }
  };
  reader.onerror = () => toast('The selected file could not be read.');
  reader.readAsText(file);
}

function resetData() {
  const confirmed = window.confirm('Reset all ASCEND data saved in this browser? Export a backup first if you want to keep it.');
  if (!confirmed) return;
  state = defaultState();
  saveState(); setTheme('light'); renderNav(); navigate('home'); toast('ASCEND has been reset.');
}

function handleAction(action) {
  switch (action) {
    case 'add-task': addTaskModal(); break;
    case 'add-goal': addGoalModal(); break;
    case 'add-product': addProductModal(); break;
    case 'add-outfit': addOutfitModal(); break;
    case 'add-wellness-note': addWellnessNoteModal(); break;
    case 'edit-barber': $('#barberNotes')?.focus(); break;
    case 'save-barber': {
      const input = $('#barberNotes'); if (!input) return;
      state.barberNotes = input.value; saveState(); toast('Barber notes saved.'); break;
    }
    case 'save-skincare-notes': {
      state.notes = $('#skincareNotes')?.value || ''; saveState(); toast('Skincare notes saved.'); break;
    }
    case 'save-style-notes': {
      state.styleNotes = $('#styleNotes')?.value || ''; saveState(); toast('Style notes saved.'); break;
    }
    case 'save-sleep': {
      state.wellness.sleepTarget = Math.max(1, Math.min(14, Number($('#sleepTarget')?.value) || 8)); saveState(); toast('Sleep intention saved.'); break;
    }
    case 'save-activity-notes': {
      state.wellness.activityNotes = $('#activityNotes')?.value || ''; saveState(); toast('Wellness notes saved.'); break;
    }
    case 'save-profile': {
      state.profile.name = ($('#profileName')?.value || '').trim().slice(0, 40);
      state.profile.style = $('#profileStyle')?.value || 'Minimal';
      state.profile.budget = $('#profileBudget')?.value || 'Mid-range';
      saveState(); renderNav(); toast('Your preferences are saved.'); break;
    }
    case 'export': exportBackup(); break;
    case 'import': importBackup(); break;
    case 'reset-data': resetData(); break;
  }
}

function bindPageActions() {
  $$('#appMain [data-page]').forEach((button) => button.addEventListener('click', () => navigate(button.dataset.page)));
  $$('#appMain [data-action]').forEach((button) => button.addEventListener('click', () => handleAction(button.dataset.action)));
  $$('#appMain [data-task-check]').forEach((checkbox) => checkbox.addEventListener('change', () => {
    const task = state.tasks.find((item) => String(item.id) === checkbox.dataset.taskCheck);
    if (!task) return;
    task.done = checkbox.checked; recordTaskChange(task); saveState(); renderPage();
  }));
  $$('[data-delete-task]').forEach((button) => button.addEventListener('click', (event) => {
    event.preventDefault(); event.stopPropagation();
    const id = button.dataset.deleteTask;
    state.tasks = state.tasks.filter((task) => String(task.id) !== id);
    saveState(); renderPage(); toast('Task removed.');
  }));
  $$('#appMain [data-goal-step]').forEach((button) => button.addEventListener('click', () => {
    const goal = state.goals.find((item) => String(item.id) === button.dataset.goalStep);
    if (!goal || goal.current >= goal.target) { toast('That goal is already complete.'); return; }
    goal.current += 1; addActivity(`Goal step: ${goal.title}`, 'goal'); saveState(); renderPage(); toast('One step added.');
  }));
  $$('#appMain [data-edit-goal]').forEach((button) => button.addEventListener('click', () => {
    const goal = state.goals.find((item) => String(item.id) === button.dataset.editGoal);
    if (goal) addGoalModal(goal);
  }));
  $$('#appMain [data-delete-goal]').forEach((button) => button.addEventListener('click', () => {
    const goal = state.goals.find((item) => String(item.id) === button.dataset.deleteGoal);
    if (!goal || !window.confirm(`Remove “${goal.title}”?`)) return;
    state.goals = state.goals.filter((item) => item.id !== goal.id); saveState(); renderPage(); toast('Goal removed.');
  }));
  $$('#appMain [data-delete-product]').forEach((button) => button.addEventListener('click', () => {
    state.products = state.products.filter((item) => String(item.id) !== button.dataset.deleteProduct); saveState(); renderPage(); toast('Product removed.');
  }));
  $$('#appMain [data-delete-outfit]').forEach((button) => button.addEventListener('click', () => {
    state.outfits = state.outfits.filter((item) => String(item.id) !== button.dataset.deleteOutfit); saveState(); renderPage(); toast('Outfit removed.');
  }));
  $('#darkTheme')?.addEventListener('change', () => { setTheme($('#darkTheme').checked ? 'dark' : 'light'); });
  $('#reduceMotion')?.addEventListener('change', () => {
    state.preferences.reducedMotion = $('#reduceMotion').checked;
    document.documentElement.classList.toggle('reduced-motion', state.preferences.reducedMotion); saveState();
  });
}

// Global navigation and controls.
document.addEventListener('click', (event) => {
  const pageButton = event.target.closest('[data-page]');
  if (pageButton && !pageButton.closest('#appMain')) navigate(pageButton.dataset.page);
  const actionButton = event.target.closest('[data-action]');
  if (actionButton && !actionButton.closest('#appMain')) handleAction(actionButton.dataset.action);
});
$('#themeToggle').addEventListener('click', () => setTheme(state.preferences.theme === 'dark' ? 'light' : 'dark'));
$('#importFile').addEventListener('change', (event) => { handleImport(event.target.files?.[0]); event.target.value = ''; });

document.documentElement.dataset.theme = state.preferences.theme;
document.documentElement.classList.toggle('reduced-motion', state.preferences.reducedMotion);
ensureToday();
renderNav();
renderPage();
saveState();
