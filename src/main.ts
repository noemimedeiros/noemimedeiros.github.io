// Portfólio
import "./styles/main.css"
import "./styles/main_responsive.css"

import { projetoNoIdioma, projetos } from "./dados/projetos"
import { blocoNoIdioma, perfil, stack } from "./dados/perfil"
import { aplicarIdioma, idioma, iniciarMenuDeIdioma, posicaoAntesDaTroca, rotulos } from "./idioma/idioma"
import { renderizarIndiceProjetos, renderizarProjetos, renderizarStack } from "./render/projetos"
import { iniciarCampo } from "./campo/campo"
import { iniciarForma } from "./forma/forma"
import { iniciarBatedor } from "./batedor/batedor"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { ScrollSmoother } from "gsap/ScrollSmoother"

gsap.registerPlugin(ScrollTrigger, ScrollSmoother)
import { iniciarAnimacoes } from "./animacoes.js"

function elemento<T extends HTMLElement>(seletor: string): T {
    const encontrado = document.querySelector<T>(seletor)
    if (!encontrado) throw new Error(`Elemento não encontrado: ${seletor}`)
    return encontrado
}

function renderizarContato(alvo: HTMLElement): void {
    const links = [
        { rotulo: "LinkedIn", href: perfil.linkedin, texto: "LinkedIn" },
        { rotulo: "GitHub", href: perfil.github, texto: "GitHub" },
    ].filter((link) => link.href)

    alvo.innerHTML = links.map((link) => `
        <a class="contact-link" href="${link.href}" ${link.href.startsWith("http") ? `target="_blank" rel="noopener"` : ""}>
            <small>${link.rotulo}</small>
            <span>${link.texto}</span>
            <span class="contact-arrow" aria-hidden="true">↗</span>
        </a>
    `).join("")
}

// Idioma primeiro: as animações dividem os textos em letras e palavras, então eles já precisam estar trocados
aplicarIdioma()
iniciarMenuDeIdioma()

renderizarProjetos(elemento(".projects-track"), projetos.map((projeto) => projetoNoIdioma(projeto, idioma)))
renderizarIndiceProjetos(elemento(".projects-index"), projetos)
renderizarStack(elemento(".stack-bento"), stack.map((bloco) => blocoNoIdioma(bloco, idioma)))
renderizarContato(elemento(".contact-links"))
elemento(".current-year").textContent = String(new Date().getFullYear())

const poucoMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches

// As fontes mudam a medida dos textos, e o SplitText precisa delas prontas
// Rolagem suave: a página desliza até o ponto pedido, e as animações têm tempo de aparecer.
// No toque fica a rolagem nativa do celular, que já é suave e não pode atrasar o dedo.
const rolagem = poucoMovimento ? null : ScrollSmoother.create({
    wrapper: "#smooth-wrapper",
    content: "#smooth-content",
    smooth: 1,
    smoothTouch: false,
})

// Posições da rolagem em que cada card de projeto fica no meio da tela (só no computador,
// onde os projetos correm de lado). Começa pelo topo da seção, para o título também ser uma parada.
function paradasDosCards(rolagem: ScrollSmoother): number[] | null {
    const pin = document.querySelector(".projects-pin")
    const trilho = document.querySelector<HTMLElement>(".projects-track")
    const gatilho = ScrollTrigger.getAll().find((item) => item.pin === pin)
    if (!gatilho || !trilho) return null

    // Onde o trilho estaria parado (sem o deslocamento lateral do GSAP)
    const base = trilho.getBoundingClientRect().left - Number(gsap.getProperty(trilho, "x"))
    const alvos = [...trilho.querySelectorAll<HTMLElement>(".project")].map((card) => {
        const area = card.getBoundingClientRect()
        const centro = area.left - trilho.getBoundingClientRect().left + area.width / 2
        // O trilho anda 1px de lado para cada 1px de rolagem
        const alvo = gatilho.start + base + centro - window.innerWidth / 2
        return Math.min(Math.max(alvo, gatilho.start), gatilho.end)
    })
    return [rolagem.offset(".projects", "top top"), ...alvos]
}

