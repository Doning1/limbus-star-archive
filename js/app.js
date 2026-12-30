/* =====================================================================
   별 인격사전 · 림버스 컴퍼니 수감자 인격 도감
   앱 로직: 검색 · 필터 · 정렬 · 컬렉션(localStorage) · 상세 모달 · 해시 라우팅
   ===================================================================== */
(function () {
  'use strict';

  var DATA = window.LIMBUS_DATA;
  if (!DATA || !Array.isArray(DATA.identities)) {
    console.error('인격 데이터(js/data.js)를 불러오지 못했습니다.');
    return;
  }
  var meta = DATA.meta;
  var identities = DATA.identities;

  /* ------------------------------ 상수 ------------------------------ */
  var SINNER_COLORS = {
    1: '#a9c1d9', 2: '#7b86f5', 3: '#ffd23f', 4: '#e2464d',
    5: '#4f8fe8', 6: '#2ec4a6', 7: '#a66be0', 8: '#f08a3c',
    9: '#c94a6e', 10: '#bfd14a', 11: '#b08f5c', 12: '#c26a45'
  };
  var SIN_LABELS = {
    crimson: '분노', scarlet: '색욕', amber: '나태', shamrock: '탐식',
    azure: '우울', indigo: '오만', violet: '질투'
  };
  var SIN_ORDER = ['crimson', 'scarlet', 'amber', 'shamrock', 'azure', 'indigo', 'violet'];
  var SIN_COLORS = (meta && meta.sinColors) || {};
  var SINNER_BY_NAME = {};
  (meta.sinners || []).forEach(function (s) { SINNER_BY_NAME[String(s.name).toLowerCase()] = s.id; });

  var RARITY = {
    3: { code: '000', stars: '★★★', color: '#ffcf5c', title: '000 인격',
         desc: '세 개의 별을 지닌 최고 등급 인격. 개성 넘치는 스킬셋과 강력한 성능을 갖췄습니다.' },
    2: { code: '00', stars: '★★', color: '#e8674d', title: '00 인격',
         desc: '두 개의 별을 지닌 인격. 조합과 덱 구성의 든든한 주춧돌이 되어 줍니다.' },
    0: { code: '기본', stars: '★', color: '#b98a5b', title: '기본 인격',
         desc: '수감자가 처음부터 지니는 원점의 인격. 12명의 수감자가 각자 하나씩 가지고 있습니다.' }
  };
  var SECTION_ORDER = [3, 2, 0];

  var BASE_TITLE = document.title;
  var LS_KEY = 'limbus-star-identity-owned-v1';
  var ICON_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  var ICON_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.6l4.3 4.3L19 7.2"/></svg>';

  /* ------------------------------ 유틸 ------------------------------ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function scrollBehavior() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  }
  // "2023-06-15" → "2023.06.15"
  function fmtDate(iso) { return String(iso || '').replace(/-/g, '.'); }
  // 출시 표기: "시즌 2 · REMINISCENCE" / "통상"
  function releaseName(it) { return String(it.releaseType || '') + (it.releaseCodename ? ' · ' + it.releaseCodename : ''); }

  /* ------------------------------ 데이터 준비 ------------------------------ */
  var byId = new Map();
  var bySlug = new Map();
  identities.forEach(function (it) {
    it.r = RARITY[it.rarity] || RARITY[0];
    it.sc = SINNER_COLORS[it.sinnerId] || '#e8b95a';
    it.kwLabels = (it.keywords || []).map(function (k) { return k.label; });
    var parts = [it.title, it.sinner, it.rarityLabel, it.releaseType, it.releaseCodename || '', it.releaseDate, fmtDate(it.releaseDate)];
    (it.tags || []).forEach(function (t) { parts.push(t); });
    (it.keywords || []).forEach(function (k) { parts.push(k.label, k.key || ''); });
    (it.skills || []).concat(it.defenses || []).forEach(function (s) {
      parts.push(s.name, SIN_LABELS[s.sinKey] || '', s.type || '');
      (s.effects || []).forEach(function (e) { parts.push(e); });
      (s.coinEffects || []).forEach(function (c) { parts.push(c.text || ''); });
    });
    (it.passives || []).forEach(function (p) {
      parts.push(p.name, p.kind, String(p.desc || '').replace(/\n/g, ' '));
      (p.sins || []).forEach(function (s) { parts.push(s.label || ''); });
    });
    it.searchText = parts.join(' ').toLowerCase().replace(/\s+/g, ' ');
    byId.set(it.id, it);
    bySlug.set(it.slug, it);
  });

  /* ------------------------------ 컬렉션 (localStorage) ------------------------------ */
  var owned = loadOwned();
  function loadOwned() {
    try {
      var arr = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
      if (!Array.isArray(arr)) return new Set();
      return new Set(arr.filter(function (id) { return byId.has(id); }));
    } catch (e) { return new Set(); }
  }
  function saveOwned() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(Array.from(owned))); } catch (e) { /* 저장 불가 환경 무시 */ }
  }

  /* ------------------------------ 상태 ------------------------------ */
  var state = { q: '', rarity: 'all', sinner: 0, sin: '', keyword: '', collection: 'all', sort: 'sinner' };
  var lastList = [];
  var firstRender = true;

  /* ------------------------------ DOM ------------------------------ */
  var sectionsEl = $('#sections');
  var emptyEl = $('#emptyState');
  var searchInput = $('#searchInput');
  var searchClear = $('#searchClear');
  var collectionSelect = $('#collectionSelect');
  var sortSelect = $('#sortSelect');
  var keywordSelect = $('#keywordSelect');
  var activeFiltersEl = $('#activeFilters');
  var resultCountEl = $('#resultCount');
  var resetBtn = $('#resetBtn');
  var sinnerRow = $('#sinnerRow');
  var sinFilter = $('#sinFilter');
  var rarityTabs = $$('.rtab');
  var statOwnedEl = $('#statOwned');
  var statOwnedMaxEl = $('#statOwnedMax');
  var statPctEl = $('#statPct');
  var statBar = $('#statBar');
  var statBarWrap = $('#statBarWrap');
  var modal = $('#modal');
  var modalContent = $('#modalContent');
  var toastEl = $('#toast');
  var toTopBtn = $('#toTop');

  /* ------------------------------ 컨트롤 동적 생성 ------------------------------ */
  function buildControls() {
    // 죄악 필터
    var sinHtml = '<button type="button" class="sin-chip active" data-sin="" aria-pressed="true">전체</button>';
    SIN_ORDER.forEach(function (key) {
      var c = SIN_COLORS[key] || '#e8b95a';
      sinHtml += '<button type="button" class="sin-chip" data-sin="' + key + '" style="--c:' + c + '" aria-pressed="false" title="' + SIN_LABELS[key] + ' 속성 인격">' +
        '<img src="assets/ui/sin/' + key + '.webp" alt="">' + SIN_LABELS[key] + '</button>';
    });
    sinFilter.innerHTML = sinHtml;

    // 수감자 필터
    var sHtml = '<button type="button" class="sinner-chip active" data-sinner="0" aria-pressed="true">전체</button>';
    (meta.sinners || []).slice().sort(function (a, b) { return a.id - b.id; }).forEach(function (s) {
      sHtml += '<button type="button" class="sinner-chip" data-sinner="' + s.id + '" style="--c:' + (SINNER_COLORS[s.id] || '#e8b95a') + '" aria-pressed="false" title="' + esc(s.name) + ' · 인격 ' + s.count + '종">' +
        '<img src="assets/ui/sinner/' + s.id + '.webp" alt="">' + esc(s.name) + '</button>';
    });
    sinnerRow.innerHTML = sHtml;

    // 키워드 셀렉트
    var kws = Object.keys(meta.keywordCounts || {}).sort(function (a, b) { return meta.keywordCounts[b] - meta.keywordCounts[a]; });
    kws.forEach(function (label) {
      var o = document.createElement('option');
      o.value = label;
      o.textContent = label + ' (' + meta.keywordCounts[label] + ')';
      keywordSelect.appendChild(o);
    });

    // 히어로 정적 수치
    $('#statTotal').textContent = meta.total;
    $$('[data-stat-r]').forEach(function (el) { el.textContent = meta.rarityCounts[el.getAttribute('data-stat-r')] || 0; });
    statOwnedMaxEl.textContent = meta.total;
  }

  /* ------------------------------ 필터 / 정렬 ------------------------------ */
  function qTokens() {
    return state.q.toLowerCase().split(/\s+/).filter(Boolean);
  }
  function matches(it, ignore) {
    if (ignore !== 'rarity' && state.rarity !== 'all' && String(it.rarity) !== String(state.rarity)) return false;
    if (ignore !== 'sinner' && state.sinner && it.sinnerId !== state.sinner) return false;
    if (ignore !== 'sin' && state.sin && (it.skillSins || []).indexOf(state.sin) === -1) return false;
    if (ignore !== 'keyword' && state.keyword && it.kwLabels.indexOf(state.keyword) === -1) return false;
    if (ignore !== 'collection') {
      if (state.collection === 'owned' && !owned.has(it.id)) return false;
      if (state.collection === 'unowned' && owned.has(it.id)) return false;
    }
    if (ignore !== 'q' && state.q) {
      var tokens = qTokens();
      for (var i = 0; i < tokens.length; i++) {
        var tk = tokens[i];
        // 수감자 이름은 효과 설명의 '이상(以上)' 같은 단어와 겹치지 않도록 수감자로 정확히 매칭합니다.
        if (SINNER_BY_NAME[tk] != null) {
          if (it.sinnerId !== SINNER_BY_NAME[tk]) return false;
        } else if (it.searchText.indexOf(tk) === -1) {
          return false;
        }
      }
    }
    return true;
  }
  function sortList(list) {
    var arr = list.slice();
    var bySinner = function (a, b) { return a.sinnerId - b.sinnerId || a.releaseDate.localeCompare(b.releaseDate) || a.id.localeCompare(b.id); };
    switch (state.sort) {
      case 'name':
        return arr.sort(function (a, b) { return a.title.localeCompare(b.title, 'ko') || bySinner(a, b); });
      case 'new':
        return arr.sort(function (a, b) { return b.releaseDate.localeCompare(a.releaseDate) || bySinner(a, b); });
      case 'old':
        return arr.sort(function (a, b) { return a.releaseDate.localeCompare(b.releaseDate) || bySinner(a, b); });
      default:
        return arr.sort(bySinner);
    }
  }

  /* ------------------------------ 렌더링: 카드 / 섹션 ------------------------------ */
  function cardHtml(it, i) {
    var isOwned = owned.has(it.id);
    var R = it.r;
    var kws = (it.keywords || []).slice(0, 2).map(function (k) {
      return '<span class="kw-chip">' + (k.icon ? '<img src="assets/ui/status/' + k.icon + '.webp" alt="" loading="lazy">' : '') + esc(k.label) + '</span>';
    }).join('');
    var fallback = (!it.keywords || !it.keywords.length) && it.tags && it.tags.length
      ? '<span class="kw-chip kw-tag">' + esc(it.tags[it.tags.length - 1]) + '</span>' : '';
    var sins = (it.skillSins || []).map(function (k) {
      var label = SIN_LABELS[k] || k;
      return '<img class="sin-dot" src="assets/ui/sin/' + k + '.webp" alt="' + esc(label) + '" title="' + esc(label) + '" loading="lazy">';
    }).join('');
    var date = it.releaseDate ? it.releaseDate.slice(0, 7).replace('-', '.') : '';
    var dateFull = fmtDate(it.releaseDate);
    var label = it.title + ' ' + it.sinner + ' · ' + R.stars + ' ' + R.code + ' 인격' + (isOwned ? ' · 수집함' : '');
    return '<article class="id-card' + (isOwned ? ' owned' : '') + '" data-id="' + it.id + '" style="--rc:' + R.color + ';--sc:' + it.sc + ';--d:' + (Math.min(i, 11) * 26) + 'ms">' +
      '<div class="card-frame">' +
        '<div class="card-art">' +
          '<img src="' + it.image.thumb + '" alt="' + esc(it.title) + ' ' + esc(it.sinner) + ' 일러스트" loading="lazy" decoding="async" draggable="false">' +
          '<div class="card-overlay">' +
            '<div class="card-sins">' + sins + '</div>' +
            '<h3 class="card-title">' + esc(it.title) + '</h3>' +
            '<div class="card-sinner">' + esc(it.sinner) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card-top">' +
          '<span class="rbadge" title="' + R.code + ' 등급" aria-label="' + R.code + ' 등급">' + R.stars + '</span>' +
          '<button type="button" class="collect-btn" data-collect="' + it.id + '" aria-pressed="' + isOwned + '" aria-label="' + esc(it.title + ' ' + it.sinner + (isOwned ? ' 컬렉션에서 빼기' : ' 컬렉션에 담기')) + '" title="' + (isOwned ? '컬렉션에서 빼기' : '컬렉션에 담기') + '">' + (isOwned ? ICON_CHECK : ICON_PLUS) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="card-foot">' +
        '<span class="card-foot-left">' + kws + fallback + '</span>' +
        '<span class="card-date" title="출시 ' + dateFull + '">' + date + '</span>' +
      '</div>' +
      '<button type="button" class="card-open" data-open="' + it.slug + '" aria-label="' + esc(label) + ' — 상세 보기"></button>' +
    '</article>';
  }

  function sectionHtml(r, items, startIdx) {
    var R = RARITY[r];
    var cards = items.map(function (it, i) { return cardHtml(it, startIdx + i); }).join('');
    return '<section class="rarity-section" data-rarity="' + r + '" aria-label="' + R.title + '" style="--rc:' + R.color + '">' +
      '<header class="sec-head">' +
        '<div class="sec-title-group">' +
          '<div class="sec-title-row"><span class="sec-stars" aria-hidden="true">' + R.stars + '</span><h2 class="sec-title">' + R.title + '</h2></div>' +
          '<p class="sec-desc">' + R.desc + '</p>' +
        '</div>' +
        '<div class="sec-meta"><span class="sec-count"><b>' + items.length + '</b>종</span></div>' +
      '</header>' +
      '<div class="grid">' + cards + '</div>' +
    '</section>';
  }

  function activePills() {
    var pills = [];
    if (state.q) pills.push({ k: 'q', label: '검색: “' + state.q + '”' });
    if (state.rarity !== 'all') {
      var R = RARITY[Number(state.rarity)] || RARITY[0];
      pills.push({ k: 'rarity', label: '등급: ' + R.stars + ' ' + R.code, color: R.color });
    }
    if (state.sinner) {
      var s = (meta.sinners || []).filter(function (x) { return x.id === state.sinner; })[0];
      if (s) pills.push({ k: 'sinner', label: '수감자: ' + s.name, color: SINNER_COLORS[s.id] });
    }
    if (state.sin) pills.push({ k: 'sin', label: '죄악: ' + SIN_LABELS[state.sin], color: SIN_COLORS[state.sin] });
    if (state.keyword) pills.push({ k: 'keyword', label: '키워드: ' + state.keyword });
    if (state.collection !== 'all') pills.push({ k: 'collection', label: state.collection === 'owned' ? '수집한 인격' : '미수집 인격' });
    return pills;
  }

  function render() {
    var filtered = identities.filter(function (it) { return matches(it); });
    var forCounts = identities.filter(function (it) { return matches(it, 'rarity'); });
    var counts = { all: forCounts.length, 3: 0, 2: 0, 0: 0 };
    forCounts.forEach(function (it) { counts[it.rarity] = (counts[it.rarity] || 0) + 1; });

    // 등급 탭
    rarityTabs.forEach(function (tab) {
      var v = tab.getAttribute('data-rarity');
      var on = String(state.rarity) === String(v);
      tab.classList.toggle('active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.cnt[data-cnt]').forEach(function (el) {
      el.textContent = counts[el.getAttribute('data-cnt')] || 0;
    });

    // 수감자 / 죄악 칩
    $$('.sinner-chip', sinnerRow).forEach(function (ch) {
      var on = Number(ch.getAttribute('data-sinner')) === state.sinner;
      ch.classList.toggle('active', on);
      ch.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('.sin-chip', sinFilter).forEach(function (ch) {
      var on = (ch.getAttribute('data-sin') || '') === state.sin;
      ch.classList.toggle('active', on);
      ch.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    // 활성 필터 / 결과 수
    var pills = activePills();
    activeFiltersEl.innerHTML = pills.map(function (p) {
      return '<button type="button" class="f-pill" data-clear="' + p.k + '"' + (p.color ? ' style="--c:' + p.color + '"' : '') + ' title="이 조건 지우기">' + esc(p.label) + '<span class="x" aria-hidden="true">×</span></button>';
    }).join('');
    resultCountEl.textContent = filtered.length;
    resetBtn.hidden = pills.length === 0;

    // 목록
    var list = sortList(filtered);
    lastList = list;
    var html = '';
    if (state.rarity === 'all') {
      var offset = 0;
      SECTION_ORDER.forEach(function (r) {
        var sub = list.filter(function (it) { return it.rarity === r; });
        if (sub.length) { html += sectionHtml(r, sub, offset); offset += sub.length; }
      });
    } else if (list.length) {
      html = sectionHtml(Number(state.rarity), list, 0);
    }
    sectionsEl.innerHTML = html;
    emptyEl.hidden = list.length > 0;
    if (firstRender) { firstRender = false; } else { sectionsEl.classList.add('no-anim'); }
  }

  /* ------------------------------ 컬렉션 토글 / 통계 ------------------------------ */
  function updateOwnedUI() {
    var n = owned.size;
    var total = meta.total || identities.length;
    var pct = total ? Math.round((n / total) * 1000) / 10 : 0;
    statOwnedEl.textContent = n;
    statOwnedMaxEl.textContent = total;
    statPctEl.textContent = pct + '%';
    statBar.style.width = (total ? (n / total) * 100 : 0) + '%';
    statBarWrap.setAttribute('aria-valuenow', String(n));
    statBarWrap.setAttribute('aria-valuemax', String(total));
  }

  function toggleOwned(id, opts) {
    opts = opts || {};
    var it = byId.get(id);
    if (!it) return;
    var adding = !owned.has(id);
    if (adding) owned.add(id); else owned.delete(id);
    saveOwned();

    $$('.id-card[data-id="' + id + '"]').forEach(function (card) {
      card.classList.toggle('owned', adding);
      var b = card.querySelector('.collect-btn');
      if (b) {
        b.innerHTML = adding ? ICON_CHECK : ICON_PLUS;
        b.setAttribute('aria-pressed', adding ? 'true' : 'false');
        b.title = adding ? '컬렉션에서 빼기' : '컬렉션에 담기';
        b.setAttribute('aria-label', it.title + ' ' + it.sinner + (adding ? ' 컬렉션에서 빼기' : ' 컬렉션에 담기'));
      }
      var op = card.querySelector('.card-open');
      if (op) {
        op.setAttribute('aria-label', it.title + ' ' + it.sinner + ' · ' + it.r.stars + ' ' + it.r.code + ' 인격' + (adding ? ' · 수집함' : '') + ' — 상세 보기');
      }
    });
    updateOwnedUI();
    if (!modal.hidden && modalItState.it && modalItState.it.id === id) refreshModalCollect(it);
    if (state.collection !== 'all') render();
    showToast(adding
      ? '컬렉션에 담았습니다 — ' + it.title + ' ' + it.sinner + ' (' + owned.size + '/' + meta.total + ')'
      : '컬렉션에서 뺐습니다 — ' + it.title + ' ' + it.sinner + ' (' + owned.size + '/' + meta.total + ')');
  }

  /* ------------------------------ 토스트 ------------------------------ */
  var toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }

  /* ------------------------------ 모달 ------------------------------ */
  var modalItState = { it: null };
  var currentTab = 'skills';
  var lastFocus = null;
  var pushedModal = false;

  function fxLines(text) {
    return String(text || '').split('\n').map(function (line) {
      if (!line.trim()) return '';
      var m = line.match(/^(\[[^\]]+\])\s*(.*)$/);
      if (m) {
        var cls = /적중|피격|성공/.test(m[1]) ? 'tg-hit' : 'tg';
        return '<div class="fx-line"><span class="' + cls + '">' + esc(m[1]) + '</span> ' + esc(m[2]) + '</div>';
      }
      if (/^-\s/.test(line)) return '<div class="fx-line fx-sub">' + esc(line) + '</div>';
      return '<div class="fx-line">' + esc(line) + '</div>';
    }).join('');
  }

  function skillHtml(sk) {
    var sc = SIN_COLORS[sk.sinKey] || sk.color || '#e8b95a';
    var isDef = ['guard', 'evade', 'counter'].indexOf(sk.typeKey) !== -1;
    var typeIcon = sk.typeKey ? 'assets/ui/' + (isDef ? 'def' : 'atk') + '/' + sk.typeKey + '.webp' : '';
    var coinImgs = (sk.coinTypes || []).map(function (c) {
      return '<img src="assets/ui/coin/' + c + '.webp" alt="">';
    }).join('');
    var formula = '';
    if (sk.base != null) {
      formula = '<span class="pw-main" title="기본 위력 + 코인 위력">' + esc(sk.base) +
        (sk.coin ? ' <small>' + esc(sk.coin) + '</small>' : '') +
        (sk.coins != null ? '<span class="pw-x">×' + sk.coins + '</span>' : '') +
        coinImgs + '</span>';
    }
    var sinChip = sk.sinKey ? '<span class="pw sin" style="--c:' + sc + '"><img src="assets/ui/sin/' + sk.sinKey + '.webp" alt="">' + esc(sk.sin || SIN_LABELS[sk.sinKey] || '') + '</span>' : '';
    var typeChip = sk.type ? '<span class="pw">' + (typeIcon ? '<img src="' + typeIcon + '" alt="">' : '') + esc(sk.type) + '</span>' : '';
    var statsHtml = (sk.stats || []).map(function (st) {
      return '<span class="sk-stat"><i>' + esc(st.label) + '</i> <b>' + esc(st.value) + '</b>' + (st.extra ? ' <em>' + esc(st.extra) + '</em>' : '') + '</span>';
    }).join('');
    var fx = [];
    (sk.effects || []).forEach(function (e) { fx.push('<div class="fx-block">' + fxLines(e) + '</div>'); });
    (sk.coinEffects || []).forEach(function (ce) {
      fx.push('<div class="fx-coin"><span class="coin-idx">' +
        (ce.coin ? '<img src="assets/ui/coin/' + ce.coin + '.webp" alt="">' : '') +
        (ce.n != null ? esc(ce.n) : '') + '</span><div class="fx-text">' + fxLines(ce.text) + '</div></div>');
    });
    return '<article class="sk" style="--sc:' + sc + '">' +
      (sk.icon ? '<img class="sk-icon" src="assets/skills/' + sk.icon + '" alt="" loading="lazy">' : '') +
      '<div class="sk-main">' +
        '<div class="sk-head"><span class="sk-slot">' + esc(sk.slot || '스킬') + '</span><h4 class="sk-name">' + esc(sk.name) + '</h4></div>' +
        '<div class="sk-power">' + formula + sinChip + typeChip + '</div>' +
        (statsHtml ? '<div class="sk-stats">' + statsHtml + '</div>' : '') +
        (fx.length ? '<div class="sk-fx">' + fx.join('') + '</div>' : '') +
      '</div>' +
    '</article>';
  }

  function passiveHtml(p) {
    var support = String(p.kind || '').indexOf('서포트') !== -1;
    var sinChips = (p.sins || []).map(function (s) {
      return '<span class="pv-sin" style="--c:' + (SIN_COLORS[s.key] || '#e8b95a') + '"><img src="assets/ui/sin/' + s.key + '.webp" alt="">' + esc(s.label) + ' <b>×' + s.count + '</b></span>';
    }).join('');
    return '<article class="pv">' +
      '<div class="pv-head"><span class="pv-kind' + (support ? ' support' : '') + '">' + esc(p.kind) + '</span><h4 class="pv-name">' + esc(p.name) + '</h4>' + sinChips +
      (p.trigger ? '<span class="pv-trigger">' + esc(p.trigger) + '</span>' : '') + '</div>' +
      '<p class="pv-desc">' + esc(p.desc) + '</p>' +
    '</article>';
  }

  function skillsPaneHtml(it) {
    var atk = (it.skills || []).map(skillHtml).join('');
    var defs = (it.defenses || []).map(skillHtml).join('');
    return '<h3 class="pane-title">공격 스킬</h3>' + atk +
      '<h3 class="pane-title">수비 스킬' + (it.defenses.length > 1 ? '<small>상황에 따라 골라 쓰는 수비 스킬 ' + it.defenses.length + '종</small>' : '') + '</h3>' + defs +
      '<p class="pane-note">동기화 4(최대) 기준 · 레벨 65 능력치 · <span class="tg">[대괄호]</span>는 효과 발동 조건, <span class="tg-hit">[적중시]</span> 등은 코인별 효과입니다.</p>';
  }

  function passivesPaneHtml(it) {
    if (!it.passives || !it.passives.length) return '<div class="pane-empty">등록된 패시브가 없습니다.</div>';
    return it.passives.map(passiveHtml).join('');
  }

  function voicePaneHtml(it) {
    if (!it.voice || !it.voice.length) return '<div class="pane-empty">등록된 대사가 없습니다.</div>';
    return '<div class="voice-grid">' + it.voice.map(function (v) {
      return '<div class="vo"><span class="vo-label">' + esc(v.label) + '</span><p class="vo-text">' + esc(v.text) + '</p></div>';
    }).join('') + '</div>';
  }

  function infoPaneHtml(it) {
    var R = it.r;
    var sinKeys = [];
    (it.skills || []).concat(it.defenses || []).forEach(function (s) {
      if (s.sinKey && sinKeys.indexOf(s.sinKey) === -1) sinKeys.push(s.sinKey);
    });
    var sinPills = sinKeys.map(function (k) {
      return '<span class="kw-badge" style="--c:' + (SIN_COLORS[k] || '#e8b95a') + '"><img src="assets/ui/sin/' + k + '.webp" alt="">' + (SIN_LABELS[k] || k) + '</span>';
    }).join('');
    var tagChips = (it.tags || []).map(function (t) { return '<span class="m-tag">' + esc(t) + '</span>'; }).join('');
    var kwChips = (it.keywords || []).map(function (k) {
      return '<span class="kw-badge" style="--c:' + (k.color || '#e8b95a') + '">' + (k.icon ? '<img src="assets/ui/status/' + k.icon + '.webp" alt="">' : '') + esc(k.label) + '</span>';
    }).join('');
    var tiers = (it.speed && it.speed.tiers) || {};
    var speedRows = ['u1', 'u2', 'u3', 'u4'].filter(function (k) { return tiers[k]; }).map(function (k, i) {
      return '<div><dt>동기화 ' + (i + 1) + '</dt><dd><span class="num">' + esc(tiers[k]) + '</span></dd></div>';
    }).join('');
    var resRows = (it.resistances || []).map(function (r) {
      return '<div><dt>' + esc(r.label) + '</dt><dd><b style="color:' + (r.color || 'var(--text)') + '">' + esc(r.level) + '</b> <span class="num" style="color:var(--dim)">' + esc(r.mult) + '</span></dd></div>';
    }).join('');
    var sanityRows = (it.sanity || []).map(function (s) {
      return '<div><dt>' + esc(s.label) + (s.note ? '<small>' + esc(s.note) + '</small>' : '') + '</dt><dd><span class="num" style="color:' + (s.color || 'var(--text)') + '">' + esc(s.value) + '</span></dd></div>';
    }).join('');

    return '<div class="info-grid">' +
      '<section class="info-card"><h4>기본 정보</h4><dl class="info-list">' +
        '<div><dt>등급</dt><dd><span style="color:' + R.color + ';font-weight:800">' + R.stars + ' ' + R.code + '</span></dd></div>' +
        '<div><dt>수감자</dt><dd><span style="color:' + it.sc + ';font-weight:800">' + esc(it.sinner) + '</span></dd></div>' +
        '<div><dt>출시</dt><dd>' + esc(releaseName(it)) + ' · <span class="num">' + esc(fmtDate(it.releaseDate)) + '</span></dd></div>' +
        '<div><dt>소속 · 지역</dt><dd>' + (tagChips ? '<span class="info-chips">' + tagChips + '</span>' : '-') + '</dd></div>' +
        '<div><dt>키워드</dt><dd>' + (kwChips ? '<span class="info-chips">' + kwChips + '</span>' : '-') + '</dd></div>' +
        '<div><dt>사용 죄악</dt><dd>' + (sinPills ? '<span class="info-chips">' + sinPills + '</span>' : '-') + '</dd></div>' +
      '</dl></section>' +
      '<section class="info-card"><h4>동기화별 속도</h4><dl class="info-list">' + (speedRows || '<div><dt>속도</dt><dd>-</dd></div>') + '</dl>' +
        '<h4 style="margin-top:18px">기본 능력치</h4><dl class="info-list">' +
          '<div><dt>체력</dt><dd><span class="num">' + esc((it.hp && it.hp.value) || '-') + '</span> <small>' + esc((it.hp && it.hp.label) || '') + ' · ' + esc((it.hp && it.hp.formula) || '') + '</small></dd></div>' +
          '<div><dt>방어 레벨</dt><dd><span class="num">' + esc((it.defense && it.defense.value) || '-') + '</span> <small>' + esc((it.defense && it.defense.note) || '') + '</small></dd></div>' +
          '<div><dt>흐트러짐 구간</dt><dd><span class="num">' + esc((it.stagger && it.stagger.value) || '-') + '</span> <small>' + esc((it.stagger && it.stagger.note) || '') + '</small></dd></div>' +
        '</dl></section>' +
      '<section class="info-card"><h4>내성</h4><dl class="info-list">' + (resRows || '<div><dt>내성</dt><dd>-</dd></div>') + '</dl></section>' +
      '<section class="info-card"><h4>정신력 변동</h4><dl class="info-list">' + (sanityRows || '<div><dt>정신력</dt><dd>-</dd></div>') + '</dl></section>' +
    '</div>' +
    '<p class="pane-note">수치는 동기화 4(최대) 기준이며, 체력·방어 레벨 등은 레벨 65 기준입니다. 데이터 출처: limbuscompany.tools 한국어 인격 도감.</p>';
  }

  function paneHtml(it) {
    switch (currentTab) {
      case 'passives': return passivesPaneHtml(it);
      case 'voice': return voicePaneHtml(it);
      case 'info': return infoPaneHtml(it);
      default: return skillsPaneHtml(it);
    }
  }

  function navInfo(it) {
    var list = (lastList && lastList.length) ? lastList : identities;
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === it.id) { idx = i; break; }
    if (idx === -1) { list = identities; for (var j = 0; j < list.length; j++) if (list[j].id === it.id) { idx = j; break; } }
    return {
      list: list, idx: idx,
      prev: list[(idx - 1 + list.length) % list.length],
      next: list[(idx + 1) % list.length]
    };
  }

  function renderModal() {
    var it = modalItState.it;
    if (!it) return;
    var R = it.r;
    var isOwned = owned.has(it.id);
    var res = (it.resistances || []).map(function (r) {
      return '<span class="res-item"><img src="assets/ui/atk/' + r.key + '.webp" alt="">' + esc(r.label) +
        ' <b style="color:' + (r.color || 'var(--text)') + '">' + esc(r.level) + '</b><span>' + esc(r.mult) + '</span></span>';
    }).join('');
    var kws = (it.keywords || []).map(function (k) {
      return '<span class="kw-badge" style="--c:' + (k.color || '#e8b95a') + '">' + (k.icon ? '<img src="assets/ui/status/' + k.icon + '.webp" alt="">' : '') + esc(k.label) + '</span>';
    }).join('') || '<span class="none">해당 없음</span>';
    var tags = (it.tags || []).map(function (t) { return '<span class="m-tag">' + esc(t) + '</span>'; }).join('');

    var hp = it.hp || {};
    var sp = it.speed || {};
    var df = it.defense || {};
    var sg = it.stagger || {};
    var tiers = sp.tiers || {};
    var speedSub = (tiers.u1 && tiers.u4 && tiers.u1 !== tiers.u4) ? ('1단계 ' + tiers.u1 + ' → 4단계 ' + tiers.u4) : '';
    var cells = [
      { label: '체력', em: hp.label || '', value: hp.value || '-', sub: hp.formula || '' },
      { label: '속도', em: '동기화 4 기준', value: sp.value || '-', sub: speedSub },
      { label: '방어 레벨', em: df.note || '', value: df.value || '-', sub: df.mod || '' },
      { label: '흐트러짐 구간', em: '', value: sg.value || '-', sub: sg.note || '' }
    ].map(function (c) {
      return '<div class="m-cell">' +
        '<span class="mc-label">' + c.label + (c.em ? '<em>' + esc(c.em) + '</em>' : '') + '</span>' +
        '<span class="mc-value">' + esc(c.value) + '</span>' +
        '<span class="mc-sub">' + esc(c.sub || '\u00a0') + '</span>' +
      '</div>';
    }).join('');

    var tabs = [
      ['skills', '스킬', (it.skills || []).length + (it.defenses || []).length],
      ['passives', '패시브', (it.passives || []).length],
      ['voice', '대사', (it.voice || []).length],
      ['info', '정보', null]
    ].map(function (t) {
      var on = currentTab === t[0];
      return '<button type="button" class="m-tab' + (on ? ' active' : '') + '" role="tab" id="mtab-' + t[0] + '" data-tab="' + t[0] + '" aria-selected="' + on + '" aria-controls="mPane">' +
        t[1] + (t[2] != null ? '<span class="tcnt">' + t[2] + '</span>' : '') + '</button>';
    }).join('');

    var nav = navInfo(it);
    var multi = nav.list.length > 1;
    nav.valid = nav.idx !== -1;
    var idxTxt = nav.valid ? ((nav.idx + 1) + ' / ' + nav.list.length) : '';
    var navHtml = '<div class="m-nav">' +
      '<button type="button" class="nav-btn prev" data-nav="-1"' + (multi ? '' : ' disabled') + '>' +
        '<span class="arw" aria-hidden="true">←</span><span>이전 인격</span><span class="nt">' + esc(nav.prev.title + ' ' + nav.prev.sinner) + '</span></button>' +
      '<span class="nav-pos" title="현재 목록 기준">' + esc(idxTxt) + '</span>' +
      '<button type="button" class="nav-btn next" data-nav="1"' + (multi ? '' : ' disabled') + '>' +
        '<span class="arw" aria-hidden="true">→</span><span>다음 인격</span><span class="nt">' + esc(nav.next.title + ' ' + nav.next.sinner) + '</span></button>' +
    '</div>';

    modalContent.innerHTML =
      '<div class="m-hero">' +
        '<img class="m-hero-img" src="' + it.image.cg + '" alt="' + esc(it.title) + ' ' + esc(it.sinner) + ' 일러스트">' +
        '<div class="m-hero-info">' +
          '<div class="m-meta">' +
            '<span class="m-rarity" style="--rc:' + R.color + '">' + R.stars + ' <b>' + R.code + '</b></span>' +
            '<span class="m-chip">' + esc(releaseName(it)) + '</span>' +
            '<span class="m-chip date">' + esc(fmtDate(it.releaseDate)) + '</span>' +
          '</div>' +
          '<div class="m-title-row">' +
            '<h2 class="m-title" id="mTitle">' + esc(it.title) + '<span style="--sc:' + it.sc + '">' + esc(it.sinner) + '</span></h2>' +
            '<button type="button" class="m-collect' + (isOwned ? ' owned' : '') + '" data-mcollect="' + it.id + '" aria-pressed="' + isOwned + '">' +
              (isOwned ? ICON_CHECK : ICON_PLUS) + '<span>' + (isOwned ? '컬렉션에 담김' : '컬렉션에 담기') + '</span></button>' +
          '</div>' +
          (tags ? '<div class="m-tags">' + tags + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="m-band">' + cells + '</div>' +
      '<div class="m-strip">' +
        '<div class="m-res"><span class="m-strip-label">내성</span>' + res + '</div>' +
        '<div class="m-kws"><span class="m-strip-label">키워드</span>' + kws + '</div>' +
      '</div>' +
      '<div class="m-tabs" role="tablist" aria-label="인격 상세 정보">' + tabs + '</div>' +
      '<div class="m-pane" id="mPane" role="tabpanel" aria-labelledby="mtab-' + currentTab + '">' + paneHtml(it) + '</div>' +
      navHtml;
  }

  function renderPane() {
    var it = modalItState.it;
    if (!it) return;
    var pane = $('#mPane');
    if (pane) {
      pane.innerHTML = paneHtml(it);
      pane.setAttribute('aria-labelledby', 'mtab-' + currentTab);
    }
    $$('.m-tab', modalContent).forEach(function (tab) {
      var on = tab.getAttribute('data-tab') === currentTab;
      tab.classList.toggle('active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function refreshModalCollect(it) {
    var adding = owned.has(it.id);
    var btn = $('[data-mcollect]', modalContent);
    if (!btn) return;
    btn.classList.toggle('owned', adding);
    btn.setAttribute('aria-pressed', adding ? 'true' : 'false');
    btn.innerHTML = (adding ? ICON_CHECK : ICON_PLUS) + '<span>' + (adding ? '컬렉션에 담김' : '컬렉션에 담기') + '</span>';
  }

  function showModal(it) {
    if (!modal.hidden && modalItState.it && modalItState.it.slug === it.slug) return;
    if (modal.hidden) lastFocus = document.activeElement;
    modalItState.it = it;
    currentTab = 'skills';
    renderModal();
    modal.hidden = false;
    document.documentElement.classList.add('modal-open');
    modal.scrollTop = 0;
    document.title = it.title + ' ' + it.sinner + ' — 별 인격사전';
    requestAnimationFrame(function () {
      var panel = $('.modal-panel', modal);
      if (panel) panel.focus({ preventScroll: true });
    });
  }

  function hideModal() {
    pushedModal = false;
    if (modal.hidden) return;
    modal.hidden = true;
    modalContent.innerHTML = '';
    modalItState.it = null;
    document.documentElement.classList.remove('modal-open');
    document.title = BASE_TITLE;
    if (lastFocus && document.contains(lastFocus) && typeof lastFocus.focus === 'function') {
      lastFocus.focus({ preventScroll: true });
    }
    lastFocus = null;
  }

  function openIdentity(slug, mode) {
    var it = bySlug.get(slug);
    if (!it) return;
    showModal(it);
    if (mode === 'push') {
      pushedModal = true;
      history.pushState({ modal: slug }, '', '#/id/' + slug);
    } else if (mode === 'replace') {
      history.replaceState({ modal: slug }, '', '#/id/' + slug);
    }
  }

  function requestClose() {
    if (modal.hidden) return;
    var wasPushed = pushedModal;
    hideModal();
    if (wasPushed) {
      // 카드에서 연 경우: 히스토리 항목을 되돌려 브라우저 뒤로가기와 상태를 맞춥니다.
      history.back();
    } else if (location.hash) {
      // 해시 링크로 바로 연 경우: 해시만 지웁니다.
      history.replaceState(null, '', location.pathname + location.search);
    }
  }

  function syncFromLocation() {
    var m = (location.hash || '').match(/^#\/id\/([^/?]+)/);
    var slug = null;
    if (m) {
      try { slug = decodeURIComponent(m[1]); } catch (e) { slug = m[1]; }
    }
    if (slug && bySlug.has(slug)) {
      // 뒤로/앞으로 가기로 돌아온 모달 항목이면 닫을 때 다시 히스토리를 되돌립니다.
      pushedModal = !!(history.state && history.state.modal);
      showModal(bySlug.get(slug));
    } else {
      hideModal();
    }
  }

  function stepIdentity(dir) {
    var it = modalItState.it;
    if (!it) return;
    var nav = navInfo(it);
    if (nav.list.length < 2 || nav.idx === -1) return;
    var next = nav.list[(nav.idx + dir + nav.list.length) % nav.list.length];
    modalItState.it = next;
    renderModal();
    history.replaceState({ modal: next.slug }, '', '#/id/' + next.slug);
    modal.scrollTop = 0;
    document.title = next.title + ' ' + next.sinner + ' — 별 인격사전';
    requestAnimationFrame(function () {
      var panel = $('.modal-panel', modal);
      if (panel) panel.focus({ preventScroll: true });
    });
  }

  /* ------------------------------ 필터 조작 ------------------------------ */
  function clearFilter(key) {
    switch (key) {
      case 'q': state.q = ''; searchInput.value = ''; searchClear.hidden = true; break;
      case 'rarity': state.rarity = 'all'; break;
      case 'sinner': state.sinner = 0; break;
      case 'sin': state.sin = ''; break;
      case 'keyword': state.keyword = ''; keywordSelect.value = ''; break;
      case 'collection': state.collection = 'all'; collectionSelect.value = 'all'; break;
    }
    render();
  }
  function syncControls() {
    searchInput.value = state.q;
    searchClear.hidden = !state.q;
    collectionSelect.value = state.collection;
    keywordSelect.value = state.keyword;
    sortSelect.value = state.sort;
  }
  function resetFilters() {
    state.q = ''; state.rarity = 'all'; state.sinner = 0; state.sin = ''; state.keyword = ''; state.collection = 'all'; state.sort = 'sinner';
    syncControls();
    render();
  }
  function jumpToCatalog() {
    var el = $('#catalog');
    if (el) el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  }

  /* ------------------------------ 이벤트 바인딩 ------------------------------ */
  var searchTimer = null;
  function bindEvents() {
    // 검색
    searchInput.addEventListener('input', function () {
      searchClear.hidden = !searchInput.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        state.q = searchInput.value.trim();
        render();
      }, 110);
    });
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && searchInput.value) {
        e.preventDefault();
        searchInput.value = '';
        state.q = '';
        searchClear.hidden = true;
        render();
      }
    });
    searchClear.addEventListener('click', function () {
      searchInput.value = '';
      state.q = '';
      searchClear.hidden = true;
      render();
      searchInput.focus();
    });

    // 셀렉트
    collectionSelect.addEventListener('change', function () { state.collection = collectionSelect.value; render(); });
    sortSelect.addEventListener('change', function () { state.sort = sortSelect.value; render(); });
    keywordSelect.addEventListener('change', function () { state.keyword = keywordSelect.value; render(); });

    // 등급 탭
    rarityTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        state.rarity = tab.getAttribute('data-rarity');
        render();
      });
    });

    // 히어로 등급 타일
    $$('[data-jump-rarity]').forEach(function (tile) {
      tile.addEventListener('click', function () {
        state.rarity = tile.getAttribute('data-jump-rarity');
        render();
        jumpToCatalog();
      });
    });

    // 수감자 / 죄악 칩
    sinnerRow.addEventListener('click', function (e) {
      var chip = e.target.closest('.sinner-chip');
      if (!chip) return;
      var v = Number(chip.getAttribute('data-sinner')) || 0;
      state.sinner = (state.sinner === v) ? 0 : v;
      render();
    });
    sinFilter.addEventListener('click', function (e) {
      var chip = e.target.closest('.sin-chip');
      if (!chip) return;
      var v = chip.getAttribute('data-sin') || '';
      state.sin = (state.sin === v) ? '' : v;
      render();
    });

    // 활성 필터 제거
    activeFiltersEl.addEventListener('click', function (e) {
      var pill = e.target.closest('[data-clear]');
      if (!pill) return;
      clearFilter(pill.getAttribute('data-clear'));
    });
    resetBtn.addEventListener('click', resetFilters);
    $('#emptyResetBtn').addEventListener('click', resetFilters);

    // 카드 클릭 (열기 / 수집)
    sectionsEl.addEventListener('click', function (e) {
      var collectBtn = e.target.closest('[data-collect]');
      if (collectBtn) {
        e.stopPropagation();
        toggleOwned(collectBtn.getAttribute('data-collect'));
        return;
      }
      var openBtn = e.target.closest('[data-open]');
      if (openBtn) {
        openIdentity(openBtn.getAttribute('data-open'), 'push');
      }
    });

    // 모달 내부 클릭
    modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-modal-close]')) { requestClose(); return; }
      var tab = e.target.closest('[data-tab]');
      if (tab) {
        currentTab = tab.getAttribute('data-tab');
        renderPane();
        return;
      }
      var col = e.target.closest('[data-mcollect]');
      if (col) {
        toggleOwned(col.getAttribute('data-mcollect'), { modal: true });
        return;
      }
      var nav = e.target.closest('[data-nav]');
      if (nav) {
        stepIdentity(Number(nav.getAttribute('data-nav')) || 1);
      }
    });

    // 키보드
    document.addEventListener('keydown', function (e) {
      var t = e.target;
      var typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (!modal.hidden) {
        if (e.key === 'Escape') { e.preventDefault(); requestClose(); }
        else if (e.key === 'ArrowLeft' && !typing) { e.preventDefault(); stepIdentity(-1); }
        else if (e.key === 'ArrowRight' && !typing) { e.preventDefault(); stepIdentity(1); }
        else if (e.key === 'Tab') {
          // 모달 안에서만 포커스가 돌도록 가둡니다.
          var f = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal).filter(function (el) {
            return !el.disabled && el.getClientRects().length > 0;
          });
          if (f.length) {
            var first = f[0], last = f[f.length - 1], act = document.activeElement;
            var panel = $('.modal-panel', modal);
            if (!modal.contains(act) || act === panel) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
            else if (e.shiftKey && act === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && act === last) { e.preventDefault(); first.focus(); }
          }
        }
        return;
      }
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
    });

    // 히스토리 / 해시
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);

    // 랜덤 인격
    $('#randomBtn').addEventListener('click', function () {
      var pool = lastList || identities;
      if (!pool.length) { showToast('조건에 맞는 인격이 없습니다. 필터를 바꿔 보세요.'); return; }
      var pick = pool[Math.floor(Math.random() * pool.length)];
      openIdentity(pick.slug, 'push');
    });

    // 내 컬렉션 바로가기
    $('#collectionJumpBtn').addEventListener('click', function () {
      if (owned.size === 0) {
        showToast('아직 수집한 인격이 없습니다. 카드 오른쪽 위 + 버튼으로 컬렉션에 담아 보세요.');
        return;
      }
      state = { q: '', rarity: 'all', sinner: 0, sin: '', keyword: '', collection: 'owned', sort: state.sort };
      syncControls();
      render();
      jumpToCatalog();
      if (!lastList.length) showToast('수집한 인격이 현재 조건에 없습니다.');
    });

    // 맨 위로
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var show = window.scrollY > 720;
        if (toTopBtn.hidden === show) toTopBtn.hidden = !show;
        ticking = false;
      });
    }, { passive: true });
    toTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
    });
  }

  /* ------------------------------ 시작 ------------------------------ */
  buildControls();
  bindEvents();
  updateOwnedUI();
  render();
  syncFromLocation();
})();
