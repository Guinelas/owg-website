/* ==========================================================================
   OWG Admin — PWA para gerir imóveis, pedidos e textos do site (CRUD)
   ========================================================================== */
(function () {
  const C = window.OWG_CONFIG;
  const api = window.OWG.api;
  const app = document.getElementById('app');
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = n => new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n || 0);
  const fdate = iso => iso ? new Date(iso).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
  const safeImg = u => (/^(https?:\/\/|data:image\/)/i.test(u || '') ? u : '');

  const ICON = {
    home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
    cog: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14.2 3h-4l-.4 2.6a7 7 0 0 0-2 1.2l-2.3-.9-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7 7 0 0 0 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z"/></svg>'
  };

  const state = { tab: 'props', props: [], reqs: [], filter: 'todos', q: '', lq: '', lf: 'todos', content: {}, installEvt: null };

  /* ------------------------------ Utilitários ----------------------------- */
  let toastT;
  function toast(msg, err) {
    const t = $('#toast');
    t.textContent = msg; t.className = 'toast show' + (err ? ' err' : '');
    clearTimeout(toastT); toastT = setTimeout(() => { t.className = 'toast'; }, 2600);
  }
  async function guard(fn) {
    try { return await fn(); }
    catch (e) {
      if (/Sessão expirada|JWT/i.test(e.message)) { api.signOut(); render(); toast('Sessão expirada. Inicie sessão novamente.', true); }
      else toast(e.message || 'Ocorreu um erro.', true);
      return undefined;
    }
  }
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;

  function resize(file, max, q) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.round(img.width * s), h = Math.round(img.height * s);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        c.toBlob(b => { URL.revokeObjectURL(url); b ? res(b) : rej(new Error('Imagem inválida.')); }, 'image/jpeg', q);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Não foi possível ler a imagem.')); };
      img.src = url;
    });
  }

  /* --------------------------------- Login -------------------------------- */
  function renderLogin() {
    app.innerHTML = `
      <div class="login"><form class="box" id="loginForm" novalidate>
        <h1>OWG</h1><p>Área de administração</p>
        ${api.demo ? '' : '<div class="field"><label for="lEmail">Email</label><input class="input" id="lEmail" type="email" autocomplete="username" required></div>'}
        <div class="field"><label for="lPass">Palavra-passe</label><input class="input" id="lPass" type="password" autocomplete="current-password" required></div>
        <div class="err" id="lErr" role="alert"></div>
        <button class="btn block" type="submit">Entrar</button>
        ${api.demo ? `<div class="demo"><b>Modo demonstração.</b> Os dados ficam apenas neste dispositivo. Palavra-passe: <b>${esc(C.DEMO_ADMIN_PASSWORD)}</b>. Para ligar à base de dados real, siga o README.</div>` : ''}
      </form></div>`;
    $('#loginForm').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('button', e.target); btn.disabled = true; $('#lErr').textContent = '';
      try { await api.signIn(api.demo ? '' : $('#lEmail').value.trim(), $('#lPass').value); await boot(); }
      catch (err) { $('#lErr').textContent = err.message; btn.disabled = false; }
    });
  }

  /* --------------------------------- Shell -------------------------------- */
  const TITLES = { props: 'Imóveis', leads: 'Leads', site: 'Textos do site', settings: 'Definições' };
  function renderShell() {
    app.innerHTML = `
      <div class="shell">
        <header class="topbar"><span class="brand">OWG</span><h1 id="title"></h1><button class="iconbtn" id="refresh" aria-label="Atualizar">↻</button></header>
        <main class="view" id="view"></main>
      </div>
      <div class="tabbar"><nav aria-label="Secções">
        ${[['props', 'Imóveis', ICON.home], ['leads', 'Leads', ICON.mail], ['site', 'Site', ICON.edit], ['settings', 'Definições', ICON.cog]]
          .map(t => `<button class="tab" data-tab="${t[0]}">${t[2]}<span>${t[1]}</span><span class="dot hidden" data-badge></span></button>`).join('')}
      </nav></div>`;
    $$('.tab').forEach(b => b.addEventListener('click', () => { state.tab = b.dataset.tab; renderTab(); }));
    $('#refresh').addEventListener('click', async () => { await loadAll(); renderTab(); toast('Atualizado'); });
  }

  function updateBadge() {
    const n = state.reqs.filter(r => r.status === 'novo').length;
    const b = $('.tab[data-tab="leads"] [data-badge]');
    if (b) { b.textContent = n; b.classList.toggle('hidden', !n); }
  }

  async function loadAll() {
    await guard(async () => {
      const [p, r] = await Promise.all([api.listProperties({ admin: true }), api.listRequests()]);
      state.props = p; state.reqs = r;
    });
    updateBadge();
  }

  function renderTab() {
    $$('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === state.tab));
    $('#title').textContent = TITLES[state.tab];
    $('#view').scrollTop = 0;
    ({ props: viewProps, leads: viewLeads, site: viewSite, settings: viewSettings })[state.tab]();
    updateBadge();
  }

  /* -------------------------------- Imóveis ------------------------------- */
  function viewProps() {
    const v = $('#view');
    const counts = { todos: state.props.length };
    Object.keys(C.STATUS).forEach(k => { counts[k] = state.props.filter(p => p.status === k).length; });
    v.innerHTML = `
      <div class="searchbar"><input class="input" id="q" type="search" placeholder="Pesquisar por título ou localização" value="${esc(state.q)}"></div>
      <div class="stat">${['todos'].concat(Object.keys(C.STATUS)).map(k => `<button class="pill ${state.filter === k ? 'on' : ''}" data-f="${k}">${k === 'todos' ? 'Todos' : esc(C.STATUS[k].split(' ')[0])} · ${counts[k]}</button>`).join('')}</div>
      <div class="list" id="plist"></div>
      <button class="fab" id="addProp" aria-label="Adicionar imóvel">+</button>`;
    const draw = () => {
      const q = state.q.toLowerCase();
      const l = state.props.filter(p => (state.filter === 'todos' || p.status === state.filter) && (!q || (p.title + ' ' + p.location).toLowerCase().includes(q)));
      $('#plist').innerHTML = l.length ? l.map(p => `
        <button class="item" data-id="${esc(p.id)}">
          <div class="thumb">${safeImg(p.images[0]) ? `<img src="${esc(p.images[0])}" alt="" loading="lazy">` : ''}</div>
          <div class="info"><h3>${esc(p.title)}</h3><p>${esc(p.type)} · ${esc(p.location)} · ${new Intl.NumberFormat('pt-PT').format(p.area)} m²</p><p class="price">${eur(p.price)}</p></div>
          <div class="row-end"><span class="chip ${esc(p.status)}">${esc(C.STATUS[p.status] || p.status).split(' ')[0]}</span></div>
        </button>`).join('') : '<div class="empty">Nenhum imóvel encontrado.<br>Toque em + para adicionar.</div>';
      $$('.item', $('#plist')).forEach(b => b.addEventListener('click', () => openProperty(state.props.find(p => String(p.id) === b.dataset.id))));
    };
    draw();
    $('#q').addEventListener('input', e => { state.q = e.target.value; draw(); });
    $$('.pill', v).forEach(b => b.addEventListener('click', () => { state.filter = b.dataset.f; viewProps(); }));
    $('#addProp').addEventListener('click', () => openProperty(null));
  }

  function openProperty(p) {
    const isNew = !p;
    const d = p ? JSON.parse(JSON.stringify(p)) : { title: '', type: 'Moradia', location: '', price: '', area: '', bedrooms: 0, bathrooms: 0, status: 'disponivel', description: '', images: [] };
    let pending = 0;
    const sh = document.createElement('div');
    sh.className = 'sheet';
    sh.innerHTML = `
      <header class="topbar"><button class="iconbtn" data-close aria-label="Fechar">✕</button><h1>${isNew ? 'Novo imóvel' : 'Editar imóvel'}</h1><span style="width:44px"></span></header>
      <div class="body">
        <div class="card"><h2>Fotografias</h2><div class="imgs" id="imgs"></div><p class="hint" style="margin-top:8px">A primeira fotografia é a capa. Use ‹ › para reordenar.</p>
          <input type="file" id="file" accept="image/*" multiple hidden></div>
        <div class="card"><h2>Informação</h2>
          <div class="field"><label for="fTitle">Título *</label><input class="input" id="fTitle" value="${esc(d.title)}" maxlength="140"></div>
          <div class="two">
            <div class="field"><label for="fType">Tipologia</label><select class="select" id="fType">${C.TYPES.concat(C.TYPES.includes(d.type) ? [] : [d.type]).map(t => `<option ${t === d.type ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
            <div class="field"><label for="fStatus">Estado</label><select class="select" id="fStatus">${Object.keys(C.STATUS).map(k => `<option value="${k}" ${k === d.status ? 'selected' : ''}>${esc(C.STATUS[k])}</option>`).join('')}</select></div>
          </div>
          <div class="field"><label for="fLoc">Localização *</label><input class="input" id="fLoc" value="${esc(d.location)}" maxlength="120"></div>
          <div class="two">
            <div class="field"><label for="fPrice">Preço (€) *</label><input class="input" id="fPrice" type="number" inputmode="numeric" min="0" value="${esc(d.price)}"></div>
            <div class="field"><label for="fArea">Área (m²) *</label><input class="input" id="fArea" type="number" inputmode="decimal" min="0" value="${esc(d.area)}"></div>
          </div>
          <div class="two">
            <div class="field"><label for="fBeds">Quartos</label><input class="input" id="fBeds" type="number" inputmode="numeric" min="0" value="${esc(d.bedrooms)}"></div>
            <div class="field"><label for="fBaths">Casas de banho</label><input class="input" id="fBaths" type="number" inputmode="numeric" min="0" value="${esc(d.bathrooms)}"></div>
          </div>
          <div class="field"><label for="fDesc">Descrição</label><textarea class="textarea" id="fDesc">${esc(d.description)}</textarea><span class="hint">Deixe uma linha em branco para criar um novo parágrafo.</span></div>
        </div>
        ${isNew ? '' : '<button class="btn danger block" id="del">Eliminar imóvel</button>'}
      </div>
      <div class="foot"><button class="btn sec" data-close>Cancelar</button><button class="btn" id="save">Guardar</button></div>`;
    document.body.appendChild(sh);
    document.documentElement.style.overflow = 'hidden';
    const close = () => { sh.remove(); document.documentElement.style.overflow = ''; };
    $$('[data-close]', sh).forEach(b => b.addEventListener('click', close));

    const drawImgs = () => {
      const box = $('#imgs', sh);
      box.innerHTML = d.images.map((u, i) => `
        <div class="im"><img src="${esc(safeImg(u))}" alt="" loading="lazy">${i === 0 ? '<span class="tag">Capa</span>' : ''}
          <div class="ctl"><button data-mv="${i}" data-d="-1" ${i === 0 ? 'disabled style="opacity:.35"' : ''} aria-label="Mover para trás">‹</button><button data-rm="${i}" aria-label="Remover">✕</button><button data-mv="${i}" data-d="1" ${i === d.images.length - 1 ? 'disabled style="opacity:.35"' : ''} aria-label="Mover para a frente">›</button></div></div>`).join('')
        + Array.from({ length: pending }, () => '<div class="im loading">A enviar…</div>').join('')
        + '<button class="add" id="addImg" type="button"><span><b>+</b>Fotografias</span></button><button class="add" id="addUrl" type="button"><span><b>🔗</b>Colar URL</span></button>';
      $$('[data-rm]', box).forEach(b => b.addEventListener('click', () => { d.images.splice(Number(b.dataset.rm), 1); drawImgs(); }));
      $$('[data-mv]', box).forEach(b => b.addEventListener('click', () => {
        const i = Number(b.dataset.mv), j = i + Number(b.dataset.d);
        if (j < 0 || j >= d.images.length) return;
        [d.images[i], d.images[j]] = [d.images[j], d.images[i]]; drawImgs();
      }));
      $('#addImg', box).addEventListener('click', () => $('#file', sh).click());
      $('#addUrl', box).addEventListener('click', () => {
        const u = (prompt('Cole o endereço (URL) da imagem:') || '').trim();
        if (!u) return;
        if (!safeImg(u)) { toast('O URL deve começar por https://', true); return; }
        d.images.push(u); drawImgs();
      });
    };
    drawImgs();

    $('#file', sh).addEventListener('change', async e => {
      const files = Array.from(e.target.files || []); e.target.value = '';
      pending += files.length; drawImgs();
      for (const f of files) {
        await guard(async () => {
          const blob = await resize(f, api.demo ? 900 : 1800, api.demo ? 0.7 : 0.82);
          d.images.push(await api.uploadImage(blob));
        });
        pending--; drawImgs();
      }
    });

    const del = $('#del', sh);
    if (del) del.addEventListener('click', async () => {
      if (!confirm('Eliminar "' + d.title + '"? Esta ação não pode ser anulada.')) return;
      del.disabled = true;
      const ok = await guard(async () => { await api.deleteProperty(p.id); return true; });
      if (ok) { close(); await loadAll(); renderTab(); toast('Imóvel eliminado'); } else del.disabled = false;
    });

    $('#save', sh).addEventListener('click', async e => {
      const val = id => $('#' + id, sh).value.trim();
      const out = {
        id: p ? p.id : undefined, title: val('fTitle'), type: val('fType'), status: val('fStatus'), location: val('fLoc'),
        price: val('fPrice'), area: val('fArea'), bedrooms: val('fBeds'), bathrooms: val('fBaths'), description: $('#fDesc', sh).value.trim(), images: d.images
      };
      if (out.title.length < 2) { toast('Indique o título.', true); $('#fTitle', sh).focus(); return; }
      if (out.location.length < 2) { toast('Indique a localização.', true); $('#fLoc', sh).focus(); return; }
      if (out.price === '' || Number(out.price) < 0) { toast('Indique o preço.', true); $('#fPrice', sh).focus(); return; }
      if (pending) { toast('Aguarde o envio das fotografias.', true); return; }
      e.target.disabled = true;
      const ok = await guard(async () => { await api.saveProperty(out); return true; });
      if (ok) { close(); await loadAll(); renderTab(); toast(isNew ? 'Imóvel criado' : 'Alterações guardadas'); } else e.target.disabled = false;
    });
  }

  /* --------------------------------- Leads -------------------------------- */
  const LS_ = () => C.LEAD_STATUS, SRC_ = () => C.LEAD_SOURCES;

  function viewLeads() {
    const v = $('#view');
    const counts = { todos: state.reqs.length };
    Object.keys(LS_()).forEach(k => { counts[k] = state.reqs.filter(r => r.status === k).length; });
    v.innerHTML = `
      <div class="searchbar"><input class="input" id="lq" type="search" placeholder="Pesquisar nome, contacto, imóvel ou notas" value="${esc(state.lq)}"></div>
      <div class="stat">${['todos'].concat(Object.keys(LS_())).map(k => `<button class="pill ${state.lf === k ? 'on' : ''}" data-f="${k}">${k === 'todos' ? 'Todas' : esc(LS_()[k])} · ${counts[k]}</button>`).join('')}</div>
      <div class="list" id="llist"></div>
      <button class="fab" id="addLead" aria-label="Adicionar lead">+</button>`;
    const draw = () => {
      const q = state.lq.toLowerCase();
      const l = state.reqs.filter(r => (state.lf === 'todos' || r.status === state.lf) &&
        (!q || [r.name, r.email, r.phone, r.subject, r.property_title, r.notes, r.message].join(' ').toLowerCase().includes(q)));
      $('#llist').innerHTML = l.length ? l.map(r => `
        <button class="item lead" data-id="${esc(r.id)}">
          <div class="info"><h3>${r.status === 'novo' ? '<i class="dotnew"></i>' : ''}${esc(r.name)}</h3>
            <p>${esc(r.subject || r.message || r.phone || r.email || '')}</p>
            <p>${fdate(r.created_at)}${r.property_title ? ' · ' + esc(r.property_title) : ''}${r.visit_date ? ' · visita ' + fdate(r.visit_date) : ''}</p></div>
          <div class="row-end"><span class="chip s-${esc(r.status)}">${esc(LS_()[r.status] || r.status)}</span><span class="chip src">${esc(SRC_()[r.source] || r.source)}</span></div>
        </button>`).join('') : '<div class="empty">Sem leads nesta vista.<br>Toque em + para registar uma.</div>';
      $$('.item', $('#llist')).forEach(b => b.addEventListener('click', () => openLead(state.reqs.find(r => String(r.id) === b.dataset.id))));
    };
    draw();
    $('#lq').addEventListener('input', e => { state.lq = e.target.value; draw(); });
    $$('.pill', v).forEach(b => b.addEventListener('click', () => { state.lf = b.dataset.f; viewLeads(); }));
    $('#addLead').addEventListener('click', () => openLead(null));
  }

  function openLead(r) {
    const isNew = !r;
    const d = r ? Object.assign({}, r) : { name: '', email: '', phone: '', source: 'telefone', status: 'novo', property_id: '', visit_date: '', subject: '', message: '', notes: '', kind: 'contacto' };
    const sh = document.createElement('div');
    sh.className = 'sheet';
    const wa = (d.phone || '').replace(/\D/g, '');
    const opt = (map, cur) => Object.keys(map).map(k => `<option value="${k}" ${k === cur ? 'selected' : ''}>${esc(map[k])}</option>`).join('');
    const propOpts = '<option value="">Nenhum</option>' + state.props.map(p => `<option value="${esc(p.id)}" ${String(p.id) === String(d.property_id) ? 'selected' : ''}>${esc(p.title)} — ${esc(p.location)}</option>`).join('');
    sh.innerHTML = `
      <header class="topbar"><button class="iconbtn" data-close aria-label="Fechar">✕</button><h1>${isNew ? 'Nova lead' : 'Lead'}</h1><span style="width:44px"></span></header>
      <div class="body">
        ${isNew ? '' : `<p class="hint" style="margin-bottom:12px">Recebida em ${new Date(d.created_at).toLocaleString('pt-PT')}${d.kind === 'visita' ? ' · pedido de visita' : ''}</p>
        <div class="actions">
          ${d.email ? `<a class="btn" href="mailto:${esc(d.email)}?subject=${encodeURIComponent('Re: ' + (d.subject || 'O seu pedido'))}">Responder</a>` : ''}
          ${d.phone ? `<a class="btn sec" href="tel:${esc(d.phone.replace(/[^\d+]/g, ''))}">Ligar</a>` : ''}
          ${wa.length >= 9 ? `<a class="btn sec" target="_blank" rel="noopener" href="https://wa.me/${wa.length === 9 ? '351' + wa : wa}">WhatsApp</a>` : ''}
        </div>`}
        <div class="card"><h2>Estado no funil</h2>
          <div class="funnel" id="funnel">${Object.keys(LS_()).map(k => `<button type="button" class="pill ${k === d.status ? 'on' : ''}" data-s="${k}">${esc(LS_()[k])}</button>`).join('')}</div></div>
        <div class="card"><h2>Contacto</h2>
          <div class="field"><label for="lName">Nome *</label><input class="input" id="lName" value="${esc(d.name)}" maxlength="120" autocomplete="off"></div>
          <div class="two">
            <div class="field"><label for="lPhone">Telefone</label><input class="input" id="lPhone" type="tel" value="${esc(d.phone)}" maxlength="40"></div>
            <div class="field"><label for="lEmail">Email</label><input class="input" id="lEmail" type="email" value="${esc(d.email)}" maxlength="160"></div>
          </div>
          <div class="field"><label for="lSource">Origem</label><select class="select" id="lSource">${opt(SRC_(), d.source)}</select></div>
        </div>
        <div class="card"><h2>Interesse</h2>
          <div class="field"><label for="lProp">Imóvel</label><select class="select" id="lProp">${propOpts}</select></div>
          <div class="field"><label for="lVisit">Visita pretendida / agendada</label><input class="input" id="lVisit" type="date" value="${esc((d.visit_date || '').slice(0, 10))}"></div>
          <div class="field"><label for="lSubject">Assunto</label><input class="input" id="lSubject" value="${esc(d.subject)}" maxlength="200"></div>
          <div class="field"><label for="lMsg">Mensagem do cliente</label><textarea class="textarea" style="min-height:100px" id="lMsg" maxlength="4000">${esc(d.message)}</textarea></div>
        </div>
        <div class="card"><h2>Notas internas</h2>
          <div class="field" style="margin:0"><textarea class="textarea" style="min-height:110px" id="lNotes" maxlength="4000" placeholder="Orçamento, preferências, próximos passos…">${esc(d.notes)}</textarea></div></div>
        ${isNew ? '' : '<button class="btn danger block" id="del">Eliminar lead</button>'}
      </div>
      <div class="foot"><button class="btn sec" data-close>Cancelar</button><button class="btn" id="save">Guardar</button></div>`;
    document.body.appendChild(sh);
    document.documentElement.style.overflow = 'hidden';
    const close = () => { sh.remove(); document.documentElement.style.overflow = ''; };
    $$('[data-close]', sh).forEach(b => b.addEventListener('click', close));
    let status = d.status;
    $$('#funnel .pill', sh).forEach(b => b.addEventListener('click', () => { status = b.dataset.s; $$('#funnel .pill', sh).forEach(x => x.classList.toggle('on', x === b)); }));

    $('#save', sh).addEventListener('click', async e => {
      const val = id => $('#' + id, sh).value.trim();
      const prop = state.props.find(p => String(p.id) === val('lProp'));
      const out = {
        id: r ? r.id : undefined, kind: d.kind, name: val('lName'), phone: val('lPhone'), email: val('lEmail'), source: val('lSource'), status,
        property_id: prop ? prop.id : null, property_title: prop ? prop.title : (r && !val('lProp') ? null : d.property_title || null),
        visit_date: val('lVisit') || null, subject: val('lSubject'), message: $('#lMsg', sh).value.trim(), notes: $('#lNotes', sh).value.trim()
      };
      if (out.name.length < 2) { toast('Indique o nome.', true); $('#lName', sh).focus(); return; }
      if (!out.phone && !out.email) { toast('Indique um telefone ou um email.', true); $('#lPhone', sh).focus(); return; }
      if (out.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(out.email)) { toast('Email inválido.', true); $('#lEmail', sh).focus(); return; }
      e.target.disabled = true;
      const ok = await guard(async () => { await api.saveLead(out); return true; });
      if (ok) { close(); await loadAll(); renderTab(); toast(isNew ? 'Lead criada' : 'Lead guardada'); } else e.target.disabled = false;
    });

    const del = $('#del', sh);
    if (del) del.addEventListener('click', async () => {
      if (!confirm('Eliminar a lead "' + d.name + '"? Esta ação não pode ser anulada.')) return;
      del.disabled = true;
      const ok = await guard(async () => { await api.deleteRequest(r.id); return true; });
      if (ok) { close(); await loadAll(); renderTab(); toast('Lead eliminada'); } else del.disabled = false;
    });
  }

  /* ----------------------------- Textos do site --------------------------- */
  async function viewSite() {
    const v = $('#view');
    v.innerHTML = '<div class="empty">A carregar…</div>';
    const stored = (await guard(() => api.getContent())) || {};
    const eff = {};
    C.CONTENT.forEach(g => g.fields.forEach(f => { eff[f.key] = stored[f.key] ? stored[f.key] : f.def; }));
    state.content = eff;
    v.innerHTML = `<p class="hint" style="margin-bottom:12px">Edite os textos que aparecem no site. Deixe um campo vazio para repor o texto original.</p>
      ${C.CONTENT.map((g, gi) => `<details ${gi === 0 ? 'open' : ''}><summary>${esc(g.group)}</summary><div class="in">
        ${g.fields.map(f => `<div class="field"><label for="c_${f.key}">${esc(f.label)}</label>${f.type === 'area'
          ? `<textarea class="textarea" style="min-height:100px" id="c_${f.key}" data-k="${f.key}" maxlength="4000">${esc(eff[f.key])}</textarea>`
          : `<input class="input" id="c_${f.key}" data-k="${f.key}" maxlength="4000" value="${esc(eff[f.key])}">`}</div>`).join('')}
      </div></details>`).join('')}
      <div class="savebar"><button class="btn" id="saveSite">Guardar alterações</button></div>`;
    $('#saveSite').addEventListener('click', async e => {
      const changes = {};
      $$('[data-k]', v).forEach(el => { if (el.value.trim() !== eff[el.dataset.k]) changes[el.dataset.k] = el.value.trim(); });
      if (!Object.keys(changes).length) { toast('Sem alterações'); return; }
      e.target.disabled = true;
      const ok = await guard(async () => { await api.saveContent(changes); return true; });
      e.target.disabled = false;
      if (ok) { Object.assign(eff, changes); toast('Textos guardados'); }
    });
  }

  /* ------------------------------- Definições ----------------------------- */
  function viewSettings() {
    const v = $('#view');
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    v.innerHTML = `
      ${isStandalone() ? '' : `<div class="install"><b>Instalar no telemóvel</b><br>${state.installEvt
        ? 'Instale esta aplicação para a abrir como uma app.<br><br><button class="btn sm" id="install">Instalar aplicação</button>'
        : ios ? 'No Safari, toque em <b>Partilhar</b> e depois em <b>Adicionar ao ecrã principal</b>.'
          : 'No menu do browser (⋮), escolha <b>Instalar aplicação</b> ou <b>Adicionar ao ecrã principal</b>.'}</div>`}
      <div class="card"><h2>Ligação</h2>
        <dl class="kv" style="margin:0"><dt>Modo</dt><dd>${api.demo ? '<b>Demonstração</b> (dados só neste dispositivo)' : '<b>Base de dados real</b> (Supabase)'}</dd>
        <dt>Sessão</dt><dd>${esc(api.sessionEmail())}</dd></dl></div>
      <div class="card"><h2>Atalhos</h2><div class="actions" style="margin:0"><a class="btn sec" href="../index.html" target="_blank" rel="noopener">Abrir o site</a><a class="btn sec" href="../propriedades.html" target="_blank" rel="noopener">Ver propriedades</a></div></div>
      ${api.demo ? '<button class="btn sec block" id="reset" style="margin-bottom:10px">Repor dados de demonstração</button>' : ''}
      <button class="btn danger block" id="logout">Terminar sessão</button>`;
    const inst = $('#install');
    if (inst) inst.addEventListener('click', async () => { state.installEvt.prompt(); await state.installEvt.userChoice; state.installEvt = null; viewSettings(); });
    const rs = $('#reset');
    if (rs) rs.addEventListener('click', async () => { if (confirm('Repor imóveis, pedidos e textos de demonstração?')) { api.resetDemo(); await loadAll(); toast('Dados repostos'); } });
    $('#logout').addEventListener('click', () => { api.signOut(); render(); });
  }

  /* --------------------------------- Arranque ----------------------------- */
  async function boot() {
    renderShell();
    state.tab = 'props';
    $('#view').innerHTML = '<div class="empty">A carregar…</div>';
    await loadAll();
    renderTab();
  }
  function render() { if (api.isSignedIn()) boot(); else renderLogin(); }

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); state.installEvt = e; if (state.tab === 'settings' && $('#view')) viewSettings(); });
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* sem HTTPS/localhost */ }));
  render();
})();
