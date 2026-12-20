// Easter egg (homenagem a Outer Wilds): uma estrelinha quase invisível no canto do topo lança um batedor.
// Ele voa até o ponto que brilha mais forte (o destino) e encontra um sinal; a mira (quatro arcos, nos
// cantos NO, NE, SO e SE) acompanha o mouse e se fecha num círculo conforme o sinal fica mais forte. Com o mouse bem em cima, toca um trecho de música com fade, e tudo volta ao início.

import { gsap } from "gsap"
import { idioma } from "../idioma/idioma"

// O trecho de música não vem no repositório: coloque o arquivo em public/audio/sinal.mp3.
// Sem ele, toca uma melodia curta de banjo sintetizada no lugar.
const AUDIO = `${import.meta.env.BASE_URL}audio/sinal.mp3`
const DURACAO = 10
const FADE = 1.6
const ALCANCE = 420
const NO_ALVO = 7

const TEXTOS = {
    pt: { lancar: "Lançar batedorzinho", recuperar: "Recuperar batedorzinho", sinal: "Sinal detectado", dica: "Mire com o mouse", sintonizado: "Sinal sintonizado", homenagem: "♪ Uma homenagem a Outer Wilds" },
    en: { lancar: "Launch the little scout", recuperar: "Recall the little scout", sinal: "Signal detected", dica: "Aim with your mouse", sintonizado: "Signal tuned in", homenagem: "♪ A tribute to Outer Wilds" },
}[idioma]

function criar(classe: string, html = ""): HTMLElement {
    const elemento = document.createElement("div")
    elemento.className = classe
    elemento.setAttribute("aria-hidden", "true")
    elemento.innerHTML = html
    document.body.append(elemento)
    return elemento
}

// Silhueta do batedor: uma sondinha redonda com uma faixa no meio e a luz acesa, deixando um rastro
const SILHUETA = `<svg viewBox="-22 -6 28 12">
    <defs><linearGradient id="batedor-rastro"><stop offset="0" stop-color="#c8b6ff" stop-opacity="0"/><stop offset="1" stop-color="#c8b6ff" stop-opacity="0.55"/></linearGradient></defs>
    <path d="M-22 0 L-4 -1.6 L-4 1.6 Z" fill="url(#batedor-rastro)"/>
    <circle r="4"/>
    <path d="M-4 0 H4" class="faixa"/>
    <circle cx="1.8" cy="-1.6" r="1" class="luz"/>
</svg>`
// Mira: quatro arcos, um em cada diagonal
const ARCOS = `<svg viewBox="-50 -50 100 100">${[45, 135, 225, 315].map((angulo) => {
    const ponta = (graus: number) => {
        const radianos = (graus * Math.PI) / 180
        return `${(Math.cos(radianos) * 46).toFixed(2)} ${(Math.sin(radianos) * 46).toFixed(2)}`
    }
    return `<path d="M${ponta(angulo - 26)} A46 46 0 0 1 ${ponta(angulo + 26)}"/>`
}).join("")}</svg>`