// Bastam 15% do caminho até o próximo card para ir até ele; menos que isso, volta
function encaixeDosCards(rolagem: ScrollSmoother, posicao: number, descendo: boolean): number | null {
    const paradas = paradasDosCards(rolagem)
    if (!paradas) return null
    const ultima = paradas[paradas.length - 1]
    if (posicao <= paradas[0] + 2 || posicao >= ultima - 2) return null

    const indice = paradas.findIndex((parada, i) => posicao >= parada && posicao < paradas[i + 1])
    const anterior = paradas[indice]
    const proxima = paradas[indice + 1]
    if (Math.abs(posicao - anterior) < 3) return null

    const andado = (posicao - anterior) / (proxima - anterior)
    if (descendo) return andado >= 0.15 ? proxima : anterior
    return andado <= 0.85 ? anterior : proxima
}

// Quanto tempo (s) leva o deslize do topo até o "Sobre mim": a primeira impressão da rolagem
const DESLIZE_DO_TOPO = 1.9
// Quanto tempo (s) leva o deslize de um card de projeto para o outro
const DESLIZE_DO_CARD = 1.1
// Trechos curtos (como do título dos Projetos até o primeiro card) andam mais rápido
function duracaoDoCard(distancia: number): number {
    return Math.min(DESLIZE_DO_CARD, 0.35 + Math.abs(distancia) / 1700)
}
// Os outros encaixes automáticos (entre seções)
const DESLIZE_PADRAO = 1.2

// Ligado quando a rolagem vem de um link do menu, que leva direto ao destino
let rolagemLivre = false
// Deslize automático em andamento (encaixe ou atalho): um clique no menu cancela ele
let deslize: gsap.core.Tween | null = null

