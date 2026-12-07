/* ==========================================================================
   OWG — Lógica específica de cada página
   ========================================================================== */
(function () {
  const C = window.OWG_CONFIG;
  const api = window.OWG.api;
  const U = window.OWG.ui;
  const { $, $$, esc } = U;
  const page = document.body.dataset.page;

  /* ----------------------- Validação e envio de formulários ----------------------- */
  function validate(form) {
    let ok = true;
    $$('[name]', form).forEach(f => {
      if (f.name === 'website') return;
      const v = (f.value || '').trim();
      let err = '';
      if (f.required && !v) err = 'Campo obrigatório.';
      else if (f.type === 'email' && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) err = 'Email inválido.';
      else if (f.dataset.min && v.length < Number(f.dataset.min)) err = 'Mínimo de ' + f.dataset.min + ' caracteres.';
      f.classList.toggle('invalid', !!err);
      const e = f.parentElement.querySelector('.err-text');
      if (e) e.textContent = err;
      if (err) ok = false;
    });
    return ok;
  }

  function attachForm(form, build) {
    const msg = $('.form-msg', form), btn = $('button[type=submit]', form);
    const show = (t, kind) => { msg.textContent = t; msg.className = 'form-msg show ' + kind; msg.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    form.setAttribute('novalidate', '');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!validate(form)) { show('Verifique os campos assinalados.', 'err'); return; }
      const d = Object.fromEntries(new FormData(form).entries());
      Object.keys(d).forEach(k => { d[k] = String(d[k]).trim(); });
      if (d.website) { show('Pedido enviado com sucesso. Obrigado!', 'ok'); form.reset(); return; } // honeypot
      const last = Number(localStorage.getItem('owg_last_submit') || 0);
      if (Date.now() - last < 20000) { show('Aguarde alguns segundos antes de enviar novamente.', 'err'); return; }
      btn.disabled = true;
      try {
        await api.createRequest(build(d));
        localStorage.setItem('owg_last_submit', String(Date.now()));
        form.reset();
        show('Pedido enviado com sucesso. Entraremos em contacto muito em breve.', 'ok');
      } catch (err) {
        show('Não foi possível enviar o pedido. Tente novamente ou contacte-nos por telefone.', 'err');
      } finally { btn.disabled = false; }
    });
  }

  /* --------------------------------- Início --------------------------------- */
  async function home() {
    $('#heroImg').src = C.HERO_IMG;
    const list = await U.getProps();
    const avail = list.filter(p => p.status === 'disponivel');
    const rest = list.filter(p => p.status === 'reservado');
    const feat = avail.concat(rest).slice(0, 4);
    $('#featured').innerHTML = feat.length
      ? feat.map((p, i) => `<div class="reveal d${i % 4 ? i % 4 : ''}">${U.card(p)}</div>`).join('')
      : '<p class="empty">Em breve novos imóveis.</p>';
  }

  /* ------------------------------- Propriedades ------------------------------ */
  async function properties() {
    const all = await U.getProps();
    const grid = $('#grid'), count = $('#count');
    const el = { type: $('#fType'), loc: $('#fLoc'), min: $('#fMin'), max: $('#fMax'), area: $('#fArea'), sort: $('#fSort') };

    const types = C.TYPES.filter(t => all.some(p => p.type === t)).concat([...new Set(all.map(p => p.type))].filter(t => !C.TYPES.includes(t)));
    const locs = [...new Set(all.map(p => p.location))].sort((a, b) => a.localeCompare(b, 'pt'));
    el.type.insertAdjacentHTML('beforeend', types.map(t => `<option>${esc(t)}</option>`).join(''));
    el.loc.insertAdjacentHTML('beforeend', locs.map(l => `<option>${esc(l)}</option>`).join(''));

    const params = new URLSearchParams(location.search);
    if (params.get('tipo')) el.type.value = params.get('tipo');
    if (params.get('local')) el.loc.value = params.get('local');

    function render() {
      const min = Number(el.min.value) || 0, max = Number(el.max.value) || Infinity, ar = Number(el.area.value) || 0;
      let l = all.filter(p =>
        (!el.type.value || p.type === el.type.value) &&
        (!el.loc.value || p.location === el.loc.value) &&
        p.price >= min && p.price <= max && p.area >= ar);
      const s = el.sort.value;
      l.sort((a, b) => s === 'price-asc' ? a.price - b.price : s === 'price-desc' ? b.price - a.price : s === 'area-desc' ? b.area - a.area : b.created_at.localeCompare(a.created_at));
      count.textContent = l.length === 1 ? '1 imóvel' : l.length + ' imóveis';
      grid.innerHTML = l.length ? l.map(U.card).join('') : '<p class="empty">Nenhum imóvel corresponde aos filtros selecionados.</p>';
    }
    Object.values(el).forEach(i => i.addEventListener('input', render));
    $('#reset').addEventListener('click', () => { Object.values(el).forEach(i => { i.value = ''; }); el.sort.value = 'recent'; render(); });
    render();
  }

  /* ---------------------------------- Imóvel --------------------------------- */
  async function property() {
    const root = $('#detail');
    const id = U.qs('id');
    const p = id ? await api.getProperty(id) : null;
    if (!p || p.status === 'oculto') {
      root.innerHTML = `<div class="container page-head"><h1 class="display">Imóvel não encontrado</h1><p class="lead">Este imóvel já não está disponível.</p><p style="margin-top:28px"><a class="btn btn-dark arrow" href="propriedades.html">Ver todas as propriedades </a></p></div>`;
      return;
    }
    document.title = p.title + ' — OWG';
    const imgs = p.images.map(U.img).filter(Boolean);
    const stLabel = C.STATUS[p.status] || '';
    const paras = (p.description || '').split(/\n{2,}/).map(t => `<p>${esc(t).replace(/\n/g, '<br>')}</p>`).join('');
    const facts = [['Tipologia', p.type], ['Área', U.area(p.area)]];
    if (p.bedrooms) facts.push(['Quartos', p.bedrooms]);
    if (p.bathrooms) facts.push(['Casas de banho', p.bathrooms]);
    [['Localização', p.location], ['Estado', stLabel]].forEach(f => { if (facts.length < 4) facts.push(f); });

    const gal = imgs.length
      ? `<div class="gallery">
          <button class="g-main" data-i="0" aria-label="Abrir fotografia"><img src="${esc(imgs[0])}" alt="${esc(p.title)}"></button>
          ${imgs[1] ? `<button class="g-side" data-i="1" aria-label="Abrir fotografia"><img src="${esc(imgs[1])}" alt=""></button>` : ''}
          ${imgs[2] ? `<button class="g-side" data-i="2" aria-label="Abrir fotografia"><img src="${esc(imgs[2])}" alt="">${imgs.length > 3 ? `<span class="g-more">+${imgs.length - 3} fotografias</span>` : ''}</button>` : ''}
        </div>` : '';

    const canVisit = p.status === 'disponivel' || p.status === 'reservado';
    root.innerHTML = `
      <div class="container">
        <nav class="crumbs" aria-label="Localização"><a href="propriedades.html">Propriedades</a> / ${esc(p.title)}</nav>
        ${gal}
        <div class="detail">
          <div>
            <div class="detail-head"><p class="eyebrow">${esc(p.type)}</p><h1>${esc(p.title)}</h1><p class="loc muted">${esc(p.location)}</p></div>
            <div class="facts">${facts.slice(0, 4).map(f => `<div class="fact"><span>${esc(f[0])}</span><strong>${esc(f[1])}</strong></div>`).join('')}</div>
            <div class="prose">${paras || '<p class="muted">Descrição em breve.</p>'}</div>
          </div>
          <aside class="side-card" id="visit">
            <p class="big">${U.price(p.price)}</p>
            <span class="status ${esc(p.status)}">${esc(stLabel)}</span>
            ${canVisit ? `
            <h2 class="h3" style="margin-bottom:16px">Pedir ou agendar visita</h2>
            <form class="form" id="visitForm">
              <div class="field"><label for="vName">Nome</label><input class="input" id="vName" name="name" required autocomplete="name"><span class="err-text"></span></div>
              <div class="field"><label for="vEmail">Email</label><input class="input" id="vEmail" name="email" type="email" required autocomplete="email"><span class="err-text"></span></div>
              <div class="row">
                <div class="field"><label for="vPhone">Telefone</label><input class="input" id="vPhone" name="phone" type="tel" autocomplete="tel"><span class="err-text"></span></div>
                <div class="field"><label for="vDate">Data pretendida</label><input class="input" id="vDate" name="visit_date" type="date" min="${new Date().toISOString().slice(0, 10)}"><span class="err-text"></span></div>
              </div>
              <div class="field"><label for="vMsg">Mensagem</label><textarea class="textarea" style="min-height:100px" id="vMsg" name="message" required data-min="5">Gostaria de visitar este imóvel.</textarea><span class="err-text"></span></div>
              <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
              <button class="btn btn-dark" type="submit">Enviar pedido</button>
              <div class="form-msg" role="status"></div>
            </form>` : '<p class="muted">Este imóvel já não está disponível para visitas.</p>'}
          </aside>
        </div>
      </div>
      <section class="section" style="padding-top:0"><div class="container">
        <div class="section-head"><h2 class="h2">Outras propriedades</h2><a class="btn btn-outline btn-sm arrow" href="propriedades.html">Ver catálogo </a></div>
        <div class="grid" id="related"></div>
      </div></section>
      <div class="lightbox" id="lb" role="dialog" aria-modal="true" aria-label="Galeria"><button class="lb-btn lb-close" aria-label="Fechar">✕</button><button class="lb-btn lb-prev" aria-label="Anterior">←</button><img alt=""><button class="lb-btn lb-next" aria-label="Seguinte">→</button><span class="lb-count"></span></div>`;

    /* Galeria / lightbox */
    const lb = $('#lb'), lbImg = $('img', lb), lbCount = $('.lb-count', lb);
    let cur = 0;
    const show = i => { cur = (i + imgs.length) % imgs.length; lbImg.src = imgs[cur]; lbCount.textContent = (cur + 1) + ' / ' + imgs.length; };
    const open = i => { show(i); lb.classList.add('open'); document.documentElement.classList.add('no-scroll'); };
    const close = () => { lb.classList.remove('open'); document.documentElement.classList.remove('no-scroll'); };
    $$('.gallery button').forEach(b => b.addEventListener('click', () => open(Number(b.dataset.i))));
    $('.lb-close', lb).addEventListener('click', close);
    $('.lb-prev', lb).addEventListener('click', () => show(cur - 1));
    $('.lb-next', lb).addEventListener('click', () => show(cur + 1));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    document.addEventListener('keydown', e => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1);
    });
    let x0 = null;
    lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); x0 = null; });
    if (imgs.length < 2) $$('.lb-prev,.lb-next,.lb-count', lb).forEach(b => { b.style.display = 'none'; });

    /* Formulário de visita */
    const vf = $('#visitForm');
    if (vf) attachForm(vf, d => ({
      kind: 'visita', name: d.name, email: d.email, phone: d.phone, message: d.message,
      subject: 'Pedido de visita: ' + p.title, property_id: p.id, property_title: p.title, visit_date: d.visit_date || null
    }));

    /* Propriedades relacionadas */
    const all = await U.getProps();
    const rel = all.filter(x => x.id !== p.id && x.status !== 'vendido')
      .map(x => ({ x, s: (x.type === p.type ? 2 : 0) + (x.location === p.location ? 1 : 0) }))
      .sort((a, b) => b.s - a.s).slice(0, 3).map(o => o.x);
    $('#related').innerHTML = rel.map(U.card).join('') || '<p class="empty">Sem outras propriedades de momento.</p>';
  }

  /* --------------------------------- Contacto -------------------------------- */
  async function contact() {
    const sel = $('#cProp');
    const all = await U.getProps();
    sel.insertAdjacentHTML('beforeend', all.filter(p => p.status !== 'vendido').map(p => `<option value="${esc(p.id)}">${esc(p.title)} — ${esc(p.location)}</option>`).join(''));
    const pre = U.qs('imovel'); if (pre) sel.value = pre;
    attachForm($('#contactForm'), d => {
      const prop = all.find(p => p.id === d.property_id);
      return {
        kind: 'contacto', name: d.name, email: d.email, phone: d.phone, message: d.message,
        subject: d.subject || (prop ? 'Interesse em ' + prop.title : 'Pedido de informação'),
        property_id: prop ? prop.id : null, property_title: prop ? prop.title : null
      };
    });
  }

  U.ready({ home, properties, property, contact }[page]);
})();
