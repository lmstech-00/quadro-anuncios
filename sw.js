// Guarda o app no aparelho para funcionar sem internet.
// Ao mudar qualquer arquivo, aumente a versão abaixo.
const VERSAO = "quadro-v22";
const ARQUIVOS = ["./", "index.html", "lib.js?v=22", "manifest.webmanifest",
  "vendor/pdf.min.js", "vendor/pdf.worker.min.js", "vendor/jspdf.umd.min.js",
  "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png",
  "vendor/ocr/tesseract.min.js"];
// Leitor de fotos (~9 MB): baixado em segundo plano depois da instalação, para não pesar a primeira abertura.
const OCR = ["vendor/ocr/worker.min.js", "vendor/ocr/tesseract-core-simd-lstm.wasm.js",
  "vendor/ocr/tesseract-core-lstm.wasm.js", "vendor/ocr/por.traineddata.gz", "vendor/xlsx.full.min.js"];

self.addEventListener("install", e => {
  // cache: "reload" = busca no servidor, sem usar o cache comum do navegador (evita misturar versões)
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
  caches.open(VERSAO).then(c => c.addAll(OCR.map(u => new Request(u, { cache: "reload" })))).catch(() => {});
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  if (r.mode === "navigate") {
    // página: tenta a versão nova da internet; sem internet, usa a guardada
    e.respondWith(fetch(new Request(r.url, { cache: "no-cache", credentials: "same-origin" })).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(VERSAO).then(c => c.put("index.html", cp)); }
      return res;
    }).catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(VERSAO).then(c => c.put(r, cp)); }
    return res;
  })));
});
