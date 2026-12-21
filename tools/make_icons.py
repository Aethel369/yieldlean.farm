#!/usr/bin/env python3
"""Genera los iconos pixel art del sitio (96x96 PNG, rejilla 24x24 escalada x4)."""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "img", "icons")
os.makedirs(OUT, exist_ok=True)

K = (35, 22, 13, 255)       # contorno
GOLD = (245, 184, 46, 255)
GOLD_L = (255, 211, 90, 255)
GOLD_D = (196, 126, 27, 255)
CREAM = (255, 244, 214, 255)
BROWN = (138, 90, 51, 255)
BROWN_L = (176, 122, 69, 255)
BROWN_D = (74, 42, 25, 255)
RED = (217, 79, 69, 255)
RED_D = (158, 47, 42, 255)
GREEN = (58, 166, 90, 255)
GREEN_L = (155, 225, 93, 255)
GREEN_D = (47, 125, 67, 255)
BLUE = (91, 183, 255, 255)
WHITE = (255, 255, 255, 255)


def canvas():
    return Image.new("RGBA", (24, 24), (0, 0, 0, 0))


def box(d, x0, y0, x1, y1, fill):
    d.rectangle((x0, y0, x1, y1), fill=fill)


def save(img, name):
    out = img.resize((96, 96), Image.Resampling.NEAREST)
    out.save(os.path.join(OUT, name), optimize=True)


def icon_coin():
    img = canvas(); d = ImageDraw.Draw(img)
    d.ellipse((1, 1, 22, 22), fill=K)
    d.ellipse((2, 2, 21, 21), fill=GOLD)
    d.ellipse((4, 4, 19, 19), fill=GOLD_L)
    # brillo
    box(d, 6, 6, 8, 7, WHITE)
    # letras YL (3x5 cada una)
    Y = ["101", "101", "010", "010", "010"]
    L = ["100", "100", "100", "100", "111"]
    for i, row in enumerate(Y):
        for j, ch in enumerate(row):
            if ch == "1":
                d.rectangle((7 + j, 9 + i, 7 + j, 9 + i), fill=BROWN_D)
    for i, row in enumerate(L):
        for j, ch in enumerate(row):
            if ch == "1":
                d.rectangle((12 + j, 9 + i, 12 + j, 9 + i), fill=BROWN_D)
    save(img, "coin.png")


def icon_wallet():
    img = canvas(); d = ImageDraw.Draw(img)
    box(d, 2, 6, 21, 19, K)
    box(d, 3, 7, 20, 18, BROWN)
    box(d, 3, 7, 20, 11, BROWN_L)
    box(d, 18, 7, 20, 18, BROWN_D)
    # correa / cierre dorado
    box(d, 14, 11, 21, 15, K)
    box(d, 15, 12, 20, 14, GOLD)
    box(d, 16, 12, 17, 13, WHITE)
    # puntadas
    for x in (5, 8, 11):
        d.point((x, 9), fill=CREAM)
    save(img, "wallet.png")


def icon_barn():
    img = canvas(); d = ImageDraw.Draw(img)
    # cuerpo
    box(d, 4, 11, 19, 21, K)
    box(d, 5, 12, 18, 20, RED)
    # techo
    d.polygon([(2, 11), (12, 3), (21, 11)], fill=K)
    d.polygon([(4, 11), (12, 5), (19, 11)], fill=RED_D)
    # puerta
    box(d, 9, 13, 15, 20, K)
    box(d, 10, 14, 14, 20, RED_D)
    box(d, 11, 15, 13, 20, CREAM)
    box(d, 11, 16, 13, 16, RED_D)
    box(d, 11, 18, 13, 18, RED_D)
    # ventana/heno
    box(d, 10, 7, 13, 9, K)
    box(d, 11, 7, 12, 8, GOLD)
    # base
    box(d, 3, 21, 20, 22, BROWN_D)
    save(img, "barn.png")


def icon_wheat():
    img = canvas(); d = ImageDraw.Draw(img)
    # tallo
    box(d, 11, 5, 12, 21, K)
    box(d, 12, 5, 12, 21, GREEN_D)
    # granos alternos
    for y in range(4, 15, 3):
        box(d, 8, y, 10, y + 2, K)
        box(d, 9, y, 10, y + 1, GOLD_L)
        box(d, 13, y + 1, 15, y + 3, K)
        box(d, 13, y + 1, 14, y + 2, GOLD)
    # hoja
    box(d, 12, 17, 17, 18, GREEN)
    box(d, 14, 16, 18, 17, GREEN_L)
    save(img, "wheat.png")


