// Token radar dashboard: renders window.RADAR (written by main.ts into data.js) as a board,
// a per-protocol detail view with its model breakdown and farm plan, and a live-token view.
// State lives in the hash (#q=&cat=&chain=&wl=&sort=&detail=) so a view can be linked to.
(function () {
  'use strict';
  var D = window.RADAR;
  if (!D) {
    document.getElementById('board').insertAdjacentHTML('afterend', '<p class="empty">No radar data loaded.</p>');
    return;
  }
  var rows = D.rows;
  var bySlug = {};
  rows.forEach(function (r) { bySlug[r.slug] = r; });

  function usd(v) {
    if (v === null || v === undefined) return '—';
    if (v >= 1e9) return '$' + (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return '$' + (v / 1e6).toFixed(1) + 'M';
    if (v >= 1e3) return '$' + (v / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(v);
  }
  function pct(v) {
    if (v === null || v === undefined) return '—';
    var s = (v > 0 ? '+' : '') + v.toFixed(1) + '%';
    return s;
  }
  function pctClass(v) {
    if (v === null || v === undefined) return '';
    return v > 0 ? 'up' : v < 0 ? 'down' : '';
  }
  function ageText(days) {
    if (days === null || days === undefined) return '—';
    if (days < 365) return days + 'd';
    return (days / 365).toFixed(1) + 'y';
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ---- hash state -------------------------------------------------------
  function readHash() {
    var p = new URLSearchParams(location.hash.slice(1));
    return {
      q: p.get('q') || '',
      cat: p.get('cat') || '',
      chain: p.get('chain') || '',
      wl: p.get('wl') === '1',
      sort: p.get('sort') || 'rank',
      detail: p.get('detail') || '',
    };
  }
  function writeHash(s) {
    var p = new URLSearchParams();
    if (s.q) p.set('q', s.q);
    if (s.cat) p.set('cat', s.cat);
    if (s.chain) p.set('chain', s.chain);
    if (s.wl) p.set('wl', '1');
    if (s.sort && s.sort !== 'rank') p.set('sort', s.sort);
    if (s.detail) p.set('detail', s.detail);
    var h = p.toString();
    history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
  }
  var state = readHash();

  // ---- controls ---------------------------------------------------------
  var qEl = document.getElementById('q');
  var catEl = document.getElementById('cat');
  var chainEl = document.getElementById('chain');
  var wlEl = document.getElementById('wl');
  var sortEl = document.getElementById('sort');

  var cats = [];
  var chains = [];
  rows.forEach(function (r) {
    if (r.category && cats.indexOf(r.category) === -1) cats.push(r.category);
    r.chains.forEach(function (c) { if (chains.indexOf(c) === -1) chains.push(c); });
  });
  cats.sort();
  chains.sort();
  cats.forEach(function (c) { catEl.insertAdjacentHTML('beforeend', '<option>' + esc(c) + '</option>'); });
  chains.forEach(function (c) { chainEl.insertAdjacentHTML('beforeend', '<option>' + esc(c) + '</option>'); });

  qEl.value = state.q;
  catEl.value = state.cat;
  chainEl.value = state.chain;
  wlEl.checked = state.wl;
  sortEl.value = state.sort;

  // ---- filtering and sorting --------------------------------------------
  function filtered() {
    var q = state.q.trim().toLowerCase();
    var list = rows.filter(function (r) {
      if (state.wl && !r.watchlist) return false;
      if (state.cat && r.category !== state.cat) return false;
      if (state.chain && r.chains.indexOf(state.chain) === -1) return false;
      if (q && r.name.toLowerCase().indexOf(q) === -1 && r.slug.toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    var s = state.sort;
    if (s === 'implied') list.sort(function (a, b) { return b.implied_value_usd - a.implied_value_usd; });
    else if (s === 'tvl') list.sort(function (a, b) { return b.tvl_usd - a.tvl_usd; });
    else if (s === 'growth') list.sort(function (a, b) { return (b.change_7d === null ? -1e9 : b.change_7d) - (a.change_7d === null ? -1e9 : a.change_7d); });
    else if (s === 'age') list.sort(function (a, b) { return (b.age_days === null ? -1 : b.age_days) - (a.age_days === null ? -1 : a.age_days); });
    else list.sort(function (a, b) { return a.rank - b.rank; });
    return list;
  }

  function chainTags(r) {
    var shown = r.chains.slice(0, 3).map(function (c) { return '<span class="tag">' + esc(c) + '</span>'; }).join('');
    if (r.chains.length > 3) shown += '<span class="tag">+' + (r.chains.length - 3) + '</span>';
    return shown || '—';
  }

  function renderBoard() {
    var list = filtered();
    var tb = document.querySelector('#board tbody');
    var html = list.map(function (r) {
      var sel = state.detail === r.slug ? ' class="selected"' : '';
      return '<tr data-slug="' + esc(r.slug) + '"' + sel + '>' +
        '<td class="rank">' + r.rank + '</td>' +
        '<td class="name">' + esc(r.name) + '<small>' + esc(r.slug) + (r.watchlist ? ' · <span class="tag wl">watchlist</span>' : '') + '</small></td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + chainTags(r) + '</td>' +
        '<td class="num">' + usd(r.tvl_usd) + '</td>' +
        '<td class="num ' + pctClass(r.change_7d) + '">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + ageText(r.age_days) + '</td>' +
        '<td class="num"><strong>' + usd(r.implied_value_usd) + '</strong></td></tr>';
    }).join('');
    tb.innerHTML = html || '<tr><td colspan="8" class="empty">No protocols match these filters.</td></tr>';
    document.getElementById('count').textContent = 'Showing ' + list.length + ' of ' + rows.length + ' ranked protocols';
    tb.querySelectorAll('tr[data-slug]').forEach(function (tr) {
      tr.addEventListener('click', function () { selectDetail(tr.getAttribute('data-slug')); });
    });
  }

  // ---- detail -----------------------------------------------------------
  function selectDetail(slug) {
    state.detail = slug;
    writeHash(state);
    renderDetail();
    renderBoard();
    var d = document.getElementById('detail');
    if (d && !d.hidden) d.scrollIntoView({ block: 'start' });
  }

  function renderDetail() {
    var sec = document.getElementById('detail');
    var body = document.getElementById('detail-body');
    var r = bySlug[state.detail];
    if (!r) { sec.hidden = true; body.innerHTML = ''; return; }
    sec.hidden = false;
    var base = Math.round(r.tvl_usd * D.model.base_multiple);
    var steps = r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    body.innerHTML =
      '<h3>#' + r.rank + ' ' + esc(r.name) + (r.watchlist ? ' <span class="tag wl">watchlist</span>' : '') + '</h3>' +
      '<dl class="facts">' +
      '<div><dt>Implied value</dt><dd>' + usd(r.implied_value_usd) + '</dd></div>' +
      '<div><dt>TVL</dt><dd>' + usd(r.tvl_usd) + '</dd></div>' +
      '<div><dt>7-day change</dt><dd class="' + pctClass(r.change_7d) + '">' + pct(r.change_7d) + '</dd></div>' +
      '<div><dt>Age</dt><dd>' + ageText(r.age_days) + (r.listed_at ? ' · since ' + esc(r.listed_at) : '') + '</dd></div>' +
      '<div><dt>Category</dt><dd>' + esc(r.category || '—') + '</dd></div>' +
      '<div><dt>Chains</dt><dd>' + esc(r.chains.slice(0, 4).join(', ') + (r.chains.length > 4 ? ' +' + (r.chains.length - 4) + ' more' : '') || '—') + '</dd></div>' +
      '</dl>' +
      '<h3>How the value is built</h3>' +
      '<table class="breakdown"><tbody>' +
      '<tr><td>Base: TVL × ' + D.model.base_multiple + '</td><td class="num">' + usd(base) + '</td></tr>' +
      '<tr><td>Growth multiplier (' + pct(r.change_7d) + ' over 7 days)</td><td class="num">× ' + r.growth_multiplier.toFixed(2) + '</td></tr>' +
      '<tr><td>Maturity multiplier (' + ageText(r.age_days) + ' with no token)</td><td class="num">× ' + r.maturity_multiplier.toFixed(2) + '</td></tr>' +
      '<tr><td>Breadth multiplier (' + r.chains.length + ' chain' + (r.chains.length === 1 ? '' : 's') + ')</td><td class="num">× ' + r.breadth_multiplier.toFixed(2) + '</td></tr>' +
      '<tr><td>Drawdown multiplier</td><td class="num">× ' + r.drawdown_multiplier.toFixed(2) + '</td></tr>' +
      '<tr><td><strong>Implied value</strong></td><td class="num"><strong>' + usd(r.implied_value_usd) + '</strong></td></tr>' +
      '</tbody></table>' +
      '<h3>Farm plan — how to work this protocol before it launches a token</h3>' +
      '<ol class="steps">' + steps + '</ol>';
  }

  // ---- live tokens ------------------------------------------------------
  (function renderLive() {
    var tb = document.querySelector('#live tbody');
    tb.innerHTML = D.live.map(function (r) {
      return '<tr>' +
        '<td class="name">' + esc(r.name) + '<small>' + esc(r.slug) + '</small></td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + chainTags(r) + '</td>' +
        '<td class="num">' + usd(r.tvl_usd) + '</td>' +
        '<td class="num"><strong>' + usd(r.mcap_usd) + '</strong></td>' +
        '<td class="num ' + pctClass(r.change_7d) + '">' + pct(r.change_7d) + '</td></tr>';
    }).join('');
  })();

  // ---- header stats -----------------------------------------------------
  (function renderStats() {
    var top = rows[0];
    document.getElementById('stats').innerHTML =
      '<div><dt>Ranked</dt><dd>' + D.board_size + '</dd></div>' +
      '<div><dt>Watchlist</dt><dd>' + D.watchlist_size + '</dd></div>' +
      '<div><dt>Early finds</dt><dd>' + D.early_size + '</dd></div>' +
      '<div><dt>Top implied value</dt><dd>' + (top ? usd(top.implied_value_usd) : '—') + '</dd></div>' +
      '<div><dt>Snapshot</dt><dd>' + esc(D.as_of) + '</dd></div>';
    document.getElementById('source').textContent =
      'Data: ' + D.source + '. Watchlist floor ' + usd(D.floor_usd) + ' of TVL. ' +
      'Model ' + D.model_version + ': base TVL × ' + D.model.base_multiple +
      ', growth weight ' + D.model.growth_weight + ', maturity to ' + D.model.maturity_days +
      ' days, breadth +' + Math.round(D.model.breadth_step * 100) + '% per extra chain, ' +
      'drawdown ×' + D.model.drawdown_multiplier + ' below ' + D.model.drawdown_threshold + '%.';
  })();

  // ---- events -----------------------------------------------------------
  var timer = null;
  qEl.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () { state.q = qEl.value; writeHash(state); renderBoard(); }, 150);
  });
  catEl.addEventListener('change', function () { state.cat = catEl.value; writeHash(state); renderBoard(); });
  chainEl.addEventListener('change', function () { state.chain = chainEl.value; writeHash(state); renderBoard(); });
  wlEl.addEventListener('change', function () { state.wl = wlEl.checked; writeHash(state); renderBoard(); });
  sortEl.addEventListener('change', function () { state.sort = sortEl.value; writeHash(state); renderBoard(); });
  document.querySelectorAll('#board thead th[data-sort]').forEach(function (th) {
    th.addEventListener('click', function () {
      var s = th.getAttribute('data-sort');
      state.sort = s === 'rank' ? 'rank' : s;
      sortEl.value = state.sort;
      writeHash(state);
      renderBoard();
    });
  });
  window.addEventListener('hashchange', function () {
    state = readHash();
    qEl.value = state.q; catEl.value = state.cat; chainEl.value = state.chain;
    wlEl.checked = state.wl; sortEl.value = state.sort;
    renderBoard();
    renderDetail();
  });

  renderBoard();
  renderDetail();
  // A linked detail view opens on the detail itself, not the top of the board.
  if (state.detail) {
    var detailSec = document.getElementById('detail');
    if (detailSec && !detailSec.hidden) detailSec.scrollIntoView();
  }
  document.getElementById('board').setAttribute('aria-busy', 'false');
})();
