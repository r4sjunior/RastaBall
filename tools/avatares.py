"""Junta os avatares da pasta avatares/ numa folha única que o jogo carrega.

Uso:  python tools/avatares.py                 (depois de pôr ou tirar imagens da pasta avatares/)
      python tools/avatares.py --importar DIR  (converte originais grandes em PNG 24x24 e grava em avatares/)

Nada é redesenhado: cada avatar fica com exatamente os mesmos 24x24 pixels do original.
Precisa de Pillow e numpy.
"""
import json, math, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
PASTA = os.path.join(RAIZ, "avatares")
N = 24


def ler24(caminho):
    """Lê a imagem e devolve os 24x24 pixels (cor do centro de cada pixelão)."""
    im = Image.open(caminho)
    if getattr(im, "n_frames", 1) > 1:
        im.seek(0)
    a = np.asarray(im.convert("RGB"))
    h, w = a.shape[:2]
    if h != w or w < N:
        raise ValueError(f"tamanho {w}x{h}: precisa ser quadrada, com {N} px ou mais")
    p = ((np.arange(N) + 0.5) * w / N).astype(int)
    return a[p][:, p]


def importar_um(par):
    origem, nome = par
    destino = os.path.join(PASTA, os.path.splitext(nome)[0].zfill(5) + ".png")
    if os.path.exists(destino):
        return None
    try:
        Image.fromarray(ler24(os.path.join(origem, nome))).save(destino)
    except Exception as e:
        return f"{nome}: {e}"


def importar(origem):
    os.makedirs(PASTA, exist_ok=True)
    nomes = os.listdir(origem)
    with ProcessPoolExecutor(4) as ex:
        erros = [e for e in ex.map(importar_um, [(origem, n) for n in nomes], chunksize=100) if e]
    print("importados:", len(nomes) - len(erros), "| com erro:", len(erros), erros[:5])


def fundo(px, bandeira):
    """Fundo = pixels iguais à bandeira, ligados à borda de cima ou dos lados."""
    livre = (np.abs(px.astype(int) - bandeira) <= 6).all(axis=2)
    m = np.zeros((N, N), bool)
    m[0], m[:, 0], m[:, -1] = livre[0], livre[:, 0], livre[:, -1]
    while True:
        v = m.copy()
        v[1:] |= m[:-1]; v[:-1] |= m[1:]; v[:, 1:] |= m[:, :-1]; v[:, :-1] |= m[:, 1:]
        v &= livre
        if (v == m).all():
            return m
        m = v


def juntar():
    nomes = sorted(f for f in os.listdir(PASTA) if f.lower().endswith((".png", ".jpg", ".jpeg", ".gif", ".webp")))
    vistos, todos = set(), []
    for f in nomes:
        try:
            px = ler24(os.path.join(PASTA, f))
        except Exception as e:
            print("pulei", f, "-", e); continue
        if px.tobytes() in vistos:
            continue
        vistos.add(px.tobytes()); todos.append(px)
    cols = math.ceil(math.sqrt(len(todos)))
    folha = np.zeros((math.ceil(len(todos) / cols) * N, cols * N, 3), np.uint8)
    masc = np.zeros(folha.shape[:2], np.uint8)
    bandeira = np.zeros((N, N, 3), int)
    cantos = np.array([p[:, 0] for p in todos])
    for y in range(N):  # cor do fundo em cada linha = a mais comum da coleção
        c, q = np.unique(cantos[:, y], axis=0, return_counts=True); bandeira[y] = c[q.argmax()]
    for i, px in enumerate(todos):
        y, x = i // cols * N, i % cols * N
        folha[y:y + N, x:x + N] = px
        masc[y:y + N, x:x + N] = np.where(fundo(px, bandeira), 0, 255)
    rgba = np.dstack([np.where(masc[..., None] > 0, folha, 0), masc]).astype(np.uint8)
    Image.fromarray(rgba).save(os.path.join(RAIZ, "assets", "colecao.png"), optimize=True)
    with open(os.path.join(RAIZ, "js", "colecao.js"), "w", encoding="utf-8", newline="\n") as fo:
        fo.write("// Gerado por tools/avatares.py — não editar à mão.\nvar COLECAO = " + json.dumps({"n": len(todos), "cols": cols, "bandeira": ["#%02x%02x%02x" % tuple(int(v) for v in l[0]) for l in bandeira]}) + ";\n")
    kb = lambda f: os.path.getsize(os.path.join(RAIZ, "assets", f)) // 1024
    print(f"avatares: {len(todos)} (de {len(nomes)} arquivos) | folha {folha.shape[1]}x{folha.shape[0]} | {kb('colecao.png')} KB")


if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "--importar":
        importar(sys.argv[2])
    juntar()
