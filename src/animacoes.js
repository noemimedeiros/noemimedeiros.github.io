// Animações
import gsap from "gsap";
import SplitText from "gsap/SplitText";
import ScrollTrigger from "gsap/ScrollTrigger";
import { aparelhoFraco } from "./desempenho";

gsap.registerPlugin(SplitText, ScrollTrigger);

const surgir = {
    opacity: 0,
    // Desfoque animado pesa: no aparelho fraco o texto só aparece, sem desfocar
    filter: aparelhoFraco ? "none" : "blur(12px)",
    ease: "power3.inOut",
};

export function iniciarAnimacoes() {
    const mm = gsap.matchMedia();

    // Quem pede menos movimento no sistema vê a página parada
    mm.add({
        movimento: "(prefers-reduced-motion: no-preference)",
        desktop: "(min-width: 981px)",
    }, (contexto) => {
        const { movimento, desktop } = contexto.conditions;
        if (!movimento) return;

        navbar();
        primeiraSecao();
        segundaSecao();
        desktop ? terceiraSecaoHorizontal() : terceiraSecaoVertical();
        quintaSecao();
        sextaSecao();
        setimaSecao();
        oitavaSecao();

        // Ao trocar de tamanho de tela, o GSAP desfaz tudo e chama de novo
        return () => {
            document.documentElement.classList.remove("is-horizontal");
            document.querySelector(".projects").style.removeProperty("--tint");
        };
    });
}

function navbar() {
    gsap.from(".site-navbar", {
        y: -100,
        duration: 1,
        ease: "power3.out",
        delay: 0.3,
    });

    // Escurece o fundo da navbar quando sai do topo
    ScrollTrigger.create({
        start: "top -80",
        toggleClass: { targets: ".site-navbar", className: "is-scrolled" },
    });
}

// Primeira seção
function primeiraSecao() {
    const titulo = SplitText.create(".hero-title", { type: "lines, words", mask: "lines", linesClass: "line", wordsClass: "word" });

    const entrada = gsap.timeline({ delay: 0.2 });

    entrada.from(".hero-eyebrow", { ...surgir, y: 30, duration: 0.8 })
        .from(titulo.words, {
            yPercent: 110,
            duration: 1.1,
            stagger: 0.06,
            ease: "power4.out",
        }, "-=0.4")
        .from(".hero-subtitle", { ...surgir, y: 40, duration: 0.9 }, "-=0.7")
        .from(".hero-actions .btn", { ...surgir, y: 30, stagger: 0.12, duration: 0.8 }, "-=0.6")
        .from(".hero-glow", { opacity: 0, scale: 0.6, duration: 2, ease: "power2.out" }, 0)
        .from(".scroll-hint", { opacity: 0, duration: 1 }, "-=0.4");

    // Texto sobe e some enquanto a pessoa rola para fora do topo
    // (sem desfoque animado: redesenhar blur a cada quadro fazia a rolagem engasgar)
    gsap.to(".hero-content", {
        yPercent: -25,
        opacity: 0,
        ease: "none",
        scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: true,
        },
    });

}

// Segunda seção
// As animações começam quando o deslize vindo do topo está chegando (o gatilho já dispara no meio dele)
const ESPERA_SOBRE = 0.7;