def icon_shield():
    img = canvas(); d = ImageDraw.Draw(img)
    outer = [(6, 17), (4, 19), (3, 20), (3, 20), (3, 20), (3, 20), (4, 19), (4, 19),
             (5, 18), (6, 17), (7, 16), (8, 15), (9, 14), (10, 13), (11, 12), (11, 12)]
    for i, (x0, x1) in enumerate(outer):
        box(d, x0, 3 + i, x1, 3 + i, K)
    inner = [(7, 16), (5, 18), (4, 19), (4, 19), (4, 19), (4, 19), (5, 18), (5, 18),
             (6, 17), (7, 16), (8, 15), (9, 14), (10, 13), (11, 12)]
    for i, (x0, x1) in enumerate(inner):
        box(d, x0, 4 + i, x1, 4 + i, GREEN if i > 2 else GOLD)
    # borde dorado interior en los lados
    for y in range(6, 13):
        row = inner[y - 4]
        box(d, row[0], 4 + y - 4, row[0], 4 + y - 4, GOLD)
        box(d, row[1], 4 + y - 4, row[1], 4 + y - 4, GOLD)
    # check crema
    for (x, y) in [(8, 11), (9, 12), (10, 13), (11, 12), (12, 11), (13, 10), (14, 9), (15, 8)]:
        box(d, x, y, x + 1, y + 1, CREAM)
    box(d, 15, 10, 16, 11, CREAM)
    save(img, "shield.png")


def icon_lock():
    img = canvas(); d = ImageDraw.Draw(img)
    # arco
    d.arc((6, 2, 18, 15), 180, 360, fill=K, width=3)
    d.arc((7, 3, 17, 14), 180, 360, fill=GOLD, width=2)
    box(d, 6, 8, 8, 13, K); box(d, 16, 8, 18, 13, K)
    # cuerpo
    box(d, 4, 11, 20, 21, K)
    box(d, 5, 12, 19, 20, GOLD)
    box(d, 5, 12, 19, 13, GOLD_L)
    # ojo de cerradura
    box(d, 11, 14, 13, 17, K)
    box(d, 11, 18, 13, 19, K)
    save(img, "lock.png")


def icon_exit():
    img = canvas(); d = ImageDraw.Draw(img)
    # marco puerta a la izquierda
    box(d, 2, 3, 12, 21, K)
    box(d, 3, 4, 11, 20, CREAM)
    box(d, 5, 6, 10, 20, K)
    box(d, 6, 7, 9, 20, GREEN_D)
    box(d, 6, 7, 7, 20, GREEN_L)
    box(d, 9, 12, 10, 13, GOLD)
    # flecha grande de salida a la derecha
    box(d, 12, 11, 21, 13, GOLD)
    d.polygon([(15, 7), (22, 12), (15, 17)], fill=GOLD_L)
    d.polygon([(17, 9), (21, 12), (17, 15)], fill=GOLD)
    box(d, 12, 11, 15, 13, GOLD_L)
    save(img, "exit.png")


def icon_filter():
    img = canvas(); d = ImageDraw.Draw(img)
    # embudo
    d.polygon([(2, 4), (22, 4), (22, 8), (14, 15), (14, 21), (10, 21), (10, 15), (2, 8)], fill=K)
    d.polygon([(4, 6), (20, 6), (20, 7), (13, 14), (13, 19), (11, 19), (11, 14), (4, 7)], fill=GREEN)
    box(d, 5, 6, 19, 7, GREEN_L)
    # moneda/chispa
    box(d, 16, 14, 20, 18, K)
    box(d, 17, 15, 19, 17, GOLD_L)
    save(img, "filter.png")


def icon_sprout():
    img = canvas(); d = ImageDraw.Draw(img)
    # tierra
    box(d, 2, 19, 21, 22, K)
    box(d, 3, 19, 20, 21, BROWN_D)
    box(d, 6, 18, 17, 19, BROWN)
    # tallo
    box(d, 11, 9, 12, 19, K)
    box(d, 12, 9, 12, 19, GREEN_D)
    # hojas
    box(d, 6, 8, 11, 11, K)
    box(d, 7, 9, 11, 10, GREEN_L)
    box(d, 12, 6, 18, 9, K)
    box(d, 13, 7, 17, 8, GREEN)
    # semilla dorada en el centro
    box(d, 10, 13, 13, 16, K)
    box(d, 11, 14, 12, 15, GOLD)
    save(img, "sprout.png")


def icon_check():
    img = canvas(); d = ImageDraw.Draw(img)
    d.ellipse((1, 1, 22, 22), fill=K)
    d.ellipse((3, 3, 20, 20), fill=GREEN)
    d.ellipse((5, 5, 18, 18), fill=GREEN_L)
    for i in range(5):
        box(d, 7 + i, 11 + i, 9 + i, 13 + i, CREAM)
    for i in range(7):
        box(d, 11 + i, 15 - i, 13 + i, 17 - i, CREAM)
    save(img, "check.png")


if __name__ == "__main__":
    icon_coin(); icon_wallet(); icon_barn(); icon_wheat(); icon_shield()
    icon_lock(); icon_exit(); icon_filter(); icon_sprout(); icon_check()
    print("iconos en", OUT)
