// Forma em 3D feita de pontos, que acompanha a rolagem da página.
// Cada seção tem a sua forma; entre uma e outra, os pontos se soltam, viajam e se encaixam de novo.
// O mouse inclina a forma e afasta os pontos perto do cursor.
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)

const QUANTIDADE = 1400
// Distância da câmera: quanto menor, mais forte a perspectiva
const CAMERA = 3.4
// Níveis de profundidade desenhados em lote, para não trocar o fillStyle a cada ponto
const NIVEIS = 6
const RAIO_MOUSE = 110

type Gerador = (sorteio: () => number) => Float32Array

interface Parada {
    seletor: string
    forma: Gerador
    // Onde a seção precisa chegar na tela para a troca começar (padrão: top 60%)
    inicio?: string
    // Elemento que dispara a troca, quando não é o próprio da seção
    gatilho?: string
    // A forma acompanha a altura do próprio componente na tela, em vez de ficar parada
    ancora?: boolean
    // Trocas que chegam ou saem daqui não balançam: só se transformam
    semVolta?: boolean
    // Lugar na tela (0 a 1), tamanho e opacidade enquanto a seção está em foco
    x: number
    y: number
    escala: number
    opacidade: number
    // No celular (e tablet) só a esfera do topo aparece, presa à primeira seção;
    // a forma não acompanha as outras seções, então nelas a opacidade no celular é 0
    opacidadeCelular: number
    // Altura e tamanho próprios no celular, para a forma ficar no espaço vazio
    yCelular?: number
    escalaCelular?: number
    // Ângulo de frente (em Y) e inclinação (em X) com que a forma aparece
    giro: number
    inclinar: number
    // 1 = gira sem parar; 0 = fica de frente, só balançando (o texto precisa ser lido)
    rodar: number
}

export interface OpcoesForma {
    cor: string
    corFundo: string
}

