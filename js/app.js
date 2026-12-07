/* ==========================================================================
   OWG — Núcleo partilhado: utilitários, conteúdo editável, cabeçalho com
   menu expansível + pré-visualizações, rodapé, animações de entrada.
   ========================================================================== */
(function () {
  const C = window.OWG_CONFIG;
  const api = window.OWG.api;
  const U = (window.OWG.ui = {});

  /* ---------------------------- Utilitários ---------------------------- */
  U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.price = n => new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n || 0);
  U.area = n => new Intl.NumberFormat('pt-PT').format(n || 0) + ' m²';
  U.img = u => (/^(https?:\/\/|data:image\/)/i.test(u || '') ? u : '');
  U.qs = k => new URLSearchParams(location.search).get(k);
  U.$ = (s, r) => (r || document).querySelector(s);
  U.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  let propsPromise;
  U.getProps = () => propsPromise || (propsPromise = api.listProperties().catch(() => []));

  U.card = p => {
    const img = U.img((p.images || [])[0]);
    const badge = p.status && p.status !== 'disponivel' ? `<span class="badge">${U.esc(C.STATUS[p.status] || '')}</span>` : '';
    const beds = p.bedrooms ? `<li>${p.bedrooms} quartos</li>` : '';
    return `<a class="card" href="imovel.html?id=${encodeURIComponent(p.id)}">
      <div class="card-media">${img ? `<img src="${U.esc(img)}" alt="${U.esc(p.title)}" loading="lazy">` : ''}${badge}</div>
      <div class="card-body">
        <div class="card-top"><h3>${U.esc(p.title)}</h3><span class="price">${U.price(p.price)}</span></div>
        <p class="loc">${U.esc(p.location)}</p>
        <ul class="meta"><li>${U.esc(p.type)}</li><li>${U.area(p.area)}</li>${beds}</ul>
      </div></a>`;
  };

  /* Imagens que falham a carregar: esconde-as e mostra o fundo do contentor */
  document.addEventListener('error', e => { if (e.target && e.target.tagName === 'IMG') e.target.classList.add('img-broken'); }, true);

  /* ------------------------- Conteúdo editável -------------------------- */
  const defaults = {};
  C.CONTENT.forEach(g => g.fields.forEach(f => { defaults[f.key] = f.def; }));
  U.content = Object.assign({}, defaults);

  U.loadContent = async function () {
    let db = {};
    try { db = await Promise.race([api.getContent(), new Promise((_, rej) => setTimeout(rej, 3000))]); } catch (e) { db = {}; }
    Object.keys(db || {}).forEach(k => { if (db[k] !== '' && db[k] != null) U.content[k] = db[k]; });
  };

  U.applyContent = function (root) {
    root = root || document;
    U.$$('[data-content]', root).forEach(el => { el.textContent = U.content[el.dataset.content] || ''; });
    U.$$('[data-mailto]', root).forEach(el => { const v = U.content[el.dataset.mailto] || ''; el.href = 'mailto:' + v; el.textContent = v; });
    U.$$('[data-tel]', root).forEach(el => { const v = U.content[el.dataset.tel] || ''; el.href = 'tel:' + v.replace(/[^\d+]/g, ''); el.textContent = v; });
  };

  /* ---------------------- Cabeçalho + menu expansível ------------------- */
  function buildHeader() {
    const page = document.body.dataset.page;
    const links = C.MENU.map((m, i) => `
      <li><a class="menu-link" data-i="${i}" href="${m.href}" ${m.key === page ? 'aria-current="page"' : ''}>
        <span class="menu-num">0${i + 1}</span><span class="menu-text">${U.esc(m.label)}</span>
        <small class="menu-blurb">${U.esc(m.blurb)}</small></a></li>`).join('');
    const previews = C.MENU.map((m, i) => `
      <figure class="pv ${i === 0 ? 'on' : ''}" data-i="${i}">
        <div class="pv-media"><img src="${U.esc(m.img)}" alt="" loading="lazy"></div>
        <figcaption><strong>${U.esc(m.label)}</strong><span class="pv-text">${U.esc(m.blurb)}</span></figcaption>
      </figure>`).join('');

    document.body.insertAdjacentHTML('afterbegin', `
      <a class="skip" href="#main">Saltar para o conteúdo</a>
      <header class="site-header" id="siteHeader">
        <div class="bar container">
          <a class="logo" href="index.html" aria-label="OWG — Início">OWG</a>
          <div class="bar-actions">
            <a class="btn btn-dark btn-sm hide-sm" href="contacto.html">Contactar</a>
            <button class="menu-btn" id="menuBtn" aria-expanded="false" aria-controls="menuPanel">
              <span class="menu-label">Menu</span><span class="burger" aria-hidden="true"><i></i><i></i></span>
            </button>
          </div>
        </div>
      </header>
      <div class="menu-panel" id="menuPanel" aria-hidden="true">
        <div class="container menu-grid">
          <nav aria-label="Principal"><ul class="menu-list">${links}</ul></nav>
          <aside class="menu-preview" aria-hidden="true">${previews}</aside>
        </div>
      </div>`);

    const btn = U.$('#menuBtn'), panel = U.$('#menuPanel'), label = U.$('.menu-label', btn);
    const setOpen = open => {
      panel.classList.toggle('open', open);
      panel.setAttribute('aria-hidden', String(!open));
      btn.setAttribute('aria-expanded', String(open));
      btn.classList.toggle('is-open', open);
      label.textContent = open ? 'Fechar' : 'Menu';
      document.documentElement.classList.toggle('no-scroll', open);
    };
    btn.addEventListener('click', () => setOpen(!panel.classList.contains('open')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('open')) { setOpen(false); btn.focus(); } });

    const activate = i => U.$$('.pv').forEach(pv => pv.classList.toggle('on', pv.dataset.i === String(i)));
    U.$$('.menu-link').forEach(a => {
      a.addEventListener('mouseenter', () => activate(a.dataset.i));
      a.addEventListener('focus', () => activate(a.dataset.i));
      a.addEventListener('click', () => setOpen(false));
    });

    const onScroll = () => U.$('#siteHeader').classList.toggle('scrolled', window.scrollY > 6);
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

    /* Pré-visualização dinâmica de "Propriedades" com o imóvel mais recente */
    U.getProps().then(list => {
      const avail = list.filter(p => p.status === 'disponivel');
      if (!avail.length) return;
      const pv = U.$('.pv[data-i="1"]');
      const img = U.img((avail[0].images || [])[0]);
      if (img) U.$('img', pv).src = img;
      const min = Math.min.apply(null, avail.map(p => p.price || Infinity));
      U.$('.pv-text', pv).textContent = `${avail.length} imóveis disponíveis · desde ${U.price(min)} · último: ${avail[0].title}`;
    });
  }

  function buildFooter() {
    const year = new Date().getFullYear();
    document.body.insertAdjacentHTML('beforeend', `
      <footer class="site-footer">
        <div class="container foot-grid">
          <div class="foot-brand"><a class="logo logo-lg" href="index.html">OWG</a><p data-content="footer_text"></p></div>
          <div><h4>Navegação</h4><ul>${C.MENU.map(m => `<li><a href="${m.href}">${U.esc(m.label)}</a></li>`).join('')}</ul></div>
          <div><h4>Contactos</h4><ul>
            <li><a data-mailto="contact_email" href="#"></a></li>
            <li><a data-tel="contact_phone" href="#"></a></li>
            <li data-content="contact_address"></li>
            <li class="muted" data-content="contact_hours"></li></ul></div>
        </div>
        <div class="container foot-bottom"><span>© ${year} OWG. Todos os direitos reservados.</span><a href="admin/">Administração</a></div>
      </footer>`);
  }

  /* --------------------------- Animações de entrada --------------------- */
  U.reveal = function (root) {
    const els = U.$$('.reveal:not(.in)', root);
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    els.forEach(e => io.observe(e));
  };

  /* ------------------------------- Arranque ----------------------------- */
  U.ready = async function (initPage) {
    buildHeader();
    buildFooter();
    await U.loadContent();
    U.applyContent();
    try { if (initPage) await initPage(); } catch (e) { console.error(e); }
    U.reveal();
    document.body.classList.add('ready');
  };
})();
