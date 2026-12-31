/* =====================================================================
   스토리 연대기 · 림버스 컴퍼니 메인 스토리 도감
   story/data.js 의 window.LIMBUS_STORY 를 렌더링한다.
   ===================================================================== */
(function () {
  "use strict";

  var DATA = window.LIMBUS_STORY;
  if (!DATA) return;

  var SPOILER_KEY = "limbus-story-spoiler-v1";
  var html = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function iconPath(iconId) { return "../assets/ui/sinner/" + iconId + ".webp"; }

  /* 모든 보스(장 정보 포함)를 평탄화 */
  var allBosses = [];
  DATA.chapters.forEach(function (ch) {
    (ch.bosses || []).forEach(function (b) {
      allBosses.push({ name: b.name, stage: b.stage, note: b.note || "", final: !!b.final, chapter: ch });
    });
  });
  var bossById = {};
  DATA.chapters.forEach(function (ch) { bossById[ch.id] = ch; });

  /* ============================================================
     스포일러 상태
     ============================================================ */
  var spoilerToggle = $("#spoilerToggle");
  var spoilerLabel = $("#spoilerToggleLabel");
  var spoilerDesc = $("#spoilerDesc");
  var SPOILER_DESC_HIDE = "이 페이지에는 프롤로그부터 10장까지의 <strong>강력한 스포일러</strong>가 포함되어 있습니다. 줄거리·인물·보스·결말은 기본적으로 가려져 있습니다.";
  var SPOILER_DESC_SHOW = "스포일러가 모두 표시되고 있습니다. 줄거리·인물·보스·결말이 그대로 노출되니 주의하세요.";

  function isShown() { return html.getAttribute("data-spoiler") === "show"; }

  function setSpoiler(show, opts) {
    opts = opts || {};
    html.setAttribute("data-spoiler", show ? "show" : "hide");
    if (opts.resetReveals !== false) {
      $$(".spoiler-zone.revealed").forEach(function (z) { z.classList.remove("revealed"); });
    }
    if (spoilerToggle) {
      spoilerToggle.setAttribute("aria-checked", show ? "true" : "false");
      spoilerToggle.setAttribute("title", show ? "스포일러 다시 가리기" : "모든 스포일러 표시하기");
    }
    if (spoilerLabel) spoilerLabel.textContent = "스포일러 표시";
    if (spoilerDesc) spoilerDesc.innerHTML = show ? SPOILER_DESC_SHOW : SPOILER_DESC_HIDE;
    if (opts.persist) {
      try { localStorage.setItem(SPOILER_KEY, show ? "show" : "hide"); } catch (e) {}
    }
  }

  function revealZone(id) {
    if (isShown()) return;
    var zone = document.querySelector('.spoiler-zone[data-spoiler-zone="' + cssEscape(id) + '"]');
    if (zone) zone.classList.add("revealed");
  }
  function cssEscape(value) {
    return String(value).replace(/["\\]/g, "\\$&");
  }

  if (spoilerToggle) {
    spoilerToggle.addEventListener("click", function () {
      setSpoiler(!isShown(), { persist: true, resetReveals: true });
    });
  }

  /* 개별 "이 장 펼치기" / "보스 목록 보기" */
  document.addEventListener("click", function (event) {
    var trigger = event.target.closest ? event.target.closest("[data-reveal]") : null;
    if (!trigger) return;
    var zone = trigger.closest(".spoiler-zone");
    if (!zone) return;
    zone.classList.add("revealed");
  });

  /* ============================================================
     HERO 통계 · 최신 소식 · 인터벌로
     ============================================================ */
  function renderMeta() {
    var meta = DATA.meta;
    var statBosses = $("#statBosses");
    if (statBosses) statBosses.textContent = allBosses.length;
    var statUpdated = $("#statUpdated");
    if (statUpdated) statUpdated.textContent = meta.updatedLabel;
    var statLatest = $("#statLatest");
    if (statLatest) statLatest.textContent = meta.latestCanto.split(" ")[0] + " · " + meta.latestSeason;
  }

  function renderLatest() {
    var grid = $("#latestGrid");
    if (!grid) return;
    var meta = DATA.meta;
    var next = meta.nextStory;

    var cardCurrent =
      '<article class="latest-card current">' +
        '<div class="latest-tags"><span class="tag crimson">진행 중</span><span class="tag">시즌 8</span><span class="tag plain">2026.09.17 시작</span></div>' +
        '<h3>' + esc(meta.latestSeason.replace(/^시즌\s*\d+\s*/, "")) + '<span class="en">SEASON 8 · 메인 스토리 10장</span></h3>' +
        "<p>2026년 9월 17일 시작된 여덟 번째 시즌. <strong>뫼르소</strong>를 중심으로 한 10장과 함께 열렸으며, 다음 업데이트로 <strong>10.5장 인터벌로</strong>가 예고되어 있습니다.</p>" +
        '<dl class="latest-facts">' +
          "<div><dt>메인 스토리</dt><dd>10장 「바라보아지는」</dd></div>" +
          "<div><dt>중심 수감자</dt><dd>뫼르소</dd></div>" +
          "<div><dt>기준일</dt><dd>" + esc(meta.updatedLabel) + "</dd></div>" +
        "</dl>" +
        '<a class="btn-ghost" href="#canto-10">10장 요약 보기</a>' +
      "</article>";

    var cardCanto =
      '<article class="latest-card">' +
        '<div class="latest-tags"><span class="tag">최신 메인 스토리</span><span class="tag plain">2026.10.01 하편 공개</span></div>' +
        '<h3>10장 「바라보아지는」<span class="en">CANTO X · THE GAZE BEARING</span></h3>' +
        "<p>N사 14구, <strong>시지프 백화점</strong>을 무대로 뫼르소의 재판과 세 가지 선택지—<strong>ATARAXIE · BON APPÉTIT · COGITO</strong>—가 펼쳐집니다. 상편 2026.09.17, 중편 09.24, 하편 10.01 공개.</p>" +
        '<dl class="latest-facts">' +
          "<div><dt>배경</dt><dd>N사 14구 · 시지프 백화점</dd></div>" +
          "<div><dt>중심 수감자</dt><dd>뫼르소</dd></div>" +
          "<div><dt>모티브</dt><dd>알베르 카뮈 《이방인》</dd></div>" +
        "</dl>" +
        '<a class="btn-ghost" href="#canto-10">10장으로 이동</a>' +
      "</article>";

    var cardNext =
      '<article class="latest-card upcoming">' +
        '<div class="latest-tags"><span class="tag teal">예고 · 미출시</span><span class="tag plain">인터벌로</span></div>' +
        "<h3>" + esc(next.no) + '<span class="en">' + esc(next.title) + "</span></h3>" +
        "<p>" + esc(next.desc) + "</p>" +
        '<dl class="latest-facts">' +
          "<div><dt>개막</dt><dd>2027.01.07 12:00</dd></div>" +
          "<div><dt>종료</dt><dd>2027.02.04 10:00</dd></div>" +
          "<div><dt>형태</dt><dd>인터벌로 (Intervallo)</dd></div>" +
        "</dl>" +
        '<span class="btn-teal">2027.01.07 개막 예정</span>' +
      "</article>";

    var cardQuick =
      '<article class="latest-card quick">' +
        '<div class="latest-tags"><span class="tag plain">바로가기</span></div>' +
        '<div class="quick-list">' +
          '<a href="#timeline">메인 스토리 연대기 <span>11편</span></a>' +
          '<a href="#cast">12수감자 소개 <span>12명</span></a>' +
          '<a href="#bosses">보스 도감 <span>' + allBosses.length + "종</span></a>" +
          '<a href="#seasons">시즌 연표 <span>8시즌</span></a>' +
        "</div>" +
      "</article>";

    grid.innerHTML = cardCurrent + cardCanto + cardNext + cardQuick;
  }

  function renderIntervallos() {
    var list = $("#intervalloList");
    if (!list) return;
    list.innerHTML = DATA.intervallos.map(function (it) {
      return '<li' + (it.upcoming ? ' class="upcoming"' : "") + ">" +
        "<b>" + esc(it.id) + "장</b>" + esc(it.title) +
        (it.kr ? " <small>" + esc(it.kr) + "</small>" : "") +
        "</li>";
    }).join("");
  }

  /* ============================================================
     연대기 — 검색 · 수감자 필터 · 렌더
     ============================================================ */
  var state = {
    query: "",
    sinner: "",
    bossQuery: "",
    bossChapter: "",
    bossFinalOnly: false
  };

  var chapterList = $("#chapterList");
  var chapterCount = $("#chapterCount");
  var storyEmpty = $("#storyEmpty");
  var storySearch = $("#storySearch");
  var storySearchClear = $("#storySearchClear");
  var storyReset = $("#storyReset");
  var sinnerFilter = $("#sinnerFilter");

  function normalize(value) {
    return String(value || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function chapterHaystack(ch) {
    var parts = [
      ch.no, ch.label, ch.title, ch.en, ch.sinner, ch.region, ch.time, ch.release,
      ch.season, ch.seasonName, ch.motif, ch.tagline, ch.summary, ch.ending
    ];
    (ch.endings || []).forEach(function (e) { parts.push(e.code, e.name, e.part, e.desc); });
    (ch.people || []).forEach(function (p) { parts.push(p.name, p.role); });
    (ch.bosses || []).forEach(function (b) { parts.push(b.name, b.stage, b.note, b.final ? "최종 보스" : ""); });
    (ch.keywords || []).forEach(function (k) { parts.push(k); });
    return normalize(parts.join(" "));
  }

  DATA.chapters.forEach(function (ch) { ch._haystack = chapterHaystack(ch); });

  function matchQuery(haystack, query) {
    var tokens = normalize(query).split(" ").filter(Boolean);
    if (!tokens.length) return true;
    for (var i = 0; i < tokens.length; i++) {
      if (haystack.indexOf(tokens[i]) === -1) return false;
    }
    return true;
  }

  function filteredChapters() {
    return DATA.chapters.filter(function (ch) {
      if (state.sinner && ch.sinner !== state.sinner) return false;
      return matchQuery(ch._haystack, state.query);
    });
  }

  function chapterCardHTML(ch) {
    var isPrologue = !ch.sinnerIcon;
    var badge = isPrologue
      ? '<span class="badge-glyph" aria-hidden="true">✦</span>'
      : '<img src="' + iconPath(ch.sinnerIcon) + '" alt="" loading="lazy" decoding="async" width="28" height="28">';
    var badgeRole = ch.id === "prologue" ? "관리자" : "중심 수감자";

    var meta =
      chip("배경", ch.region) +
      chip("시점", ch.time) +
      '<span class="meta-chip release"><b>공개</b>' + esc(ch.release) + "</span>" +
      chip("시즌", ch.season + " " + ch.seasonName) +
      chip("모티브", ch.motif);

    var people = (ch.people || []).map(function (p) {
      return "<li><strong>" + esc(p.name) + "</strong><span>" + esc(p.role) + "</span></li>";
    }).join("");

    var bosses = (ch.bosses || []).map(function (b) {
      return '<div class="boss-tag' + (b.final ? " final" : "") + '">' +
        "<strong>" + esc(b.name) + "</strong>" +
        '<span class="boss-stage">' + esc(b.stage) + "</span>" +
        (b.final ? '<span class="final-mark">최종 보스</span>' : "") +
        (b.note ? '<span class="boss-note">' + esc(b.note) + "</span>" : "") +
      "</div>";
    }).join("");

    var endings = "";
    if (ch.endings && ch.endings.length) {
      endings = '<div class="ending-list">' + ch.endings.map(function (e) {
        return '<div class="ending-item">' +
          '<span class="ending-code" aria-hidden="true">' + esc(e.code) + "</span>" +
          "<div><strong><span>" + esc(e.name) + "</span><em>" + esc(e.part) + " 엔딩</em></strong>" +
          "<p>" + esc(e.desc) + "</p></div>" +
        "</div>";
      }).join("") + "</div>";
    }

    var keywords = (ch.keywords || []).map(function (k) {
      return "<li>" + esc(k) + "</li>";
    }).join("");

    return (
      '<article class="chapter-card" id="' + esc(ch.id) + '" data-id="' + esc(ch.id) + '" data-sinner="' + esc(ch.sinner) + '">' +
        '<div class="chapter-rail" aria-hidden="true">' +
          '<span class="rail-no">' + esc(ch.no) + "</span>" +
          '<span class="rail-line"></span>' +
        "</div>" +
        '<div class="chapter-main">' +
          '<div class="chapter-head">' +
            '<div class="chapter-heading">' +
              '<p class="chapter-label">' + esc(ch.label) + " · " + esc(ch.season) + " " + esc(ch.seasonName) + "</p>" +
              '<h3 class="chapter-title">' + esc(ch.title) + ' <span class="chapter-en">' + esc(ch.en) + "</span></h3>" +
              '<p class="chapter-tagline">' + esc(ch.tagline) + "</p>" +
            "</div>" +
            '<div class="chapter-badge" title="' + badgeRole + '">' +
              badge +
              "<div><small>" + badgeRole + "</small><em>" + esc(ch.sinner) + "</em></div>" +
            "</div>" +
          "</div>" +
          '<div class="chapter-meta">' + meta + "</div>" +
          '<div class="spoiler-zone chapter-spoiler" data-spoiler-zone="' + esc(ch.id) + '">' +
            '<div class="chapter-body spoiler-content">' +
              '<div class="chapter-summary">' +
                "<h4>줄거리</h4>" +
                "<p>" + esc(ch.summary) + "</p>" +
                '<div class="ending"><strong>결말</strong>' + esc(ch.ending) + "</div>" +
                endings +
              "</div>" +
              '<div class="chapter-cols">' +
                '<div class="chapter-block">' +
                  "<h4>주요 인물</h4>" +
                  '<ul class="people-list">' + people + "</ul>" +
                "</div>" +
                '<div class="chapter-block">' +
                  "<h4>보스</h4>" +
                  '<div class="boss-tags">' + bosses + "</div>" +
                "</div>" +
              "</div>" +
              '<ul class="keyword-list" aria-label="핵심 키워드">' + keywords + "</ul>" +
            "</div>" +
            '<div class="spoiler-mask">' +
              '<div class="mask-card">' +
                '<span class="mask-icon" aria-hidden="true">🔒</span>' +
                "<strong>" + esc(ch.no) + " " + esc(ch.title) + " · 스포일러</strong>" +
                "<p>줄거리·주요 인물·보스·결말이 가려져 있습니다.</p>" +
                '<button type="button" class="btn-gold spoiler-reveal" data-reveal="' + esc(ch.id) + '">이 장 펼치기</button>' +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function chip(label, value) {
    return '<span class="meta-chip"><b>' + esc(label) + "</b>" + esc(value) + "</span>";
  }

  function renderChapters() {
    if (!chapterList) return;
    var list = filteredChapters();
    chapterList.innerHTML = list.map(chapterCardHTML).join("");
    if (chapterCount) chapterCount.textContent = list.length;
    if (storyEmpty) storyEmpty.hidden = list.length !== 0;
    var active = !!(state.query || state.sinner);
    if (storyReset) storyReset.hidden = !active;
    if (storySearchClear) storySearchClear.hidden = !state.query;
    $$(".sinner-chip", sinnerFilter).forEach(function (btn) {
      var value = btn.getAttribute("data-sinner") || "";
      var on = value === state.sinner;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function setSinner(name) {
    state.sinner = name || "";
    renderChapters();
    if (state.sinner && !isShown()) {
      // 필터를 고르면 해당 장이 위로 오므로 자연스럽게 타임라인으로 스크롤
      var timeline = $("#timeline");
      if (timeline) timeline.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
  }

  function renderSinnerFilter() {
    if (!sinnerFilter) return;
    var htmlStr = '<button type="button" class="sinner-chip chip-all active" data-sinner="" aria-pressed="true">전체</button>';
    htmlStr += DATA.sinners.map(function (s) {
      return '<button type="button" class="sinner-chip" data-sinner="' + esc(s.name) + '" aria-pressed="false" title="' + esc(s.name) + " · " + esc(s.motif) + '">' +
        '<img src="' + iconPath(s.iconId) + '" alt="" loading="lazy" decoding="async" width="24" height="24">' +
        esc(s.name) +
      "</button>";
    }).join("");
    sinnerFilter.innerHTML = htmlStr;

    sinnerFilter.addEventListener("click", function (event) {
      var btn = event.target.closest ? event.target.closest(".sinner-chip") : null;
      if (!btn) return;
      var value = btn.getAttribute("data-sinner") || "";
      if (value && value === state.sinner) value = "";
      setSinner(value);
    });
  }

  function resetStoryFilters() {
    state.query = "";
    state.sinner = "";
    if (storySearch) storySearch.value = "";
    renderChapters();
    if (storySearch) storySearch.focus();
  }

  if (storySearch) {
    storySearch.addEventListener("input", function () {
      state.query = storySearch.value;
      renderChapters();
    });
    storySearch.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && storySearch.value) {
        storySearch.value = "";
        state.query = "";
        renderChapters();
        if (storySearchClear) storySearchClear.hidden = true;
      }
    });
  }
  if (storySearchClear) {
    storySearchClear.addEventListener("click", function () {
      if (storySearch) storySearch.value = "";
      state.query = "";
      renderChapters();
      if (storySearch) storySearch.focus();
    });
  }
  if (storyReset) storyReset.addEventListener("click", resetStoryFilters);
  var storyEmptyReset = $("#storyEmptyReset");
  if (storyEmptyReset) storyEmptyReset.addEventListener("click", resetStoryFilters);

  /* ============================================================
     보스 도감
     ============================================================ */
  var bossGrid = $("#bossGrid");
  var bossCount = $("#bossCount");
  var bossEmpty = $("#bossEmpty");
  var bossSearch = $("#bossSearch");
  var bossSearchClear = $("#bossSearchClear");
  var bossChapter = $("#bossChapter");
  var bossFinalOnly = $("#bossFinalOnly");
  var bossReset = $("#bossReset");

  function bossHaystack(item) {
    var ch = item.chapter;
    return normalize([
      item.name, item.stage, item.note, item.final ? "최종 보스" : "",
      ch.no, ch.label, ch.title, ch.en, ch.sinner, ch.region, ch.season
    ].join(" "));
  }

  function filteredBosses() {
    return allBosses.filter(function (item) {
      if (state.bossChapter && item.chapter.id !== state.bossChapter) return false;
      if (state.bossFinalOnly && !item.final) return false;
      return matchQuery(bossHaystack(item), state.bossQuery);
    });
  }

  function renderBosses() {
    if (!bossGrid) return;
    var list = filteredBosses();
    if (bossCount) bossCount.textContent = list.length;
    if (bossEmpty) bossEmpty.hidden = list.length !== 0;

    // 장 순서 유지
    var groups = [];
    var groupMap = {};
    list.forEach(function (item) {
      var id = item.chapter.id;
      if (!groupMap[id]) {
        groupMap[id] = { chapter: item.chapter, items: [] };
        groups.push(groupMap[id]);
      }
      groupMap[id].items.push(item);
    });

    bossGrid.innerHTML = groups.map(function (g) {
      var ch = g.chapter;
      var cards = g.items.map(function (b) {
        return '<div class="boss-card' + (b.final ? " final" : "") + '">' +
          '<div class="boss-card-head">' +
            '<span class="boss-stage-badge">' + esc(b.stage) + "</span>" +
            (b.final ? '<span class="boss-final-badge">최종 보스</span>' : "") +
          "</div>" +
          "<strong>" + esc(b.name) + "</strong>" +
          (b.note ? "<p>" + esc(b.note) + "</p>" : "") +
        "</div>";
      }).join("");

      return '<section class="boss-group" aria-label="' + esc(ch.no + " " + ch.title + " 보스") + '">' +
        '<div class="boss-group-head">' +
          '<span class="boss-group-no">' + esc(ch.no) + "</span>" +
          '<h3 class="boss-group-title">' + esc(ch.title) + "</h3>" +
          '<span class="boss-group-meta">' + esc(ch.sinner) + " · " + esc(ch.region) + " · 보스 " + g.items.length + "종</span>" +
          '<a class="boss-group-link" href="#' + esc(ch.id) + '" data-jump-chapter="' + esc(ch.id) + '">장 요약 →</a>' +
        "</div>" +
        '<div class="boss-cards">' + cards + "</div>" +
      "</section>";
    }).join("");

    var active = !!(state.bossQuery || state.bossChapter || state.bossFinalOnly);
    if (bossReset) bossReset.hidden = !active;
    if (bossSearchClear) bossSearchClear.hidden = !state.bossQuery;
  }

  function populateBossChapters() {
    if (!bossChapter) return;
    bossChapter.innerHTML = '<option value="">전체 장</option>' + DATA.chapters.map(function (ch) {
      return '<option value="' + esc(ch.id) + '">' + esc(ch.no) + " " + esc(ch.title) + "</option>";
    }).join("");
  }

  function resetBossFilters() {
    state.bossQuery = "";
    state.bossChapter = "";
    state.bossFinalOnly = false;
    if (bossSearch) bossSearch.value = "";
    if (bossChapter) bossChapter.value = "";
    if (bossFinalOnly) bossFinalOnly.checked = false;
    renderBosses();
  }

  if (bossSearch) {
    bossSearch.addEventListener("input", function () {
      state.bossQuery = bossSearch.value;
      renderBosses();
    });
    bossSearch.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && bossSearch.value) {
        bossSearch.value = "";
        state.bossQuery = "";
        renderBosses();
        if (bossSearchClear) bossSearchClear.hidden = true;
      }
    });
  }
  if (bossSearchClear) {
    bossSearchClear.addEventListener("click", function () {
      if (bossSearch) bossSearch.value = "";
      state.bossQuery = "";
      renderBosses();
      if (bossSearch) bossSearch.focus();
    });
  }
  if (bossChapter) {
    bossChapter.addEventListener("change", function () {
      state.bossChapter = bossChapter.value;
      renderBosses();
    });
  }
  if (bossFinalOnly) {
    bossFinalOnly.addEventListener("change", function () {
      state.bossFinalOnly = bossFinalOnly.checked;
      renderBosses();
    });
  }
  if (bossReset) bossReset.addEventListener("click", resetBossFilters);
  var bossEmptyReset = $("#bossEmptyReset");
  if (bossEmptyReset) bossEmptyReset.addEventListener("click", resetBossFilters);

  /* "장 요약 →" 링크: 보스 도감에서 타임라인의 해당 장으로 이동 + 펼치기 */
  document.addEventListener("click", function (event) {
    var link = event.target.closest ? event.target.closest("a[data-jump-chapter]") : null;
    if (!link) return;
    var id = link.getAttribute("data-jump-chapter");
    var target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    revealZone(id);
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    if (history.replaceState) history.replaceState(null, "", "#" + id);
  });

  /* ============================================================
     수감자 · 스태프
     ============================================================ */
  function renderCast() {
    var grid = $("#sinnerGrid");
    if (grid) {
      grid.innerHTML = DATA.sinners.map(function (s) {
        var hasChapter = !/미공개/.test(s.chapter) && !!chapterIdForSinner(s.name);
        var chapterId = chapterIdForSinner(s.name);
        var tag = hasChapter ? "a" : "div";
        var attrs = hasChapter
          ? ' href="#' + esc(chapterId) + '" data-jump-chapter="' + esc(chapterId) + '" title="' + esc(s.chapter) + '로 이동"'
          : "";
        return "<" + tag + ' class="sinner-card' + (hasChapter ? "" : " no-chapter") + '" data-no="' + esc(s.no) + '"' + attrs + ">" +
          '<div class="sinner-card-top">' +
            '<img class="sinner-avatar" src="' + iconPath(s.iconId) + '" alt="" loading="lazy" decoding="async" width="46" height="46">' +
            '<div class="sinner-name-wrap">' +
              '<span class="sinner-no">NO. ' + esc(s.no) + "</span>" +
              '<div class="sinner-name">' + esc(s.name) + "</div>" +
            "</div>" +
          "</div>" +
          '<p class="sinner-motif">' + esc(s.motif) + "</p>" +
          '<p class="sinner-desc">' + esc(s.desc) + "</p>" +
          '<div class="sinner-foot">' +
            '<span class="sinner-chapter' + (hasChapter ? "" : " none") + '">' + esc(s.chapter) + "</span>" +
            (hasChapter ? '<span class="sinner-arrow" aria-hidden="true">→</span>' : "") +
          "</div>" +
        "</" + tag + ">";
      }).join("");
    }

    var staffGrid = $("#staffGrid");
    if (staffGrid) {
      var glyphs = { dante: "D", vergil: "V", charon: "C" };
      staffGrid.innerHTML = DATA.staff.map(function (p) {
        return '<div class="staff-card">' +
          '<span class="staff-glyph" aria-hidden="true">' + esc(glyphs[p.key] || "✦") + "</span>" +
          "<div>" +
            "<h4>" + esc(p.name) + "<span>" + esc(p.role) + "</span></h4>" +
            '<p class="staff-motif">' + esc(p.motif) + "</p>" +
            "<p>" + esc(p.desc) + "</p>" +
          "</div>" +
        "</div>";
      }).join("");
    }
  }

  function chapterIdForSinner(name) {
    for (var i = 0; i < DATA.chapters.length; i++) {
      if (DATA.chapters[i].sinner === name && DATA.chapters[i].id !== "prologue") return DATA.chapters[i].id;
    }
    return "";
  }

  /* ============================================================
     시즌 연표
     ============================================================ */
  function renderSeasons() {
    var body = $("#seasonBody");
    if (!body) return;
    body.innerHTML = DATA.seasons.map(function (s) {
      var parts = String(s.name).split(" · ");
      var latin = parts[0];
      var kr = parts.slice(1).join(" · ");
      return '<tr' + (s.current ? ' class="current"' : "") + ">" +
        '<td><span class="season-no">' + esc(s.no) + "시즌</span></td>" +
        "<td><span class=\"season-name\">" + esc(latin) + "</span>" +
          (kr ? '<span class="season-name-kr">' + esc(kr) + "</span>" : "") +
          (s.current ? '<span class="season-current-tag">진행 중</span>' : "") +
        "</td>" +
        '<td><span class="season-period">' + esc(s.period) + "</span></td>" +
        '<td><span class="season-canto">' + esc(s.canto) + "</span></td>" +
        '<td><span class="season-sinner">' + esc(s.sinner) + "</span></td>" +
      "</tr>";
    }).join("");
  }

  /* ============================================================
     공통: 앵커 이동 시 해당 장 펼치기 · "/" 검색 · 맨 위로
     ============================================================ */
  function revealChapterFromHash() {
    var hash = (location.hash || "").replace(/^#/, "");
    if (!hash) return;
    if (bossById[hash]) revealZone(hash);
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
    if (!link) return;
    var href = link.getAttribute("href").slice(1);
    if (!href || href === "top") return;
    if (bossById[href]) revealZone(href);
  });

  window.addEventListener("hashchange", revealChapterFromHash);

  document.addEventListener("keydown", function (event) {
    var target = event.target;
    var tag = target && target.tagName ? target.tagName.toLowerCase() : "";
    var typing = tag === "input" || tag === "textarea" || tag === "select" || (target && target.isContentEditable);
    if (event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (storySearch) {
        storySearch.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        storySearch.focus();
        storySearch.select();
      }
    }
  });

  var toTop = $("#toTop");
  if (toTop) {
    var ticking = false;
    var updateToTop = function () {
      var show = window.scrollY > 640;
      toTop.hidden = !show;
      ticking = false;
    };
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateToTop);
    }, { passive: true });
    updateToTop();
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
    });
  }

  /* ============================================================
     초기화
     ============================================================ */
  function init() {
    setSpoiler(isShown(), { persist: false, resetReveals: false });
    renderMeta();
    renderLatest();
    renderIntervallos();
    renderSinnerFilter();
    populateBossChapters();
    renderCast();
    renderChapters();
    renderBosses();
    renderSeasons();
    revealChapterFromHash();
  }

  init();
})();