// Rolagem guiada, com só duas regras:
// 1. Do topo até o fim dos projetos, cada gesto leva à próxima parada (Sobre, título dos Projetos,
//    cada card e, depois do último, a seção seguinte) com um deslize suave.
// 2. Dali para baixo a rolagem é livre. Descendo, quando a próxima seção já ocupa 35% da tela,
//    a página termina o caminho até ela; subindo, só encaixa bem perto do começo de uma seção.
function encaixarSecoes(rolagem: ScrollSmoother): void {
    const secoes = [...document.querySelectorAll<HTMLElement>("main > section")]
    // A posição real da rolagem (o conteúdo ainda desliza até ela por causa da suavização)
    let ultimaPosicao = window.scrollY
    let ultimoDestino = -1
    // Um gesto termina quando a rodinha fica parada por um instante (o embalo do trackpad conta como o mesmo gesto)
    let ultimaRodinha = 0
    // Depois de um deslize, o resto do mesmo movimento é engolido até a rodinha sossegar
    let travadoAte = 0

    // Paradas da parte guiada, em ordem: topo, Sobre, título dos Projetos, cada card e o começo da seção seguinte
    function paradasGuiadas(): number[] {
        const cards = paradasDosCards(rolagem) ?? [rolagem.offset("#projetos", "top top")]
        return [0, rolagem.offset("#sobre", "top top"), ...cards, rolagem.offset("#projetos", "bottom top")].map(Math.round)
    }

    // Começo da próxima seção abaixo de uma posição
    function proximaSecao(posicao: number): number | undefined {
        return secoes.map((secao) => Math.round(rolagem.offset(secao, "top top")))
            .find((inicio) => inicio > posicao + 2)
    }

    // ease: "power2.inOut" quando sai do repouso; "sine.out" quando continua um movimento que já está
    // acontecendo (começa rápido e só desacelera, sem frear e acelerar de novo)
    function encaixar(destino: number, duracao = DESLIZE_PADRAO, ease = "power2.inOut"): void {
        ultimoDestino = destino
        travadoAte = performance.now() + 700 + duracao * 1000
        deslize?.kill()
        // Começa devagar, acelera e chega devagar. A rodinha fica bloqueada enquanto isso,
        // então nada empurra a página no sentido contrário (era o que fazia ela engasgar)
        const passeio = { posicao: window.scrollY }
        deslize = gsap.to(passeio, {
            posicao: destino,
            duration: duracao,
            ease,
            onUpdate: () => rolagem.scrollTop(passeio.posicao),
        })
    }

    // Só no computador, com a vitrine correndo de lado. Em telas menores (celular, tablet ou janela estreita)
    // os projetos ficam empilhados e a rolagem é toda livre: sem isso, um gesto saía do título dos
    // Projetos direto para depois do último card, pulando todos eles
    const guiada = () => document.documentElement.classList.contains("is-horizontal")

    // Só a rodinha e o trackpad são guiados; barra de rolagem e teclado continuam livres
    window.addEventListener("wheel", (evento) => {
        if (!guiada()) return
        const agora = performance.now()
        if (agora < travadoAte) {
            // Durante o deslize a rodinha não mexe na página: nada de tranco nem de forma recomeçando
            evento.preventDefault()
            travadoAte = Math.max(travadoAte, agora + 300)
            ultimaRodinha = agora
            return
        }
        const gestoNovo = agora - ultimaRodinha > 450
        ultimaRodinha = agora
        if (rolagemLivre) return

        const posicao = window.scrollY
        const paradas = paradasGuiadas()
        // Dentro da parte guiada (ou saindo da seção seguinte de volta para o último card)
        const aqui = paradas.findIndex((parada) => Math.abs(parada - posicao) < 4)
        if (aqui < 0) {
            // Rolagem livre descendo: no instante em que a próxima seção chega a 35% da tela, a página
            // segue até ela no mesmo embalo. Esperar a rolagem parar para só então encaixar fazia
            // a página quase parar e acelerar de novo (o engasgo)
            if (evento.deltaY <= 0 || posicao < paradas[paradas.length - 1]) return
            const vaiPara = posicao + evento.deltaY
            const proxima = proximaSecao(posicao)
            if (proxima === undefined || proxima - vaiPara > window.innerHeight * 0.65) return
            evento.preventDefault()
            encaixar(proxima, Math.min(1, 0.45 + (proxima - posicao) / 2000), "sine.out")
            return
        }
        const proxima = aqui + (evento.deltaY > 0 ? 1 : -1)
        // Na seção depois dos projetos, descendo, a rolagem já é livre
        if (proxima < 0 || proxima >= paradas.length) return
        evento.preventDefault()
        if (!gestoNovo) return
        const destino = paradas[proxima]
        const distancia = destino - posicao
        // Sair do topo é a primeira impressão da rolagem: vai bem devagar
        const duracao = aqui === 0 && proxima === 1 ? DESLIZE_DO_TOPO : duracaoDoCard(distancia)
        encaixar(destino, duracao)
    }, { passive: false })

    ScrollTrigger.addEventListener("scrollEnd", () => {
        if (!guiada()) {
            rolagemLivre = false
            return
        }
        if (rolagemLivre) {
            rolagemLivre = false
            ultimaPosicao = window.scrollY
            return
        }
        const posicao = window.scrollY
        const descendo = posicao > ultimaPosicao
        const subindo = posicao < ultimaPosicao
        ultimaPosicao = posicao
        // Chegou onde o próprio encaixe mandou: não encaixa de novo
        if (Math.abs(posicao - ultimoDestino) < 3) return

        // Na faixa dos projetos, encaixa cada card no meio da tela
        const destinoCard = encaixeDosCards(rolagem, posicao, descendo)
        if (destinoCard !== null) {
            encaixar(destinoCard, duracaoDoCard(destinoCard - posicao))
            return
        }

        // Entre o topo e os Projetos (teclado, barra de rolagem): o topo e o Sobre ocupam uma tela cada
        const [, inicioSobre, inicioProjetos] = paradasGuiadas()
        if (posicao > 2 && posicao < inicioProjetos - 2 && Math.abs(posicao - inicioSobre) > 2) {
            const destino = posicao < inicioSobre
                ? (descendo ? inicioSobre : 0)
                : (descendo ? inicioProjetos : inicioSobre)
            encaixar(destino, DESLIZE_PADRAO)
            return
        }

        // Rolagem livre: descendo, a próxima seção ganha foco assim que ocupa 35% da tela;
        // subindo, só encaixa quando parou bem perto do começo de uma seção
        const inicios = secoes.map((secao) => Math.round(rolagem.offset(secao, "top top")))
        const alturaTela = window.innerHeight
        const perto = inicios.find((inicio) => {
            if (inicio <= inicioProjetos || Math.abs(inicio - posicao) <= 2) return false
            if (descendo) return inicio > posicao && inicio - posicao < alturaTela * 0.65
            // Só quando subiu de fato (parada no fim da página não puxa de volta)
            return subindo && Math.abs(inicio - posicao) < alturaTela * 0.12
        })
        if (perto !== undefined) encaixar(perto, duracaoDoCard(perto - posicao))
    })
}