// Sorteio com semente: as formas saem iguais a cada visita
function criarSorteio(semente: number): () => number {
    return () => {
        semente = (semente + 0x6d2b79f5) | 0
        let t = Math.imul(semente ^ (semente >>> 15), 1 | semente)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

function novaForma(): Float32Array {
    return new Float32Array(QUANTIDADE * 3)
}

// Topo: uma esfera, distribuída de forma uniforme (espiral de Fibonacci)
const esfera: Gerador = () => {
    const pontos = novaForma()
    const angulo = Math.PI * (3 - Math.sqrt(5))
    for (let i = 0; i < QUANTIDADE; i++) {
        const y = 1 - (i / (QUANTIDADE - 1)) * 2
        const raio = Math.sqrt(1 - y * y)
        pontos.set([Math.cos(angulo * i) * raio, y, Math.sin(angulo * i) * raio], i * 3)
    }
    return pontos
}

// Sobre mim: as iniciais NM, na mesma fonte do logo, com um pouco de espessura
const iniciais: Gerador = (sorteio) => {
    const largura = 640
    const altura = 320
    const rascunho = document.createElement("canvas")
    rascunho.width = largura
    rascunho.height = altura
    const contexto = rascunho.getContext("2d")!
    contexto.font = `italic 300px "Instrument Serif", serif`
    contexto.textAlign = "center"
    contexto.textBaseline = "middle"
    contexto.fillText("NM", largura / 2, altura / 2)

    const pixels = contexto.getImageData(0, 0, largura, altura).data
    const preenchidos: number[] = []
    for (let y = 0; y < altura; y += 2) {
        for (let x = 0; x < largura; x += 2) {
            if (pixels[(y * largura + x) * 4 + 3] > 128) preenchidos.push(x, y)
        }
    }

    const pontos = novaForma()
    const total = preenchidos.length / 2
    for (let i = 0; i < QUANTIDADE; i++) {
        const escolhido = Math.floor(sorteio() * total) * 2
        const camada = sorteio() < 0.5 ? -0.14 : 0.14
        pontos.set([
            (preenchidos[escolhido] - largura / 2) / 200,
            -(preenchidos[escolhido + 1] - altura / 2) / 200,
            camada + (sorteio() - 0.5) * 0.06,
        ], i * 3)
    }
    return pontos
}

// Projetos: três telas em camadas, com cabeçalho, linhas de texto e botão
const telas: Gerador = (sorteio) => {
    const pontos = novaForma()
    const largura = 1.5
    const altura = 1.0

    for (let i = 0; i < QUANTIDADE; i++) {
        const camada = i % 3
        const deslocamento = camada - 1
        const centroX = deslocamento * 0.32
        const centroY = -deslocamento * 0.22
        const z = deslocamento * 0.55
        const tipo = sorteio()
        let x: number
        let y: number

        if (tipo < 0.45) {
            // Contorno da tela
            const caminho = sorteio() * 2 * (largura + altura)
            if (caminho < largura) { x = caminho - largura / 2; y = altura / 2 }
            else if (caminho < largura + altura) { x = largura / 2; y = altura / 2 - (caminho - largura) }
            else if (caminho < 2 * largura + altura) { x = largura / 2 - (caminho - largura - altura); y = -altura / 2 }
            else { x = -largura / 2; y = -altura / 2 + (caminho - 2 * largura - altura) }
        } else if (tipo < 0.6) {
            // Barra do cabeçalho
            x = (sorteio() - 0.5) * largura * 0.86
            y = altura / 2 - 0.16
        } else if (tipo < 0.9) {
            // Linhas de texto, cada uma de um tamanho
            const linha = Math.floor(sorteio() * 3)
            const tamanho = [0.8, 0.6, 0.7][linha]
            x = -largura * 0.43 + sorteio() * largura * tamanho * 0.86
            y = 0.12 - linha * 0.14
        } else {
            // Botão
            x = -largura * 0.43 + sorteio() * 0.4
            y = -altura / 2 + 0.17 + (sorteio() - 0.5) * 0.06
        }
        pontos.set([x + centroX, y + centroY, z], i * 3)
    }
    return pontos
}

// Projetos (cards em foco): uma linha do tempo que atravessa a tela por trás dos cards,
// aparecendo nos vãos entre eles, com nós de tempos em tempos
const linha: Gerador = (sorteio) => {
    const pontos = novaForma()
    // Metade do comprimento: só o bastante para cruzar a tela, assim os pontos ficam densos
    const comprimento = 2.9
    for (let i = 0; i < QUANTIDADE; i++) {
        let x: number
        let y: number
        if (i % 6 === 0) {
            // Nós da linha, um a cada trecho
            const no = Math.round((sorteio() - 0.5) * 6) * (comprimento / 3)
            const angulo = sorteio() * Math.PI * 2
            const raio = Math.sqrt(sorteio()) * 0.05
            x = no + Math.cos(angulo) * raio
            y = Math.sin(angulo) * raio
        } else {
            x = (sorteio() - 0.5) * comprimento * 2
            y = (sorteio() - 0.5) * 0.018
        }
        pontos.set([x, y, (sorteio() - 0.5) * 0.04], i * 3)
    }
    return pontos
}

// Experiência: dois cubos, um dentro do outro, só as arestas (estrutura)
const cubos: Gerador = (sorteio) => {
    const pontos = novaForma()
    const vertices = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]
    const arestas = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]

    for (let i = 0; i < QUANTIDADE; i++) {
        const tamanho = i % 3 === 0 ? 0.42 : 0.85
        const [a, b] = arestas[Math.floor(sorteio() * arestas.length)]
        const t = sorteio()
        pontos.set([0, 1, 2].map((eixo) => (vertices[a][eixo] + (vertices[b][eixo] - vertices[a][eixo]) * t) * tamanho), i * 3)
    }
    return pontos
}

// Tecnologias: estrelas pequenas brilhando pela tela toda, passando devagar por trás dos blocos.
// Todos os pontos se juntam em poucas posições, então de longe sobram só algumas estrelas
const ESTRELAS = 110
const estrelas: Gerador = (sorteio) => {
    const posicoes: number[][] = []
    for (let i = 0; i < ESTRELAS; i++) {
        // Espalhadas por igual pela tela inteira (na tela, -1 e 1 são as bordas, nos dois sentidos)
        posicoes.push([sorteio() * 2 - 1, sorteio() * 2 - 1, 0])
    }
    const pontos = novaForma()
    for (let i = 0; i < QUANTIDADE; i++) pontos.set(posicoes[i % ESTRELAS], i * 3)
    return pontos
}