function segundaSecao() {
    // A foto abre de baixo para cima, como uma cortina
    let fotoTimeline = gsap.timeline({
        delay: ESPERA_SOBRE,
        scrollTrigger: {
            trigger: ".about-photo",
            start: "top 80%",
        },
    });

    fotoTimeline.from(".about-photo", {
        clipPath: "inset(100% 0% 0% 0% round 30px)",
        duration: 1.2,
        ease: "power4.inOut",
    })
    .from(".about-photo img", {
        scale: 1.3,
        duration: 1.4,
        ease: "power3.out",
    }, 0.2)
    .from(".about-photo figcaption > *", {
        ...surgir,
        y: 20,
        stagger: 0.1,
        duration: 0.7,
    }, "-=0.6");

    const manifesto = SplitText.create(".manifesto-text", { type: "words" });

    // As palavras acendem uma a uma quando a tela para (antes acendiam junto com a rolagem)
    gsap.from(manifesto.words, {
        opacity: 0.12,
        stagger: 0.045,
        duration: 0.5,
        ease: "power1.out",
        delay: ESPERA_SOBRE + 0.15,
        scrollTrigger: {
            trigger: ".manifesto-text",
            start: "top 70%",
        },
    });

    gsap.from(".number", {
        ...surgir,
        y: 60,
        stagger: 0.15,
        duration: 1,
        delay: ESPERA_SOBRE + 0.3,
        scrollTrigger: {
            trigger: ".numbers",
            start: "top 85%",
        },
    });

    gsap.utils.toArray(".counter").forEach((contador) => {
        gsap.to(contador, {
            textContent: contador.dataset.valor,
            duration: 1.6,
            ease: "power2.out",
            delay: ESPERA_SOBRE + 0.4,
            snap: { textContent: 1 },
            scrollTrigger: {
                trigger: contador,
                start: "top 90%",
            },
        });
    });
}

// Terceira seção: no computador os projetos passam na horizontal
function terceiraSecaoHorizontal() {
    const trilho = document.querySelector(".projects-track");
    const cards = gsap.utils.toArray(".project");

    // Sem essa classe, a vitrine fica empilhada (celular ou quem pede menos movimento)
    document.documentElement.classList.add("is-horizontal");

    const deslocamento = () => -(trilho.scrollWidth - window.innerWidth);

    const horizontal = gsap.to(trilho, {
        x: deslocamento,
        ease: "none",
        scrollTrigger: {
            trigger: ".projects-pin",
            start: "top top",
            end: () => `+=${trilho.scrollWidth - window.innerWidth}`,
            pin: true,
            // Sem atraso próprio: a rolagem da página já é suavizada (e os atalhos pulam na hora)
            scrub: true,
            invalidateOnRefresh: true,
        },
    });

    // Índice dos projetos: destaca o card que está no meio da tela
    const indice = gsap.utils.toArray(".projects-index-link");
    let ativo = -1;
    const marcarAtivo = (progresso) => {
        const novo = Math.round(progresso * (indice.length - 1));
        if (novo === ativo) return;
        ativo = novo;
        indice.forEach((link, i) => {
            link.classList.toggle("is-ativo", i === novo);
            if (i === novo) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
        });
    };
    marcarAtivo(0);

    ScrollTrigger.create({
        trigger: ".projects-pin",
        start: "top top",
        end: () => `+=${trilho.scrollWidth - window.innerWidth}`,
        onUpdate: (estado) => marcarAtivo(estado.progress),
    });

    gsap.from(".projects-header > *", {
        ...surgir,
        y: 50,
        stagger: 0.12,
        duration: 1,
        scrollTrigger: {
            trigger: ".projects",
            start: "top 70%",
        },
    });

    const secao = document.querySelector(".projects");

    cards.forEach((card, indice) => {
        const visual = card.querySelectorAll(".phone, .screen, .device-mockup");

        // A seção assume a cor do projeto em destaque
        ScrollTrigger.create({
            trigger: card,
            containerAnimation: horizontal,
            start: "left 60%",
            end: "right 40%",
            onToggle: (estado) => {
                if (estado.isActive) secao.style.setProperty("--tint", card.dataset.cor);
            },
        });

        // O primeiro card já aparece antes do trilho andar, então ele entra com a rolagem normal
        const entrada = indice === 0
            ? { trigger: card, start: "top 75%" }
            : { trigger: card, containerAnimation: horizontal, start: "left 80%" };

        let cardTimeline = gsap.timeline({ scrollTrigger: entrada });

        cardTimeline.from(card.querySelectorAll(".project-info > *"), {
            ...surgir,
            x: 80,
            stagger: 0.06,
            duration: 0.8,
        })
        .from(visual, {
            ...surgir,
            y: 120,
            rotate: (i) => (i - 1) * 6,
            stagger: 0.1,
            duration: 1,
        }, 0.1);
    });
}

