# Gera uma prévia local da LP presencial com a mesma troca que o Worker presencial-kv.js faz.
# Uso: python -X utf8 cloudflare/testar_presencial.py   ->  cria online/_previa-presencial/index.html
import re, pathlib, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
js = (ROOT / "cloudflare" / "presencial-kv.js").read_text(encoding="utf-8")
css = re.search(r"/\*KV-INICIO\*/.*?/\*KV-FIM\*/", js, re.S).group(0)
kv = re.search(r'const KV = "([^"]+)"', js).group(1)
alt = re.search(r'const ALT = "([^"]+)"', js).group(1)
r_checkout = re.search(r'const REDIRECT_CHECKOUT = "([^"]+)"', js).group(1)
r_obrigado = re.search(r'const REDIRECT_OBRIGADO = "([^"]+)"', js).group(1)

req = urllib.request.Request("https://lp.nitro10x.com.br/10x-lpv_dez26", headers={"User-Agent": "Mozilla/5.0"})
html = urllib.request.urlopen(req).read().decode("utf-8")

# mesmas trocas do Worker
assert html.count(r_checkout) == 1, html.count(r_checkout)
html = html.replace(r_checkout, r_obrigado)
def troca_img(m):
    tag = m.group(0)
    tag = re.sub(r'\ssrc="[^"]*"', f' src="{kv}1080.webp"', tag, count=1)
    tag = re.sub(r'\ssrcset="[^"]*"', f' srcset="{kv}480.webp 480w, {kv}760.webp 760w, {kv}1080.webp 1080w"', tag, count=1)
    tag = re.sub(r'\salt(="[^"]*")?(?=[\s>])', f' alt="{alt}"', tag, count=1)
    return tag
html, n = re.subn(r'<img[^>]*class="hero__img"[^>]*>', troca_img, html)
assert n == 1, n
html = html.replace("</head>", f'<style id="kv-palestrantes">{css}</style></head>', 1)
# prévia local: assets relativos do site original passam a apontar para o domínio
html = html.replace('"/nitro10x_dez26/', '"https://lp.nitro10x.com.br/nitro10x_dez26/').replace(", /nitro10x_dez26/", ", https://lp.nitro10x.com.br/nitro10x_dez26/")

out = ROOT / "online" / "_previa-presencial"   # fora do git (.gitignore); abre em http://localhost:5510/_previa-presencial/
out.mkdir(exist_ok=True)
(out / "index.html").write_text(html, encoding="utf-8", newline="\n")
print("ok ->", out / "index.html")
