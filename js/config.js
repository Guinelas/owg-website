/* ==========================================================================
   OWG — Configuração
   --------------------------------------------------------------------------
   1. Para ligar à base de dados real, preencha SUPABASE_URL e SUPABASE_ANON_KEY
      (ver README.md). A "anon key" é pública por desenho; a segurança está nas
      regras RLS definidas em supabase/schema.sql.
   2. Enquanto estiverem vazios, o site corre em MODO DEMONSTRAÇÃO: os dados
      ficam apenas no browser (localStorage) e a palavra-passe do admin é "admin".
   ========================================================================== */
window.OWG_CONFIG = {
  SUPABASE_URL: '',        // ex.: 'https://abcdxyz.supabase.co'
  SUPABASE_ANON_KEY: '',   // ex.: 'eyJhbGciOi...'
  BUCKET: 'properties',
  DEMO_ADMIN_PASSWORD: 'admin',

  TYPES: ['T0', 'T1', 'T2', 'T3', 'T4', 'T5+', 'Moradia', 'Terreno', 'Comercial'],

  STATUS: {
    disponivel: 'Disponível',
    reservado: 'Reservado',
    vendido: 'Vendido',
    oculto: 'Oculto (rascunho)'
  },

  /* Leads: estados do funil e origens (os estados têm de coincidir com o schema.sql) */
  LEAD_STATUS: {
    novo: 'Novo',
    contactado: 'Contactado',
    visita: 'Visita agendada',
    proposta: 'Proposta',
    fechado: 'Fechado',
    perdido: 'Perdido'
  },
  LEAD_SOURCES: {
    site: 'Site',
    telefone: 'Telefone',
    whatsapp: 'WhatsApp',
    email: 'Email',
    presencial: 'Presencial',
    redes: 'Redes sociais',
    indicacao: 'Indicação',
    outro: 'Outro'
  },

  /* Menu expansível: cada entrada tem uma pré-visualização */
  MENU: [
    { key: 'home', href: 'index.html', label: 'Início',
      blurb: 'Arquitetura, construção e imobiliário numa só visão.',
      img: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=70' },
    { key: 'properties', href: 'propriedades.html', label: 'Propriedades',
      blurb: 'Imóveis selecionados para venda.',
      img: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=70' },
    { key: 'process', href: 'processo.html', label: 'Processo',
      blurb: 'Da conceção arquitetónica à escritura, passo a passo.',
      img: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=70' },
    { key: 'about', href: 'sobre.html', label: 'Sobre',
      blurb: 'Quem somos, o que defendemos e para onde vamos.',
      img: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=70' },
    { key: 'contact', href: 'contacto.html', label: 'Contacto',
      blurb: 'Fale connosco ou agende uma visita.',
      img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=70' }
  ],

  HERO_IMG: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=2000&q=75',

  /* Textos editáveis do site (painel de administração → separador "Site") */
  CONTENT: [
    { group: 'Página inicial', fields: [
      { key: 'hero_title', label: 'Título principal', type: 'area', def: 'Espaços moldados pela visão.\nConstruídos com propósito.' },
      { key: 'hero_text', label: 'Texto de apresentação', type: 'area', def: 'Unimos arquitetura, construção e imobiliário para criar lugares que resistem ao tempo. Da primeira ideia ao espaço final, cada projeto começa com uma visão clara e um compromisso com a qualidade.' },
      { key: 'services_title', label: 'Serviços — título', type: 'text', def: 'Do desenho à chave na mão' },
      { key: 'services_intro', label: 'Serviços — introdução', type: 'text', def: 'Três disciplinas, uma única equipa.' },
      { key: 'svc1_title', label: 'Serviço 1 — título', type: 'text', def: 'Arquitetura' },
      { key: 'svc1_text', label: 'Serviço 1 — texto', type: 'area', def: 'Projetos desenhados à medida do terreno, da luz e do modo de vida de quem os vai habitar.' },
      { key: 'svc2_title', label: 'Serviço 2 — título', type: 'text', def: 'Construção' },
      { key: 'svc2_text', label: 'Serviço 2 — texto', type: 'area', def: 'Execução rigorosa, materiais selecionados e acompanhamento de obra do primeiro ao último detalhe.' },
      { key: 'svc3_title', label: 'Serviço 3 — título', type: 'text', def: 'Imobiliário' },
      { key: 'svc3_text', label: 'Serviço 3 — texto', type: 'area', def: 'Uma seleção cuidada de imóveis para venda, apresentados com transparência e acompanhados até à escritura.' },
      { key: 'featured_title', label: 'Destaques — título', type: 'text', def: 'Imóveis em destaque' },
      { key: 'why_title', label: 'Diferenciadores — título', type: 'text', def: 'Porquê a OWG' },
      { key: 'why1_title', label: 'Diferenciador 1 — título', type: 'text', def: 'Visão integrada' },
      { key: 'why1_text', label: 'Diferenciador 1 — texto', type: 'area', def: 'Arquitetos, construtores e consultores imobiliários trabalham em conjunto, sem perdas de informação pelo caminho.' },
      { key: 'why2_title', label: 'Diferenciador 2 — título', type: 'text', def: 'Qualidade verificável' },
      { key: 'why2_text', label: 'Diferenciador 2 — texto', type: 'area', def: 'Cada fase tem critérios claros de controlo, para que o resultado final corresponda ao que foi prometido.' },
      { key: 'why3_title', label: 'Diferenciador 3 — título', type: 'text', def: 'Acompanhamento próximo' },
      { key: 'why3_text', label: 'Diferenciador 3 — texto', type: 'area', def: 'Um interlocutor dedicado do primeiro contacto à entrega, com comunicação simples e prazos transparentes.' },
      { key: 'cta_title', label: 'Chamada final — título', type: 'text', def: 'Tem um projeto em mente?' },
      { key: 'cta_text', label: 'Chamada final — texto', type: 'text', def: 'Conte-nos a sua ideia ou agende uma visita a um dos nossos imóveis.' }
    ]},
    { group: 'Processo', fields: [
      { key: 'process_title', label: 'Título', type: 'text', def: 'Um método claro, do primeiro esboço à escritura' },
      { key: 'process_intro', label: 'Introdução', type: 'area', def: 'Trabalhamos por etapas, com decisões partilhadas e prazos transparentes. É assim que garantimos que o resultado final é o que imaginou.' },
      { key: 'step1_title', label: 'Etapa 1 — título', type: 'text', def: 'Conceção arquitetónica' },
      { key: 'step1_text', label: 'Etapa 1 — texto', type: 'area', def: 'Ouvimos as necessidades, estudamos o terreno e desenhamos propostas que equilibram estética, conforto e orçamento.' },
      { key: 'step2_title', label: 'Etapa 2 — título', type: 'text', def: 'Planeamento da construção' },
      { key: 'step2_text', label: 'Etapa 2 — texto', type: 'area', def: 'Projetos de especialidade, licenciamento, calendário e orçamento fechado antes de abrir a primeira fundação.' },
      { key: 'step3_title', label: 'Etapa 3 — título', type: 'text', def: 'Adaptação às suas necessidades' },
      { key: 'step3_text', label: 'Etapa 3 — texto', type: 'area', def: 'Cada decisão é revista consigo. Ajustamos materiais, layouts e acabamentos sem comprometer a coerência do conjunto.' },
      { key: 'step4_title', label: 'Etapa 4 — título', type: 'text', def: 'Aquisição do imóvel' },
      { key: 'step4_text', label: 'Etapa 4 — texto', type: 'area', def: 'Para quem compra um imóvel existente: visita, proposta, contrato-promessa e escritura, com acompanhamento em cada passo.' }
    ]},
    { group: 'Sobre', fields: [
      { key: 'about_title', label: 'Título', type: 'text', def: 'Construímos lugares com carácter' },
      { key: 'about_intro', label: 'Introdução', type: 'area', def: 'A OWG nasceu da convicção de que a arquitetura, a construção e o imobiliário rendem mais quando partilham a mesma visão.' },
      { key: 'about_story_title', label: 'História — título', type: 'text', def: 'A nossa história' },
      { key: 'about_story', label: 'História — texto', type: 'area', def: 'Começámos como um pequeno atelier de arquitetura e crescemos ao lado dos clientes, assumindo a construção e, mais tarde, a comercialização dos espaços que desenhávamos. Hoje mantemos a mesma forma de trabalhar: proximidade, rigor e atenção ao detalhe.' },
      { key: 'about_vision_title', label: 'Visão — título', type: 'text', def: 'Visão de futuro' },
      { key: 'about_vision', label: 'Visão — texto', type: 'area', def: 'Queremos construir menos e melhor: edifícios duradouros, eficientes e integrados na paisagem, que valorizem as pessoas e os lugares onde se inserem.' },
      { key: 'trust_title', label: 'Confiança — título', type: 'text', def: 'Porque confiam em nós' },
      { key: 'trust1_title', label: 'Motivo 1 — título', type: 'text', def: 'Transparência' },
      { key: 'trust1_text', label: 'Motivo 1 — texto', type: 'area', def: 'Orçamentos claros, prazos realistas e comunicação honesta, mesmo quando há imprevistos.' },
      { key: 'trust2_title', label: 'Motivo 2 — título', type: 'text', def: 'Rigor técnico' },
      { key: 'trust2_text', label: 'Motivo 2 — texto', type: 'area', def: 'Equipas especializadas e controlo de qualidade em todas as fases do projeto.' },
      { key: 'trust3_title', label: 'Motivo 3 — título', type: 'text', def: 'Relação pessoal' },
      { key: 'trust3_text', label: 'Motivo 3 — texto', type: 'area', def: 'Conhecemos cada cliente pelo nome e acompanhamos cada projeto como se fosse o nosso.' }
    ]},
    { group: 'Contactos e rodapé', fields: [
      { key: 'contact_title', label: 'Contacto — título', type: 'text', def: 'Vamos conversar' },
      { key: 'contact_intro', label: 'Contacto — introdução', type: 'area', def: 'Pedidos de informação, dúvidas ou interesse num imóvel: responderemos o mais depressa possível.' },
      { key: 'contact_email', label: 'Email', type: 'text', def: 'geral@owg.pt' },
      { key: 'contact_phone', label: 'Telefone', type: 'text', def: '+351 900 000 000' },
      { key: 'contact_address', label: 'Morada', type: 'text', def: 'Rua da Arquitetura 12, Santarém' },
      { key: 'contact_hours', label: 'Horário', type: 'text', def: 'Segunda a sexta, 9h–18h' },
      { key: 'footer_text', label: 'Rodapé — frase', type: 'text', def: 'Arquitetura, construção e imobiliário.' }
    ]}
  ]
};