// Processo: um ciclo (entender, prototipar, construir, entregar... e de novo).
// Um anel por onde os pontos correm, passando por quatro nós, um para cada etapa.
// Os pontos de índice múltiplo de 4 formam os nós (ficam parados); o resto é o fluxo do anel.
const ETAPAS = 4
const ciclo: Gerador = (sorteio) => {
    const pontos = novaForma()
    for (let i = 0; i < QUANTIDADE; i++) {
        if (i % 4 === 0) {
            // Nó de uma etapa: um pequeno aglomerado em volta do anel
            const etapa = (i / 4) % ETAPAS
            const angulo = (etapa / ETAPAS) * Math.PI * 2 + Math.PI / 4
            const raio = Math.cbrt(sorteio()) * 0.1
            const teta = sorteio() * Math.PI * 2
            const fi = Math.acos(sorteio() * 2 - 1)
            pontos.set([
                Math.cos(angulo) * 1.1 + raio * Math.sin(fi) * Math.cos(teta),
                raio * Math.cos(fi),
                Math.sin(angulo) * 1.1 + raio * Math.sin(fi) * Math.sin(teta),
            ], i * 3)
        } else {
            // Anel com um pouco de espessura, mais denso no meio
            const angulo = sorteio() * Math.PI * 2
            const espessura = (sorteio() + sorteio() - 1) * 0.05
            const altura = (sorteio() + sorteio() - 1) * 0.03
            pontos.set([Math.cos(angulo) * (1.1 + espessura), altura, Math.sin(angulo) * (1.1 + espessura)], i * 3)
        }
    }
    return pontos
}

// Contorno de um balão: retângulo de cantos bem arredondados (superelipse)
function contornoBalao(angulo: number, largura: number, altura: number): [number, number] {
    const cosseno = Math.cos(angulo)
    const seno = Math.sin(angulo)
    return [
        (largura / 2) * Math.sign(cosseno) * Math.pow(Math.abs(cosseno), 0.5),
        (altura / 2) * Math.sign(seno) * Math.pow(Math.abs(seno), 0.5),
    ]
}

// Contato: dois balões de conversa em profundidades diferentes,
// um digitando (os três pontinhos) e o outro respondendo
const conversa: Gerador = (sorteio) => {
    const pontos = novaForma()
    const primeiro = { x: -0.42, y: 0.28, z: 0.3, largura: 1.35, altura: 0.78 }
    const segundo = { x: 0.48, y: -0.38, z: -0.3, largura: 1.15, altura: 0.62 }

    for (let i = 0; i < QUANTIDADE; i++) {
        const tipo = sorteio()
        const espessura = (sorteio() - 0.5) * 0.06
        let ponto: [number, number, number]

        if (tipo < 0.34) {
            const [x, y] = contornoBalao(sorteio() * Math.PI * 2, primeiro.largura, primeiro.altura)
            ponto = [primeiro.x + x, primeiro.y + y, primeiro.z + espessura]
        } else if (tipo < 0.6) {
            const [x, y] = contornoBalao(sorteio() * Math.PI * 2, segundo.largura, segundo.altura)
            ponto = [segundo.x + x, segundo.y + y, segundo.z + espessura]
        } else if (tipo < 0.66) {
            // Rabinho do primeiro balão, para baixo e à esquerda
            const t = sorteio()
            const base = primeiro.y - primeiro.altura / 2 + 0.04
            ponto = sorteio() < 0.5
                ? [primeiro.x - 0.32 - t * 0.22, base - t * 0.26, primeiro.z + espessura]
                : [primeiro.x - 0.54 + t * 0.4, base - 0.26 + t * 0.26, primeiro.z + espessura]
        } else if (tipo < 0.72) {
            // Rabinho do segundo balão, para baixo e à direita
            const t = sorteio()
            const base = segundo.y - segundo.altura / 2 + 0.04
            ponto = sorteio() < 0.5
                ? [segundo.x + 0.3 + t * 0.2, base - t * 0.24, segundo.z + espessura]
                : [segundo.x + 0.5 - t * 0.36, base - 0.24 + t * 0.24, segundo.z + espessura]
        } else if (tipo < 0.88) {
            // Três pontinhos de "digitando..."
            const bolinha = Math.floor(sorteio() * 3)
            const angulo = sorteio() * Math.PI * 2
            const raio = Math.sqrt(sorteio()) * 0.08
            ponto = [primeiro.x - 0.28 + bolinha * 0.28 + Math.cos(angulo) * raio, primeiro.y + Math.sin(angulo) * raio, primeiro.z]
        } else {
            // Duas linhas de texto na resposta
            const linha = sorteio() < 0.5 ? 0 : 1
            const tamanho = linha === 0 ? 0.7 : 0.45
            ponto = [segundo.x - 0.36 + sorteio() * tamanho, segundo.y + 0.1 - linha * 0.2, segundo.z]
        }
        pontos.set(ponto, i * 3)
    }
    return pontos
}

