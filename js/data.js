/* ==========================================================================
   OWG — Camada de dados
   Dois modos com a mesma API:
     • Supabase (PostgreSQL + Auth + Storage) quando config.js está preenchido
     • Demonstração (localStorage) caso contrário
   ========================================================================== */
(function () {
  const C = window.OWG_CONFIG;
  const demo = !C.SUPABASE_URL || !C.SUPABASE_ANON_KEY;
  const BASE = (C.SUPABASE_URL || '').replace(/\/+$/, '');

  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
  const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ------------------------------ Supabase ------------------------------ */
  async function getToken() {
    const s = LS.get('owg_session', null);
    if (!s) return null;
    if (s.expires_at - Date.now() / 1000 > 60) return s.access_token;
    try {
      const r = await fetch(BASE + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { apikey: C.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: s.refresh_token })
      });
      if (!r.ok) throw new Error('refresh');
      const n = await r.json();
      LS.set('owg_session', { access_token: n.access_token, refresh_token: n.refresh_token, expires_at: n.expires_at, email: s.email });
      return n.access_token;
    } catch (e) { LS.del('owg_session'); return null; }
  }

  async function sb(path, o = {}) {
    const token = o.auth ? await getToken() : null;
    if (o.auth && !token) throw new Error('Sessão expirada. Inicie sessão novamente.');
    const res = await fetch(BASE + path, {
      method: o.method || 'GET',
      headers: Object.assign({
        apikey: C.SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + (token || C.SUPABASE_ANON_KEY),
        'Content-Type': 'application/json'
      }, o.headers || {}),
      body: o.body === undefined ? undefined : (o.raw ? o.body : JSON.stringify(o.body))
    });
    if (!res.ok) {
      let m = res.statusText;
      try { const j = await res.json(); m = j.message || j.error_description || j.msg || m; } catch (e) { /* ignore */ }
      throw new Error(m);
    }
    const t = await res.text();
    return t ? JSON.parse(t) : null;
  }

  const normalize = p => Object.assign({ images: [], description: '', bedrooms: 0, bathrooms: 0 }, p, {
    price: Number(p.price) || 0, area: Number(p.area) || 0,
    bedrooms: Number(p.bedrooms) || 0, bathrooms: Number(p.bathrooms) || 0,
    images: Array.isArray(p.images) ? p.images : []
  });

  const normLead = r => Object.assign({ source: 'site', notes: '', email: '', phone: '', message: '' }, r, {
    status: r.status === 'lido' ? 'contactado' : (r.status || 'novo'),
    email: r.email || '', phone: r.phone || '', message: r.message || '', notes: r.notes || '', source: r.source || 'site'
  });

  /* ------------------------------- Demo seed ---------------------------- */
  const U = id => 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=1400&q=70';
  const SEED_PROPS = [
    { id: 'p1', title: 'Villa Falésia', type: 'Moradia', location: 'Lagos', price: 2450000, area: 420, bedrooms: 4, bathrooms: 5, status: 'disponivel',
      description: 'Moradia contemporânea suspensa sobre a falésia, com piscina de bordo infinito e vistas desimpedidas para o Atlântico.\n\nGrandes envidraçados de piso a teto, cobertura ajardinada e acabamentos em betão aparente e madeira natural.',
      images: [U('1613490493576-7fde63acd811'), U('1600596542815-ffad4c1539a9'), U('1600607687939-ce8a6c25118c')] },
    { id: 'p2', title: 'Casa do Atlântico', type: 'Moradia', location: 'Cascais', price: 3200000, area: 510, bedrooms: 5, bathrooms: 6, status: 'disponivel',
      description: 'Residência de linhas puras a poucos minutos da praia, com jardim privado, garagem para quatro viaturas e domótica integrada.\n\nEspaços generosos, muita luz natural e uma suite principal com terraço virado ao mar.',
      images: [U('1600585154340-be6161a56a0c'), U('1600047509807-ba8542409f3e'), U('1600566753190-17f0baa2a6c3')] },
    { id: 'p3', title: 'Loft Ribeira', type: 'T2', location: 'Porto', price: 685000, area: 128, bedrooms: 2, bathrooms: 2, status: 'disponivel',
      description: 'Loft de pé-direito duplo num edifício reabilitado, a dois passos do rio. Combina tijolo original com intervenção contemporânea.\n\nCozinha aberta, mezzanine e vistas para os telhados históricos.',
      images: [U('1502005229762-cf1b2da7c5d6'), U('1493809842364-78817add7ffb'), U('1618221195710-dd6b41faaea6')] },
    { id: 'p4', title: 'Penthouse Chiado', type: 'T3', location: 'Lisboa', price: 1890000, area: 210, bedrooms: 3, bathrooms: 3, status: 'disponivel',
      description: 'Penthouse com terraço panorâmico sobre o Tejo, no coração do Chiado. Reabilitação integral com materiais nobres.\n\nTrês suites, sala em open space e estacionamento privativo.',
      images: [U('1600210492486-724fe5c67fb0'), U('1505691938895-1758d7feb511'), U('1512917774080-9991f1c4c750')] },
    { id: 'p5', title: 'Quinta das Oliveiras', type: 'Moradia', location: 'Comporta', price: 1750000, area: 380, bedrooms: 4, bathrooms: 4, status: 'disponivel',
      description: 'Propriedade rodeada de pinhal e oliveiras, a cinco minutos das praias da Comporta. Arquitetura de volumes baixos e materiais locais.\n\nPiscina, pomar e anexo de apoio para hóspedes.',
      images: [U('1580587771525-78b9dba3b914'), U('1613977257363-707ba9348227'), U('1564013799919-ab600027ffc6')] },
    { id: 'p6', title: 'Atelier Sintra', type: 'T4', location: 'Sintra', price: 1150000, area: 290, bedrooms: 4, bathrooms: 3, status: 'disponivel',
      description: 'Moradia integrada na serra, desenhada em torno de um pátio central. Isolamento de alto desempenho e painéis solares.\n\nEscritório independente com entrada própria.',
      images: [U('1564013799919-ab600027ffc6'), U('1600566753190-17f0baa2a6c3'), U('1600596542815-ffad4c1539a9')] },
    { id: 'p7', title: 'Terreno Arrábida', type: 'Terreno', location: 'Setúbal', price: 540000, area: 2400, bedrooms: 0, bathrooms: 0, status: 'disponivel',
      description: 'Terreno com projeto de arquitetura aprovado, vista de serra e mar e infraestruturas à porta.\n\nPossibilidade de desenvolvimento chave na mão com a equipa OWG.',
      images: [U('1500382017468-9049fed747ef')] },
    { id: 'p8', title: 'Apartamento Foz', type: 'T3', location: 'Porto', price: 920000, area: 175, bedrooms: 3, bathrooms: 3, status: 'reservado',
      description: 'Apartamento a 200 metros da praia, com varanda corrida e acabamentos de topo. Inclui duas garagens e arrecadação.',
      images: [U('1618221195710-dd6b41faaea6'), U('1600210492486-724fe5c67fb0')] }
  ];
  const now = Date.now();
  SEED_PROPS.forEach((p, i) => { p.created_at = new Date(now - i * 86400000 * 3).toISOString(); });
  const SEED_REQS = [
    { id: 'r1', created_at: new Date(now - 3600000 * 5).toISOString(), kind: 'visita', name: 'Marta Ferreira', email: 'marta@example.com', phone: '912345678', subject: 'Pedido de visita: Villa Falésia', message: 'Gostaria de visitar a propriedade no próximo fim de semana.', property_id: 'p1', property_title: 'Villa Falésia', visit_date: new Date(now + 86400000 * 5).toISOString().slice(0, 10), status: 'novo', source: 'site', notes: '' },
    { id: 'r2', created_at: new Date(now - 86400000 * 2).toISOString(), kind: 'contacto', name: 'João Almeida', email: 'joao@example.com', phone: '', subject: 'Projeto de moradia', message: 'Tenho um terreno em Santarém e gostaria de saber como funciona o vosso processo.', property_id: null, property_title: null, visit_date: null, status: 'contactado', source: 'site', notes: 'Ligar na quinta-feira de manhã.' },
    { id: 'r3', created_at: new Date(now - 86400000 * 6).toISOString(), kind: 'contacto', name: 'Ana Duarte', email: '', phone: '965432100', subject: 'Interesse em moradia em Cascais', message: 'Ligou a pedir informações sobre a Casa do Atlântico.', property_id: 'p2', property_title: 'Casa do Atlântico', visit_date: null, status: 'proposta', source: 'telefone', notes: 'Orçamento até 3,2 M€. Enviar dossier.' }
  ];
  function demoProps() { let d = LS.get('owg_demo_props', null); if (!d) { d = SEED_PROPS; LS.set('owg_demo_props', d); } return d; }
  function demoReqs() { let d = LS.get('owg_demo_reqs', null); if (!d) { d = SEED_REQS; LS.set('owg_demo_reqs', d); } return d; }
  function safeSet(k, v) { try { LS.set(k, v); } catch (e) { throw new Error('Sem espaço no browser (modo demonstração). Use URLs de imagens ou ligue o Supabase.'); } }

  /* --------------------------------- API --------------------------------- */
  const api = {
    demo,

    async listProperties(o = {}) {
      if (demo) {
        let l = demoProps().slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
        if (!o.admin) l = l.filter(p => p.status !== 'oculto');
        return l.map(normalize);
      }
      const q = '/rest/v1/properties?select=*&order=created_at.desc' + (o.admin ? '' : '&status=neq.oculto');
      return (await sb(q, { auth: !!o.admin })).map(normalize);
    },

    async getProperty(id) {
      if (demo) { const p = demoProps().find(x => x.id === id); return p ? normalize(p) : null; }
      const r = await sb('/rest/v1/properties?select=*&id=eq.' + encodeURIComponent(id));
      return r && r[0] ? normalize(r[0]) : null;
    },

    async saveProperty(p) {
      const row = {
        title: p.title, type: p.type, location: p.location, price: Number(p.price) || 0, area: Number(p.area) || 0,
        bedrooms: Number(p.bedrooms) || 0, bathrooms: Number(p.bathrooms) || 0, status: p.status,
        description: p.description || '', images: p.images || []
      };
      if (demo) {
        const l = demoProps();
        if (p.id) { const i = l.findIndex(x => x.id === p.id); if (i > -1) l[i] = Object.assign({}, l[i], row); }
        else l.push(Object.assign({ id: uid(), created_at: new Date().toISOString() }, row));
        safeSet('owg_demo_props', l); return;
      }
      if (p.id) await sb('/rest/v1/properties?id=eq.' + encodeURIComponent(p.id), { method: 'PATCH', auth: true, body: row, headers: { Prefer: 'return=minimal' } });
      else await sb('/rest/v1/properties', { method: 'POST', auth: true, body: row, headers: { Prefer: 'return=minimal' } });
    },

    async deleteProperty(id) {
      if (demo) { safeSet('owg_demo_props', demoProps().filter(x => x.id !== id)); return; }
      await sb('/rest/v1/properties?id=eq.' + encodeURIComponent(id), { method: 'DELETE', auth: true });
    },

    async listRequests() {
      if (demo) return demoReqs().map(normLead).sort((a, b) => b.created_at.localeCompare(a.created_at));
      return (await sb('/rest/v1/contact_requests?select=*&order=created_at.desc', { auth: true })).map(normLead);
    },

    /* Pedido vindo do formulário público (sempre origem "site", estado "novo") */
    async createRequest(r) {
      const row = {
        kind: r.kind || 'contacto', name: r.name, email: r.email, phone: r.phone || null,
        subject: r.subject || null, message: r.message, property_id: r.property_id || null,
        property_title: r.property_title || null, visit_date: r.visit_date || null,
        status: 'novo', source: 'site'
      };
      if (demo) { const l = demoReqs(); l.push(Object.assign({ id: uid(), created_at: new Date().toISOString(), notes: '' }, row)); safeSet('owg_demo_reqs', l); return; }
      await sb('/rest/v1/contact_requests', { method: 'POST', body: row, headers: { Prefer: 'return=minimal' } });
    },

    /* Lead criada/editada no painel (todos os campos) */
    async saveLead(l) {
      const row = {
        kind: l.kind || 'contacto', name: l.name, email: l.email || null, phone: l.phone || null,
        subject: l.subject || null, message: l.message || null, notes: l.notes || null,
        source: l.source || 'outro', status: l.status || 'novo',
        property_id: l.property_id || null, property_title: l.property_title || null, visit_date: l.visit_date || null
      };
      if (demo) {
        const list = demoReqs();
        if (l.id) { const i = list.findIndex(x => x.id === l.id); if (i > -1) list[i] = Object.assign({}, list[i], row); }
        else list.push(Object.assign({ id: uid(), created_at: new Date().toISOString() }, row));
        safeSet('owg_demo_reqs', list); return;
      }
      if (l.id) await sb('/rest/v1/contact_requests?id=eq.' + encodeURIComponent(l.id), { method: 'PATCH', auth: true, body: row, headers: { Prefer: 'return=minimal' } });
      else await sb('/rest/v1/contact_requests', { method: 'POST', auth: true, body: row, headers: { Prefer: 'return=minimal' } });
    },

    async updateRequest(id, patch) {
      if (demo) { safeSet('owg_demo_reqs', demoReqs().map(r => r.id === id ? Object.assign({}, r, patch) : r)); return; }
      await sb('/rest/v1/contact_requests?id=eq.' + encodeURIComponent(id), { method: 'PATCH', auth: true, body: patch, headers: { Prefer: 'return=minimal' } });
    },

    async deleteRequest(id) {
      if (demo) { safeSet('owg_demo_reqs', demoReqs().filter(r => r.id !== id)); return; }
      await sb('/rest/v1/contact_requests?id=eq.' + encodeURIComponent(id), { method: 'DELETE', auth: true });
    },

    async getContent() {
      if (demo) return LS.get('owg_demo_content', {});
      const rows = await sb('/rest/v1/site_content?select=key,value');
      const m = {}; (rows || []).forEach(r => { m[r.key] = r.value; }); return m;
    },

    async saveContent(map) {
      if (demo) { safeSet('owg_demo_content', Object.assign(LS.get('owg_demo_content', {}), map)); return; }
      const rows = Object.keys(map).map(k => ({ key: k, value: map[k] }));
      if (!rows.length) return;
      await sb('/rest/v1/site_content', { method: 'POST', auth: true, body: rows, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
    },

    /* Envia uma imagem (já redimensionada) e devolve o URL público */
    async uploadImage(blob) {
      if (demo) {
        return new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = rej; f.readAsDataURL(blob); });
      }
      const name = new Date().getFullYear() + '/' + uid() + '.jpg';
      const token = await getToken();
      if (!token) throw new Error('Sessão expirada. Inicie sessão novamente.');
      const r = await fetch(BASE + '/storage/v1/object/' + C.BUCKET + '/' + name, {
        method: 'POST',
        headers: { apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'image/jpeg', 'x-upsert': 'false' },
        body: blob
      });
      if (!r.ok) { let m = 'Falha no envio da imagem'; try { m = (await r.json()).message || m; } catch (e) { /* ignore */ } throw new Error(m); }
      return BASE + '/storage/v1/object/public/' + C.BUCKET + '/' + name;
    },

    /* Autenticação do administrador */
    isSignedIn() {
      if (demo) return !!LS.get('owg_demo_session', false);
      return !!LS.get('owg_session', null);
    },
    sessionEmail() { return demo ? 'modo demonstração' : ((LS.get('owg_session', {}) || {}).email || ''); },
    async signIn(email, password) {
      if (demo) {
        if (password !== C.DEMO_ADMIN_PASSWORD) throw new Error('Palavra-passe incorreta.');
        LS.set('owg_demo_session', true); return;
      }
      const r = await fetch(BASE + '/auth/v1/token?grant_type=password', {
        method: 'POST', headers: { apikey: C.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error_description || j.msg || 'Email ou palavra-passe incorretos.');
      LS.set('owg_session', { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at, email });
    },
    signOut() { LS.del('owg_session'); LS.del('owg_demo_session'); },
    resetDemo() { ['owg_demo_props', 'owg_demo_reqs', 'owg_demo_content'].forEach(LS.del); }
  };

  window.OWG = window.OWG || {};
  window.OWG.api = api;
})();
