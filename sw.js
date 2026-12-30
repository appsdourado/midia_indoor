/* Service worker do Mídia Indoor.
   Estratégia: rede primeiro (o que você sobe no GitHub aparece logo) e, sem internet, usa a cópia guardada.
   A CADA ENTREGA: aumente o número da versão abaixo (mi-v3, mi-v4...) e confira se todas as páginas estão na lista. */
const V="mi-v43";
const ARQ=["./","index.html","manifest.json","icon-192.png","boas-vindas.html","avaliacao.html","avaliacao-premiada.html","clima.html","premiacao-relampago.html","premiacao-roleta.html","onibus.html","avisos.html","premiacao-instagram.html","premiacao-enquete.html","premiacao-caixa.html","precos.html","cardapio.html","loterias.html","videos.html","pedido.html","senhas.html","guiche.html","senha.html"];
const EXT=["https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"]; /* gera os QR Codes, precisa funcionar offline */
const HOSTS=["cdnjs.cloudflare.com","fonts.googleapis.com","fonts.gstatic.com"]; /* únicos sites externos guardados (QR e fontes) */

/* Páginas .html são guardadas sem o "?pdv=" / "?ad=", assim uma única cópia atende qualquer PDV ou anunciante offline */
const chave=r=>{const u=new URL(r.url);return u.origin===location.origin&&(r.mode==="navigate"||/(\.html|\/)$/.test(u.pathname))?u.origin+u.pathname:r};

self.addEventListener("install",e=>{
 self.skipWaiting();
 e.waitUntil(caches.open(V).then(c=>Promise.all([
  ...ARQ.map(u=>fetch(u,{cache:"reload"}).then(r=>{if(r.ok)return c.put(new URL(u,self.registration.scope).href,r)}).catch(()=>{})),
  ...EXT.map(u=>fetch(u,{mode:"no-cors"}).then(r=>c.put(u,r)).catch(()=>{}))
 ])))});

self.addEventListener("activate",e=>e.waitUntil(
 caches.keys().then(k=>Promise.all(k.filter(n=>n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));

self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url),mesma=u.origin===location.origin;
 if(r.method!=="GET"||r.headers.has("range"))return;      /* POST (Worker/PIX) e vídeos passam direto */
 if(!mesma&&!HOSTS.includes(u.hostname))return;           /* Worker, YouTube, GitHub API: sem cache */
 const k=chave(r);
 e.respondWith((mesma?fetch(r.url,{cache:"no-cache"}):fetch(r)).then(res=>{
   if(res&&(res.ok||res.type==="opaque")){const c=res.clone();caches.open(V).then(x=>x.put(k,c))}
   return res})
  .catch(()=>caches.match(k).then(m=>m||Response.error())))});
