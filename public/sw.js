// Service worker mínimo: guarda só a página "Sem conexão" e mostra ela quando a internet cai.
// Todo o resto vem sempre da rede, então o site nunca fica desatualizado por causa do cache.
const CACHE = "offline-v1"
const PAGINA = "/offline.html"

self.addEventListener("install", (evento) => {
    evento.waitUntil(caches.open(CACHE).then((cache) => cache.add(PAGINA)))
    self.skipWaiting()
})

self.addEventListener("activate", (evento) => {
    evento.waitUntil(
        caches.keys()
            .then((nomes) => Promise.all(nomes.filter((nome) => nome !== CACHE).map((nome) => caches.delete(nome))))
            .then(() => self.clients.claim())
    )
})

self.addEventListener("fetch", (evento) => {
    if (evento.request.mode !== "navigate") return
    evento.respondWith(fetch(evento.request).catch(() => caches.match(PAGINA)))
})
