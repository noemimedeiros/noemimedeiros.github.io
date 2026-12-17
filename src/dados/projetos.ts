// Projetos do portfólio. Para adicionar um novo, basta colocar mais um item na lista:
// a vitrine é montada a partir daqui. Cada projeto tem também os textos em inglês (en).

export interface Imagem {
    src: string
    alt: string
    // tela: print de computador, ganha a barra de navegador
    // celular: print de celular, ganha a moldura de celular
    // mockup: a imagem já vem com o aparelho desenhado, entra sem moldura
    formato: "tela" | "celular" | "mockup"
}

export interface Projeto {
    id: string
    nome: string
    periodo: string
    // Selo ao lado do período, com o pontinho verde (ex.: "No ar")
    status?: string
    contexto: string
    resumo: string
    papel: string[]
    destaques: string[]
    stack: string[]
    cor: string
    imagens: Imagem[]
    // Botões do card (demonstração, site...). Sem links, o card não mostra botões.
    links?: Link[]
    // Repositório público: aparece discreto no topo do card, com o ícone do GitHub
    repositorio?: Link
    nota?: string
    // Versão em inglês: os textos na mesma ordem (imagens e links também, pela posição)
    en: TextosEmIngles
}

export interface TextosEmIngles {
    periodo?: string
    status?: string
    contexto: string
    resumo: string
    papel: string[]
    destaques: string[]
    imagens: string[]
    links?: string[]
    repositorio?: string
    nota?: string
}

// O projeto com os textos no idioma da página
export function projetoNoIdioma(projeto: Projeto, idioma: "pt" | "en"): Projeto {
    if (idioma === "pt") return projeto
    const { en } = projeto
    return {
        ...projeto,
        periodo: en.periodo ?? projeto.periodo,
        status: en.status ?? projeto.status,
        contexto: en.contexto,
        resumo: en.resumo,
        papel: en.papel,
        destaques: en.destaques,
        imagens: projeto.imagens.map((imagem, i) => ({ ...imagem, alt: en.imagens[i] ?? imagem.alt })),
        links: projeto.links?.map((link, i) => ({ ...link, rotulo: en.links?.[i] ?? link.rotulo })),
        repositorio: projeto.repositorio && { ...projeto.repositorio, rotulo: en.repositorio ?? projeto.repositorio.rotulo },
        nota: en.nota ?? projeto.nota,
    }
}

export interface Link {
    rotulo: string
    href: string
}

