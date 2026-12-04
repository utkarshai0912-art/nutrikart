import os
import struct
import zlib

# Tiny 5x7 bitmap font for crisp pixel-rendered OG text without Pillow
FONT = {
    'N': ["10001","11001","10101","10011","10001","10001","10001"],
    'U': ["10001","10001","10001","10001","10001","10001","01110"],
    'T': ["11111","00100","00100","00100","00100","00100","00100"],
    'R': ["11110","10001","10001","11110","10100","10010","10001"],
    'I': ["01110","00100","00100","00100","00100","00100","01110"],
    'K': ["10001","10010","10100","11000","10100","10010","10001"],
    'A': ["01110","10001","10001","11111","10001","10001","10001"],
    'S': ["01111","10000","10000","01110","00001","00001","11110"],
    'P': ["11110","10001","10001","11110","10000","10000","10000"],
    'O': ["01110","10001","10001","10001","10001","10001","01110"],
    ' ': ["00000","00000","00000","00000","00000","00000","00000"],
}

def write_png(path, width, height, pixel_fn):
    raw = bytearray()
    for y in range(height):
        raw.append(0)
        for x in range(width):
            r, g, b = pixel_fn(x, y)
            raw.extend((r, g, b))
    compressed = zlib.compress(bytes(raw), level=9)

    def chunk(tag, data):
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 2, 0, 0, 0)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n")
        f.write(chunk(b"IHDR", ihdr))
        f.write(chunk(b"IDAT", compressed))
        f.write(chunk(b"IEND", b""))

def draw_text(buf_w, buf_h, text, start_x, start_y, scale, color):
    rects = []
    cx = start_x
    for ch in text:
        glyph = FONT.get(ch, FONT[' '])
        for row_idx, row in enumerate(glyph):
            for col_idx, bit in enumerate(row):
                if bit == '1':
                    rects.append((cx + col_idx * scale, start_y + row_idx * scale, scale, scale, color))
        cx += 6 * scale
    return rects

os.makedirs("public", exist_ok=True)

# 1. Favicon 32x32 (NK mark on #111315 with #C6F36B text)
fav_rects = draw_text(32, 32, "NK", 5, 9, 2, (198, 243, 107))
def fav_px(x, y):
    if x < 2 or x >= 30 or y < 2 or y >= 30:
        return (17, 19, 21)
    for rx, ry, rw, rh, col in fav_rects:
        if rx <= x < rx + rw and ry <= y < ry + rh:
            return col
    return (17, 19, 21)

write_png("public/favicon.png", 32, 32, fav_px)

# 2. Apple Touch Icon 180x180
app_rects = draw_text(180, 180, "NK", 28, 52, 11, (198, 243, 107))
def app_px(x, y):
    if 8 <= x < 172 and 8 <= y < 12:
        return (198, 243, 107)
    for rx, ry, rw, rh, col in app_rects:
        if rx <= x < rx + rw and ry <= y < ry + rh:
            return col
    return (17, 19, 21)

write_png("public/apple-touch-icon.png", 180, 180, app_px)

# 3. Social Preview OG Image 1200x630
og_rects = []
og_rects.extend(draw_text(1200, 630, "NK", 90, 140, 12, (198, 243, 107)))
og_rects.extend(draw_text(1200, 630, "NUTRIKART", 90, 275, 16, (255, 255, 255)))
og_rects.extend(draw_text(1200, 630, "SPORTS NUTRITION", 90, 425, 7, (198, 243, 107)))

def og_px(x, y):
    # Top and bottom electric lime accent bar
    if y < 10 or y >= 620:
        return (198, 243, 107)
    # Subtle graphite card frame
    if 44 <= x < 1156 and 44 <= y < 586:
        if x < 46 or x >= 1154 or y < 46 or y >= 584:
            return (45, 49, 56)
        for rx, ry, rw, rh, col in og_rects:
            if rx <= x < rx + rw and ry <= y < ry + rh:
                return col
        return (26, 29, 33)
    return (17, 19, 21)

write_png("public/og-preview.png", 1200, 630, og_px)
print("Generated compressed PNGs: favicon.png, apple-touch-icon.png, og-preview.png")