export function iniciarBatedor(gatilho: HTMLElement, destino: HTMLElement): void {
    if (!window.matchMedia("(pointer: fine)").matches) return
    gatilho.dataset.dica = TEXTOS.lancar
    // Lançado e ainda sem música: o mesmo ponto passa a recuperar o batedor
    let recuperar: (() => void) | null = null
    let ativo = false

    gatilho.addEventListener("click", () => {
        if (!ativo) lancar()
        else recuperar?.()
    })
    // "Recuperar" só aparece numa nova passagem do mouse: precisa sair do ponto (a dica antiga já
    // apagada) e entrar de novo. Trocar o texto na saída fazia ele piscar enquanto a dica sumia
    let saiu = false
    gatilho.addEventListener("pointerleave", () => {
        if (recuperar) saiu = true
    })
    gatilho.addEventListener("pointerenter", () => {
        if (recuperar && saiu) gatilho.dataset.dica = TEXTOS.recuperar
    })

    function lancar(): void {
        ativo = true
        let tocando = false
        // A dica some no lançamento; "Recuperar" só aparece quando o mouse voltar ao ponto
        gatilho.dataset.dica = ""
        saiu = false
        const area = gatilho.getBoundingClientRect()
        const origem = { left: area.left + area.width / 2, top: area.top + area.height / 2 }
        const pontoDestino = destino.getBoundingClientRect()
        const alvo = { x: pontoDestino.left + pontoDestino.width / 2, y: pontoDestino.top + pontoDestino.height / 2 }

        const batedor = criar("batedor-voo", SILHUETA)
        const sinal = criar("batedor-sinal")
        const aviso = criar("batedor-aviso", `<strong>${TEXTOS.sinal}</strong><span>${TEXTOS.dica}</span>`)
        const mira = criar("batedor-mira", ARCOS)
        gsap.set(sinal, { x: alvo.x, y: alvo.y })

        // Voo em arco, do canto até o ponto do sinal
        const voo = { t: 0 }
        gsap.to(voo, {
            t: 1,
            duration: 1.8,
            ease: "power2.inOut",
            onUpdate: () => {
                const x = origem.left + (alvo.x - origem.left) * voo.t
                const y = origem.top + (alvo.y - origem.top) * voo.t - Math.sin(voo.t * Math.PI) * 160
                // O batedor aponta para onde está indo (a derivada do arco)
                const dx = alvo.x - origem.left
                const dy = alvo.y - origem.top - Math.cos(voo.t * Math.PI) * Math.PI * 160
                gsap.set(batedor, { x, y, rotation: (Math.atan2(dy, dx) * 180) / Math.PI })
            },
            onComplete: () => {
                // Pousa exatamente no ponto e fica ali, de frente
                gsap.to(batedor, { rotation: 0, duration: 0.5, ease: "power2.out" })
                sinal.classList.add("is-ativo")
                aviso.classList.add("is-visivel")
                window.addEventListener("pointermove", mirar)
            },
        })

        // Quanto mais perto do sinal, mais forte ele fica e mais os parênteses se fecham
        function mirar(evento: PointerEvent): void {
            if (tocando) return
            const distancia = Math.hypot(evento.clientX - alvo.x, evento.clientY - alvo.y)
            const forca = Math.max(1 - distancia / ALCANCE, 0)
            mira.style.setProperty("--tamanho", `${(34 + (1 - forca) * 150).toFixed(1)}px`)
            mira.style.opacity = String(0.25 + forca * 0.75)
            gsap.set(mira, { x: evento.clientX, y: evento.clientY })
            if (distancia <= NO_ALVO) sintonizar()
        }

        function sintonizar(): void {
            tocando = true
            recuperar = null
            gatilho.dataset.dica = ""
            gsap.to(mira, { x: alvo.x, y: alvo.y, duration: 0.3 })
            mira.style.setProperty("--tamanho", "30px")
            mira.classList.add("is-travada")
            // Só quem encontra o easter egg e sintoniza o sinal vê a homenagem; os textos trocam devagar
            const linhas = aviso.querySelectorAll<HTMLElement>("strong, span")
            gsap.to(linhas, {
                opacity: 0,
                duration: 0.5,
                onComplete: () => {
                    linhas[0].textContent = TEXTOS.sintonizado
                    linhas[1].textContent = TEXTOS.homenagem
                    gsap.to(linhas, { opacity: (i: number) => (i ? 0.8 : 1), duration: 1.2, ease: "power1.out" })
                },
            })
            tocar().then(() => gsap.delayedCall(DURACAO, resetar))
        }

        // Fora do topo, o easter egg se desfaz sozinho (a não ser que a música esteja tocando)
        function aoRolar(): void {
            if (!tocando && window.scrollY > window.innerHeight * 0.3) resetar()
        }
        window.addEventListener("scroll", aoRolar, { passive: true })

        function resetar(): void {
            window.removeEventListener("pointermove", mirar)
            window.removeEventListener("scroll", aoRolar)
            gsap.killTweensOf([voo, batedor, mira])
            const sobras = [batedor, sinal, aviso, mira]
            gsap.to(sobras, { opacity: 0, duration: 1.2, ease: "power1.inOut", onComplete: () => sobras.forEach((item) => item.remove()) })
            recuperar = null
            ativo = false
            gatilho.dataset.dica = TEXTOS.lancar
        }

        // Recuperar: o espaço se distorce de dentro para fora onde o batedor está, ele some ali
        // e reaparece no ponto de lançamento com a mesma distorção, como se fosse transportado
        recuperar = () => {
            recuperar = null
            const onde = { x: Number(gsap.getProperty(batedor, "x")), y: Number(gsap.getProperty(batedor, "y")) }
            gsap.killTweensOf(voo)
            distorcer(onde.x, onde.y)
            gsap.to(batedor, { scale: 0, opacity: 0, duration: 0.35, ease: "power2.in" })
            gsap.delayedCall(0.45, () => distorcer(origem.left, origem.top))
            gsap.delayedCall(0.5, resetar)
        }
    }
}

// Distorção do espaço: uma lente que nasce no ponto e se abre para fora, sumindo
function distorcer(x: number, y: number): void {
    const lente = criar("batedor-distorcao")
    gsap.set(lente, { x, y })
    gsap.fromTo(lente, { scale: 0.1, opacity: 1 }, {
        scale: 1,
        opacity: 0,
        duration: 0.9,
        ease: "power2.out",
        onComplete: () => lente.remove(),
    })
}

// Toca o trecho com fade-in e fade-out; sem o arquivo, uma melodia sintetizada
async function tocar(): Promise<void> {
    const audio = new Audio(AUDIO)
    audio.volume = 0
    try {
        await audio.play()
        gsap.to(audio, { volume: 0.7, duration: FADE })
        gsap.to(audio, { volume: 0, duration: FADE, delay: DURACAO - FADE, onComplete: () => audio.pause() })
    } catch {
        sintetizar()
    }
}

// Banjo improvisado: cordas dedilhadas (onda triangular que some rápido), em arpejo, com fade
function sintetizar(): void {
    const contexto = new AudioContext()
    const geral = contexto.createGain()
    geral.connect(contexto.destination)
    const agora = contexto.currentTime
    geral.gain.setValueAtTime(0, agora)
    geral.gain.linearRampToValueAtTime(0.35, agora + FADE)
    geral.gain.setValueAtTime(0.35, agora + DURACAO - FADE)
    geral.gain.linearRampToValueAtTime(0, agora + DURACAO)

    const notas = [196, 247, 294, 392, 294, 247, 220, 262, 330, 440, 330, 262]
    for (let i = 0; i * 0.22 < DURACAO; i++) {
        const inicio = agora + i * 0.22
        const corda = contexto.createOscillator()
        const ataque = contexto.createGain()
        corda.type = "triangle"
        corda.frequency.value = notas[i % notas.length] * (Math.floor(i / 24) % 2 ? 1.122 : 1)
        ataque.gain.setValueAtTime(0.5, inicio)
        ataque.gain.exponentialRampToValueAtTime(0.001, inicio + 0.5)
        corda.connect(ataque).connect(geral)
        corda.start(inicio)
        corda.stop(inicio + 0.55)
    }
    setTimeout(() => contexto.close(), (DURACAO + 0.5) * 1000)
}
