// Dados pessoais e de contato. Trocar aqui atualiza o site inteiro.

export const perfil = {
    nome: "Noemi Medeiros",
    cargo: "Desenvolvedora Full-Stack",
    github: "https://github.com/noemimedeiros",
    linkedin: "https://www.linkedin.com/in/noemi-medeiros",
}

// Tecnologias, em blocos: o que uso todo dia, cada área com o que faço nela, e o que estou explorando
export interface BlocoStack {
    titulo: string
    texto: string
    itens: string[]
    tipo?: "destaque" | "explorando"
}

export const stack: BlocoStack[] = [
    {
        titulo: "No dia a dia",
        texto: "A base dos sistemas de gestão pública e dos meus projetos.",
        itens: ["Python", "Django", "JavaScript", "SQL", "MySQL", "Docker"],
        tipo: "destaque",
    },
    {
        titulo: "Explorando agora",
        texto: "Fora da minha stack de costume: o Zelo e o fundo animado deste site.",
        itens: ["Flutter", "Dart", "Supabase", "Angular", "Rust"],
        tipo: "explorando",
    },
    { titulo: "Back-end", texto: "APIs, regras de negócio e tarefas em segundo plano.", itens: ["Django REST Framework", "Celery", "Redis"] },
    { titulo: "Front-end", texto: "Telas responsivas e animações que guiam o usuário.", itens: ["TypeScript", "HTML", "CSS", "GSAP"] },
    { titulo: "Dados", texto: "Modelagem, functions, procedures e eventos.", itens: ["MySQL", "PostgreSQL"] },
    { titulo: "Ferramentas", texto: "Do protótipo ao deploy.", itens: ["Figma", "Git", "Linux", "Poetry"] },
]
