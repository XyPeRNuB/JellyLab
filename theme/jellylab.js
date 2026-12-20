/* JellyLab — top bar, 3D hero carousel and a Top 10 row for the Jellyfin web client.
   https://github.com/XyPeRNuB/JellyLab */
(function () {
  'use strict'
  if (window.__hlcLoaded) return
  window.__hlcLoaded = true
  document.documentElement.classList.add('hlc-on')

  // <script src=".../jellylab.js" data-brand="MY SERVER"> sets the name next to the logo
  const BRAND = (document.currentScript && document.currentScript.dataset.brand) || 'JELLYLAB'
  const COUNT = 8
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
  const FIELDS = 'BackdropImageTags,Overview,Genres,ProductionYear,RunTimeTicks,ChildCount,OfficialRating,CommunityRating,ImageTags,UserData,ParentBackdropImageTags'
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
  const api = () => window.ApiClient

  /* ------------------------------------------------------------ header -- */
  function decorateHeader() {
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
        box.innerHTML = ICON.search + '<input type="search" placeholder="Search titles, genres, people…" aria-label="Search">'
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

  async function heroItems() {
    const c = api()
    const uid = c.getCurrentUserId()
    const key = 'hlc-hero-' + uid
    let ids = null
    try { ids = JSON.parse(sessionStorage.getItem(key) || 'null') } catch {}
    if (ids && ids.length) {
      const r = await c.getItems(uid, { Ids: ids.join(','), Fields: FIELDS })
      const byId = new Map(r.Items.map((i) => [i.Id, i]))
      const items = ids.map((id) => byId.get(id)).filter(Boolean)
      if (items.length >= 3) return items
    }
    const r = await c.getItems(uid, {
      IncludeItemTypes: 'Series,Movie', Recursive: true, SortBy: 'Random', Limit: COUNT,
      ImageTypes: 'Backdrop', Fields: FIELDS, EnableImageTypes: 'Primary,Logo,Backdrop,Thumb',
    })
    try { sessionStorage.setItem(key, JSON.stringify(r.Items.map((i) => i.Id))) } catch {}
    return r.Items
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
        <span class="hlc-badge">Spotlight · ${kind}${genre}</span>
        ${logo ? `<img class="hlc-logo-img" src="${logo}" alt="${esc(it.Name)}" draggable="false">` : `<div class="hlc-title">${esc(it.Name)}</div>`}
        <div class="hlc-chips">${chips(it)}</div>
        ${it.Overview ? `<div class="hlc-overview">${esc(it.Overview)}</div>` : ''}
        <div class="hlc-actions">
          <button class="hlc-btn primary" data-act="play">${ICON.play}Watch now</button>
          <button class="hlc-btn${fav ? ' is-fav' : ''}" data-act="fav">${fav ? ICON.check : ICON.plus}Favorite</button>
          <button class="hlc-btn more" data-act="info">${ICON.info}More info</button>
        </div>
      </div>
      <div class="hlc-progress"></div>
    </div>`
  }

  function layout() {
    if (!flow) return
    const { el, items, idx } = flow
    const n = items.length
    const card = el.querySelector('.hlc-card')
    const w = card ? card.offsetWidth : 800
    const narrow = window.innerWidth <= 800
    el.querySelectorAll('.hlc-card').forEach((c) => {
      const i = +c.dataset.i
      let d = i - idx
      if (d > n / 2) d -= n
      if (d < -n / 2) d += n
      const a = Math.abs(d)
      const s = Math.sign(d)
      let x = 0, scale = 1, rot = 0, z = 0
      if (a === 1) { x = s * w * (narrow ? 0.78 : 0.66); scale = 0.8; rot = -s * 24; z = -120 }
      else if (a === 2) { x = s * w * (narrow ? 1.3 : 1.06); scale = 0.66; rot = -s * 32; z = -260 }
      else if (a > 2) { x = s * w * 1.3; scale = 0.5; rot = -s * 36; z = -400 }
      c.style.transform = `translate3d(${x}px, 0, ${z}px) rotateY(${rot}deg) scale(${scale})`
      c.style.zIndex = String(30 - a * 2)
      c.style.opacity = a > 2 ? '0' : '1'
      c.style.filter = a === 0 ? 'none' : `brightness(${a === 1 ? 0.55 : 0.32}) saturate(.85)`
      c.style.pointerEvents = a > 2 ? 'none' : ''
      c.classList.toggle('is-center', a === 0)
      // restart the progress bar on the new centre card
      const p = c.querySelector('.hlc-progress')
      if (p && a === 0) { p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '' }
    })
    el.querySelectorAll('.hlc-dot').forEach((dot, i) => dot.classList.toggle('on', i === idx))
  }
  function go(to) {
    if (!flow) return
    const n = flow.items.length
    flow.idx = ((to % n) + n) % n
    layout()
    restartTimer()
  }
  function restartTimer() {
    if (!flow) return
    clearTimeout(flow.timer)
    flow.timer = setTimeout(function next() {
      if (!flow || !document.body.contains(flow.el)) return
      if (flow.hover || document.hidden) { flow.timer = setTimeout(next, 600); return }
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
      openDetails(it, act === 'play')
    })
    el.addEventListener('mouseenter', () => { flow.hover = true; el.classList.add('is-paused') })
    el.addEventListener('mouseleave', () => { flow.hover = false; el.classList.remove('is-paused') })
    let sx = null
    el.addEventListener('pointerdown', (e) => { if (e.button === 0) { sx = e.clientX; flow.dragged = false } })
    window.addEventListener('pointerup', (e) => {
      if (sx == null || !flow) return
      const dx = e.clientX - sx
      sx = null
      if (Math.abs(dx) > 45) { flow.dragged = true; go(flow.idx + (dx < 0 ? 1 : -1)); setTimeout(() => flow && (flow.dragged = false), 50) }
    })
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

  /* ------------------------------------------------------------- loop -- */
  let queued = false
  function tick() {
    queued = false
    try { decorateHeader() } catch (e) { console.warn('[hlc] header', e) }
    ensureHome()
    try { checkFavorites(); alignTop() } catch (e) { console.warn('[hlc] favorites', e) }
  }
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(tick) } }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true })
  window.addEventListener('hashchange', schedule)
  window.addEventListener('resize', () => requestAnimationFrame(() => { layout(); alignTop() }))
  schedule()
})()
