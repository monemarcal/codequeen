/*==================================
* My Path — timeline content
*
* Both languages live here as plain data. The carousel renders whichever
* one matches <html lang>, so the copy stays static and reviewable in one
* place instead of being duplicated across .lang-pt / .lang-en markup.
*
* id is the year range: the one label identical in PT and EN, which keeps a
* card as a single row in analytics regardless of the language it was read in.
==================================== */

export const TIMELINE_ITEMS = [
	{
		id: "2025",
		title: { pt: "2025 — Sr. Product Manager · RecargaPay", en: "2025 — Sr. Product Manager · RecargaPay" },
		body: { pt: "Liderança de produtos digitais com foco em integrações complexas, estratégias regulatórias e soluções centradas no usuário, especialmente no ecossistema financeiro e de pagamentos.", en: "Leadership of digital products focused on complex integrations, regulatory strategies, and user-centered solutions, especially in the financial and payments ecosystem." },
		tags: { pt: "Fintech · Estratégia de Produto · Inovação Regulada · Digital Wallet · C-Level Alignment", en: "Fintech · Product Strategy · Regulated Innovation · Digital Wallet · C-Level Alignment" }
	},
	{
		id: "2022–2025",
		title: { pt: "2022–2025 — Biz Dev Products Manager · RecargaPay", en: "2022–2025 — Biz Dev Products Manager · RecargaPay" },
		body: { pt: "Responsável por orquestrar projetos de alto impacto envolvendo novas fontes de receita, negociação com parceiros, estruturação de jornadas digitais e uso intensivo de dados para suportar decisões de negócio.", en: "Responsible for orchestrating high-impact projects involving new revenue streams, partner negotiations, structuring digital journeys, and intensive use of data to support business decisions." },
		tags: { pt: "Product-Led Growth · APIs · Operações Financeiras · Negociação Estratégica · Go-to-Market", en: "Product-Led Growth · APIs · Financial Operations · Strategic Negotiation · Go-to-Market" }
	},
	{
		id: "2019–2022",
		title: { pt: "2019–2022 — Product Owner · RecargaPay", en: "2019–2022 — Product Owner · RecargaPay" },
		body: { pt: "Atuação full-cycle na liderança de verticais de produtos como seguros, gás e transporte, conectando visão estratégica ao delivery técnico em ambientes de inovação contínua.", en: "Full-cycle role leading product verticals such as insurance, gas, and transport, connecting strategic vision to technical delivery in continuous innovation environments." },
		tags: { pt: "Growth Hacking · Multivertical App · Digital Expansion · Design Thinking · Ciclo de Vida do Produto", en: "Growth Hacking · Multivertical App · Digital Expansion · Design Thinking · Product Lifecycle" }
	},
	{
		id: "2024–Presente",
		title: { pt: "2024–Presente — Coordenadora GT Produto · Women Leaders in Fintechs", en: "2024–Present — Product WG Coordinator · Women Leaders in Fintechs" },
		body: { pt: "Atuação voluntária promovendo liderança feminina no setor de fintechs por meio de conteúdo, eventos e redes de apoio.", en: "Volunteer work promoting female leadership in the fintech sector through content, events, and support networks." },
		tags: { pt: "Liderança Feminina · Comunidade · Mentoria Estratégica · Diversidade Executiva", en: "Female Leadership · Community · Strategic Mentorship · Executive Diversity" }
	},
	{
		id: "2006–2018",
		title: { pt: "2006–2018 — Founder & CEO · Blume Design", en: "2006–2018 — Founder & CEO · Blume Design" },
		body: { pt: "Fundadora de consultoria em inovação, atuando no desenho de soluções digitais e branding para grandes marcas. Projetos com GPA, Citibank, Safra e Prefeitura de São Paulo.", en: "Founder of an innovation consultancy, working on digital solutions and branding for major brands. Projects with GPA, Citibank, Safra, and the City of São Paulo." },
		tags: { pt: "Consultoria Estratégica · UX/UI · Digital Business · Design Thinking · Portfólio de Impacto", en: "Strategic Consulting · UX/UI · Digital Business · Design Thinking · Impact Portfolio" }
	},
	{
		id: "2016–2018",
		title: { pt: "2016–2018 — COO · TecleTaxi (Grupo Human Bios)", en: "2016–2018 — COO · TecleTaxi (Grupo Human Bios)" },
		body: { pt: "Responsável pela estruturação do plano de negócios, captação de R$ 4 milhões, lançamento de produto digital para mobilidade corporativa e liderança de operação full-stack.", en: "Responsible for structuring the business plan, raising R$ 4 million, launching a digital product for corporate mobility, and leading full-stack operations." },
		tags: { pt: "Mobility Tech · Captação de Recursos · MVP · Go-to-Market Lean · Branding Estratégico", en: "Mobility Tech · Fundraising · MVP · Go-to-Market Lean · Strategic Branding" }
	},
	{
		id: "2012–2016",
		title: { pt: "2012–2016 — Co-founder & CPO · FrontPay", en: "2012–2016 — Co-founder & CPO · FrontPay" },
		body: { pt: "Liderou a concepção de um app de pagamentos digitais para empresas e unbanked. Conduziu modelagem, parcerias jurídicas e estruturação de MVP funcional.", en: "Led the conception of a digital payments app for businesses and the unbanked. Conducted modeling, legal partnerships, and functional MVP structuring." },
		tags: { pt: "Fintech Early Stage · B2B Payments · Product Design · Mobile Banking · MVP Thinking", en: "Fintech Early Stage · B2B Payments · Product Design · Mobile Banking · MVP Thinking" }
	},
	{
		id: "2006–2012",
		title: { pt: "2006–2012 — Projetos Digitais · BRQ, Kiman, Emphasys, Programmers", en: "2006–2012 — Digital Projects · BRQ, Kiman, Emphasys, Programmers" },
		body: { pt: "Atuação como designer digital, líder de produto e coordenadora de hubs em projetos com Mercedes-Benz, Citibank, Caixa, Santander, BB, FGV e Governo.", en: "Worked as digital designer, product lead, and hub coordinator on projects with Mercedes-Benz, Citibank, Caixa, Santander, BB, FGV, and Government." },
		tags: { pt: "UX Estratégico · Portais Corporativos · Banca e Varejo · Gestão de Ciclo de Vida", en: "Strategic UX · Corporate Portals · Banking & Retail · Lifecycle Management" }
	},
	{
		id: "2003–2005",
		title: { pt: "2003–2005 — Gerente de Produtos Digitais · FGV", en: "2003–2005 — Digital Products Manager · FGV" },
		body: { pt: "Criadora do GVConsult, conduziu transformação digital de grandes clientes como EDP, SAP, FIESP e SEBRAE, antes mesmo da consolidação do Scrum no Brasil.", en: "Creator of GVConsult, led digital transformation for major clients such as EDP, SAP, FIESP, and SEBRAE, even before Scrum was established in Brazil." },
		tags: { pt: "GovTech · Educação · Knowledge Design · Consultoria Executiva", en: "GovTech · Education · Knowledge Design · Executive Consulting" }
	},
	{
		id: "2000–2003",
		title: { pt: "2000–2003 — Coordenação de Marketing e Professora Convidada · FGV", en: "2000–2003 — Marketing Coordination and Guest Lecturer · FGV" },
		body: { pt: "Implementou portais pioneiros no Brasil e ministrou uma das primeiras disciplinas de Internet Business no país.", en: "Implemented pioneering portals in Brazil and taught one of the country’s first Internet Business courses." },
		tags: { pt: "Internet como Ambiente de Negócios · Inovação Acadêmica", en: "Internet as Business Environment · Academic Innovation" }
	},
	{
		id: "1999–2000",
		title: { pt: "1999–2000 — Relações Públicas · Unicomm Digital", en: "1999–2000 — Public Relations · Unicomm Digital" },
		body: { pt: "Atuação em projetos de comunicação e eventos estratégicos voltados à liderança empresarial e inovação digital emergente.", en: "Worked on communication projects and strategic events focused on business leadership and emerging digital innovation." },
		tags: { pt: "Eventos C-Level · Estratégia de Comunicação · Jovem Aprendiz", en: "C-Level Events · Communication Strategy · Young Talent" }
	}
];
