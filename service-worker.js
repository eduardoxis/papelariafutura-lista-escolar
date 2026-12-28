// ============================================================
// service-worker.js — papelariafutura-lista-escolar (PWA)
// ============================================================
// Sobe a versão do cache sempre que alterar arquivos estáticos
// para forçar os usuários a receberem a versão nova.
const CACHE_VERSION = "papelariafutura-lista-escolar-v2";
const CACHE_NAME = `papelariafutura-lista-escolar-${CACHE_VERSION}`;

const APP_SHELL = [
  "./",
  "./index.html",
  "./listas-escolares.html",
  "./login.html",
  "./assets/images/logo-intro.webp",
  "./css/admin.css",
  "./css/animations.css",
  "./css/cotacao.css",
  "./css/escolar.css",
  "./css/index.css",
  "./css/loading.css",
  "./css/login.css",
  "./css/main.css",
  "./css/mobile.css",
  "./css/produtos.css",
  "./css/responsivo.css",
  "./img/favicon.png",
  "./img/icon-192_1.png",
  "./img/icon-192-maskable.png",
  "./img/icon-512_1.png",
  "./img/icon-512-maskable.png",
  "./img/lista-escolar-cabecalho.png",
  "./img/logo.png",
  "./img/rodape-orcamento-localizacao.png",
  "./js/admin.js",
  "./js/auth.js",
  "./js/contato-papelaria.js",
  "./js/escolar-colegios.js",
  "./js/escolar-conferencia.js",
  "./js/escolar-core.js",
  "./js/escolar-dados.js",
  "./js/escolar-envio.js",
  "./js/escolar-firebase.js",
  "./js/escolar-importacao.js",
  "./js/escolar-leitura.js",
  "./js/escolar-lista-json.js",
  "./js/escolar-ocr-layout.js",
  "./js/escolar-publico.js",
  "./js/escolar-resumo-pdf.js",
  "./js/escolar-texto-pdf.js",
  "./js/escolar-ui.js",
  "./js/escolar-validade.js",
  "./js/firebase-config.js",
  "./js/firebase-limites.js",
  "./js/leituras-cache.js",
  "./js/loading.js",
  "./js/login.js",
  "./js/logo-animation.js",
  "./js/mensagem-orcamento.js",
  "./js/operacoes-banco.js",
  "./js/paginacao.js",
  "./js/pdf-links.js",
  "./js/registros-detalhes.js",
  "./js/tabelas-paginadas.js",
  "./js/telefone-cliente.js",
  "./js/usuarios-dados.js",
  "./js/utils/intro.js",
];

// ── INSTALL — cacheia o "app shell" ────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

// ── ACTIVATE — remove caches de versões antigas ────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((nomes) =>
        Promise.all(
          nomes
            .filter(
              (nome) =>
                nome.startsWith("papelariafutura-lista-escolar-") && nome !== CACHE_NAME,
            )
            .map((nome) => caches.delete(nome)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// ── FETCH — estratégia:
//    • Firebase / APIs externas / Google Fonts → sempre rede (dados dinâmicos)
//    • Arquivos do próprio site → rede primeiro, cache quando a rede falha
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Respostas autenticadas da API nunca entram no cache do dispositivo.
  if (url.origin === self.location.origin && url.pathname.startsWith("/api/")) {
    event.respondWith(fetch(request));
    return;
  }
  if (!/^https?:$/.test(url.protocol)) return;

  const ehExterno = url.origin !== self.location.origin;
  const ehFirebase =
    ehExterno &&
    /firestore|firebaseio|googleapis|gstatic\.com\/firebasejs|identitytoolkit/.test(
      url.href,
    );

  if (ehFirebase) {
    // Dados do Firebase: nunca cachear, sempre buscar da rede
    event.respondWith(fetch(request));
    return;
  }

  if (ehExterno) {
    // Apenas CDNs usados pelo site. Recursos de extensões e outros serviços
    // seguem direto pelo navegador, sem respostas Offline fabricadas pelo SW.
    if (
      ![
        "fonts.googleapis.com",
        "fonts.gstatic.com",
        "cdn.jsdelivr.net",
        "cdnjs.cloudflare.com",
      ].includes(url.hostname)
    )
      return;
    // Não reutilizar nem gravar erros 4xx/5xx. Antes, uma falha temporária
    // podia permanecer no cache e ser devolvida mesmo depois da recuperação.
    event.respondWith(
      caches.match(request, { cacheName: CACHE_NAME }).then((salvo) => {
        const cached =
          salvo && (salvo.status === 200 || salvo.type === "opaque")
            ? salvo
            : null;
        const rede = fetch(request)
          .then(async (resposta) => {
            if (resposta.status === 200 || resposta.type === "opaque") {
              try {
                const cache = await caches.open(CACHE_NAME);
                await cache.put(request, resposta.clone());
              } catch (err) {
                console.warn("Falha ao atualizar cache:", err);
              }
            }
            if (resposta.status >= 400 && cached) return cached;
            return resposta;
          })
          .catch((erro) => {
            if (cached) return cached;
            throw erro;
          });
        // Mantém a atualização em segundo plano viva e trata sua rejeição
        // quando já há uma cópia válida sendo entregue ao navegador.
        if (cached) event.waitUntil(rede.catch(() => {}));
        return cached || rede;
      }),
    );
    return;
  }

  // Arquivos do próprio site — REDE PRIMEIRO, cache só como fallback
  // offline. Assim qualquer atualização que a gente suba aparece na
  // hora, sem depender de trocar o CACHE_VERSION toda vez.
  event.respondWith(
    fetch(request)
      .then(async (resposta) => {
        if (resposta.status >= 500) {
          const copia = await caches.match(request, { cacheName: CACHE_NAME });
          return copia?.status === 200 ? copia : resposta;
        }
        if (resposta && resposta.status === 200) {
          const copiaParaCache = resposta.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(request, copiaParaCache))
            .catch((err) => console.warn("Falha ao atualizar cache:", err));
        }
        return resposta;
      })
      .catch(() =>
        caches
          .match(request, { cacheName: CACHE_NAME })
          .then((cached) =>
            cached?.status === 200
              ? cached
              : new Response(
                  "Recurso indisponível: confira a conexão e recarregue a página.",
                  { status: 503, statusText: "Offline" },
                ),
          ),
      ),
  );
});
