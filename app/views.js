// HTML for each page, built from the deal data. Every value is escaped before
// it goes into the page, so no deal text can break the markup.

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
const saved = (d) => d.was - d.price;
const day = (iso) => new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
const verdictClass = (v) => v.toLowerCase().replace(/ /g, '-');

export function stats(deals) {
  const totalSaved = deals.reduce((s, d) => s + saved(d), 0);
  const avgOff = Math.round(deals.reduce((s, d) => s + percentOff(d), 0) / deals.length);
  const best = [...deals].sort((a, b) => percentOff(b) - percentOff(a))[0];
  return `<section class="stats" aria-label="Sale summary">
  <div class="stat"><b>${deals.length}</b><span>verified deals</span></div>
  <div class="stat"><b>${avgOff}%</b><span>average discount</span></div>
  <div class="stat"><b>${usd(totalSaved)}</b><span>total savings if you bought one of each</span></div>
  <div class="stat"><b>${percentOff(best)}% off</b><span>deepest cut: ${escape(best.title)}</span></div>
</section>`;
}

export function card(d) {
  return `<li class="card">
  <h2><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h2>
  <div class="meta"><span class="store">${escape(d.store)}</span><span>${escape(d.category)}</span><span>ends ${escape(d.ends)}</span></div>
  <div class="price-row"><span class="price">${usd(d.price)}${d.per ? escape(d.per) : ''}</span><span class="was">${usd(d.was)}${d.per ? escape(d.per) : ''}</span><span class="off">${percentOff(d)}% OFF</span><span class="save">save ${usd(saved(d))}</span></div>
  <span class="verdict ${verdictClass(d.verdict)}">${escape(d.verdict)}${d.verdict === 'NEW LOW' ? ' ↓' : ''}</span>
  <p class="evidence">${escape(d.evidence)}</p>
  <p class="checked">Checked <b>${day(d.checked)}</b> · ${escape(d.source)}</p>
  <a class="cta" href="${escape(d.url)}" target="_blank" rel="noopener">View deal at ${escape(d.store)} →</a>
</li>`;
}

export function list(deals, state) {
  const cats = [...new Set(deals.map((d) => d.category))].sort();
  const stores = [...new Set(deals.map((d) => d.store))].sort();
  return `${stats(deals)}
<section class="controls" aria-label="Search and filters">
  <div class="searchrow">
    <input type="search" id="q" placeholder="Search deals — try “AirPods”, “TV”, “Dyson”…" value="${escape(state.q)}" aria-label="Search deals">
    <select id="store" aria-label="Filter by store">
      <option value="">All stores</option>
      ${stores.map((s) => `<option${state.store === s ? ' selected' : ''}>${escape(s)}</option>`).join('')}
    </select>
    <select id="minoff" aria-label="Minimum discount">
      <option value="0"${state.minOff === 0 ? ' selected' : ''}>Any discount</option>
      <option value="25"${state.minOff === 25 ? ' selected' : ''}>25% off or more</option>
      <option value="40"${state.minOff === 40 ? ' selected' : ''}>40% off or more</option>
      <option value="50"${state.minOff === 50 ? ' selected' : ''}>50% off or more</option>
    </select>
    <select id="sort" aria-label="Sort deals">
      <option value="off"${state.sort === 'off' ? ' selected' : ''}>Biggest % off first</option>
      <option value="saved"${state.sort === 'saved' ? ' selected' : ''}>Biggest $ saving first</option>
      <option value="price"${state.sort === 'price' ? ' selected' : ''}>Lowest price first</option>
      <option value="verdict"${state.sort === 'verdict' ? ' selected' : ''}>Best verdict first</option>
    </select>
  </div>
  <div class="chips" role="group" aria-label="Filter by category">
    <button class="chip" data-cat="" aria-pressed="${state.cat === ''}">All categories</button>
    ${cats.map((c) => `<button class="chip" data-cat="${escape(c)}" aria-pressed="${state.cat === c}">${escape(c)}</button>`).join('')}
  </div>
  <p class="verdict-legend"><b>Is it really a deal?</b> NEW LOW = lowest price on record · STRONG = deep cut, act on it · GOOD = solid saving · ROUTINE = small cut, listed honestly.</p>
</section>
<p class="count" id="count"></p>
<ul class="deals" id="deals"></ul>`;
}

export function rows(shown) {
  if (shown.length === 0) return '<li class="empty">No deal matches — try a different search or clear a filter.</li>';
  return shown.map(card).join('');
}

export function detail(d, all) {
  const same = d.same ? all.filter((x) => x.same === d.same).sort((a, b) => a.price - b.price) : [];
  const compare = same.length > 1 ? `<section class="compare">
  <h2>Same product, compared across stores</h2>
  <table>
    <thead><tr><th>Store</th><th>Price</th><th>Usual</th><th>Off</th><th></th></tr></thead>
    <tbody>${same.map((x, i) => `<tr${i === 0 ? ' class="best-row"' : ''}><td>${escape(x.store)}</td><td>${usd(x.price)}</td><td>${usd(x.was)}</td><td>${percentOff(x)}%</td><td><a href="#/deal/${encodeURIComponent(x.id)}">Details</a></td></tr>`).join('')}</tbody>
  </table>
</section>` : '';
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <h1>${escape(d.title)}</h1>
  <div class="meta"><span class="store">${escape(d.store)}</span><span>${escape(d.category)}</span><span>sale ends ${escape(d.ends)}</span></div>
  <div class="price-row"><span class="price">${usd(d.price)}${d.per ? escape(d.per) : ''}</span><span class="was">${usd(d.was)}${d.per ? escape(d.per) : ''}</span><span class="off">${percentOff(d)}% OFF</span><span class="save">you save ${usd(saved(d))}</span></div>
  <p><span class="verdict ${verdictClass(d.verdict)}">${escape(d.verdict)}</span></p>
  <p class="evidence">${escape(d.evidence)}</p>
  ${d.note ? `<p><b>Terms:</b> ${escape(d.note)}</p>` : ''}
  <dl>
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}${d.per ? escape(d.per) : ''}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}${d.per ? escape(d.per) : ''}</dd>
    <dt>Discount</dt><dd>${percentOff(d)}% off — ${usd(saved(d))} saved</dd>
    <dt>Price checked</dt><dd>${day(d.checked)}</dd>
    <dt>Read in</dt><dd>${escape(d.source)}</dd>
    <dt>Sale ends</dt><dd>${escape(d.ends)}</dd>
  </dl>
  <a class="cta" href="${escape(d.url)}" target="_blank" rel="noopener">Buy it at ${escape(d.store)} →</a>
  ${compare}
</article>`;
}

export function missing() {
  return `<p class="back"><a href="#/">&larr; All deals</a></p><h1>Not found</h1><p>There is no deal at this address.</p>`;
}