export const projetos: Projeto[] = [
    {
        id: "zelo",
        nome: "Zelo",
        periodo: "2026",
        contexto: "Fora da minha stack de costume, com IA como par de programação",
        resumo: "App para cidadãos registrarem problemas de infraestrutura da cidade e acompanharem a resposta dos órgãos públicos, com site de divulgação.",
        papel: ["Idealização", "Requisitos", "UI/UX", "Banco de dados", "App e site"],
        destaques: [
            "Contas de cidadãos e de órgãos públicos, com moderação e denúncias",
            "Notificações no app, por push e por e-mail",
            "Bloqueio do app com digital ou PIN",
            "Tema claro e escuro com efeito de vidro",
        ],
        stack: ["Flutter", "Dart", "Supabase", "PostgreSQL", "Angular", "TypeScript", "GSAP"],
        cor: "#ffc400",
        imagens: [
            { src: "/img/zelo/lista-escuro.webp", alt: "Lista de problemas registrados no Zelo", formato: "celular" },
            { src: "/img/zelo/registrar-foto-escuro.webp", alt: "Tela de registrar um problema com foto", formato: "celular" },
            { src: "/img/zelo/votacao-escuro.webp", alt: "Tela de apoio a um problema", formato: "celular" },
        ],
        links: [
            { rotulo: "Ver demonstração", href: "/demo/zelo/" },
            { rotulo: "Ver site", href: "https://noemimedeiros.github.io/zelo_website/" },
        ],
        repositorio: { rotulo: "Código do site", href: "https://github.com/noemimedeiros/zelo_website" },
        nota: "Na demonstração, os dados são fictícios. Entre com qualquer e-mail e a senha Teste@12345.",
        en: {
            contexto: "Outside my usual stack, with AI as a pair programmer",
            resumo: "App for citizens to report city infrastructure problems and follow the response from public agencies, with a promotional website.",
            papel: ["Ideation", "Requirements", "UI/UX", "Database", "App and website"],
            destaques: [
                "Citizen and public agency accounts, with moderation and reports",
                "In-app, push and e-mail notifications",
                "App lock with fingerprint or PIN",
                "Light and dark themes with a glass effect",
            ],
            imagens: ["List of problems reported on Zelo", "Screen for reporting a problem with a photo", "Screen for supporting a problem"],
            links: ["View demo", "View website"],
            repositorio: "Website code",
            nota: "The demo uses fictional data. Sign in with any e-mail and the password Teste@12345.",
        },
    },
    {
        id: "ixoye",
        nome: "IxoyeConnect",
        periodo: "2024 — hoje",
        status: "No ar",
        contexto: "Projeto autoral e TCC",
        resumo: "Sistema de gestão e comunicação para igrejas. Um PWA que reúne membros, departamentos, eventos, escalas, conteúdos, contribuições e relatórios num só lugar.",
        papel: ["Idealização", "Requisitos", "Modelagem do banco", "Back-end", "Front-end", "UI/UX"],
        destaques: [
            "SaaS com clientes locais pagando assinatura",
            "Gestão de membros, departamentos, eventos e escalas",
            "Notificações push e instalação como app (PWA)",
            "Ambiente com Docker: Django, MySQL e Vite",
            "Site de apresentação com animações em GSAP",
        ],
        stack: ["Python", "Django", "MySQL", "JavaScript", "Vite", "GSAP", "Docker"],
        cor: "#3dbd90",
        imagens: [
            { src: "/img/ixoye/desktop.png", alt: "Painel do IxoyeConnect no computador", formato: "tela" },
            { src: "/img/ixoye/celular.webp", alt: "Página inicial do IxoyeConnect no celular", formato: "mockup" },
        ],
        links: [
            { rotulo: "Acessar o sistema", href: "https://ixoyeconnect.cloud/login/" },
            { rotulo: "Conhecer o Ixoye", href: "https://ixoyeconnect.cloud/" },
        ],
        en: {
            periodo: "2024 — present",
            status: "Live",
            contexto: "Personal project and undergraduate thesis",
            resumo: "Management and communication system for churches. A PWA that brings members, departments, events, schedules, content, contributions and reports together in one place.",
            papel: ["Ideation", "Requirements", "Database modeling", "Back-end", "Front-end", "UI/UX"],
            destaques: [
                "SaaS with local clients paying a subscription",
                "Management of members, departments, events and schedules",
                "Push notifications and installable as an app (PWA)",
                "Docker environment: Django, MySQL and Vite",
                "Presentation website with GSAP animations",
            ],
            imagens: ["IxoyeConnect dashboard on desktop", "IxoyeConnect home page on mobile"],
            links: ["Open the system", "Discover Ixoye"],
        },
    },
    {
        id: "magretes",
        nome: "Magretes Motos",
        periodo: "2025",
        contexto: "Front-end completo",
        resumo: "Sistema de gestão para uma loja de motos: estoque, vendas, clientes, funcionários, financeiro e histórico de atividades.",
        papel: ["Front-end", "UI/UX", "Responsividade"],
        destaques: [
            "Tema claro e escuro",
            "Menu lateral que abre com gesto no celular",
            "Instalável como app, com service worker",
            "Proteção contra perda de dados e envio duplicado de formulários",
        ],
        stack: ["Django Templates", "HTML", "CSS", "JavaScript", "Bootstrap"],
        cor: "#e0352b",
        imagens: [
            { src: "/img/magretesmotos/photo_2025-07-20_11-35-09.jpg", alt: "Tela de gerenciar produtos do Magretes Motos no computador", formato: "tela" },
            { src: "/img/magretesmotos/photo_2025-07-20_12-56-31.jpg", alt: "Tela de gerenciar produtos do Magretes Motos no celular", formato: "celular" },
        ],
        en: {
            contexto: "Complete front-end",
            resumo: "Management system for a motorcycle shop: inventory, sales, customers, employees, finances and activity history.",
            papel: ["Front-end", "UI/UX", "Responsiveness"],
            destaques: [
                "Light and dark themes",
                "Side menu that opens with a swipe on mobile",
                "Installable as an app, with a service worker",
                "Protection against data loss and duplicate form submissions",
            ],
            imagens: ["Magretes Motos product management screen on desktop", "Magretes Motos product management screen on mobile"],
        },
    },
    {
        id: "zecafes",
        nome: "ZéCafés",
        periodo: "2022 — 2023",
        contexto: "Engenharia de Software 1. No período seguinte, virei monitora da disciplina",
        resumo: "Sistema de atendimento para cafeteria: o barista monta o pedido (tamanho, açúcar, temperatura, para levar) e o gerente cuida da equipe e do histórico.",
        papel: ["Idealização", "Requisitos", "Banco de dados", "Back-end", "Front-end"],
        destaques: [
            "Tela de venda pensada para o ritmo do balcão",
            "Cadastro e gestão de baristas",
            "Histórico de pedidos com paginação",
        ],
        stack: ["Python", "Django", "MySQL", "JavaScript", "CSS"],
        cor: "#c9977f",
        imagens: [
            { src: "/img/zecafes/fazer-pedido.png", alt: "Protótipo da tela de fazer pedido do ZéCafés", formato: "tela" },
            { src: "/img/zecafes/tela-barista.png", alt: "Protótipo da tela de pedidos do barista no ZéCafés", formato: "tela" },
        ],
        repositorio: { rotulo: "Código", href: "https://github.com/noemimedeiros/ZeCafes" },
        en: {
            contexto: "Software Engineering 1. The following semester, I became the course's teaching assistant",
            resumo: "Ordering system for a coffee shop: the barista builds the order (size, sugar, temperature, to go) and the manager takes care of the team and the history.",
            papel: ["Ideation", "Requirements", "Database", "Back-end", "Front-end"],
            destaques: [
                "Sales screen designed for the pace of the counter",
                "Barista registration and management",
                "Paginated order history",
            ],
            imagens: ["ZéCafés order screen prototype", "ZéCafés barista orders screen prototype"],
            repositorio: "Code",
        },
    },
]
