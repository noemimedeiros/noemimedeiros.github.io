// Aparelhos mais fracos (poucos núcleos ou pouca memória) ganham uma versão mais leve das animações:
// canvas em resolução menor, menos partículas, metade dos quadros e sem desfoques.

const nucleos = navigator.hardwareConcurrency || 8
const memoria = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8

export const aparelhoFraco = nucleos <= 4 || memoria <= 4

if (aparelhoFraco) document.documentElement.classList.add("is-leve")

// Resolução dos canvas: pontos não precisam de tela 2x; no aparelho fraco, 1x
export function escalaDoCanvas(): number {
    return Math.min(window.devicePixelRatio || 1, aparelhoFraco ? 1 : 1.5)
}

// No aparelho fraco cada canvas desenha a ~30 quadros por segundo (um quadro sim, outro não)
export function criarLimitador(): () => boolean {
    let quadro = 0
    return () => aparelhoFraco && quadro++ % 2 === 1
}
