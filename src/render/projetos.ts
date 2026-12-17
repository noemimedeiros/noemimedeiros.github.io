// Monta a vitrine de projetos e as tecnologias a partir dos dados.

import type { BlocoStack } from "../dados/perfil"
import { rotulos } from "../idioma/idioma"
import type { Imagem, Link, Projeto } from "../dados/projetos"

// Os caminhos dos dados começam em /img. No GitHub Pages o site fica em /portfolio/
function caminho(src: string): string {
    return import.meta.env.BASE_URL + src.replace(/^\//, "")
}

function numero(indice: number): string {
    return String(indice + 1).padStart(2, "0")
}

// Marca do GitHub (Octicons), usada nos links de repositório
export const iconeGithub = `<svg class="icon-github" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>`

function linkRepositorio(repositorio: Link): string {
    return `
        <a class="project-repo" href="${repositorio.href}" target="_blank" rel="noopener">
            ${iconeGithub}<span>${repositorio.rotulo}</span>
        </a>
    `
}

function lista(itens: string[], classe: string): string {
    return itens.map((item) => `<li class="${classe}">${item}</li>`).join("")
}

function visualImagens(imagens: Imagem[], nome: string): string {
    const celulares = imagens.every((imagem) => imagem.formato === "celular")

    if (celulares) {
        return `
            <div class="project-phones">
                ${imagens.map((imagem) => `
                    <figure class="phone">
                        <img src="${caminho(imagem.src)}" alt="${imagem.alt}" loading="lazy" decoding="async">
                    </figure>
                `).join("")}
            </div>
        `
    }

    // Telas de computador ao fundo, e o celular (se houver) flutuando na frente
    const telas = imagens.filter((imagem) => imagem.formato === "tela")
    const aparelhos = imagens.filter((imagem) => imagem.formato !== "tela")

    return `
        <div class="project-screens ${aparelhos.length ? "has-device" : ""}">
            ${telas.map((imagem) => `
                <figure class="screen">
                    <div class="screen-bar" aria-hidden="true"><span></span><span></span><span></span><small>${nome}</small></div>
                    <img src="${caminho(imagem.src)}" alt="${imagem.alt}" loading="lazy" decoding="async">
                </figure>
            `).join("")}
            ${aparelhos.map((imagem) => `
                <figure class="${imagem.formato === "mockup" ? "device-mockup" : "phone device-phone"}">
                    <img src="${caminho(imagem.src)}" alt="${imagem.alt}" loading="lazy" decoding="async">
                </figure>
            `).join("")}
        </div>
    `
}

// Links de fora (https://...) ficam como estão; os do próprio portfólio ganham o /portfolio/
function endereco(href: string): string {
    return href.startsWith("http") ? href : caminho(href)
}

function botoes(links: Link[], nota?: string): string {
    return `
        <div class="project-demo">
            <div class="project-links">
                ${links.map((link) => `
                    <a class="btn" href="${endereco(link.href)}" target="_blank" rel="noopener">
                        ${link.rotulo} <span aria-hidden="true">↗</span>
                    </a>
                `).join("")}
            </div>
            ${nota ? `<small>${nota}</small>` : ""}
        </div>
    `
}

export function renderizarProjetos(alvo: HTMLElement, projetos: Projeto[]): void {
    alvo.innerHTML = projetos.map((projeto, indice) => `
        <article class="project" id="projeto-${projeto.id}" data-cor="${projeto.cor}" style="--project-color: ${projeto.cor}">
            <div class="project-info">
                <div class="project-header">
                    <span class="project-number">${numero(indice)}</span>
                    <span class="project-meta">
                        ${projeto.repositorio ? linkRepositorio(projeto.repositorio) : ""}
                        ${projeto.status ? `<span class="project-status"><span class="status-dot" aria-hidden="true"></span>${projeto.status}</span>` : ""}
                        <span class="project-period">${projeto.periodo}</span>
                    </span>
                </div>
                <h3 class="project-name">${projeto.nome}</h3>
                <p class="project-context">${projeto.contexto}</p>
                <p class="project-summary">${projeto.resumo}</p>
                <!-- No celular os detalhes ficam fechados atrás de um botão, para o card não ficar enorme -->
                <button class="project-toggle" type="button" aria-expanded="false" aria-controls="detalhes-${projeto.id}">
                    ${rotulos.verDetalhes} <span aria-hidden="true">+</span>
                </button>
                <div class="project-more" id="detalhes-${projeto.id}">
                    <ul class="project-highlights${projeto.status ? " has-status" : ""}">${lista(projeto.destaques, "highlight")}</ul>
                    <div class="project-tags">
                        <div>
                            <small>${rotulos.meuPapel}</small>
                            <ul>${lista(projeto.papel, "tag tag-role")}</ul>
                        </div>
                        <div>
                            <small>${rotulos.stack}</small>
                            <ul>${lista(projeto.stack, "tag")}</ul>
                        </div>
                    </div>
                </div>
            </div>
            <div class="project-visual">
                ${visualImagens(projeto.imagens, projeto.nome)}
                ${projeto.links?.length ? botoes(projeto.links, projeto.nota) : ""}
            </div>
        </article>
    `).join("")
}

// Índice da vitrine: número e nome de cada projeto, cada um leva direto ao seu card
export function renderizarIndiceProjetos(alvo: HTMLElement, projetos: Projeto[]): void {
    alvo.innerHTML = projetos.map((projeto, indice) => `
        <a class="projects-index-link" href="#projeto-${projeto.id}" data-card="${indice}">
            <span class="projects-index-number">${numero(indice)}</span>${projeto.nome}
        </a>`).join("")
}

// Tecnologias em blocos (bento)
export function renderizarStack(alvo: HTMLElement, blocos: BlocoStack[]): void {
    alvo.innerHTML = blocos.map((bloco) => `
        <article class="stack-card${bloco.tipo ? ` is-${bloco.tipo}` : ""}">
            <h3>${bloco.tipo === "explorando" ? '<span class="stack-pulse" aria-hidden="true"></span>' : ""}${bloco.titulo}</h3>
            <p>${bloco.texto}</p>
            <ul>${bloco.itens.map((item) => `<li>${item}</li>`).join("")}</ul>
        </article>`).join("")
}
