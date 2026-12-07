// Worker "nitro-presencial-kv" — troca SÓ o KV do topo da LP presencial, deixa o botão na primeira dobra
// e, depois do formulário, leva para a página de obrigado (em vez do checkout).
// Rota no Cloudflare: lp.nitro10x.com.br/10x-lpv_dez26*  (zona nitro10x.com.br, modo de falha: "continuar")
// A página continua vindo AO VIVO do projeto Pages dts6-nitro10x (preços, textos, ingressos: tudo igual ao original).
// Se der qualquer erro, devolve a página original sem mudança.
const KV = "https://lp.nitro10x.com.br/nitro-online/assets/kv-speakers-v7-";
// Depois de enviar o formulário (o lead, o pixel e as UTMs continuam iguais), vai para o obrigado em vez do checkout.
// Se a linha não existir mais na página, nada muda (continua indo para o checkout).
const REDIRECT_CHECKOUT = "window.location.href = url.toString();";
const REDIRECT_OBRIGADO = "window.location.href = 'https://lp.nitro10x.com.br/nitro-online/obrigado-presencial/' + location.search;";
const ALT = "Juliano Dutra, Pablo Marçal, João Kepler, Max Jefferson, Sérgio Hornung, Raquel Tavolazzi, Pyero Tavolazzi e Guto Galamba";

// CSS só do topo (.hero). Mesmo enquadramento da LP online: todos os rostos e nomes inteiros, bordas suaves.
const CSS = `/*KV-INICIO*/
.hero > .hb-lines{display:none}
@media(max-width:999px){
  body .hero .hero__media:not(#_){height:calc(100vw * 900 / 1080);margin-bottom:-3.4rem;
    -webkit-mask-image:linear-gradient(180deg,#000 82%,rgba(0,0,0,.5) 91%,transparent 100%);mask-image:linear-gradient(180deg,#000 82%,rgba(0,0,0,.5) 91%,transparent 100%)}
  body .hero .hero__img:not(#_){object-position:50% 53.3%}
  body .hero .hero__media:not(#_):after{background:none}
  body .hero .hero__logo:not(#_){width:138px;margin:0 auto .5rem}
  body .hero .hero__title:not(#_){font-size:clamp(1.38rem,.95rem + 2.6vw,1.9rem);max-width:22ch}
  @media(max-width:370px){body .hero .hero__title:not(#_){font-size:1.4rem}}
  body .hero .hero__lead:not(#_){margin-top:.35rem;font-size:.88rem;line-height:1.5;max-width:40ch}
  body .hero .hero__cta:not(#_){margin-top:.7rem}
}
@media(min-width:1000px){
  body .hero .hero__inner:not(#_){padding-block:1.4rem 2.5rem}
  body .hero .hero__logo:not(#_){width:210px;margin:0 0 1rem}
  body .hero .hero__title:not(#_){max-width:21ch;font-size:clamp(2.3rem,1rem + 2.3vw,3.2rem)}
  body .hero .hero__lead:not(#_){margin-top:1rem}
  body .hero .hero__cta:not(#_){margin-top:1.4rem}
  body .hero .hero__media:not(#_){width:53%;
    -webkit-mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,.35) 1.6%,rgba(0,0,0,.75) 3.3%,#000 5%),linear-gradient(180deg,#000 85.5%,rgba(0,0,0,.55) 92%,rgba(0,0,0,.18) 97%,transparent 100%);
    -webkit-mask-composite:source-in;
    mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,.35) 1.6%,rgba(0,0,0,.75) 3.3%,#000 5%),linear-gradient(180deg,#000 85.5%,rgba(0,0,0,.55) 92%,rgba(0,0,0,.18) 97%,transparent 100%);
    mask-composite:intersect}
  body .hero .hero__media:not(#_):after{background:none}
  body .hero .hero__img:not(#_){object-position:50% 30%}
}
/*KV-FIM*/`;

class TrocaKV {
  element(img) {
    img.setAttribute("src", KV + "1080.webp");
    img.setAttribute("srcset", `${KV}480.webp 480w, ${KV}760.webp 760w, ${KV}1080.webp 1080w`);
    img.setAttribute("alt", ALT);
  }
}
class CssNoHead {
  element(head) {
    head.append(`<style id="kv-palestrantes">${CSS}</style>`, { html: true });
  }
}

export default {
  async fetch(request) {
    // No endereço de teste (*.workers.dev) busca a página do domínio; na rota do domínio, segue direto para o original
    const url = new URL(request.url);
    const alvo = url.hostname.endsWith(".workers.dev")
      ? new Request("https://lp.nitro10x.com.br" + url.pathname + url.search, request)
      : request;
    const original = await fetch(alvo);
    try {
      const tipo = original.headers.get("content-type") || "";
      if (request.method !== "GET" || !original.ok || !tipo.includes("text/html")) return original;
      const html = (await original.clone().text()).replace(REDIRECT_CHECKOUT, REDIRECT_OBRIGADO);
      const headers = new Headers(original.headers);
      headers.delete("content-length");
      headers.delete("content-encoding");
      return new HTMLRewriter()
        .on("img.hero__img", new TrocaKV())
        .on("head", new CssNoHead())
        .transform(new Response(html, { status: original.status, headers }));
    } catch (e) {
      return original;
    }
  },
};
