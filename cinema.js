/* Home Lab Cinema — top bar touches + poster carousel on the Jellyfin home page (2026-12-20). */
(function () {
  'use strict'
  if (window.__hlcLoaded) return
  window.__hlcLoaded = true
  document.documentElement.classList.add('hlc-on')

  const COUNT = 8
  const AUTOPLAY_MS = 7000
  const ICON = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    tri: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15 6v12L6 12z"/></svg>',
    triR: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 6v12l9-6z"/></svg>',
  }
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
      // a "Home" pill (the brand link already goes home, but the reference has one in the middle)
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
        if (a.classList.contains('hlc-home')) on = /^#\/(home)?(\?(?!.*tab=1)|$)/.test(hash) || hash === '#/'
        else on = href !== '#/' && hash.startsWith(href.split('&')[0])
        a.classList.toggle('hlc-active', !!on)
      }
    }
    if (!bar.querySelector(':scope > .hlc-logo')) {
      const logo = document.createElement('a')
      logo.className = 'hlc-logo'
      logo.href = '#/home'
      logo.setAttribute('aria-label', 'Home')
      logo.innerHTML = '<span>HOME LAB</span>'
      bar.prepend(logo)
    }
    if (!bar.querySelector('.hlc-search')) {
      const searchLink = bar.querySelector('a[aria-label="Search"]')
      if (searchLink) {
        const box = document.createElement('label')
        box.className = 'hlc-search'
        box.innerHTML = ICON.search + '<input type="search" placeholder="Search" aria-label="Search">'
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

  /* ---------------------------------------------------------- carousel -- */
  let flow = null // { el, items, idx, timer }
  let loading = false

  function homeContainer() {
    const page = document.querySelector('.homePage:not(.hide)')
    if (!page) return null
    const tab = page.querySelector('.tabContent.is-active, #homeTab')
    if (!tab || tab.getAttribute('data-index') === '1') return null // favorites tab
    return tab.querySelector('.homeSectionsContainer')
  }

  async function fetchItems() {
    const c = api()
    const uid = c.getCurrentUserId()
    const cacheKey = 'hlc-flow-' + uid
    let ids = null
    try { ids = JSON.parse(sessionStorage.getItem(cacheKey) || 'null') } catch {}
    const fields = 'BackdropImageTags,Overview,Genres,ProductionYear,RunTimeTicks,ChildCount,ImageTags,UserData,PrimaryImageAspectRatio'
    let items
    if (ids && ids.length) {
      const r = await c.getItems(uid, { Ids: ids.join(','), Fields: fields })
      const byId = new Map(r.Items.map((i) => [i.Id, i]))
      items = ids.map((id) => byId.get(id)).filter(Boolean)
    }
    if (!items || items.length < 3) {
      const r = await c.getItems(uid, {
        IncludeItemTypes: 'Series,Movie', Recursive: true, SortBy: 'Random', Limit: COUNT,
        ImageTypes: 'Primary', Fields: fields, EnableImageTypes: 'Primary,Logo,Backdrop',
      })
      items = r.Items
      try { sessionStorage.setItem(cacheKey, JSON.stringify(items.map((i) => i.Id))) } catch {}
    }
    return items
  }

  function meta(it) {
    const bits = []
    if (it.ProductionYear) bits.push(it.ProductionYear)
    if (it.Genres && it.Genres.length) bits.push(it.Genres.slice(0, 3).join(' / '))
    if (it.Type === 'Movie' && it.RunTimeTicks) {
      const m = Math.round(it.RunTimeTicks / 6e8)
      bits.push(m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`)
    } else if (it.Type === 'Series' && it.ChildCount) bits.push(it.ChildCount + (it.ChildCount === 1 ? ' season' : ' seasons'))
    return bits.map(esc).join(' &nbsp;•&nbsp; ')
  }

  function cardHtml(it, i) {
    const c = api()
    const tags = it.ImageTags || {}
    const logo = tags.Logo ? c.getImageUrl(it.Id, { type: 'Logo', maxWidth: 600, tag: tags.Logo }) : null
    // clean art + logo when we have both (posters usually have the title printed on them already)
    const bd = logo && it.BackdropImageTags && it.BackdropImageTags.length
    const art = bd
      ? c.getImageUrl(it.Id, { type: 'Backdrop', index: 0, maxWidth: 1400, quality: 90, tag: it.BackdropImageTags[0] })
      : c.getImageUrl(it.Id, { type: 'Primary', maxHeight: 900, quality: 90, tag: tags.Primary })
    const fav = it.UserData && it.UserData.IsFavorite
    return `<div class="hlc-card" data-i="${i}" role="group" aria-label="${esc(it.Name)}">
      <div class="hlc-card-inner">
        <img class="hlc-poster${bd ? ' is-backdrop' : ''}" src="${art}" alt="" loading="${i < 3 ? 'eager' : 'lazy'}" draggable="false">
        <span class="hlc-hint"></span>
        <div class="hlc-card-info">
          ${bd ? `<img class="hlc-card-logo" src="${logo}" alt="${esc(it.Name)}" draggable="false">` : ''}
          <div class="hlc-card-meta">${meta(it)}</div>
          <div class="hlc-card-actions">
            <button class="hlc-btn primary" data-act="play">${ICON.play}Play</button>
            <button class="hlc-btn${fav ? ' is-fav' : ''}" data-act="fav">${fav ? ICON.check : ICON.plus}My List</button>
          </div>
        </div>
      </div>
    </div>`
  }

  function layout() {
    if (!flow) return
    const { el, items, idx } = flow
    const n = items.length
    const w = el.querySelector('.hlc-card')?.offsetWidth || 300
    const narrow = window.innerWidth <= 700
    el.querySelectorAll('.hlc-card').forEach((card) => {
      const i = +card.dataset.i
      let d = i - idx
      if (d > n / 2) d -= n
      if (d < -n / 2) d += n
      const a = Math.abs(d)
      const scale = a === 0 ? 1 : a === 1 ? 0.84 : 0.7
      const x = d === 0 ? 0 : Math.sign(d) * (w * (narrow ? 0.62 : 0.74) + (a - 1) * w * (narrow ? 0.4 : 0.5))
      const y = a === 0 ? 0 : a === 1 ? w * 0.09 : w * 0.17
      card.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`
      card.style.zIndex = String(20 - a)
      card.style.opacity = a > 2 ? '0' : '1'
      card.style.filter = a === 0 ? 'none' : `brightness(${a === 1 ? 0.62 : 0.4}) saturate(.9)`
      card.style.pointerEvents = a > 2 ? 'none' : ''
      card.classList.toggle('is-center', a === 0)
      card.classList.toggle('is-near', a === 1)
      const hint = card.querySelector('.hlc-hint')
      if (hint) hint.innerHTML = a === 1 ? (d < 0 ? ICON.tri + 'Previous' : 'Next' + ICON.triR) : ''
    })
    el.querySelectorAll('.hlc-dot').forEach((dot, i) => dot.classList.toggle('on', i === idx))
    const cnt = el.querySelector('.hlc-count')
    if (cnt) cnt.innerHTML = `${String(idx + 1).padStart(2, '0')} <span>/ ${String(n).padStart(2, '0')}</span>`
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
    clearInterval(flow.timer)
    flow.timer = setInterval(() => {
      if (!flow || flow.hover || document.hidden || !document.body.contains(flow.el)) return
      go(flow.idx + 1)
    }, AUTOPLAY_MS)
  }

  function openDetails(it, autoplay) {
    location.hash = `#/details?id=${it.Id}&serverId=${api().serverId()}`
    if (!autoplay) return
    const t0 = Date.now()
    const tick = setInterval(() => {
      const btn = document.querySelector('.itemDetailPage:not(.hide) .mainDetailButtons .btnPlay:not(.hide), .itemDetailPage:not(.hide) .mainDetailButtons .btnResume:not(.hide)')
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
    btn.innerHTML = (fav ? ICON.check : ICON.plus) + 'My List'
  }

  function bind(el) {
    el.addEventListener('click', (e) => {
      const card = e.target.closest('.hlc-card')
      if (e.target.closest('.hlc-arrow.prev')) return go(flow.idx - 1)
      if (e.target.closest('.hlc-arrow.next')) return go(flow.idx + 1)
      const dot = e.target.closest('.hlc-dot')
      if (dot) return go(+dot.dataset.i)
      if (!card || flow.dragged) return
      const i = +card.dataset.i
      const it = flow.items[i]
      if (i !== flow.idx) return go(i)
      const act = e.target.closest('[data-act]')?.dataset.act
      if (act === 'fav') return toggleFav(it, e.target.closest('[data-act]'))
      openDetails(it, act === 'play')
    })
    el.addEventListener('mouseenter', () => (flow.hover = true))
    el.addEventListener('mouseleave', () => (flow.hover = false))
    // swipe / drag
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

  async function ensureFlow() {
    const host = homeContainer()
    if (!host || !api() || !api().getCurrentUserId || !api().getCurrentUserId()) return
    if (flow && host.contains(flow.el)) return
    if (loading) return
    loading = true
    try {
      const items = await fetchItems()
      if (!items || items.length < 3 || !homeContainer()) return
      const el = document.createElement('section')
      el.className = 'hlc-flow'
      el.setAttribute('aria-label', 'Featured')
      el.innerHTML = `<div class="hlc-flow-glow"></div>
        <button class="hlc-arrow prev" aria-label="Previous">${ICON.left}</button>
        <div class="hlc-flow-stage">${items.map(cardHtml).join('')}</div>
        <button class="hlc-arrow next" aria-label="Next">${ICON.right}</button>
        <div class="hlc-flow-foot">
          <div class="hlc-dots">${items.map((_, i) => `<button class="hlc-dot" data-i="${i}" aria-label="Item ${i + 1}"></button>`).join('')}</div>
          <div class="hlc-count"></div>
          <div class="hlc-tip">← Swipe or click neighbor posters to navigate →</div>
        </div>`
      const target = homeContainer()
      if (flow) clearInterval(flow.timer)
      target.prepend(el)
      flow = { el, items, idx: Math.min(2, items.length - 1), timer: null, hover: false }
      bind(el)
      requestAnimationFrame(layout)
      restartTimer()
    } catch (e) {
      console.warn('[hlc] carousel', e)
    } finally {
      loading = false
    }
  }

  /* ------------------------------------------------------------- loop -- */
  let queued = false
  function tick() {
    queued = false
    try { decorateHeader() } catch (e) { console.warn('[hlc] header', e) }
    ensureFlow()
  }
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(tick) } }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true })
  window.addEventListener('hashchange', schedule)
  window.addEventListener('resize', () => requestAnimationFrame(layout))
  schedule()
})()