// Na troca de seção a forma balança até um quarto de volta e volta, tombando de leve
// (antes dava uma volta inteira, o que era demais)
// Quanto tempo (s) uma forma leva para virar a próxima
const DURACAO_DA_TROCA = 1
const GIRO_DA_TROCA = Math.PI * 0.5
const TOMBO_DA_TROCA = 0.2

const PARADAS: Parada[] = [
    { seletor: "#topo", forma: esfera, x: 0.5, y: 0.5, escala: 1, opacidade: 0.85, opacidadeCelular: 0.45, yCelular: 0.33, escalaCelular: 0.58, giro: 0, inclinar: 0.3, rodar: 1 },
    { seletor: "#sobre", forma: iniciais, x: 0.855, y: 0.72, escala: 0.55, opacidade: 0.5, opacidadeCelular: 0, giro: -0.25, inclinar: 0.05, rodar: 0 },
    { seletor: "#projetos", forma: telas, x: 0.87, y: 0.3, escala: 0.45, opacidade: 0.75, opacidadeCelular: 0, giro: -0.55, inclinar: 0.2, rodar: 0 },
    // A linha do tempo começa a se formar assim que a rolagem sai do cabeçalho dos Projetos
    { seletor: ".projects-pin", forma: linha, gatilho: "#projetos", inicio: "top -2%", x: 0.5, y: 0.5, escala: 1, opacidade: 0.9, opacidadeCelular: 0, giro: 0, inclinar: 0, rodar: 0 },
    { seletor: "#experiencia", forma: cubos, x: 0.8, y: 0.4, escala: 0.5, opacidade: 0.75, opacidadeCelular: 0, giro: 0.6, inclinar: 0.4, rodar: 1 },
    { seletor: "#processo", forma: ciclo, x: 0.76, y: 0.25, escala: 0.5, opacidade: 0.9, opacidadeCelular: 0, giro: 0, inclinar: 0.7, rodar: 0 },
    { seletor: ".stack", forma: estrelas, ancora: true, semVolta: true, x: 0.5, y: 0.5, escala: 1, opacidade: 0.9, opacidadeCelular: 0, giro: 0, inclinar: 0, rodar: 0 },
    { seletor: "#contato", forma: conversa, x: 0.5, y: 0.42, escala: 0.8, opacidade: 0.7, opacidadeCelular: 0, giro: -0.2, inclinar: 0.12, rodar: 0 },
]
// O que muda de uma parada para outra, além dos pontos
interface Ajustes {
    x: number
    y: number
    escala: number
    opacidade: number
    opacidadeCelular: number
    yCelular: number
    escalaCelular: number
    giro: number
    inclinar: number
    rodar: number
    // Quanto do fluxo da linha está ligado
    linha: number
    estrelas: number
    // Quanto do fluxo do ciclo (pontos correndo pelo anel) está ligado
    fluxo: number
}

function ajustesDaParada(indice: number): Ajustes {
    const { x, y, escala, opacidade, opacidadeCelular, giro, inclinar, rodar, forma } = PARADAS[indice]
    return {
        x, y, escala, opacidade, opacidadeCelular, giro, inclinar, rodar,
        yCelular: PARADAS[indice].yCelular ?? y,
        escalaCelular: PARADAS[indice].escalaCelular ?? escala,
        linha: forma === linha ? 1 : 0,
        estrelas: forma === estrelas ? 1 : 0,
        fluxo: forma === ciclo ? 1 : 0,
    }
}

