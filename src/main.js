import { ARCHETYPES, CITY_BY_ID, CITY_DEFS, COUNTRY_DEFS } from './data.js';
import { advanceTime, atSite, createWorld, interact, movePlayer, SITES, travel } from './simulation.js';
import { loadGame, saveGame } from './persistence.js';
import { LEVELS, Scene } from './scene.js';

const app = document.querySelector('#app');
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = value => Number.isInteger(value) ? String(value) : value.toFixed(1);
const countryById = Object.fromEntries(COUNTRY_DEFS.map(c => [c.id, c]));
let world = null;
let scene = null;
let selected = 'london';
let previous = 0;
let uiTimer = 0;
const held = new Set();
let notice = 'Select a city marker to inspect it.';

app.innerHTML = `
  <div class="shell" id="shell" hidden>
    <header class="topbar">
      <div class="brand"><span class="brand-mark">✳</span><div><strong>LIVING EARTH</strong><small>SUPERHUMAN DOMINION <span> / FIELD BUILD 01</span></small></div></div>
      <div class="clock"><span class="live-dot"></span><div><small>SIMULATION TIME</small><strong id="day">DAY 01</strong></div></div>
      <div class="speed-controls" aria-label="Simulation speed">
        <button data-speed="0" title="Pause">Ⅱ</button><button data-speed="0.5">½×</button><button data-speed="1">1×</button><button data-speed="2">2×</button><button data-speed="4">4×</button>
      </div>
      <div class="top-actions"><button data-action="save">SAVE</button><button data-action="load">LOAD</button><button data-action="new" title="Return to character creation">NEW WORLD</button></div>
    </header>
    <main class="workspace">
      <div class="map-area"><canvas id="map" aria-label="Schematic world and city map. Use the city selector to select a destination."></canvas><div class="map-vignette"></div>
        <div class="map-caption"><span class="eyebrow">LIVE WORLD VIEW <i></i></span><span id="map-caption">GLOBAL / SELECT A CITY</span></div>
        <div class="map-key"><span><b class="key-mint"></b> SIMULATED CITY</span><span><b class="key-gold"></b> SELECTED</span><span><b class="key-ring"></b> YOUR LOCATION</span></div>
      </div>
      <aside class="left-rail">
        <section class="panel player-panel"><div class="section-heading"><span>01 / YOUR IDENTITY</span><span class="panel-icon">◈</span></div><div id="player-info"></div></section>
        <section class="panel navigation"><div class="section-heading"><span>02 / NAVIGATION</span><span class="panel-icon">⌖</span></div><p class="panel-label">OBSERVATION SCALE</p><div class="zoom-list" id="zoom-list"></div><p class="fine-print">Scroll over the map to zoom. City and character views follow your location.</p></section>
        <section class="panel field-guide"><div class="section-heading"><span>FIELD GUIDE</span><span class="panel-icon">↗</span></div><p>Move with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrow keys in city view. Approach a colored site to act.</p><p>One day passes every 5 seconds at 1×. The world keeps moving without you.</p></section>
      </aside>
      <aside class="right-rail">
        <section class="panel region-panel"><div class="section-heading"><span>03 / WORLD INTELLIGENCE</span><span class="live-tag">● LIVE</span></div><label class="panel-label" for="city-select">SELECT A CITY</label><select id="city-select">${CITY_DEFS.map(c => `<option value="${c.id}">${c.name} · ${countryById[c.country].name}</option>`).join('')}</select><div id="region-info"></div></section>
        <section class="panel news-panel"><div class="section-heading"><span>04 / WORLD DISPATCH</span><span class="panel-icon">≋</span></div><div class="news-title">The world moves <em>on.</em></div><div class="news-subtitle">AUTONOMOUS EVENTS / MOST RECENT FIRST</div><div id="news" class="news-list"></div></section>
      </aside>
      <section class="action-dock" id="action-dock"></section>
      <div class="notice" id="notice" role="status"></div>
    </main>
  </div>
  <div class="intro" id="intro">
    <div class="intro-art"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="intro-globe">✳</div><span class="intro-coordinate">51° 30' N &nbsp; / &nbsp; 00° 07' W</span></div>
    <div class="intro-content"><div class="intro-top"><span class="brand-mark">✳</span> LIVING EARTH <span class="intro-version">FIELD BUILD 01</span></div>
      <div class="intro-copy"><div class="eyebrow">A WORLD THAT DOESN'T WAIT FOR YOU</div><h1>One person.<br><em>A living world.</em></h1><p>Governments make decisions. Cities face pressure. Choose who you are, find your place, and make your mark.</p></div>
      <form id="creator"><label for="name">CHARACTER NAME</label><input id="name" name="name" maxlength="24" value="Avery" required autocomplete="off">
        <label for="archetype">YOUR ORIGIN</label><select id="archetype" name="archetype">${Object.entries(ARCHETYPES).map(([id,a]) => `<option value="${id}">${a.label} — ${a.description}</option>`).join('')}</select>
        <label for="start-city">STARTING CITY</label><select id="start-city" name="city">${CITY_DEFS.map(c => `<option value="${c.id}" ${c.id === 'london' ? 'selected' : ''}>${c.name} · ${countryById[c.country].name}</option>`).join('')}</select>
        <div class="intro-actions"><button class="primary" type="submit">ENTER THE WORLD <span>→</span></button><button type="button" data-action="intro-load">LOAD SAVE</button></div>
      </form><p class="intro-note" id="intro-note">A playable prototype. City layouts, incidents and economic figures are fictional; the world map is schematic.</p>
    </div>
  </div>`;

