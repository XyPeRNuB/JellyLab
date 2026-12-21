/* JellyLab — a Jellyfin web theme that does what the big streaming apps don't:
   Tonight (what fits your free time), done-by times, Spoiler Shield, recaps, Quick jump (Ctrl K),
   live watch stats, ambient light and your own accent colour. Plus the 3D spotlight and a Top 10 row.
   https://github.com/XyPeRNuB/JellyLab */
(function () {
  'use strict'
  if (window.__hlcLoaded) return
  window.__hlcLoaded = true
  document.documentElement.classList.add('hlc-on')

  // <script src=".../jellylab.js" data-brand="MY SERVER"> sets the name next to the logo
  const BRAND = (document.currentScript && document.currentScript.dataset.brand) || 'JELLYLAB'
  const COUNT = 12 // the spotlight: newest additions, at least 10 when the library has them
  const AUTOPLAY_MS = 8000
  const ICON = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.1"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 21.35-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54z"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  }
  const FIELDS = 'DateCreated,DateLastContentAdded,BackdropImageTags,Overview,Genres,ProductionYear,RunTimeTicks,ChildCount,OfficialRating,CommunityRating,ImageTags,UserData,ParentBackdropImageTags'
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
  const api = () => window.ApiClient

  /* ------------------------------------------------------------ header -- */
  function decorateHeader() {
    document.documentElement.classList.toggle('hlc-anon', !!document.querySelector('#loginPage:not(.hide), .page.standalonePage:not(.hide)'))
    const bar = document.querySelector('header.MuiAppBar-root .MuiToolbar-root')
    if (!bar) return
    const nav = bar.querySelector(':scope > .MuiStack-root')
    if (nav) {
      const links = [...nav.querySelectorAll(':scope > a.MuiButton-root')]
      const brand = links.find((a) => a.querySelector('img')) || null
      if (brand) brand.classList.add('hlc-brand')
      if (brand && !nav.querySelector('.hlc-home')) {
        const home = document.createElement('a')
        home.className = brand.className.replace(/\bhlc-(brand|active)\b/g, '').trim() + ' hlc-home'
        home.href = '#/home'
        home.textContent = 'Home'
        brand.after(home)
      }
      const hash = location.hash || '#/home'
      for (const a of nav.querySelectorAll(':scope > a.MuiButton-root:not(.hlc-brand)')) {
        const href = a.getAttribute('href') || ''
        let on
        if (a.classList.contains('hlc-home')) on = hash === '#/' || /^#\/home(\?(?!.*tab=1).*)?$/.test(hash)
        else on = href !== '#/' && hash.startsWith(href.split('&')[0])
        a.classList.toggle('hlc-active', !!on)
      }
    }
    if (!bar.querySelector(':scope > .hlc-logo')) {
      const logo = document.createElement('a')
      logo.className = 'hlc-logo'
      logo.href = '#/home'
      logo.setAttribute('aria-label', 'Home')
      logo.innerHTML = '<span></span>'
      logo.firstChild.textContent = BRAND
      bar.prepend(logo)
    }
    if (!bar.querySelector('.hlc-search')) {
      const searchLink = bar.querySelector('a[aria-label="Search"]')
      if (searchLink) {
        const box = document.createElement('label')
        box.className = 'hlc-search'
        box.innerHTML = ICON.search + '<input type="search" placeholder="Search or jump to…" aria-label="Search">'
        const input = box.querySelector('input')
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            const q = input.value.trim()
            location.hash = '#/search' + (q ? '?query=' + encodeURIComponent(q) : '')
            input.blur()
          }
        })
        box.addEventListener('click', (e) => {
          if (window.innerWidth <= 900) { e.preventDefault(); location.hash = '#/search' }
        })
        searchLink.before(box)
        document.documentElement.classList.add('hlc-has-search')
      }
    }
  }

  /* --------------------------------------------------------- helpers -- */
  function homeContainer() {
    const page = document.querySelector('.homePage:not(.hide)')
    if (!page) return null
    const tab = page.querySelector('.tabContent.is-active, #homeTab')
    if (!tab || tab.getAttribute('data-index') === '1') return null // favorites tab
    return tab.querySelector('.homeSectionsContainer')
  }
  function img(it, type, opts = {}) {
    const c = api()
    const tags = it.ImageTags || {}
    if (type === 'Backdrop') {
      if (it.BackdropImageTags && it.BackdropImageTags.length) return c.getImageUrl(it.Id, { type: 'Backdrop', index: 0, tag: it.BackdropImageTags[0], quality: 90, ...opts })
      if (tags.Thumb) return c.getImageUrl(it.Id, { type: 'Thumb', tag: tags.Thumb, quality: 90, ...opts })
      return tags.Primary ? c.getImageUrl(it.Id, { type: 'Primary', tag: tags.Primary, quality: 90, ...opts }) : ''
    }
    if (type === 'Thumb' && tags.Thumb) return c.getImageUrl(it.Id, { type: 'Thumb', tag: tags.Thumb, quality: 90, ...opts })
    if (type === 'Thumb') return img(it, 'Backdrop', opts)
    return tags[type] ? c.getImageUrl(it.Id, { type, tag: tags[type], quality: 90, ...opts }) : ''
  }
  const hasLogo = (it) => !!(it.ImageTags && it.ImageTags.Logo)
  function chips(it) {
    const out = []
    if (it.ProductionYear) out.push(`<span class="hlc-chip plain">${it.ProductionYear}</span>`)
    if (it.OfficialRating) out.push(`<span class="hlc-chip">${esc(it.OfficialRating)}</span>`)
    if (it.Type === 'Movie' && it.RunTimeTicks) {
      const m = Math.round(it.RunTimeTicks / 6e8)
      out.push(`<span class="hlc-chip plain">${m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`}</span>`)
    } else if (it.Type === 'Series' && it.ChildCount) out.push(`<span class="hlc-chip plain">${it.ChildCount} ${it.ChildCount === 1 ? 'Season' : 'Seasons'}</span>`)
    if (it.Genres && it.Genres.length) out.push(`<span class="hlc-chip">${esc(it.Genres.slice(0, 2).join(' • '))}</span>`)
    if (it.CommunityRating) out.push(`<span class="hlc-chip star">${(+it.CommunityRating).toFixed(1)}</span>`)
    return out.join('')
  }
  function openDetails(it, autoplay) {
    location.hash = `#/details?id=${it.Id}&serverId=${api().serverId()}`
    if (!autoplay) return
    const t0 = Date.now()
    const tick = setInterval(() => {
      const btn = document.querySelector('.itemDetailPage:not(.hide) .mainDetailButtons .btnResume:not(.hide), .itemDetailPage:not(.hide) .mainDetailButtons .btnPlay:not(.hide)')
      if (btn) { clearInterval(tick); btn.click() } else if (Date.now() - t0 > 15000) clearInterval(tick)
    }, 150)
  }
  async function toggleFav(it, btn) {
    const c = api()
    const now = !(it.UserData && it.UserData.IsFavorite)
    try {
      const ud = await c.updateFavoriteStatus(c.getCurrentUserId(), it.Id, now)
      it.UserData = ud || { ...(it.UserData || {}), IsFavorite: now }
    } catch { return }
    const fav = it.UserData.IsFavorite
    btn.classList.toggle('is-fav', fav)
    btn.innerHTML = (fav ? ICON.heart : ICON.plus) + 'Favorite'
  }

  /* ---------------------------------------------------------- hero -- */
  let flow = null // { el, items, idx, timer, hover }
  let loading = false

  // newest first: shows by when an episode last arrived, movies by when they were added
  const addedAt = (it) => new Date(it.Type === 'Series' ? (it.DateLastContentAdded || it.DateCreated) : it.DateCreated).getTime() || 0
  async function heroItems() {
    const q = { Recursive: true, Limit: COUNT, Fields: FIELDS, EnableImageTypes: 'Primary,Logo,Backdrop,Thumb', SortOrder: 'Descending' }
    const [shows, movies] = await Promise.all([
      items({ ...q, IncludeItemTypes: 'Series', SortBy: 'DateLastContentAdded,DateCreated' }).catch(() => []),
      items({ ...q, IncludeItemTypes: 'Movie', SortBy: 'DateCreated' }).catch(() => []),
    ])
    return [...shows, ...movies].sort((x, y) => addedAt(y) - addedAt(x)).slice(0, COUNT)
  }
  function newBadge(it) {
    const when = addedAt(it)
    if (!when) return 'New'
    const fresh = it.Type === 'Series' && it.DateCreated && when - new Date(it.DateCreated).getTime() > 864e5
    return `${fresh ? 'New episodes' : 'Just added'} · ${ago(new Date(when))}`
  }

  function heroCard(it, i) {
    const logo = hasLogo(it) ? img(it, 'Logo', { maxWidth: 700 }) : ''
    const fav = it.UserData && it.UserData.IsFavorite
    const kind = it.Type === 'Movie' ? 'Film' : 'Series'
    const genre = it.Genres && it.Genres[0] ? ' · ' + esc(it.Genres[0]) : ''
    return `<div class="hlc-card" data-i="${i}" role="group" aria-label="${esc(it.Name)}">
      <img class="hlc-art" src="${img(it, 'Backdrop', { maxWidth: 1600 })}" alt="" loading="${i < 3 ? 'eager' : 'lazy'}" draggable="false">
      <div class="hlc-side">${logo ? `<img class="hlc-side-logo" src="${logo}" alt="" draggable="false">` : `<div class="hlc-side-title">${esc(it.Name)}</div>`}</div>
      <div class="hlc-info">
        <span class="hlc-badge">${esc(newBadge(it))} · ${kind}</span>
        ${logo ? `<img class="hlc-logo-img" src="${logo}" alt="${esc(it.Name)}" draggable="false">` : `<div class="hlc-title">${esc(it.Name)}</div>`}
        <div class="hlc-chips">${chips(it)}</div>
        ${it.Overview ? `<div class="hlc-overview">${esc(it.Overview)}</div>` : ''}
        <div class="hlc-actions">
          <button class="hlc-btn primary" data-act="play">${ICON.play}Watch now</button>
          <button class="hlc-btn${fav ? ' is-fav' : ''}" data-act="fav">${fav ? ICON.check : ICON.plus}Favorite</button>
          ${it.Type === 'Series' && it.UserData && it.UserData.PlayedPercentage > 0 && it.UserData.PlayedPercentage < 100 ? `<button class="hlc-btn" data-act="recap">${EXTRA.rewind}Previously</button>` : ''}
          <button class="hlc-btn more" data-act="info">${ICON.info}More info</button>
        </div>
      </div>
      <div class="hlc-progress"></div>
    </div>`
  }

  // positions along the wheel for a card |d| places from the centre (fractions blend smoothly while dragging)
  const WHEEL = [ // [x (card widths), scale, turn (deg), depth (px), brightness, opacity]
    [0, 1, 0, 0, 1, 1], [0.66, 0.8, 24, -120, 0.55, 1], [1.06, 0.66, 32, -260, 0.32, 1], [1.3, 0.5, 36, -400, 0.2, 0],
  ]
  const WHEEL_NARROW = [[0, 1, 0, 0, 1, 1], [0.78, 0.8, 24, -120, 0.55, 1], [1.3, 0.66, 32, -260, 0.32, 1], [1.6, 0.5, 36, -400, 0.2, 0]]
  function wheelAt(a, narrow) {
    const t = narrow ? WHEEL_NARROW : WHEEL
    const i = Math.min(Math.floor(a), t.length - 2)
    const f = Math.min(1, a - i)
    return t[i].map((v, k) => v + (t[i + 1][k] - v) * f)
  }
  function layout() {
    if (!flow) return
    const { el, items: list } = flow
    const pos = flow.pos ?? flow.idx
    const n = list.length
    const card = el.querySelector('.hlc-card')
    const w = card ? card.offsetWidth : 800
    const narrow = window.innerWidth <= 800
    el.querySelectorAll('.hlc-card').forEach((c) => {
      const i = +c.dataset.i
      let d = i - pos
      d = ((d % n) + n) % n
      if (d > n / 2) d -= n
      const a = Math.abs(d)
      const s = Math.sign(d)
      const [x, scale, rot, z, light, op] = a >= 3 ? wheelAt(3, narrow) : wheelAt(a, narrow)
      c.style.transform = `translate3d(${s * x * w}px, 0, ${z}px) rotateY(${-s * rot}deg) scale(${scale})`
      c.style.zIndex = String(100 - Math.round(a * 10))
      c.style.opacity = a > 3 ? '0' : String(op)
      c.style.filter = a < 0.02 ? 'none' : `brightness(${light.toFixed(3)}) saturate(.85)`
      c.style.pointerEvents = a > 2.5 ? 'none' : ''
      c.classList.toggle('is-center', a < 0.5)
      c.classList.toggle('is-settled', a < 0.02)
      if (flow.pos == null) {
        // restart the progress bar on the new centre card
        const p = c.querySelector('.hlc-progress')
        if (p && a < 0.5) { p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '' }
      }
    })
    const on = ((Math.round(pos) % n) + n) % n
    el.querySelectorAll('.hlc-dot').forEach((dot, i) => dot.classList.toggle('on', i === on))
    if (flow.pos == null) updateAmbient()
  }
  function go(to) {
    if (!flow) return
    const n = flow.items.length
    flow.idx = ((to % n) + n) % n
    flow.pos = null
    layout()
    restartTimer()
  }
  function restartTimer() {
    if (!flow) return
    clearTimeout(flow.timer)
    flow.timer = setTimeout(function next() {
      if (!flow || !document.body.contains(flow.el)) return
      if (flow.hover || document.hidden || !settings.autoplay) { flow.timer = setTimeout(next, 600); return }
      go(flow.idx + 1)
    }, AUTOPLAY_MS)
  }

  function bindHero(el) {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.hlc-arrow.prev')) return go(flow.idx - 1)
      if (e.target.closest('.hlc-arrow.next')) return go(flow.idx + 1)
      const dot = e.target.closest('.hlc-dot')
      if (dot) return go(+dot.dataset.i)
      const card = e.target.closest('.hlc-card')
      if (!card || flow.dragged) return
      const i = +card.dataset.i
      if (i !== flow.idx) return go(i)
      const it = flow.items[i]
      const btn = e.target.closest('[data-act]')
      const act = btn && btn.dataset.act
      if (act === 'fav') return toggleFav(it, btn)
      if (act === 'recap') return openRecap(it.Id)
      openDetails(it, act === 'play')
    })
    el.addEventListener('mouseenter', () => { flow.hover = true; el.classList.add('is-paused') })
    el.addEventListener('mouseleave', () => { flow.hover = false; el.classList.remove('is-paused') })
    // drag it like a wheel (finger or mouse); a flick spins past several titles
    const stage = el.querySelector('.hlc-flow-stage')
    let drag = null
    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button')) return
      const w = (el.querySelector('.hlc-card') || {}).offsetWidth || 800
      drag = { x: e.clientX, y: e.clientY, start: flow.idx, unit: w * (window.innerWidth <= 800 ? 0.78 : 0.66), moved: false, pts: [[e.clientX, performance.now()]], id: e.pointerId }
      flow.dragged = false
    })
    window.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x
      if (!drag.moved) {
        if (Math.abs(dx) < 6) return
        if (Math.abs(e.clientY - drag.y) > Math.abs(dx)) { drag = null; return } // a vertical swipe scrolls the page
        drag.moved = true
        el.classList.add('is-dragging')
        try { stage.setPointerCapture(e.pointerId) } catch {}
      }
      flow.pos = drag.start - dx / drag.unit
      drag.pts.push([e.clientX, performance.now()])
      if (drag.pts.length > 6) drag.pts.shift()
      layout()
    })
    const end = (e) => {
      if (!drag || (e && e.pointerId !== drag.id)) return
      const d = drag
      drag = null
      el.classList.remove('is-dragging')
      if (!d.moved) return
      flow.dragged = true
      setTimeout(() => flow && (flow.dragged = false), 60)
      const [x0, t0] = d.pts[0], [x1, t1] = d.pts[d.pts.length - 1]
      const v = t1 > t0 ? (x1 - x0) / (t1 - t0) : 0 // px per ms
      const fling = Math.max(-4, Math.min(4, (-v * 220) / d.unit))
      go(Math.round(flow.pos + fling))
    }
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    // trackpad side-swipe or Shift + mouse wheel turns it too
    let wheelAcc = 0, wheelLock = 0
    el.addEventListener('wheel', (e) => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0
      if (!dx) return
      e.preventDefault()
      if (Date.now() < wheelLock) return
      wheelAcc += dx
      if (Math.abs(wheelAcc) > 40) { go(flow.idx + Math.sign(wheelAcc)); wheelAcc = 0; wheelLock = Date.now() + 260 }
    }, { passive: false })
    el.tabIndex = 0
    el.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(flow.idx - 1) }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(flow.idx + 1) }
    })
  }

  async function ensureHero(host) {
    if (flow && host.contains(flow.el)) return
    const items = await heroItems()
    if (!items || items.length < 3 || !homeContainer()) return
    const el = document.createElement('section')
    el.className = 'hlc-flow'
    el.setAttribute('aria-label', 'Featured')
    el.style.setProperty('--hlc-auto', AUTOPLAY_MS + 'ms')
    el.innerHTML = `<button class="hlc-arrow prev" aria-label="Previous">${ICON.left}</button>
      <div class="hlc-flow-stage">${items.map(heroCard).join('')}</div>
      <button class="hlc-arrow next" aria-label="Next">${ICON.right}</button>
      <div class="hlc-dots">${items.map((_, i) => `<button class="hlc-dot" data-i="${i}" aria-label="Item ${i + 1}"></button>`).join('')}</div>`
    if (flow) clearTimeout(flow.timer)
    homeContainer().prepend(el)
    flow = { el, items, idx: Math.min(2, items.length - 1), timer: null, hover: false }
    bindHero(el)
    requestAnimationFrame(layout)
    restartTimer()
  }

  /* --------------------------------------------------------- Top 10 -- */
  let topEl = null
  function topCard(it) {
    // clean background art + logo/name; a Thumb already has the title printed on it, so no label then
    const bd = it.BackdropImageTags && it.BackdropImageTags.length
    const label = bd ? `<span class="hlc-top-label">${hasLogo(it) ? `<img src="${img(it, 'Logo', { maxWidth: 300 })}" alt="${esc(it.Name)}">` : esc(it.Name)}</span>` : ''
    return `<span class="hlc-top-card"><img class="bg" src="${img(it, bd ? 'Backdrop' : 'Thumb', { maxWidth: 500 })}" alt="" loading="lazy">${label}</span>`
  }
  async function ensureTop(host) {
    if (topEl && host.contains(topEl)) return
    const c = api()
    const r = await c.getItems(c.getCurrentUserId(), {
      IncludeItemTypes: 'Series,Movie', Recursive: true, SortBy: 'CommunityRating,SortName', SortOrder: 'Descending',
      Limit: 10, Fields: FIELDS, EnableImageTypes: 'Primary,Logo,Backdrop,Thumb',
    })
    const items = r.Items || []
    if (!items.length || !homeContainer()) return
    const el = document.createElement('section')
    el.className = 'hlc-top verticalSection'
    el.innerHTML = `<div class="hlc-top-head padded-left padded-right"><h2 class="hlc-h">Top ${items.length} in Your Library</h2></div>
      <div class="hlc-top-scroll padded-left padded-right">${items.map((it, i) => `
        <a class="hlc-top-item" href="#/details?id=${it.Id}&serverId=${c.serverId()}" aria-label="${i + 1}. ${esc(it.Name)}">
          <span class="hlc-top-num">${i + 1}</span>
          ${topCard(it)}
        </a>`).join('')}</div>`
    const target = homeContainer()
    const hero = target.querySelector(':scope > .hlc-flow')
    // after the first two built-in rows (like My Media, Continue Watching), else right after the hero
    const rows = [...target.querySelectorAll(':scope > .verticalSection:not(.hide):not(.hlc-top)')].filter((s) => s.offsetHeight > 0)
    const after = rows[1] || rows[0] || hero
    if (after) after.after(el); else target.prepend(el)
    topEl = el
    alignTop()
  }
  // line the Top 10 heading and cards up with the built-in rows (plugins like Home Screen Sections move them)
  function textLeft(el) {
    const r = document.createRange()
    r.selectNodeContents(el)
    const box = [...r.getClientRects()].find((b) => b.width > 0)
    return box ? box.left : null
  }
  function alignTop() {
    if (!topEl || !document.body.contains(topEl)) return
    const h = topEl.querySelector('.hlc-h')
    const ref = [...document.querySelectorAll('.homeSectionsContainer .verticalSection:not(.hlc-top) .sectionTitle')]
      .find((t) => t.offsetWidth && textLeft(t) != null)
    if (!ref || !h) return
    const cur = parseFloat(h.style.marginLeft) || 0
    const dx = Math.round(textLeft(ref) - textLeft(h))
    if (dx) h.style.marginLeft = cur + dx + 'px'
  }

  async function ensureHome() {
    const host = homeContainer()
    const c = api()
    if (!host || !c || !c.getCurrentUserId || !c.getCurrentUserId() || loading) return
    if (flow && host.contains(flow.el) && topEl && host.contains(topEl)) return
    loading = true
    try {
      await ensureHero(host)
      // wait for the built-in rows before placing the Top 10 row
      if (!(topEl && host.contains(topEl)) && host.querySelector('.verticalSection .card')) await ensureTop(host)
    } catch (e) {
      console.warn('[hlc] home', e)
    } finally {
      loading = false
    }
  }

  /* ------------------------------------------------- empty favourites -- */
  let favCheck = 0
  function checkFavorites() {
    const page = document.querySelector('.homePage:not(.hide)')
    const tab = page && page.querySelector('.tabContent.is-active[data-index="1"]')
    document.querySelectorAll('.hlc-empty').forEach((e) => { if (!tab || !tab.contains(e)) e.remove() })
    if (!tab) { favCheck = 0; return }
    if (tab.querySelector('.card')) { tab.querySelectorAll('.hlc-empty').forEach((e) => e.remove()); return }
    if (tab.querySelector('.hlc-empty')) return
    if (!favCheck) favCheck = Date.now()
    if (Date.now() - favCheck < 2500) { setTimeout(schedule, 600); return }
    const box = document.createElement('div')
    box.className = 'hlc-empty'
    box.innerHTML = `<div><div class="hlc-empty-icon">${ICON.heart}</div><h2>No favorites yet</h2>
      <p>Press <b>Favorite</b> on anything in the spotlight, or the heart on any title, and it shows up here.</p></div>`
    tab.prepend(box)
  }

  /* ================================================================
     JellyLab extras — the things the big streaming apps don't do
     ================================================================ */

  /* -------------------------------------------------------- settings -- */
  const SETTINGS_KEY = 'jellylab'
  const DEFAULTS = { spoilers: true, ambient: true, autoplay: true, finish: true, accent: '', tonight: 60 }
  const ACCENTS = [
    ['', 'Server default', '', ''],
    ['crimson', 'Crimson', '229, 35, 59', '#ff4157'],
    ['ocean', 'Ocean', '56, 132, 255', '#6aa6ff'],
    ['emerald', 'Emerald', '16, 185, 129', '#34d399'],
    ['violet', 'Violet', '139, 92, 246', '#a78bfa'],
    ['amber', 'Amber', '245, 158, 11', '#fbbf24'],
    ['rose', 'Rose', '236, 72, 153', '#f472b6'],
  ]
  let settings = loadSettings()
  function loadSettings() {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') } } catch { return { ...DEFAULTS } }
  }
  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)) } catch {}
    applySettings()
  }
  function applySettings() {
    const r = document.documentElement
    const a = ACCENTS.find((x) => x[0] === settings.accent)
    if (a && a[2]) { r.style.setProperty('--hlc-rgb', a[2]); r.style.setProperty('--hlc-red-2', a[3]) }
    else { r.style.removeProperty('--hlc-rgb'); r.style.removeProperty('--hlc-red-2') }
    r.classList.toggle('hlc-no-ambient', !settings.ambient)
    r.classList.toggle('hlc-shield', !!settings.spoilers)
    r.classList.toggle('hlc-no-finish', !settings.finish)
    r.classList.toggle('hlc-no-auto', !settings.autoplay)
  }
  applySettings()

  /* ------------------------------------------------------ time helpers -- */
  const TICKS_PER_MIN = 6e8
  const minsOf = (ticks) => Math.max(1, Math.round((ticks || 0) / TICKS_PER_MIN))
  const fmtDur = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`)
  const clock = (d) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const doneBy = (m) => clock(new Date(Date.now() + m * 60000))
  const epCode = (it) => (it.ParentIndexNumber != null && it.IndexNumber != null ? `S${it.ParentIndexNumber} · E${it.IndexNumber}` : '')
  const uid = () => api().getCurrentUserId()
  const items = (q) => api().getItems(uid(), q).then((r) => r.Items || [])
  function ago(date) {
    const d = Math.floor((Date.now() - new Date(date).getTime()) / 864e5)
    return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 30 ? `${d} days ago` : d < 60 ? 'a month ago' : `${Math.floor(d / 30)} months ago`
  }
  const EXTRA = {
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    rewind: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4.5 6v6c0 4.4 3.2 7.6 7.5 9 4.3-1.4 7.5-4.6 7.5-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    dice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>',
    tv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="m9 2 3 4 3-4"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 3.5 5 6 5 11a5 5 0 0 1-10 0c0-2.3 1-3.8 2.2-5 .2 1.6.9 2.7 2 3.2C11 8.5 11.2 5 12 2z"/></svg>',
  }

  /* -------------------------------------------------------------- modal -- */
  function modal(cls, html) {
    closeModal()
    const wrap = document.createElement('div')
    wrap.className = 'hlc-modal-wrap'
    wrap.innerHTML = `<div class="hlc-modal ${cls}" role="dialog" aria-modal="true">${html}<button class="hlc-modal-x" aria-label="Close">${EXTRA.close}</button></div>`
    wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('.hlc-modal-x')) closeModal() })
    document.body.appendChild(wrap)
    requestAnimationFrame(() => wrap.classList.add('on'))
    return wrap.querySelector('.hlc-modal')
  }
  function closeModal() { document.querySelectorAll('.hlc-modal-wrap').forEach((m) => m.remove()) }

  /* ------------------------------------------------- recap ("Previously") -- */
  async function openRecap(seriesId) {
    const c = api()
    const box = modal('hlc-recap', '<div class="hlc-modal-load">Catching you up…</div>')
    try {
      const [series] = await items({ Ids: seriesId, Fields: 'Overview,BackdropImageTags,ImageTags' })
      const [last] = await items({ ParentId: seriesId, Recursive: true, IncludeItemTypes: 'Episode', Filters: 'IsPlayed', SortBy: 'DatePlayed', SortOrder: 'Descending', Limit: 1, Fields: 'Overview,UserData' })
      const nu = await c.getNextUpEpisodes({ UserId: uid(), SeriesId: seriesId, Limit: 1, Fields: 'Overview,UserData' })
      const next = nu && nu.Items && nu.Items[0]
      if (!box.isConnected) return
      const art = series ? img(series, 'Backdrop', { maxWidth: 1200 }) : ''
      const logo = series && hasLogo(series) ? `<img class="hlc-recap-logo" src="${img(series, 'Logo', { maxWidth: 500 })}" alt="${esc(series.Name)}">` : `<h2>${esc(series ? series.Name : '')}</h2>`
      box.innerHTML = `
        <div class="hlc-recap-art" style="background-image:url('${art}')"><div>${logo}<span class="hlc-kicker">${EXTRA.rewind} Previously on</span></div></div>
        <div class="hlc-recap-body">
          ${last ? `<div class="hlc-recap-block"><span class="hlc-kicker">Last time · ${esc(epCode(last))} · ${last.UserData && last.UserData.LastPlayedDate ? ago(last.UserData.LastPlayedDate) : ''}</span>
            <h3>${esc(last.Name)}</h3><p>${esc(last.Overview || 'No summary for this episode.')}</p></div>`
            : '<div class="hlc-recap-block"><span class="hlc-kicker">Fresh start</span><h3>You haven\'t watched any of this yet</h3><p>' + esc(series && series.Overview || '') + '</p></div>'}
          ${next ? `<div class="hlc-recap-block next"><span class="hlc-kicker">Up next · ${esc(epCode(next))}${next.RunTimeTicks ? ` · ${fmtDur(minsOf(next.RunTimeTicks))} · done by ${doneBy(minsOf(next.RunTimeTicks))}` : ''}</span>
            <h3>${esc(next.Name)}</h3><p class="hlc-blurred" title="Click to reveal">${esc(next.Overview || '')}</p></div>
            <div class="hlc-recap-actions"><button class="hlc-btn primary" data-play="${next.Id}">${ICON.play}Play ${esc(epCode(next).replace(/ /g, ''))}</button></div>` : ''}
        </div>
        <button class="hlc-modal-x" aria-label="Close">${EXTRA.close}</button>`
      box.querySelector('.hlc-blurred')?.addEventListener('click', (e) => e.currentTarget.classList.remove('hlc-blurred'))
      box.querySelector('[data-play]')?.addEventListener('click', () => { closeModal(); openDetails(next, true) })
    } catch (e) {
      box.innerHTML = `<div class="hlc-modal-load">Couldn't load the recap.</div><button class="hlc-modal-x" aria-label="Close">${EXTRA.close}</button>`
    }
  }

  /* ------------------------------------------------------ Lab Report -- */
  async function openStats() {
    const box = modal('hlc-stats', '<div class="hlc-modal-load">Crunching your numbers…</div>')
    try {
      const played = await items({ Recursive: true, IncludeItemTypes: 'Episode,Movie', Filters: 'IsPlayed', Fields: 'RunTimeTicks,Genres,SeriesId,SeriesName,UserData', EnableImages: false, Limit: 20000 })
      const resume = await items({ Recursive: true, IncludeItemTypes: 'Episode,Movie', Filters: 'IsResumable', Fields: 'RunTimeTicks,SeriesId,SeriesName,UserData', EnableImages: false, Limit: 500 })
      let minutes = 0
      for (const it of played) minutes += (it.RunTimeTicks || 0) / TICKS_PER_MIN
      for (const it of resume) minutes += ((it.UserData && it.UserData.PlaybackPositionTicks) || 0) / TICKS_PER_MIN
      const eps = played.filter((i) => i.Type === 'Episode')
      const movies = played.filter((i) => i.Type === 'Movie')
      const bySeries = new Map()
      for (const e of eps) { const k = e.SeriesId; if (!k) continue; const s = bySeries.get(k) || { name: e.SeriesName, n: 0, min: 0 }; s.n++; s.min += (e.RunTimeTicks || 0) / TICKS_PER_MIN; bySeries.set(k, s) }
      const topSeries = [...bySeries.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 3)
      // genres: series genres weighted by minutes, plus movie genres
      const genreMin = new Map()
      const seriesInfo = bySeries.size ? await items({ Ids: [...bySeries.keys()].slice(0, 200).join(','), Fields: 'Genres,BackdropImageTags,ImageTags' }) : []
      const sInfo = new Map(seriesInfo.map((s) => [s.Id, s]))
      for (const [id, s] of bySeries) for (const g of (sInfo.get(id) || {}).Genres || []) genreMin.set(g, (genreMin.get(g) || 0) + s.min)
      for (const m of movies) for (const g of m.Genres || []) genreMin.set(g, (genreMin.get(g) || 0) + (m.RunTimeTicks || 0) / TICKS_PER_MIN)
      const genres = [...genreMin.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)
      const gMax = genres.length ? genres[0][1] : 1
      // days you watched something (from the last time each title was played)
      const days = new Set()
      const hours = new Array(24).fill(0)
      const weekdays = new Array(7).fill(0)
      for (const it of [...played, ...resume]) {
        const lp = it.UserData && it.UserData.LastPlayedDate
        if (!lp) continue
        const d = new Date(lp)
        days.add(d.toDateString()); hours[d.getHours()]++; weekdays[d.getDay()]++
      }
      let streak = 0
      for (let i = 0; i < 400; i++) {
        const d = new Date(Date.now() - i * 864e5).toDateString()
        if (days.has(d)) streak++
        else if (i > 0 || !days.has(new Date(Date.now() - 864e5).toDateString())) { if (i > 0) break }
      }
      const sorted = [...days].map((d) => new Date(d).getTime()).sort((a, b) => a - b)
      let best = sorted.length ? 1 : 0, run = 1
      for (let i = 1; i < sorted.length; i++) { run = Math.round((sorted[i] - sorted[i - 1]) / 864e5) === 1 ? run + 1 : 1; best = Math.max(best, run) }
      const peakHour = hours.indexOf(Math.max(...hours))
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      const peakDay = dayNames[weekdays.indexOf(Math.max(...weekdays))]
      const persona = !played.length ? 'Just getting started' : peakHour >= 22 || peakHour < 4 ? 'Night owl' : peakHour < 12 ? 'Early bird' : peakHour < 18 ? 'Afternoon binger' : 'Prime-time regular'
      const h = Math.round(minutes / 60)
      if (!box.isConnected) return
      const top = topSeries[0] && sInfo.get(topSeries[0][0])
      box.innerHTML = `
        <div class="hlc-stats-head"${top ? ` style="--art:url('${img(top, 'Backdrop', { maxWidth: 1200 })}')"` : ''}>
          <span class="hlc-kicker">${EXTRA.chart} Your Lab Report · live, any day of the year</span>
          <div class="hlc-stats-big"><b>${minutes < 60 ? Math.round(minutes) : h.toLocaleString()}</b><span>${minutes < 60 ? 'minutes' : 'hours'} watched</span></div>
          <div class="hlc-stats-persona">${esc(persona)}${played.length ? ` · most at home on ${peakDay}s` : ''}</div>
        </div>
        <div class="hlc-stats-grid">
          <div class="hlc-tile"><b>${eps.length.toLocaleString()}</b><span>episodes</span></div>
          <div class="hlc-tile"><b>${movies.length.toLocaleString()}</b><span>movies</span></div>
          <div class="hlc-tile"><b>${bySeries.size}</b><span>shows started</span></div>
          <div class="hlc-tile hot"><b>${EXTRA.flame}${streak}</b><span>day streak · best ${best}</span></div>
        </div>
        <div class="hlc-stats-cols">
          <div><h4>Most binged</h4>${topSeries.length ? topSeries.map(([id, s], i) => `<a class="hlc-stat-row" href="#/details?id=${id}&serverId=${api().serverId()}"><span class="n">${i + 1}</span><span class="t">${esc(s.name)}</span><span class="v">${s.n} ep · ${fmtDur(Math.round(s.min))}</span></a>`).join('') : '<p class="hlc-muted">Nothing yet.</p>'}</div>
          <div><h4>Your genres</h4>${genres.length ? genres.map(([g, m]) => `<div class="hlc-bar-row"><span>${esc(g)}</span><i style="--w:${Math.max(8, Math.round((m / gMax) * 100))}%"></i><em>${fmtDur(Math.round(m))}</em></div>`).join('') : '<p class="hlc-muted">Nothing yet.</p>'}</div>
        </div>
        <button class="hlc-modal-x" aria-label="Close">${EXTRA.close}</button>`
      box.querySelectorAll('.hlc-stat-row').forEach((a) => a.addEventListener('click', closeModal))
    } catch (e) {
      box.innerHTML = `<div class="hlc-modal-load">Couldn't load your stats.</div><button class="hlc-modal-x" aria-label="Close">${EXTRA.close}</button>`
    }
  }

  /* ------------------------------------------------------ surprise me -- */
  async function surprise() {
    const [pick] = await items({ IncludeItemTypes: 'Series,Movie', Recursive: true, SortBy: 'Random', Filters: 'IsUnplayed', Limit: 1 })
    const [any] = pick ? [pick] : await items({ IncludeItemTypes: 'Series,Movie', Recursive: true, SortBy: 'Random', Limit: 1 })
    if (any) openDetails(any, false)
  }

  /* ---------------------------------------------------- settings panel -- */
  function settingsPanel(anchor) {
    const old = document.querySelector('.hlc-panel')
    if (old) { old.remove(); return }
    const p = document.createElement('div')
    p.className = 'hlc-panel'
    p.setAttribute('role', 'dialog')
    p.setAttribute('aria-label', 'JellyLab settings')
    const sw = (key, title, sub) => `<button class="hlc-opt" data-key="${key}" role="switch" aria-checked="${!!settings[key]}"><span><b>${title}</b><small>${sub}</small></span><i class="hlc-switch"></i></button>`
    p.innerHTML = `<div class="hlc-panel-head"><span class="hlc-panel-logo"></span><div><b>JellyLab</b><small>Your screen, your rules</small></div></div>
      ${sw('spoilers', 'Spoiler Shield', 'Blur episodes you haven\'t reached yet')}
      ${sw('ambient', 'Ambient light', 'The glow takes its colour from the artwork')}
      ${sw('autoplay', 'Moving spotlight', 'The spotlight turns by itself')}
      ${sw('finish', 'Done-by times', 'Show what time you\'d finish')}
      <div class="hlc-panel-label">Accent colour <small>(just for you)</small></div>
      <div class="hlc-swatches">${ACCENTS.map(([id, name, rgb]) => `<button class="hlc-swatch${settings.accent === id ? ' on' : ''}" data-accent="${id}" title="${name}" aria-label="${name}" style="${rgb ? `--c:rgb(${rgb})` : ''}"></button>`).join('')}</div>
      <div class="hlc-panel-links">
        <button data-go="stats">${EXTRA.chart}Your Lab Report</button>
        <button data-go="palette">${ICON.search}Quick jump<kbd>Ctrl K</kbd></button>
      </div>`
    p.addEventListener('click', (e) => {
      const opt = e.target.closest('.hlc-opt')
      if (opt) {
        settings[opt.dataset.key] = !settings[opt.dataset.key]
        opt.setAttribute('aria-checked', String(!!settings[opt.dataset.key]))
        saveSettings()
        if (opt.dataset.key === 'autoplay') restartTimer()
        if (opt.dataset.key === 'spoilers') shieldSeen = new WeakSet()
        schedule()
        return
      }
      const s = e.target.closest('[data-accent]')
      if (s) {
        settings.accent = s.dataset.accent
        p.querySelectorAll('.hlc-swatch').forEach((x) => x.classList.toggle('on', x === s))
        saveSettings()
        return
      }
      const go = e.target.closest('[data-go]')
      if (go) { p.remove(); go.dataset.go === 'stats' ? openStats() : openPalette('') }
    })
    document.body.appendChild(p)
    const r = anchor.getBoundingClientRect()
    p.style.top = Math.round(r.bottom + 10) + 'px'
    p.style.right = Math.max(12, Math.round(window.innerWidth - r.right)) + 'px'
    setTimeout(() => {
      const off = (e) => { if (!p.contains(e.target) && !anchor.contains(e.target)) { p.remove(); document.removeEventListener('pointerdown', off, true) } }
      document.addEventListener('pointerdown', off, true)
    })
  }
  function decorateTools() {
    const bar = document.querySelector('header.MuiAppBar-root .MuiToolbar-root')
    const search = bar && bar.querySelector('.hlc-search')
    if (!search || bar.querySelector('.hlc-gear') || document.documentElement.classList.contains('hlc-anon')) return
    const b = document.createElement('button')
    b.className = 'hlc-gear'
    b.title = 'JellyLab'
    b.setAttribute('aria-label', 'JellyLab settings')
    b.innerHTML = EXTRA.gear
    b.addEventListener('click', () => settingsPanel(b))
    search.after(b)
    // the header search box opens Quick jump instead
    const input = search.querySelector('input')
    input.addEventListener('focus', () => { const v = input.value; input.blur(); openPalette(v) })
    search.insertAdjacentHTML('beforeend', '<kbd class="hlc-kbd">Ctrl K</kbd>')
  }

  /* -------------------------------------------------- Quick jump (Ctrl K) -- */
  let pal = null
  function commands() {
    return [
      { label: 'Home', hint: 'Go', icon: EXTRA.home, run: () => { location.hash = '#/home' } },
      { label: 'Favorites', hint: 'Go', icon: ICON.heart, run: () => { location.hash = '#/home?tab=1' } },
      { label: 'Surprise me', hint: 'Something you haven\'t seen', icon: EXTRA.dice, run: surprise },
      { label: 'Your Lab Report', hint: 'Watch stats', icon: EXTRA.chart, run: openStats },
      { label: `Spoiler Shield: turn ${settings.spoilers ? 'off' : 'on'}`, hint: 'Setting', icon: EXTRA.shield, run: () => { settings.spoilers = !settings.spoilers; saveSettings(); shieldSeen = new WeakSet(); schedule() } },
      { label: 'Tonight: what fits in 30 minutes', hint: 'Home', icon: EXTRA.clock, run: () => goTonight(30) },
      { label: 'Tonight: what fits in an hour', hint: 'Home', icon: EXTRA.clock, run: () => goTonight(60) },
    ]
  }
  function goTonight(m) {
    settings.tonight = m; saveSettings()
    if (!/^#\/home(\?(?!.*tab=1).*)?$/.test(location.hash) && location.hash !== '#/') location.hash = '#/home'
    const t0 = Date.now()
    const t = setInterval(() => {
      const el = document.querySelector('.hlc-tonight')
      if (el) { clearInterval(t); renderTonight(el); el.scrollIntoView({ behavior: 'smooth', block: 'center' }) } else if (Date.now() - t0 > 8000) clearInterval(t)
    }, 200)
  }
  function openPalette(q) {
    if (document.documentElement.classList.contains('hlc-anon') || !api() || !api().getCurrentUserId()) return
    closePalette()
    const wrap = document.createElement('div')
    wrap.className = 'hlc-pal-wrap'
    wrap.innerHTML = `<div class="hlc-pal" role="dialog" aria-label="Quick jump">
      <div class="hlc-pal-in">${ICON.search}<input type="text" placeholder="Search your library or type a command…" aria-label="Search" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div>
      <div class="hlc-pal-list" role="listbox"></div>
      <div class="hlc-pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Shift</kbd>+<kbd>Enter</kbd> play</span><span class="r"><kbd>Ctrl</kbd>+<kbd>K</kbd> from anywhere</span></div></div>`
    document.body.appendChild(wrap)
    const input = wrap.querySelector('input')
    const list = wrap.querySelector('.hlc-pal-list')
    pal = { wrap, input, list, rows: [], sel: 0, seq: 0 }
    input.value = q || ''
    wrap.addEventListener('click', (e) => { if (e.target === wrap) closePalette() })
    input.addEventListener('input', () => refreshPalette())
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); closePalette() }
      else if (e.key === 'ArrowDown') { e.preventDefault(); movePal(1) }
      else if (e.key === 'ArrowUp') { e.preventDefault(); movePal(-1) }
      else if (e.key === 'Enter') { e.preventDefault(); runPal(pal.sel, e.shiftKey) }
    })
    list.addEventListener('click', (e) => { const r = e.target.closest('[data-i]'); if (r) runPal(+r.dataset.i, e.shiftKey) })
    list.addEventListener('mousemove', (e) => { const r = e.target.closest('[data-i]'); if (r && +r.dataset.i !== pal.sel) { pal.sel = +r.dataset.i; paintPal() } })
    requestAnimationFrame(() => { wrap.classList.add('on'); input.focus() })
    refreshPalette()
  }
  function closePalette() { if (pal) { pal.wrap.remove(); pal = null } }
  function movePal(d) { if (!pal || !pal.rows.length) return; pal.sel = (pal.sel + d + pal.rows.length) % pal.rows.length; paintPal(); pal.list.querySelector('.on')?.scrollIntoView({ block: 'nearest' }) }
  function paintPal() {
    pal.list.innerHTML = pal.rows.length ? pal.rows.map((r, i) => `<div class="hlc-pal-row${i === pal.sel ? ' on' : ''}" data-i="${i}" role="option" aria-selected="${i === pal.sel}">
      <span class="ic">${r.thumb ? `<img src="${r.thumb}" alt="" loading="lazy">` : r.icon}</span>
      <span class="tx"><b>${esc(r.label)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span><span class="hn">${esc(r.hint || '')}</span></div>`).join('')
      : '<div class="hlc-pal-empty">Nothing found. Try another word.</div>'
  }
  async function refreshPalette() {
    if (!pal) return
    const q = pal.input.value.trim()
    const ql = q.toLowerCase()
    const cmds = commands().filter((c) => !ql || c.label.toLowerCase().includes(ql))
    pal.rows = cmds
    pal.sel = 0
    paintPal()
    if (q.length < 2) return
    const seq = ++pal.seq
    await new Promise((r) => setTimeout(r, 140))
    if (!pal || seq !== pal.seq) return
    try {
      const found = await items({ SearchTerm: q, Recursive: true, IncludeItemTypes: 'Series,Movie,Episode,BoxSet', Limit: 8, Fields: 'ProductionYear,SeriesName,ImageTags', EnableImageTypes: 'Primary,Thumb' })
      if (!pal || seq !== pal.seq) return
      const c = api()
      const rows = found.map((it) => ({
        label: it.Name,
        sub: it.Type === 'Episode' ? `${it.SeriesName || ''} · ${epCode(it)}` : `${it.Type === 'Series' ? 'Series' : it.Type === 'BoxSet' ? 'Collection' : 'Movie'}${it.ProductionYear ? ' · ' + it.ProductionYear : ''}`,
        hint: 'Open',
        thumb: it.ImageTags && it.ImageTags.Primary ? c.getImageUrl(it.Id, { type: 'Primary', maxHeight: 96, tag: it.ImageTags.Primary }) : '',
        icon: it.Type === 'Movie' ? EXTRA.film : EXTRA.tv,
        run: (play) => openDetails(it, play),
      }))
      rows.push({ label: `See all results for “${q}”`, hint: 'Search', icon: ICON.search, run: () => { location.hash = '#/search?query=' + encodeURIComponent(q) } })
      pal.rows = [...rows, ...cmds]
      pal.sel = 0
      paintPal()
    } catch {}
  }
  function runPal(i, play) {
    const r = pal && pal.rows[i]
    if (!r) return
    closePalette()
    r.run(play)
  }
  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName) || (document.activeElement && document.activeElement.isContentEditable)
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal ? closePalette() : openPalette('') }
    else if (e.key === '/' && !typing && !pal && !document.querySelector('.videoPlayerContainer:not(.hide)')) { e.preventDefault(); openPalette('') }
    else if (e.key === 'Escape' && document.querySelector('.hlc-modal-wrap')) closeModal()
  }, true)

  /* ----------------------------------------------------------- Tonight -- */
  const BUDGETS = [[30, '30 min'], [60, '1 hour'], [120, '2 hours'], [240, 'All evening']]
  let tonightData = null // { at, resume, next, movies }
  async function loadTonight() {
    if (tonightData && Date.now() - tonightData.at < 60000) return tonightData
    const c = api()
    const F = 'RunTimeTicks,UserData,SeriesId,SeriesName,ParentIndexNumber,IndexNumber,ParentBackdropItemId,ParentBackdropImageTags,BackdropImageTags,ImageTags'
    const [resume, next, movies] = await Promise.all([
      c.getResumableItems(uid(), { Limit: 12, MediaTypes: 'Video', Fields: F, EnableImageTypes: 'Primary,Backdrop,Thumb' }).then((r) => r.Items || []).catch(() => []),
      c.getNextUpEpisodes({ UserId: uid(), Limit: 16, Fields: F, EnableImageTypes: 'Primary,Backdrop,Thumb' }).then((r) => r.Items || []).catch(() => []),
      items({ IncludeItemTypes: 'Movie', Recursive: true, Filters: 'IsUnplayed', SortBy: 'Random', Limit: 40, Fields: F }).catch(() => []),
    ])
    tonightData = { at: Date.now(), resume, next, movies }
    return tonightData
  }
  function artOf(it, w) {
    const c = api()
    if (it.ParentBackdropItemId && it.ParentBackdropImageTags && it.ParentBackdropImageTags.length) return c.getImageUrl(it.ParentBackdropItemId, { type: 'Backdrop', tag: it.ParentBackdropImageTags[0], maxWidth: w })
    return img(it, 'Thumb', { maxWidth: w })
  }
  function tonightPicks(budget, d) {
    const out = []
    const seen = new Set()
    for (const it of d.resume) {
      const left = minsOf((it.RunTimeTicks || 0) - ((it.UserData && it.UserData.PlaybackPositionTicks) || 0))
      if (!it.RunTimeTicks || left > budget) continue
      seen.add(it.SeriesId || it.Id)
      out.push({ it, tag: 'Pick up where you left off', title: it.SeriesName || it.Name, sub: it.SeriesName ? `${epCode(it)} · ${fmtDur(left)} left` : `${fmtDur(left)} left`, min: left })
    }
    for (const it of d.next) {
      if (seen.has(it.SeriesId)) continue
      const m = minsOf(it.RunTimeTicks)
      if (!it.RunTimeTicks || m > budget) continue
      const n = Math.max(1, Math.min(12, Math.floor(budget / m)))
      seen.add(it.SeriesId)
      out.push({ it, tag: n > 1 ? `${n} episodes fit` : 'Next episode', title: it.SeriesName || it.Name, sub: `${epCode(it)} · ${fmtDur(m)} each`, min: n * m, series: it.SeriesId })
    }
    const movies = d.movies.filter((it) => it.RunTimeTicks && minsOf(it.RunTimeTicks) <= budget).sort((a, b) => b.RunTimeTicks - a.RunTimeTicks)
    for (const it of movies.slice(0, 4)) out.push({ it, tag: 'A whole movie', title: it.Name, sub: fmtDur(minsOf(it.RunTimeTicks)), min: minsOf(it.RunTimeTicks) })
    return out.slice(0, 10)
  }
  async function renderTonight(el) {
    const budget = settings.tonight || 60
    el.querySelectorAll('.hlc-tn-chip').forEach((b) => b.classList.toggle('on', +b.dataset.m === budget))
    const row = el.querySelector('.hlc-tn-row')
    let d
    try { d = await loadTonight() } catch { return }
    const picks = tonightPicks(budget, d)
    row.innerHTML = picks.length ? picks.map((p, i) => `
      <div class="hlc-tn-card" data-i="${i}" tabindex="0" role="button" aria-label="${esc(p.title)}">
        <img src="${artOf(p.it, 640)}" alt="" loading="lazy">
        <span class="hlc-tn-tag">${esc(p.tag)}</span>
        ${p.series ? `<button class="hlc-tn-recap" data-recap="${p.series}" title="Previously on…">${EXTRA.rewind}Recap</button>` : ''}
        <span class="hlc-tn-play">${ICON.play}</span>
        <div class="hlc-tn-info"><b>${esc(p.title)}</b><span>${esc(p.sub)}</span><em>${EXTRA.clock}Done by ${doneBy(p.min)}</em></div>
      </div>`).join('')
      : `<div class="hlc-tn-empty">${EXTRA.clock}<span>Nothing fits in ${BUDGETS.find((b) => b[0] === budget)?.[1] || fmtDur(budget)}. Try a longer slot.</span></div>`
    row.onclick = (e) => {
      const rc = e.target.closest('[data-recap]')
      if (rc) { e.stopPropagation(); openRecap(rc.dataset.recap); return }
      const card = e.target.closest('.hlc-tn-card')
      if (card) { const p = picks[+card.dataset.i]; openDetails(p.it, true) }
    }
    row.onkeydown = (e) => { if (e.key === 'Enter') { const card = e.target.closest('.hlc-tn-card'); if (card) openDetails(picks[+card.dataset.i].it, true) } }
  }
  let tonightEl = null
  async function ensureTonight(host) {
    if (tonightEl && host.contains(tonightEl)) return
    const el = document.createElement('section')
    el.className = 'hlc-tonight verticalSection'
    el.innerHTML = `<div class="hlc-tn-head padded-left padded-right">
        <div><h2 class="hlc-h">${EXTRA.clock}Tonight</h2><p>How much time have you got? Here's what fits, and when you'll be done.</p></div>
        <div class="hlc-tn-chips" role="radiogroup" aria-label="Time you have">${BUDGETS.map(([m, l]) => `<button class="hlc-tn-chip" data-m="${m}" role="radio">${l}</button>`).join('')}</div>
      </div><div class="hlc-tn-row padded-left padded-right"></div>`
    el.querySelector('.hlc-tn-chips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-m]')
      if (!b) return
      settings.tonight = +b.dataset.m
      saveSettings()
      renderTonight(el)
    })
    const hero = host.querySelector(':scope > .hlc-flow')
    if (hero) hero.after(el); else host.prepend(el)
    tonightEl = el
    renderTonight(el)
  }

  /* -------------------------------------------- done-by + show progress -- */
  const cardSeen = new WeakSet()
  let cardQueue = new Map() // id -> [cards]
  let cardTimer = 0
  function scanCards() {
    for (const card of document.querySelectorAll('.card[data-id]')) {
      if (cardSeen.has(card)) continue
      cardSeen.add(card)
      const type = card.getAttribute('data-type')
      if (!/^(Episode|Movie|Series|Video)$/.test(type || '')) continue
      if (type !== 'Series' && !card.querySelector('.itemProgressBar')) continue
      const id = card.getAttribute('data-id')
      const list = cardQueue.get(id) || []
      list.push(card)
      cardQueue.set(id, list)
    }
    if (cardQueue.size && !cardTimer) cardTimer = setTimeout(flushCards, 250)
  }
  async function flushCards() {
    cardTimer = 0
    const batch = cardQueue
    cardQueue = new Map()
    const ids = [...batch.keys()]
    for (let i = 0; i < ids.length; i += 60) {
      let got
      try { got = await items({ Ids: ids.slice(i, i + 60).join(','), Fields: 'RunTimeTicks,RecursiveItemCount,UserData', EnableImages: false }) } catch { continue }
      for (const it of got) {
        for (const card of batch.get(it.Id) || []) {
          const box = card.querySelector('.cardScalable')
          if (!box || box.querySelector('.hlc-left, .hlc-sprog')) continue
          const ud = it.UserData || {}
          if (it.Type === 'Series') {
            const total = it.RecursiveItemCount || 0
            const left = ud.UnplayedItemCount
            if (!total || left == null || left >= total || left <= 0) continue
            const seen = total - left
            box.insertAdjacentHTML('beforeend', `<div class="hlc-sprog" title="${seen} of ${total} episodes watched"><i style="width:${Math.round((seen / total) * 100)}%"></i><span>${seen}/${total}</span></div>`)
          } else if (ud.PlaybackPositionTicks && it.RunTimeTicks) {
            const left = minsOf(it.RunTimeTicks - ud.PlaybackPositionTicks)
            box.insertAdjacentHTML('beforeend', `<div class="hlc-left">${EXTRA.clock}<span>${fmtDur(left)} left</span><em> · done ${doneBy(left)}</em></div>`)
          }
        }
      }
    }
  }

  /* ----------------------------------------------------- Spoiler Shield -- */
  let shieldSeen = new WeakSet()
  let shieldTimer = 0
  const nextUpCache = new Map()
  function scanSpoilers() {
    if (!settings.spoilers) { document.querySelectorAll('.hlc-spoil').forEach((e) => e.classList.remove('hlc-spoil')); return }
    const page = document.querySelector('.itemDetailPage:not(.hide)')
    if (!page) return
    const els = [...page.querySelectorAll('.listItem[data-id], .card[data-id][data-type="Episode"]')].filter((e) => !shieldSeen.has(e))
    if (!els.length) return
    els.forEach((e) => shieldSeen.add(e))
    clearTimeout(shieldTimer)
    shieldTimer = setTimeout(() => applyShield(page), 150)
  }
  async function applyShield(page) {
    const els = [...page.querySelectorAll('.listItem[data-id], .card[data-id][data-type="Episode"]')]
    const ids = [...new Set(els.map((e) => e.getAttribute('data-id')))]
    if (!ids.length) return
    let eps
    try { eps = (await items({ Ids: ids.slice(0, 200).join(','), Fields: 'UserData,SeriesId,ParentIndexNumber,IndexNumber', EnableImages: false })).filter((i) => i.Type === 'Episode') } catch { return }
    const bySeries = new Map()
    for (const e of eps) { const l = bySeries.get(e.SeriesId) || []; l.push(e); bySeries.set(e.SeriesId, l) }
    const hide = new Set()
    for (const [sid, list] of bySeries) {
      let next = nextUpCache.get(sid)
      if (next === undefined) {
        try { const r = await api().getNextUpEpisodes({ UserId: uid(), SeriesId: sid, Limit: 1 }); next = (r.Items && r.Items[0]) || null } catch { next = null }
        nextUpCache.set(sid, next)
        setTimeout(() => nextUpCache.delete(sid), 60000)
      }
      const key = (e) => (e.ParentIndexNumber || 0) * 10000 + (e.IndexNumber || 0)
      const unplayed = list.filter((e) => !(e.UserData && e.UserData.Played)).sort((a, b) => key(a) - key(b))
      const allowed = next ? key(next) : unplayed.length ? key(unplayed[0]) : 0
      for (const e of unplayed) if (key(e) > allowed) hide.add(e.Id)
    }
    for (const el of els) {
      const on = hide.has(el.getAttribute('data-id')) && !el.classList.contains('hlc-revealed')
      el.classList.toggle('hlc-spoil', on)
      if (on && !el.querySelector('.hlc-spoil-tag')) {
        const host = el.querySelector('.listItemImage, .cardScalable')
        if (host) {
          host.insertAdjacentHTML('beforeend', `<button class="hlc-spoil-tag" title="Show this episode"><span>${EXTRA.shield}Spoiler shield · show</span></button>`)
          host.querySelector('.hlc-spoil-tag').addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); el.classList.add('hlc-revealed'); el.classList.remove('hlc-spoil') }, true)
        }
      }
    }
  }

  /* ------------------------------------------------------ Ambient light -- */
  let ambientEl = null
  const colorCache = new Map()
  function ambientLayer() {
    if (!ambientEl) {
      ambientEl = document.createElement('div')
      ambientEl.className = 'hlc-ambient'
      ambientEl.setAttribute('aria-hidden', 'true')
      document.body.prepend(ambientEl)
    }
    return ambientEl
  }
  function artColor(src) {
    if (colorCache.has(src)) return Promise.resolve(colorCache.get(src))
    return new Promise((resolve) => {
      const im = new Image()
      im.crossOrigin = 'anonymous'
      im.onload = () => {
        try {
          const cv = document.createElement('canvas')
          cv.width = 24; cv.height = 14
          const g = cv.getContext('2d', { willReadFrequently: true })
          g.drawImage(im, 0, 0, 24, 14)
          const px = g.getImageData(0, 0, 24, 14).data
          let r = 0, gg = 0, b = 0, w = 0
          for (let i = 0; i < px.length; i += 4) {
            const R = px[i], G = px[i + 1], B = px[i + 2]
            const mx = Math.max(R, G, B), mn = Math.min(R, G, B)
            const sat = mx ? (mx - mn) / mx : 0
            const wt = sat * sat * (mx / 255) + 0.01
            r += R * wt; gg += G * wt; b += B * wt; w += wt
          }
          let c = [r / w, gg / w, b / w]
          const mx = Math.max(...c) || 1
          c = c.map((v) => Math.round(Math.min(255, (v / mx) * 235))) // as bright as it gets, same hue
          colorCache.set(src, c)
          resolve(c)
        } catch { resolve(null) }
      }
      im.onerror = () => resolve(null)
      im.src = src
    })
  }
  async function updateAmbient() {
    const layer = ambientLayer()
    const home = !!homeContainer()
    document.documentElement.classList.toggle('hlc-at-home', home)
    if (!home || !flow) return
    const art = flow.el.querySelector('.hlc-card.is-center .hlc-art')
    if (!art || layer.dataset.src === art.src) return
    layer.dataset.src = art.src
    const c = await artColor(art.src)
    if (c && layer.dataset.src === art.src) {
      layer.style.color = `rgb(${c.join(',')})`
      flow.el.style.setProperty('--hlc-amb', c.join(', '))
    }
  }

  /* --------------------------------------- drag any row with the mouse -- */
  // Phones already swipe; this lets a mouse grab a row and throw it, too.
  const ROW_SEL = '.hlc-top-scroll, .hlc-tn-row, .emby-scroller, .itemsContainer.scrollX, .scrollX'
  let rowDrag = null
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    const row = e.target.closest(ROW_SEL)
    if (!row || row.closest('.hlc-flow') || row.scrollWidth <= row.clientWidth + 4) return
    rowDrag = { row, x: e.clientX, left: row.scrollLeft, moved: false, pts: [[e.clientX, performance.now()]] }
  }, true)
  document.addEventListener('pointermove', (e) => {
    if (!rowDrag) return
    const dx = e.clientX - rowDrag.x
    if (!rowDrag.moved) {
      if (Math.abs(dx) < 6) return
      rowDrag.moved = true
      rowDrag.row.classList.add('hlc-grabbing')
      rowDrag.snap = rowDrag.row.style.scrollSnapType
      rowDrag.row.style.scrollSnapType = 'none'
      rowDrag.row.style.scrollBehavior = 'auto'
    }
    rowDrag.row.scrollLeft = rowDrag.left - dx
    rowDrag.pts.push([e.clientX, performance.now()])
    if (rowDrag.pts.length > 6) rowDrag.pts.shift()
  }, true)
  document.addEventListener('pointerup', () => {
    const d = rowDrag
    rowDrag = null
    if (!d || !d.moved) return
    d.row.classList.remove('hlc-grabbing')
    // swallow the click that ends a drag, so letting go doesn't open a title
    const stop = (ev) => { ev.preventDefault(); ev.stopPropagation() }
    window.addEventListener('click', stop, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', stop, true), 80)
    const [x0, t0] = d.pts[0], [x1, t1] = d.pts[d.pts.length - 1]
    let v = t1 > t0 ? (x1 - x0) / (t1 - t0) : 0
    const glide = () => {
      if (Math.abs(v) < 0.02) { d.row.style.scrollSnapType = d.snap || ''; d.row.style.scrollBehavior = ''; return }
      d.row.scrollLeft -= v * 16
      v *= 0.94
      requestAnimationFrame(glide)
    }
    requestAnimationFrame(glide)
  }, true)
  document.addEventListener('dragstart', (e) => { if (e.target.closest && e.target.closest(ROW_SEL + ', .hlc-flow')) e.preventDefault() }, true)

  /* ------------------------------------------------------------- loop -- */
  let queued = false
  function tick() {
    queued = false
    try { decorateHeader(); decorateTools() } catch (e) { console.warn('[hlc] header', e) }
    ensureHome()
    try { checkFavorites(); alignTop() } catch (e) { console.warn('[hlc] favorites', e) }
    try { scanCards(); scanSpoilers(); updateAmbient() } catch (e) { console.warn('[hlc] extras', e) }
    const host = homeContainer()
    if (host && flow && host.contains(flow.el) && !(tonightEl && host.contains(tonightEl))) ensureTonight(host).catch((e) => console.warn('[hlc] tonight', e))
  }
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(tick) } }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true })
  window.addEventListener('hashchange', schedule)
  window.addEventListener('resize', () => requestAnimationFrame(() => { layout(); alignTop() }))
  schedule()
})()
