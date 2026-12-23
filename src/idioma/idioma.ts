// Idioma da página: português (padrão) ou inglês.
// Quem decide é o script no <head> do index.html, antes da página aparecer; aqui só aplicamos.

import { textosEn } from "./en"

export type Idioma = "pt" | "en"

export const idioma: Idioma = document.documentElement.dataset.idioma === "en" ? "en" : "pt"

// Textos pequenos que o JavaScript escreve (botões dos cards, rótulos)
const textosDaInterface = {
    pt: { verDetalhes: "Ver detalhes", verMenos: "Ver menos", meuPapel: "Meu papel", stack: "Stack" },
    en: { verDetalhes: "See details", verMenos: "See less", meuPapel: "My role", stack: "Stack" },
}
export const rotulos = textosDaInterface[idioma]

const ENDERECO = "https://noemimedeiros.github.io/"

export function aplicarIdioma(): void {
    if (idioma === "en") {
        document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((elemento) => {
            const texto = textosEn[elemento.dataset.i18n!]
            if (texto) elemento.innerHTML = texto
        })
        document.querySelectorAll<HTMLElement>("[data-i18n-aria]").forEach((elemento) => {
            const texto = textosEn[elemento.dataset.i18nAria!]
            if (texto) elemento.setAttribute("aria-label", texto)
        })
        document.querySelectorAll<HTMLImageElement>("[data-i18n-alt]").forEach((imagem) => {
            const texto = textosEn[imagem.dataset.i18nAlt!]
            if (texto) imagem.alt = texto
        })

        document.title = "Noemi Medeiros · Full-Stack Developer"
        document.querySelector('meta[name="description"]')
            ?.setAttribute("content", "Portfolio of Noemi Medeiros (Noemi Leandro Medeiros da Nobrega), full-stack developer, from design to code. Creator of IxoyeConnect.")
        // A versão em inglês tem endereço próprio, mas só quem está nele (?lang=en) aponta para ele:
        // na página principal, isso faria o Google descartar a versão em português
        if (new URLSearchParams(location.search).get("lang") === "en") {
            document.querySelector('link[rel="canonical"]')?.setAttribute("href", `${ENDERECO}?lang=en`)
        }
    }

    // Botão do idioma: mostra o atual e marca a opção na lista
    document.querySelector(".lang-current")!.textContent = idioma.toUpperCase()
    document.querySelectorAll<HTMLAnchorElement>(".lang-option").forEach((opcao) => {
        if (opcao.dataset.idioma === idioma) opcao.setAttribute("aria-current", "true")
    })

    // Em português o endereço fica limpo, sem o ?lang=pt
    const parametros = new URLSearchParams(location.search)
    if (parametros.get("lang") === "pt") {
        parametros.delete("lang")
        const busca = parametros.toString()
        history.replaceState(null, "", location.pathname + (busca ? `?${busca}` : "") + location.hash)
    }

    document.documentElement.classList.add("idioma-pronto")
}

// Abre e fecha a lista de idiomas; fecha ao clicar fora ou com Esc
export function iniciarMenuDeIdioma(): void {
    const seletor = document.querySelector<HTMLElement>(".lang")!
    const botao = seletor.querySelector<HTMLButtonElement>(".lang-button")!

    function abrir(aberto: boolean): void {
        seletor.classList.toggle("is-aberto", aberto)
        botao.setAttribute("aria-expanded", String(aberto))
    }

    botao.addEventListener("click", () => abrir(!seletor.classList.contains("is-aberto")))
    document.addEventListener("click", (evento) => {
        if (!seletor.contains(evento.target as Node)) abrir(false)
    })
    document.addEventListener("keydown", (evento) => {
        if (evento.key === "Escape" && seletor.classList.contains("is-aberto")) {
            abrir(false)
            botao.focus()
        }
    })

    // Ao trocar, a página recarrega no outro idioma, no mesmo ponto da rolagem
    seletor.querySelectorAll<HTMLAnchorElement>(".lang-option").forEach((opcao) => {
        opcao.addEventListener("click", (evento) => {
            if (opcao.dataset.idioma === idioma) {
                evento.preventDefault()
                abrir(false)
                return
            }
            sessionStorage.setItem("rolagem", String(window.scrollY))
        })
    })
}

// Volta ao ponto em que a pessoa estava antes de trocar de idioma (uma vez só)
export function posicaoAntesDaTroca(): number | null {
    const salva = sessionStorage.getItem("rolagem")
    sessionStorage.removeItem("rolagem")
    return salva === null ? null : Number(salva)
}
