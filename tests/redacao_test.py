"""Confere nos PIXELS que as marcas do escritório estão ilegíveis.

O npm test só enxerga o HTML; este teste olha as imagens publicadas.
Rodar com Python + Pillow:  python tests/redacao_test.py
Mede a "nitidez" (diferença para uma versão desfocada) em cada região
onde havia nome/logo. Texto legível tem bordas fortes; região redigida não.
"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter, ImageStat

RAIZ = Path(__file__).resolve().parent.parent / "assets" / "img"
LIMITE = 6.0  # nitidez média máxima aceita dentro de uma região redigida

# (arquivo, caixa x1, y1, x2, y2 em pixels da imagem publicada)
REGIOES = [
    ("libby-execucoes.webp", (58, 36, 152, 52)),   # "Canella & Santos" na barra lateral
    ("libby-catalogo.webp", (58, 37, 152, 53)),
    ("ebooks-inicio.webp", (140, 10, 300, 56)),    # logo do topo
    ("ebooks-inicio.webp", (360, 140, 700, 196)),  # nome no título
]


def nitidez(img: Image.Image, caixa) -> float:
    regiao = img.convert("L").crop(caixa)
    suave = regiao.filter(ImageFilter.GaussianBlur(2))
    return ImageStat.Stat(ImageChops.difference(regiao, suave)).mean[0]


def main() -> int:
    falhas = []
    for arq, caixa in REGIOES:
        n = nitidez(Image.open(RAIZ / arq), caixa)
        status = "ok" if n <= LIMITE else "LEGÍVEL"
        print(f"{status:8} {arq} {caixa} nitidez={n:.1f}")
        if n > LIMITE:
            falhas.append(arq)
    return 1 if falhas else 0


if __name__ == "__main__":
    sys.exit(main())