// Terceira seção: no celular os projetos ficam um embaixo do outro
function terceiraSecaoVertical() {
    gsap.utils.toArray(".project").forEach((card) => {
        gsap.from(card.querySelectorAll(".project-info > *, .project-visual"), {
            ...surgir,
            y: 60,
            stagger: 0.08,
            duration: 0.8,
            scrollTrigger: {
                trigger: card,
                start: "top 80%",
            },
        });
    });
}

// Quinta seção
function quintaSecao() {
    gsap.from(".experience .section-header > *", {
        ...surgir,
        y: 50,
        stagger: 0.12,
        duration: 1,
        scrollTrigger: {
            trigger: ".experience",
            start: "top 75%",
        },
    });

    let sistemas = gsap.timeline({
        scrollTrigger: {
            trigger: ".experience-grid",
            start: "top 80%",
        },
    });

    sistemas.from(".system-card", {
        ...surgir,
        y: 80,
        stagger: 0.2,
        duration: 1,
    })
    .from(".redacted", {
        scaleX: 0,
        transformOrigin: "left center",
        stagger: 0.08,
        duration: 0.6,
        ease: "power2.out",
    }, "-=0.6")
    .from(".systems-more", { ...surgir, y: 30, duration: 0.7 }, "-=0.6")
    .from(".skill", {
        ...surgir,
        y: 40,
        stagger: 0.08,
        duration: 0.7,
    }, "-=0.8");
}

// Sexta seção: os blocos de tecnologias sobem um depois do outro
function sextaSecao() {
    gsap.from(".stack .section-header > *", {
        ...surgir,
        y: 50,
        stagger: 0.12,
        duration: 1,
        scrollTrigger: { trigger: ".stack", start: "top 75%" },
    });
    gsap.from(".stack-card", {
        ...surgir,
        y: 40,
        stagger: 0.08,
        duration: 0.8,
        scrollTrigger: { trigger: ".stack-bento", start: "top 80%" },
    });
}

// Sétima seção
function setimaSecao() {
    gsap.from(".process .section-header > *", {
        ...surgir,
        y: 50,
        stagger: 0.12,
        duration: 1,
        scrollTrigger: {
            trigger: ".process",
            start: "top 75%",
        },
    });

    let circlesTimeline = gsap.timeline({
        scrollTrigger: {
            trigger: ".steps",
            start: "top 70%",
        },
    });

    circlesTimeline.from(".step .step-icon", {
        ...surgir,
        scale: 2,
        stagger: 0.5,
        duration: 0.8,
    })
    .from(".step", {
        "--line-length": 0,
        duration: 0.8,
        stagger: 0.5,
        ease: "power2.inOut",
    }, 0.4)
    .from(".step-content", {
        ...surgir,
        y: 40,
        stagger: 0.5,
        duration: 0.8,
    }, 0.2);
}

// Oitava seção
function oitavaSecao() {
    const titulo = SplitText.create(".contact-title", { type: "chars, words", mask: "words", wordsClass: "word", charsClass: "char" });

    let contato = gsap.timeline({
        scrollTrigger: {
            trigger: ".contact",
            start: "top 65%",
        },
    });

    contato.from(".contact .eyebrow", { ...surgir, y: 30, duration: 0.6 })
        .from(titulo.chars, {
            yPercent: 120,
            stagger: 0.015,
            duration: 0.9,
            ease: "power4.out",
        }, "-=0.2")
        .from(".contact-note", { ...surgir, y: 20, duration: 0.6 }, "-=0.5")
        .from(".contact-link", { ...surgir, y: 40, stagger: 0.12, duration: 0.8 }, "-=0.5");
}