function suavizar(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function misturar(a: number, b: number, t: number): number {
    return a + (b - a) * t
}

export function iniciarForma(canvas: HTMLCanvasElement, opcoes: OpcoesForma): void {
    const contexto = canvas.getContext("2d")
    if (!contexto) return

    const sorteio = criarSorteio(29)
    const formas = PARADAS.map((parada) => parada.forma(sorteio))

    // Cada ponto tem o seu atraso e a sua direção de fuga, para a troca não ser em bloco
    const atrasos = new Float32Array(QUANTIDADE).map(() => sorteio())
    const fugas = new Float32Array(QUANTIDADE * 3).map(() => sorteio() - 0.5)
    // Onde cada ponto está na tela, para o mouse conseguir empurrar
    const empurroes = new Float32Array(QUANTIDADE * 2)
    const projetados = new Float32Array(QUANTIDADE * 4)

    let largura = 0
    let altura = 0
    let celular = false
    const rodape = document.querySelector(".site-footer")
    const hero = document.querySelector(PARADAS[0].seletor)
    const ancoras = PARADAS.map((parada) => parada.ancora ? document.querySelector(parada.seletor) : null)
    // A troca sempre parte de onde a forma está agora e vai direto para a seção em foco,
    // sem passar pelas formas do meio (voltar ao topo de uma vez vai direto para a esfera)
    let alvo = 0
    let iniciado = false
    const troca = { progresso: 1 }
    const origem = Float32Array.from(formas[0])
    const atuais = Float32Array.from(formas[0])
    const ajustesDe = ajustesDaParada(0)
    const ajustesAtuais = ajustesDaParada(0)

    const mouse = { x: -9999, y: -9999, inclinacaoX: 0, inclinacaoY: 0 }
    const inclinacao = { x: 0, y: 0 }
    let giroContinuo = 0
    // Quanto as estrelas já andaram de lado
    let deriva = 0
    let ultimoTempo = performance.now() / 1000
    // A forma se monta ao abrir a página
    const entrada = { valor: 0 }
    gsap.to(entrada, { valor: 1, duration: 2.4, ease: "power3.out", delay: 0.3 })

    function redimensionar(): void {
        const escala = Math.min(window.devicePixelRatio || 1, 2)
        largura = window.innerWidth
        altura = window.innerHeight
        // Mesmo ponto em que o layout empilha os projetos (celular e tablet)
        celular = largura < 981
        canvas.width = Math.round(largura * escala)
        canvas.height = Math.round(altura * escala)
        contexto!.setTransform(escala, 0, 0, escala, 0, 0)
    }

    // A rolagem só escolhe a seção; a troca de forma anda sozinha até o fim,
    // então a forma nunca fica parada no meio do caminho
    // 1 = a troca balança e tomba; 0 = só se transforma
    let volta = 1
    function irPara(novo: number, imediato = false): void {
        if (novo === alvo) return
        const alvoAnterior = alvo
        alvo = novo

        if (imediato) {
            origem.set(formas[novo])
            atuais.set(formas[novo])
            Object.assign(ajustesDe, ajustesDaParada(novo))
            Object.assign(ajustesAtuais, ajustesDaParada(novo))
            troca.progresso = 1
            return
        }

        // Guarda o estado de agora (mesmo que esteja no meio de outra troca) como ponto de partida
        origem.set(atuais)
        Object.assign(ajustesDe, ajustesAtuais)
        // A volta e o tombo da troca anterior entram no ponto de partida, para a forma não dar um salto
        ajustesDe.giro += Math.sin(suavizar(troca.progresso) * Math.PI) * GIRO_DA_TROCA * volta
        ajustesDe.inclinar += Math.sin(troca.progresso * Math.PI) * TOMBO_DA_TROCA * volta
        // O giro contínuo de agora também vira ponto de partida, e o caminho até o novo giro
        // é sempre o mais curto (no máximo meia volta)
        ajustesDe.giro += giroContinuo * ajustesDe.rodar
        giroContinuo = 0
        const alvoGiro = PARADAS[novo].giro
        const diferenca = ((ajustesDe.giro - alvoGiro) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI
        ajustesDe.giro = alvoGiro + diferenca
        // Perto das tecnologias (estrelas) a forma só se transforma, sem balançar
        volta = PARADAS[novo].semVolta || PARADAS[alvoAnterior].semVolta ? 0 : 1
        troca.progresso = 0
        gsap.to(troca, { progresso: 1, duration: DURACAO_DA_TROCA, ease: "none", overwrite: true })
    }

    // Seção atual = quantas seções já passaram do ponto de troca
    const gatilhos: ScrollTrigger[] = []
    function sincronizar(): void {
        if (gatilhos.length < PARADAS.length - 1) return
        // No celular fica só a esfera do topo: a forma não acompanha as seções
        const atual = celular ? 0 : gatilhos.filter((gatilho) => gatilho.scroll() >= gatilho.start).length
        irPara(atual, !iniciado)
        iniciado = true
    }

    PARADAS.slice(1).forEach((parada) => {
        gatilhos.push(ScrollTrigger.create({
            trigger: parada.gatilho ?? parada.seletor,
            start: parada.inicio ?? "top 60%",
            // Depois dos pins das outras animações, para pegar as medidas certas
            refreshPriority: -1,
            onToggle: sincronizar,
        }))
    })
    ScrollTrigger.addEventListener("refresh", sincronizar)
    sincronizar()

    function desenhar(agora: number): void {
        requestAnimationFrame(desenhar)
        const tempo = agora / 1000

        const fracao = troca.progresso
        const andamento = suavizar(fracao)
        const para = ajustesDaParada(alvo)
        // Formas ancoradas seguem o componente enquanto ele passa pela tela
        if (PARADAS[alvo].ancora && ancoras[alvo]) {
            const area = ancoras[alvo]!.getBoundingClientRect()
            para.y = (area.top + area.height / 2) / altura
            para.yCelular = para.y
        }

        // Ajustes de agora: do ponto de partida até a seção em foco
        for (const chave of Object.keys(ajustesAtuais) as (keyof Ajustes)[]) {
            ajustesAtuais[chave] = misturar(ajustesDe[chave], para[chave], andamento)
        }
        const ajustes = ajustesAtuais

        // No celular a forma fica centralizada, para não brigar com o texto
        const centroX = (celular ? 0.5 : ajustes.x) * largura
        // No celular a esfera fica presa na primeira seção: sobe junto com ela ao rolar
        const topoDoHero = celular ? hero?.getBoundingClientRect().top ?? 0 : 0
        const centroY = celular ? topoDoHero + ajustes.yCelular * altura : ajustes.y * altura
        const raio = Math.min(largura, altura) * 0.32 * (celular ? ajustes.escalaCelular * 1.15 : ajustes.escala)
        const opacidade = (celular ? ajustes.opacidadeCelular : ajustes.opacidade) * entrada.valor

        // As formas que giram acumulam o próprio giro; as que têm leitura ficam de frente
        const dt = Math.min(tempo - ultimoTempo, 0.1)
        ultimoTempo = tempo
        const rodar = ajustes.rodar
        giroContinuo = (giroContinuo + dt * 0.35 * rodar) % (Math.PI * 2)
        // O caminho das estrelas só anda enquanto elas estão na tela, então começa do zero, sem salto
        deriva += dt * ajustes.estrelas
        // As estrelas não balançam: ficam paradas, só brilhando
        const parado = 1 - ajustes.estrelas
        const balanco = Math.sin(tempo * 0.6) * 0.22 * (1 - rodar) * parado

        // Na troca de seção a forma balança um pouco: muda de direção enquanto rola
        // As estrelas ficam paradas no céu: o mouse não inclina nem empurra elas
        const seguirMouse = 1 - ajustes.estrelas
        // A linha do tempo dos projetos também não vira com o mouse: fica sempre reta atrás dos cards
        const virarComMouse = seguirMouse * (1 - ajustes.linha)
        inclinacao.x += (mouse.inclinacaoY * 0.45 * virarComMouse - inclinacao.x) * 0.05
        inclinacao.y += (mouse.inclinacaoX * 0.6 * virarComMouse - inclinacao.y) * 0.05
        const giroY = ajustes.giro + giroContinuo * rodar + balanco + Math.sin(andamento * Math.PI) * GIRO_DA_TROCA * volta + inclinacao.y
        const giroX = ajustes.inclinar + Math.sin(tempo * 0.3) * 0.06 * parado + Math.sin(fracao * Math.PI) * TOMBO_DA_TROCA * volta + inclinacao.x
        const senoY = Math.sin(giroY)
        const cossenoY = Math.cos(giroY)
        const senoX = Math.sin(giroX)
        const cossenoX = Math.cos(giroX)

        const formaPara = formas[alvo]

        for (let i = 0; i < QUANTIDADE; i++) {
            const base = i * 3
            // Os pontos saem em momentos diferentes e se espalham no meio do caminho
            const local = Math.min(Math.max(fracao * 1.6 - atrasos[i] * 0.6, 0), 1)
            const t = suavizar(local)
            const espalhar = Math.sin(local * Math.PI) * 0.5
            const montagem = (1 - entrada.valor) * 3

            // Posição na forma, sem os efeitos: é dela que parte a próxima troca
            atuais[base] = misturar(origem[base], formaPara[base], t)
            atuais[base + 1] = misturar(origem[base + 1], formaPara[base + 1], t)
            atuais[base + 2] = misturar(origem[base + 2], formaPara[base + 2], t)

            let x = atuais[base] + fugas[base] * (espalhar + montagem)
            let y = atuais[base + 1] + fugas[base + 1] * (espalhar + montagem)
            let z = atuais[base + 2] + fugas[base + 2] * (espalhar + montagem)

            // A linha corre: uma onda leve passa por ela, da esquerda para a direita
            if (ajustes.linha > 0) y += Math.sin(x * 1.3 - tempo * 1.8) * 0.045 * ajustes.linha

            // As estrelas passam devagar da direita para a esquerda, em três velocidades (as mais
            // rápidas parecem mais perto), e flutuam um pouco; quem sai por uma borda volta pela outra
            if (ajustes.estrelas > 0) {
                const estrela = i % ESTRELAS
                const velocidade = 0.012 + (estrela % 3) * 0.01
                const andou = x - deriva * velocidade
                // Só dá a volta quem já está dentro da tela (na troca de forma, os pontos de fora não saltam)
                x = x >= -1 && x <= 1 ? ((andou + 1) % 2 + 2) % 2 - 1 : andou
                y += Math.sin(tempo * 0.4 + estrela) * 0.015 * ajustes.estrelas
            }

            // O ciclo corre: os pontos do anel andam em volta dele (os nós das etapas ficam)
            if (ajustes.fluxo > 0 && i % 4 !== 0) {
                const passo = tempo * 0.35 * ajustes.fluxo
                const seno = Math.sin(passo)
                const cosseno = Math.cos(passo)
                const xAntes = x
                x = xAntes * cosseno - z * seno
                z = xAntes * seno + z * cosseno
            }

            // Giro em Y e depois em X
            const x1 = x * cossenoY - z * senoY
            const z1 = x * senoY + z * cossenoY
            const y1 = y * cossenoX - z1 * senoX
            const z2 = y * senoX + z1 * cossenoX
            x = x1
            y = y1
            z = z2

            // As estrelas ficam chapadas na tela, sem profundidade
            const perspectiva = misturar(CAMERA / (CAMERA - z), 1, ajustes.estrelas)
            // As estrelas vão de uma borda à outra da página, seja qual for o tamanho da tela...
            const larguraX = misturar(raio, largura * 0.49, ajustes.estrelas)
            // ...e de cima a baixo da tela
            const alturaY = misturar(raio, altura * 0.5, ajustes.estrelas)
            let telaX = centroX + x * perspectiva * larguraX
            let telaY = centroY - y * perspectiva * alturaY

            // O cursor afasta os pontos por perto, e eles voltam devagar
            const distanciaX = telaX - mouse.x
            const distanciaY = telaY - mouse.y
            const distancia = Math.hypot(distanciaX, distanciaY)
            const indiceEmpurrao = i * 2
            if (distancia < RAIO_MOUSE && distancia > 0) {
                const forca = (1 - distancia / RAIO_MOUSE) * 28 * seguirMouse
                empurroes[indiceEmpurrao] += ((distanciaX / distancia) * forca - empurroes[indiceEmpurrao]) * 0.2
                empurroes[indiceEmpurrao + 1] += ((distanciaY / distancia) * forca - empurroes[indiceEmpurrao + 1]) * 0.2
            } else {
                empurroes[indiceEmpurrao] *= 0.92
                empurroes[indiceEmpurrao + 1] *= 0.92
            }
            telaX += empurroes[indiceEmpurrao]
            telaY += empurroes[indiceEmpurrao + 1]

            const projetado = i * 4
            projetados[projetado] = telaX
            projetados[projetado + 1] = telaY
            projetados[projetado + 2] = perspectiva
            // Profundidade de 0 (fundo) a 1 (frente)
            projetados[projetado + 3] = Math.min(Math.max((z + 1.3) / 2.6, 0), 0.999)
        }

        contexto!.clearRect(0, 0, largura, altura)
        if (opacidade <= 0.01) return

        // Estrelas: só a primeira cópia de cada posição é desenhada, como um brilho em cruz que pisca
        const brilhar = ajustes.estrelas
        if (brilhar > 0.02) {
            contexto!.fillStyle = opcoes.cor
            for (let i = 0; i < ESTRELAS; i++) {
                const projetado = i * 4
                const pisca = 0.5 + 0.5 * Math.sin(tempo * (1.1 + (i % 5) * 0.35) + i * 2.4)
                const fundo = projetados[projetado + 3]
                contexto!.globalAlpha = (0.2 + 0.8 * pisca) * (0.35 + fundo * 0.65) * opacidade * brilhar
                const braco = (1.5 + pisca * 3.5) * (0.6 + fundo * 0.6)
                const x = projetados[projetado]
                const y = projetados[projetado + 1]
                contexto!.fillRect(x - braco, y - 0.5, braco * 2 + 1, 1)
                contexto!.fillRect(x, y - braco - 0.5, 1, braco * 2 + 1)
                contexto!.fillRect(x - 0.5, y - 1, 2, 2)
            }
        }
        // Os pontos comuns somem conforme as estrelas aparecem
        const pontosVisiveis = 1 - brilhar

        if (pontosVisiveis > 0.01) for (let nivel = 0; nivel < NIVEIS; nivel++) {
            const maximo = (nivel + 1) / NIVEIS
            contexto!.globalAlpha = (0.15 + maximo * 0.85) * opacidade * pontosVisiveis
            contexto!.fillStyle = nivel >= NIVEIS - 3 ? opcoes.cor : opcoes.corFundo

            for (let i = 0; i < QUANTIDADE; i++) {
                const projetado = i * 4
                if (Math.floor(projetados[projetado + 3] * NIVEIS) !== nivel) continue
                const tamanho = 0.9 + projetados[projetado + 2] * projetados[projetado + 3] * 1.9
                contexto!.fillRect(projetados[projetado], projetados[projetado + 1], tamanho, tamanho)
            }
        }
        contexto!.globalAlpha = 1

        // A forma some antes do rodapé: apaga os pontos com um degradê até a borda dele
        const topoRodape = rodape?.getBoundingClientRect().top ?? altura
        if (topoRodape < altura) {
            const degrade = contexto!.createLinearGradient(0, topoRodape - 140, 0, topoRodape)
            degrade.addColorStop(0, "rgb(0 0 0 / 0)")
            degrade.addColorStop(1, "rgb(0 0 0 / 1)")
            contexto!.globalCompositeOperation = "destination-out"
            contexto!.fillStyle = degrade
            contexto!.fillRect(0, topoRodape - 140, largura, 140)
            contexto!.fillStyle = "#000"
            contexto!.fillRect(0, topoRodape, largura, altura - topoRodape)
            contexto!.globalCompositeOperation = "source-over"
        }
    }

    redimensionar()
    window.addEventListener("resize", redimensionar)

    window.addEventListener("pointermove", (evento) => {
        mouse.x = evento.clientX
        mouse.y = evento.clientY
        mouse.inclinacaoX = (evento.clientX / largura - 0.5) * 2
        mouse.inclinacaoY = (evento.clientY / altura - 0.5) * 2
    }, { passive: true })
    document.documentElement.addEventListener("pointerleave", () => {
        mouse.x = -9999
        mouse.y = -9999
    })

    canvas.classList.add("is-ready")
    requestAnimationFrame(desenhar)
}