// Só com mouse ou trackpad: no toque, o encaixe brigaria com o embalo do dedo
if (rolagem && window.matchMedia("(pointer: fine)").matches) encaixarSecoes(rolagem)

// Links internos (#sobre, #projetos...) também deslizam, em vez de pular
document.addEventListener("click", (evento) => {
    const link = (evento.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]')
    if (!link || !rolagem) return
    const destino = document.querySelector(link.getAttribute("href")!)
    if (!destino) return
    evento.preventDefault()
    // Pelo menu pode pular quantas seções quiser: o freio fica desligado até a rolagem parar
    rolagemLivre = true
    // Se a página estava deslizando sozinha, para: senão o deslize puxaria de volta
    deslize?.kill()

    // Todos os links internos deslizam com o mesmo passeio que os encaixes usam, mexendo direto na
    // rolagem suavizada. O scrollTo suave dela às vezes não saía do lugar depois de um encaixe
    // (a página ia para o destino, mas o conteúdo ficava parado onde estava)
    // O índice dos projetos leva ao card: no computador, centralizado na vitrine que corre de lado;
    // no celular, logo abaixo do menu
    const card = link.dataset.card === undefined ? undefined : paradasDosCards(rolagem)?.[Number(link.dataset.card) + 1]
    const alvo = card ?? (link.dataset.card === undefined
        ? rolagem.offset(destino, "top top")
        : rolagem.offset(destino, "top 90px"))
    const passeio = { posicao: rolagem.scrollTop() }
    deslize = gsap.to(passeio, {
        posicao: alvo,
        // Quanto mais longe, um pouco mais demorado, sem passar de 1,8s
        duration: Math.min(1.8, 0.8 + Math.abs(passeio.posicao - alvo) / 6000),
        ease: "power2.inOut",
        onUpdate: () => rolagem.scrollTop(passeio.posicao),
    })
})

// "Ver detalhes" dos projetos no celular: abre e fecha a lista de destaques, papel e stack
document.addEventListener("click", (evento) => {
    const botao = (evento.target as HTMLElement).closest<HTMLButtonElement>(".project-toggle")
    if (!botao) return
    const aberto = botao.closest(".project")!.classList.toggle("is-aberto")
    botao.setAttribute("aria-expanded", String(aberto))
    botao.firstChild!.textContent = `${aberto ? rotulos.verMenos : rotulos.verDetalhes} `
    botao.querySelector("span")!.textContent = aberto ? "−" : "+"
    // A página ficou mais alta (ou mais baixa): os gatilhos das animações recalculam as posições
    ScrollTrigger.refresh()
})

// O botão de voltar ao topo aparece depois que a primeira tela já passou
const voltarAoTopo = elemento(".back-to-top")
window.addEventListener("scroll", () => {
    voltarAoTopo.classList.toggle("is-visivel", window.scrollY > window.innerHeight)
}, { passive: true })

document.fonts.ready.then(async () => {
    iniciarAnimacoes()

    // Quem acabou de trocar de idioma volta ao mesmo ponto da página
    const posicao = posicaoAntesDaTroca()
    if (posicao) {
        if (rolagem) rolagem.scrollTop(posicao)
        else window.scrollTo(0, posicao)
    }

    // A forma das iniciais usa a fonte do logo, então ela precisa estar carregada
    if (!poucoMovimento) {
        await document.fonts.load(`italic 300px "Instrument Serif"`).catch(() => undefined)
        iniciarForma(elemento<HTMLCanvasElement>(".forma"), { cor: "#c8b6ff", corFundo: "#f4f1ea" })
    }
})

iniciarBatedor(elemento(".batedor-gatilho"), elemento(".batedor-destino"))

// Página "Sem conexão": o service worker mostra ela quando a internet cai (só no site publicado)
if ("serviceWorker" in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined)
}

if (!poucoMovimento) {
    iniciarCampo(elemento<HTMLCanvasElement>(".hero-field"), { cor: "#c8b6ff" })
        .then((carregou) => {
            if (!carregou) console.info("Campo de partículas desligado: rode `npm run wasm` para compilar o Rust.")
        })
        .catch((erro) => console.error("Não foi possível iniciar o campo de partículas", erro))
}
