// The deal finder: list with live search and filters, and a page for each deal.
// Hash routes: #/ the list, #/deal/<id> one deal. State lives in the URL hash
// for the list (q, cat, store, minoff, sort) so a filtered view is shareable.
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals } from './data.js';
import { detail, list, missing, rows } from './views.js';

const app = document.getElementById('app');
const VERDICT_RANK = { 'NEW LOW': 0, STRONG: 1, GOOD: 2, ROUTINE: 3 };
const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);

function readState() {
  const hash = location.hash.replace(/^#\/?/, '');
  const params = new URLSearchParams(hash.includes('?') ? hash.split('?')[1] : '');
  return {
    q: params.get('q') ?? '',
    cat: params.get('cat') ?? '',
    store: params.get('store') ?? '',
    minOff: Number(params.get('minoff') ?? 0) || 0,
    sort: params.get('sort') ?? 'off',
  };
}

function writeState(state) {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.cat) params.set('cat', state.cat);
  if (state.store) params.set('store', state.store);
  if (state.minOff) params.set('minoff', String(state.minOff));
  if (state.sort !== 'off') params.set('sort', state.sort);
  const qs = params.toString();
  history.replaceState(null, '', qs ? `#/?${qs}` : '#/');
}

function applyFilters(state) {
  const q = state.q.trim().toLowerCase();
  let shown = deals.filter(
    (d) =>
      (q === '' || `${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) &&
      (state.cat === '' || d.category === state.cat) &&
      (state.store === '' || d.store === state.store) &&
      percentOff(d) >= state.minOff,
  );
  const by = {
    off: (a, b) => percentOff(b) - percentOff(a),
    saved: (a, b) => b.was - b.price - (a.was - a.price),
    price: (a, b) => a.price - b.price,
    verdict: (a, b) => VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict] || percentOff(b) - percentOff(a),
  };
  shown = [...shown].sort(by[state.sort] ?? by.off);
  return shown;
}

function renderList() {
  const state = readState();
  app.innerHTML = list(deals, state);
  const shownEl = document.getElementById('deals');
  const countEl = document.getElementById('count');
  const paint = () => {
    const shown = applyFilters(state);
    shownEl.innerHTML = rows(shown);
    countEl.innerHTML = `<b>${shown.length}</b> of ${deals.length} deals shown`;
  };
  paint();

  const q = document.getElementById('q');
  q.addEventListener('input', () => {
    state.q = q.value;
    writeState(state);
    paint();
  });
  document.getElementById('store').addEventListener('change', (e) => {
    state.store = e.target.value;
    writeState(state);
    paint();
  });
  document.getElementById('minoff').addEventListener('change', (e) => {
    state.minOff = Number(e.target.value);
    writeState(state);
    paint();
  });
  document.getElementById('sort').addEventListener('change', (e) => {
    state.sort = e.target.value;
    writeState(state);
    paint();
  });
  app.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.cat = chip.dataset.cat;
      writeState(state);
      app.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      paint();
    });
  });
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : 'Not found'} | Black Friday Deal Finder 2026`;
    app.innerHTML = found ? detail(found, deals) : missing();
  } else {
    document.title = 'Black Friday Deal Finder 2026 — real deals, checked today';
    renderList();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