const $ = id => document.getElementById(id);
const htmlCache = new Map();
const updateHtml = (id, html) => { if (htmlCache.get(id) !== html) { $(id).innerHTML = html; htmlCache.set(id, html); } };
function start(next) {
  world = next;
  selected = world.player.city;
  previous = 0; uiTimer = 0; held.clear();
  $('intro').hidden = true; $('shell').hidden = false;
  if (!scene) scene = new Scene($('map'), selectCity, () => renderUI());
  scene.setSelected(selected); scene.setLevel(0);
  $('city-select').value = selected;
  notice = 'Select a city, zoom in, or use the field guide to get started.';
  renderUI();
}
function selectCity(id) {
  if (!Object.hasOwn(CITY_BY_ID, id)) return;
  selected = id; scene.setSelected(id); $('city-select').value = id;
  notice = `${CITY_BY_ID[id].name} selected. Inspect its status or travel there.`;
  renderUI();
}
$('creator').addEventListener('submit', e => {
  e.preventDefault();
  const form = new FormData(e.currentTarget);
  start(createWorld({ name: form.get('name'), archetype: form.get('archetype'), city: form.get('city'), seed: Date.now() }));
});
$('city-select').addEventListener('change', e => selectCity(e.target.value));

function renderUI() {
  if (!world) return;
  const p = world.player, city = CITY_BY_ID[selected], c = world.countries[city.country], cs = world.cities[selected];
  const playerCity = CITY_BY_ID[p.city], currentCountry = countryById[playerCity.country];
  $('day').textContent = `DAY ${String(world.day).padStart(2, '0')}`;
  document.querySelectorAll('[data-speed]').forEach(button => { const active = Number(button.dataset.speed) === world.speed; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
  $('map-caption').textContent = `${LEVELS[scene.level]} / ${scene.level > 1 ? playerCity.name.toUpperCase() : scene.level === 1 ? city.name.toUpperCase() : 'SELECT A CITY'}`;
  updateHtml('zoom-list', LEVELS.map((name, index) => `<button data-level="${index}" class="${scene.level === index ? 'active' : ''}" aria-pressed="${scene.level === index}"><span>0${index+1}</span>${name}<b>${scene.level === index ? '●' : '○'}</b></button>`).join(''));
  const healthMax = ARCHETYPES[p.archetype].maxHealth;
  updateHtml('player-info', `<div class="identity"><div class="avatar">${escapeHtml(p.name.slice(0,1).toUpperCase())}</div><div><div class="identity-name">${escapeHtml(p.name)}</div><div class="muted">${ARCHETYPES[p.archetype].label.toUpperCase()} / LVL ${p.level}</div></div></div>
    <div class="location-line"><span>⌖</span> ${playerCity.name}, ${currentCountry.name}</div>
    <div class="meter-label"><span>HEALTH</span><b>${fmt(p.health)} / ${healthMax}</b></div><div class="meter"><i style="width:${p.health / healthMax * 100}%"></i></div>
    <div class="meter-label"><span>STAMINA</span><b>${fmt(p.stamina)} / 100</b></div><div class="meter stamina"><i style="width:${p.stamina}%"></i></div>
    <div class="player-stats"><div><small>AVAILABLE</small><strong>${fmt(p.cash)} <em>CR</em></strong></div><div><small>PROGRESS</small><strong>${fmt(p.xp)} <em>/ ${p.level*60} XP</em></strong></div></div>`);
  updateHtml('region-info', `<div class="region-title"><div><span class="eyebrow">REGIONAL BRIEFING</span><h2>${city.name}</h2><p>${countryById[city.country].name}</p></div><span class="region-code">${city.country.toUpperCase()}</span></div>
    <div class="threat-line"><span>LOCAL THREAT</span><strong class="${cs.threat >= 60 ? 'danger' : ''}">${fmt(cs.threat)} <small>/ 100</small></strong></div><div class="meter threat"><i style="width:${cs.threat}%"></i></div>
    <div class="stats-grid"><div><small>FOOD STOCK</small><strong>${fmt(c.food)}</strong></div><div><small>ENERGY STOCK</small><strong>${fmt(c.energy)}</strong></div><div><small>TREASURY</small><strong>${fmt(c.treasury)} <em>CR</em></strong></div><div><small>APPROVAL</small><strong>${fmt(c.approval)}<em>%</em></strong></div></div>
    <div class="policy"><span>GOVERNMENT PRIORITY</span><b>${c.policy}</b></div>
    ${selected === p.city ? '<div class="here-tag">● YOUR CURRENT LOCATION</div>' : `<button class="travel-btn" data-action="travel">TRAVEL TO ${city.name.toUpperCase()} <span>${ARCHETYPES[p.archetype].travelCost} CR ↗</span></button>`}
    <p class="fine-print">Stocks and policies are fictional gameplay values.</p>`);
  updateHtml('news', world.events.slice(0, 12).map(e => `<article class="news-item"><div><span>DAY ${String(e.day).padStart(2,'0')}</span><b>${escapeHtml(e.source.toUpperCase())}</b></div><p>${escapeHtml(e.text)}</p><small>AFFECTS / ${escapeHtml(e.affected.map(id => CITY_BY_ID[id]?.name || countryById[id]?.name || id).join(', '))}</small></article>`).join(''));
  if (scene.level > 1) {
    const actions = [ ['patrol','RESPOND','Incident','25 stamina · +15 CR'], ['relief','DELIVER RELIEF','Relief station','30 CR · +8 food'], ['rest','RECOVER','Safehouse','10 CR · restore health'] ];
    updateHtml('action-dock', `<div class="dock-heading"><div><span class="eyebrow">ON THE GROUND / ${playerCity.name.toUpperCase()}</span><strong>Make your move<span>.</span></strong></div><div class="movement-hint">APPROACH A SITE · WASD / ARROWS</div></div><div class="action-row">${actions.map(([id,title,site,cost]) => `<button data-interact="${id}" ${atSite(p,SITES[id]) ? '' : 'disabled'}><span class="action-dot ${id}"></span><span><b>${title}</b><small>${site} · ${cost}</small></span><em>${atSite(p,SITES[id]) ? '↗' : '⌖'}</em></button>`).join('')}</div><div class="touch-move" aria-label="Movement controls"><button data-move="up" aria-label="Move north">↑</button><button data-move="left" aria-label="Move west">←</button><button data-move="down" aria-label="Move south">↓</button><button data-move="right" aria-label="Move east">→</button></div>`);
    $('action-dock').hidden = false;
  } else {
    updateHtml('action-dock', `<div class="global-prompt"><span class="prompt-icon">⌖</span><div><strong>Explore a world in motion.</strong><small>Select a city on the map or from the intelligence panel. Zoom to city view to move and interact.</small></div><button data-level="2">GO TO YOUR CITY ↗</button></div>`);
    $('action-dock').hidden = false;
  }
  $('notice').textContent = notice;
}

app.addEventListener('click', e => {
  const button = e.target.closest('button');
  if (!button) return;
  if (button.dataset.action === 'intro-load') {
    try { start(loadGame(localStorage)); } catch (error) { $('intro-note').textContent = error.message; }
    return;
  }
  if (!world) return;
  if (button.dataset.level !== undefined) scene.setLevel(Number(button.dataset.level));
  if (button.dataset.speed !== undefined) { world.speed = Number(button.dataset.speed); notice = world.speed ? `Simulation running at ${world.speed}×.` : 'Simulation paused.'; }
  if (button.dataset.interact) notice = interact(world, button.dataset.interact);
  if (button.dataset.action === 'travel') {
    const oldCity = world.player.city;
    notice = travel(world, selected);
    if (world.player.city !== oldCity) scene.setLevel(2);
  }
  if (button.dataset.action === 'save') {
    try { saveGame(localStorage, world); notice = 'World saved to this browser.'; } catch (error) { notice = `Save failed: ${error.message}`; }
  }
  if (button.dataset.action === 'load') {
    try { start(loadGame(localStorage)); notice = 'Saved world restored.'; } catch (error) { notice = `Load failed: ${error.message}`; }
  }
  if (button.dataset.action === 'new' && confirm('Return to character creation? Unsaved progress will be lost.')) {
    world = null; held.clear(); $('shell').hidden = true; $('intro').hidden = false; return;
  }
  renderUI();
});

const keyMap = { w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right' };
window.addEventListener('keydown', e => {
  if (!world || scene.level < 2 || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const dir = keyMap[e.key.toLowerCase()];
  if (dir) { held.add(dir); e.preventDefault(); }
});
window.addEventListener('keyup', e => { const dir = keyMap[e.key.toLowerCase()]; if (dir) held.delete(dir); });
window.addEventListener('blur', () => held.clear());
app.addEventListener('pointerdown', e => { const button = e.target.closest('[data-move]'); if (button) { held.add(button.dataset.move); e.preventDefault(); } });
window.addEventListener('pointerup', () => held.clear());
window.addEventListener('pointercancel', () => held.clear());
document.addEventListener('visibilitychange', () => { previous = 0; held.clear(); });

function frame(time) {
  requestAnimationFrame(frame);
  if (!world) return;
  const dt = previous ? Math.min((time - previous) / 1000, .1) : 0;
  previous = time;
  advanceTime(world, dt);
  if (scene.level >= 2 && held.size) {
    let dx = Number(held.has('right')) - Number(held.has('left'));
    let dy = Number(held.has('up')) - Number(held.has('down'));
    const length = Math.hypot(dx,dy) || 1;
    const speed = world.player.archetype === 'flash' ? .14 : .10;
    movePlayer(world, dx / length * speed * dt, dy / length * speed * dt);
  }
  scene.render(world, dt);
  uiTimer += dt;
  if (uiTimer >= .2) { uiTimer = 0; renderUI(); }
}
requestAnimationFrame(frame);
