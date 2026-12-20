// Ponte entre o campo de partículas em Rust (WebAssembly) e o <canvas> do topo.
// O Rust calcula, o TypeScript só lê a memória e desenha.
//
// Enquanto o .wasm não for compilado (npm run wasm), o topo fica só com o fundo em CSS.

interface CampoWasm {
    atualizar(dt: number, mouseX: number, mouseY: number, dispersao: number): void
    redimensionar(largura: number, altura: number, espacamento: number): void
    ponteiro(): number
    quantidade(): number
    free(): void
}

interface ModuloCampo {
    default: () => Promise<{ memory: WebAssembly.Memory }>
    Campo: {
        new (largura: number, altura: number, espacamento: number): CampoWasm
        campos(): number
    }
}

// O glob devolve um objeto vazio se a pasta pkg ainda não existir,
// então o build não quebra para quem ainda não tem Rust instalado.
import { aparelhoFraco, criarLimitador, escalaDoCanvas } from "../desempenho"

const modulos = import.meta.glob<ModuloCampo>("./pkg/campo.js")

const LONGE = -99999
// Níveis de brilho desenhados em lote, para não trocar o fillStyle a cada partícula
const NIVEIS = 6

export interface OpcoesCampo {
    cor: string
    espacamento?: number
}

export async function iniciarCampo(canvas: HTMLCanvasElement, opcoes: OpcoesCampo): Promise<boolean> {
    const carregar = modulos["./pkg/campo.js"]
    if (!carregar) return false

    const modulo = await carregar()
    const { memory } = await modulo.default()

    const contexto = canvas.getContext("2d")
    if (!contexto) return false

    // No aparelho fraco as partículas ficam mais espaçadas: cerca de metade delas
    const espacamento = opcoes.espacamento ?? (aparelhoFraco ? 32 : 22)
    const pular = criarLimitador()
    const camposPorParticula = modulo.Campo.campos()

    let largura = 0
    let altura = 0
    let campo: CampoWasm | null = null

    const mouse = { x: LONGE, y: LONGE }
    let dispersao = 0
    // Opacidade do campo agora; segue a desejada aos poucos, para nunca sumir ou surgir de uma vez
    let opacidadeAtual = 1
    let visivel = true
    let ultimoQuadro = performance.now()

    function redimensionar(): void {
        const escala = escalaDoCanvas()
        largura = canvas.clientWidth
        altura = canvas.clientHeight
        canvas.width = Math.round(largura * escala)
        canvas.height = Math.round(altura * escala)
        contexto!.setTransform(escala, 0, 0, escala, 0, 0)

        if (campo) campo.redimensionar(largura, altura, espacamento)
        else campo = new modulo.Campo(largura, altura, espacamento)
    }

    function desenhar(agora: number): void {
        requestAnimationFrame(desenhar)
        if (!visivel || !campo || pular()) return

        const dt = (agora - ultimoQuadro) / 1000
        ultimoQuadro = agora

        // Quanto do topo já saiu da tela, pela posição que a pessoa vê (com a rolagem suave,
        // o scrollY chega ao destino antes da página, e o campo sumia adiantado)
        dispersao = Math.min(Math.max(-canvas.getBoundingClientRect().top / (altura || 1), 0), 1)
        // As partículas ficam no lugar ao sair e ao voltar: só a opacidade muda (sem espalhar,
        // que agitava e acendia o campo inteiro no meio da rolagem)
        campo.atualizar(dt, mouse.x, mouse.y, 0)

        // Some devagar enquanto o topo sai (começa lento, acelera no meio e termina lento) e volta
        // do mesmo jeito; o acompanhamento suaviza qualquer salto da rolagem
        const desejada = 1 - dispersao * dispersao * (3 - 2 * dispersao)
        opacidadeAtual += (desejada - opacidadeAtual) * Math.min(dt * 5, 1)

        // A visão é recriada a cada quadro porque a memória do wasm pode crescer
        const dados = new Float32Array(memory.buffer, campo.ponteiro(), campo.quantidade() * camposPorParticula)

        contexto!.clearRect(0, 0, largura, altura)
        const opacidadeGeral = opacidadeAtual
        if (opacidadeGeral < 0.005) return

        for (let nivel = 0; nivel < NIVEIS; nivel++) {
            const minimo = nivel / NIVEIS
            const maximo = (nivel + 1) / NIVEIS
            contexto!.globalAlpha = (0.18 + maximo * 0.82) * opacidadeGeral
            contexto!.fillStyle = nivel >= NIVEIS - 2 ? opcoes.cor : "#f4f1ea"

            for (let i = 0; i < dados.length; i += camposPorParticula) {
                const brilho = dados[i + 4]
                // O último nível inclui o brilho máximo (1): as partículas mais rápidas, no meio da
                // rolagem, têm brilho 1 e antes ficavam de fora de todos os níveis, sumindo de uma vez
                const noNivel = nivel === NIVEIS - 1 ? brilho >= minimo : brilho >= minimo && brilho < maximo
                if (!noNivel) continue
                const tamanho = 1.2 + brilho * 1.6
                contexto!.fillRect(dados[i], dados[i + 1], tamanho, tamanho)
            }
        }
        contexto!.globalAlpha = 1
    }

    redimensionar()
    window.addEventListener("resize", redimensionar)

    canvas.parentElement?.addEventListener("pointermove", (evento) => {
        const area = canvas.getBoundingClientRect()
        mouse.x = evento.clientX - area.left
        mouse.y = evento.clientY - area.top
    })
    canvas.parentElement?.addEventListener("pointerleave", () => {
        mouse.x = LONGE
        mouse.y = LONGE
    })

    // Não gasta processamento quando o topo sai da tela
    new IntersectionObserver(([entrada]) => {
        visivel = entrada.isIntersecting
        ultimoQuadro = performance.now()
    }).observe(canvas)


    canvas.classList.add("is-ready")
    requestAnimationFrame(desenhar)
    return true
}
