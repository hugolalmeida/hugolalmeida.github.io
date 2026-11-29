"""Prepara as imagens da página (rodar uma vez; o resultado é versionado).

Uso:
  python tools/preparar_imagens.py <assets_do_portfolio> <pasta_capturas> <saida>

- <assets_do_portfolio>: hugo-almeida-portfolio/dist/assets
- <pasta_capturas>: capturas do StructFlow (structflow-inicio.jpg)
- <saida>: assets/img

Requer Pillow.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

MAX_W = 1600
QUALIDADE = 80

# Caixas (x1, y1, x2, y2) em coordenadas de uma imagem com 1440 px de largura.
# Tudo que identifica o escritório é desfocado; o rodapé é cortado.
EBOOKS = {
    "ebooks-inicio": {
        "origem": "projects/canella-ebooks-home.png",
        "cortar_y": 985,
        "desfocar": [
            (125, 0, 320, 66),      # logo do topo
            (345, 132, 712, 204),   # "Canella & Santos" no título
            (150, 340, 255, 372),   # selo na capa do destaque
            (165, 786, 362, 856),   # lombadas "Canella & Santos / Contabilidade / Consultiva"
            (590, 660, 665, 705),   # logo na capa do segundo livro
            (1195, 715, 1262, 850), # marcador "&"
        ],
    },
}
SIMPLES = {
    "libby-catalogo": "libby-catalog-redacted.png",
    "libby-execucoes": "libby-executions-redacted.png",
}
# As versões "-redacted" do portfólio ocultam dados, mas mantêm o nome do
# escritório sob "Libby" na barra lateral. Caixa em coordenadas de 1600 px.
LIBBY_DESFOCAR = [(50, 30, 168, 58)]
CAPTURAS = {
    "structflow-inicio": "structflow-inicio.jpg",
}


def salvar_webp(img: Image.Image, destino: Path) -> None:
    img = img.convert("RGB")
    if img.width > MAX_W:
        img = img.resize((MAX_W, round(img.height * MAX_W / img.width)), Image.LANCZOS)
    img.save(destino, "WEBP", quality=QUALIDADE, method=6)
    print(f"{destino.name}: {img.width}x{img.height}, {destino.stat().st_size // 1024} KB")


def desfocar(img: Image.Image, caixas, base_w=1440) -> Image.Image:
    esc = img.width / base_w
    for x1, y1, x2, y2 in caixas:
        box = tuple(round(v * esc) for v in (x1, y1, x2, y2))
        regiao = img.crop(box)
        # pixeliza e depois desfoca: nem o contorno das letras sobra
        pequeno = regiao.resize((max(1, regiao.width // 14), max(1, regiao.height // 14)), Image.BILINEAR)
        regiao = pequeno.resize(regiao.size, Image.BILINEAR).filter(ImageFilter.GaussianBlur(10))
        img.paste(regiao, box)
    return img


def og_image(destino: Path) -> None:
    w, h = 1200, 630
    img = Image.new("RGB", (w, h), "#110d24")
    d = ImageDraw.Draw(img)
    # brilho suave lavanda/azul no canto
    for r, cor in ((520, (40, 30, 80)), (360, (52, 40, 105)), (220, (64, 52, 130))):
        d.ellipse((w - r - 40, -r // 2, w + r - 40, r + r // 2), fill=cor)
    img = img.filter(ImageFilter.GaussianBlur(60))
    d = ImageDraw.Draw(img)
    fontes = Path("C:/Windows/Fonts")
    f_mono = ImageFont.truetype(str(fontes / "georgia.ttf"), 64)
    f_nome = ImageFont.truetype(str(fontes / "segoeuib.ttf"), 76)
    f_sub = ImageFont.truetype(str(fontes / "segoeui.ttf"), 38)
    f_url = ImageFont.truetype(str(fontes / "seguisb.ttf"), 28)
    d.text((80, 70), "ha", font=f_mono, fill="#b9a0ff")
    d.text((80, 250), "Hugo L. Almeida", font=f_nome, fill="#f1edff")
    d.text((80, 350), "Sites, sistemas e automações sob medida", font=f_sub, fill="#aaa4c4")
    d.rounded_rectangle((80, 470, 560, 530), radius=30, fill="#b9a0ff")
    d.text((110, 482), "hugolalmeida.github.io", font=f_url, fill="#110d24")
    img.save(destino, "PNG", optimize=True)
    print(f"{destino.name}: {w}x{h}")


def main() -> None:
    portfolio, capturas, saida = (Path(a) for a in sys.argv[1:4])
    saida.mkdir(parents=True, exist_ok=True)

    retrato = Image.open(portfolio / "hugo-almeida.jpg")
    lado = min(retrato.size)
    esq, topo = (retrato.width - lado) // 2, 0
    salvar_webp(retrato.crop((esq, topo, esq + lado, topo + lado)).resize((640, 640), Image.LANCZOS), saida / "hugo-almeida.webp")

    for nome, arq in SIMPLES.items():
        img = Image.open(portfolio / arq).convert("RGB")
        salvar_webp(desfocar(img, LIBBY_DESFOCAR, base_w=1600), saida / f"{nome}.webp")

    for nome, cfg in EBOOKS.items():
        img = Image.open(portfolio / cfg["origem"]).convert("RGB")
        esc = img.width / 1440
        img = img.crop((0, 0, img.width, round(cfg["cortar_y"] * esc)))
        salvar_webp(desfocar(img, cfg["desfocar"]), saida / f"{nome}.webp")

    for nome, arq in CAPTURAS.items():
        salvar_webp(Image.open(capturas / arq), saida / f"{nome}.webp")

    og_image(saida / "og-image.png")


if __name__ == "__main__":
    main()
