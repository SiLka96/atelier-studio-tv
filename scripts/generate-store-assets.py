#!/usr/bin/env python3
"""
Pure-Python Store Graphics Generator for Atelier Studio Pro v2.1.0.
Uses ONLY Python standard library (zlib, struct, math, os, shutil).
Generates crisp matte pastel PNG assets with zero neon.
"""

import math
import os
import shutil
import struct
import zlib

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
STORE_KIT = os.path.join(ROOT, "releases", "store-kit")

# Matte pastel studio palette (R, G, B)
ALABASTER = (0xEA, 0xE7, 0xE1)   # #EAE7E1
PEARL     = (0xF5, 0xF2, 0xEC)   # #F5F2EC
WARM_SAND = (0xE3, 0xD5, 0xC1)   # #E3D5C1
WARM_CLAY = (0xD5, 0xC3, 0xB2)   # #D5C3B2
MIST_BLUE = (0xC9, 0xD9, 0xE4)   # #C9D9E4
COOL_MIST = (0xD8, 0xE3, 0xEA)   # #D8E3EA
SAGE      = (0xD1, 0xDA, 0xCF)   # #D1DACF
INK       = (0x2E, 0x30, 0x33)   # #2E3033
SLATE     = (0x6E, 0x72, 0x78)   # #6E7278
SOFT_LINE = (0xC8, 0xC4, 0xBC)   # #C8C4BC
SHADOW    = (0x3D, 0x38, 0x33)   # #3D3833
CHROMA_G  = (0x39, 0xA9, 0x6B)   # #39A96B
WHITE     = (0xFF, 0xFF, 0xFF)
WARM_SUN  = (0xFA, 0xF1, 0xE2)   # #FAF1E2

# Clean geometric 5x7 uppercase/symbol font
FONT_5X7 = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "G": ["01111", "10000", "10000", "10111", "10001", "10001", "01111"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
    "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
    "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
    ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
    "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
    "#": ["01010", "11111", "01010", "01010", "11111", "01010", "00000"],
    "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
    "•": ["00000", "00000", "00100", "01110", "00100", "00000", "00000"],
    ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
    "/": ["00001", "00010", "00100", "00100", "01000", "10000", "00000"],
    " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
}


def clamp(v):
    if v < 0:
        return 0
    if v > 255:
        return 255
    return int(v)


def lerp(a, b, t):
    return a + (b - a) * t


def lerp_rgb(c1, c2, t):
    return (
        c1[0] + (c2[0] - c1[0]) * t,
        c1[1] + (c2[1] - c1[1]) * t,
        c1[2] + (c2[2] - c1[2]) * t,
    )


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def write_png(path, width, height, buf):
    """Write an RGB bytearray (len = width * height * 3) as a standard PNG file."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    stride = width * 3
    raw = bytearray((stride + 1) * height)
    dst = 0
    src = 0
    for _ in range(height):
        raw[dst] = 0  # filter type 0 (None)
        raw[dst + 1 : dst + 1 + stride] = buf[src : src + stride]
        dst += stride + 1
        src += stride

    compressed = zlib.compress(bytes(raw), level=6)

    def chunk(tag, data):
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", compressed) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


class Canvas:
    def __init__(self, width, height, bg=ALABASTER):
        self.w = width
        self.h = height
        self.buf = bytearray(bytes(bg) * (width * height))

    def fill_from_fn(self, fn, scale=4):
        """
        Compute smooth background gradients on a smaller grid and bilinearly
        upscale to full resolution for blazing-fast silky-smooth output.
        """
        gw = max(2, (self.w + scale - 1) // scale + 1)
        gh = max(2, (self.h + scale - 1) // scale + 1)
        grid = [None] * (gw * gh)
        inv_w = 1.0 / max(1, self.w - 1)
        inv_h = 1.0 / max(1, self.h - 1)

        for gy in range(gh):
            ny = min(1.0, (gy * scale) * inv_h)
            row_off = gy * gw
            for gx in range(gw):
                nx = min(1.0, (gx * scale) * inv_w)
                grid[row_off + gx] = fn(nx, ny)

        w, h, buf = self.w, self.h, self.buf
        for y in range(h):
            fy = y / scale
            gy0 = int(fy)
            if gy0 >= gh - 1:
                gy0 = gh - 2
            ty = fy - gy0
            ity = 1.0 - ty
            r0_off = gy0 * gw
            r1_off = r0_off + gw
            row_idx = y * w * 3
            for x in range(w):
                fx = x / scale
                gx0 = int(fx)
                if gx0 >= gw - 1:
                    gx0 = gw - 2
                tx = fx - gx0
                itx = 1.0 - tx

                c00 = grid[r0_off + gx0]
                c10 = grid[r0_off + gx0 + 1]
                c01 = grid[r1_off + gx0]
                c11 = grid[r1_off + gx0 + 1]

                w00 = itx * ity
                w10 = tx * ity
                w01 = itx * ty
                w11 = tx * ty

                buf[row_idx]     = clamp(c00[0] * w00 + c10[0] * w10 + c01[0] * w01 + c11[0] * w11)
                buf[row_idx + 1] = clamp(c00[1] * w00 + c10[1] * w10 + c01[1] * w01 + c11[1] * w11)
                buf[row_idx + 2] = clamp(c00[2] * w00 + c10[2] * w10 + c01[2] * w01 + c11[2] * w11)
                row_idx += 3

    def fill_rect(self, x0, y0, w, h, color, alpha=1.0):
        x0 = max(0, int(x0))
        y0 = max(0, int(y0))
        x1 = min(self.w, int(x0 + w))
        y1 = min(self.h, int(y0 + h))
        if x1 <= x0 or y1 <= y0:
            return
        buf = self.buf
        cw = self.w
        if alpha >= 0.999:
            seg = bytes(color) * (x1 - x0)
            seg_len = len(seg)
            for y in range(y0, y1):
                idx = (y * cw + x0) * 3
                buf[idx : idx + seg_len] = seg
        else:
            cr, cg, cb = color
            ia = 1.0 - alpha
            ar, ag, ab = cr * alpha, cg * alpha, cb * alpha
            for y in range(y0, y1):
                idx = (y * cw + x0) * 3
                for _ in range(x0, x1):
                    buf[idx]     = clamp(buf[idx] * ia + ar)
                    buf[idx + 1] = clamp(buf[idx + 1] * ia + ag)
                    buf[idx + 2] = clamp(buf[idx + 2] * ia + ab)
                    idx += 3

    def stroke_rect(self, x0, y0, w, h, t, color, alpha=1.0):
        self.fill_rect(x0, y0, w, t, color, alpha)
        self.fill_rect(x0, y0 + h - t, w, t, color, alpha)
        self.fill_rect(x0, y0 + t, t, h - 2 * t, color, alpha)
        self.fill_rect(x0 + w - t, y0 + t, t, h - 2 * t, color, alpha)

    def draw_rounded_rect(self, x0, y0, w, h, r, color, alpha=1.0):
        x0, y0, w, h, r = int(x0), int(y0), int(w), int(h), int(r)
        r = min(r, w // 2, h // 2)
        cr, cg, cb = color
        ia = 1.0 - alpha
        buf, cw, ch = self.buf, self.w, self.h
        for y in range(max(0, y0), min(ch, y0 + h)):
            dy = 0
            if y < y0 + r:
                dy = (y0 + r) - y
            elif y >= y0 + h - r:
                dy = y - (y0 + h - r - 1)
            inset = 0
            if dy > 0:
                inset = r - int(math.sqrt(max(0.0, r * r - dy * dy)))
            sx = max(0, x0 + inset)
            ex = min(cw, x0 + w - inset)
            if ex <= sx:
                continue
            if alpha >= 0.999:
                seg = bytes(color) * (ex - sx)
                idx = (y * cw + sx) * 3
                buf[idx : idx + len(seg)] = seg
            else:
                idx = (y * cw + sx) * 3
                ar, ag, ab = cr * alpha, cg * alpha, cb * alpha
                for _ in range(sx, ex):
                    buf[idx]     = clamp(buf[idx] * ia + ar)
                    buf[idx + 1] = clamp(buf[idx + 1] * ia + ag)
                    buf[idx + 2] = clamp(buf[idx + 2] * ia + ab)
                    idx += 3

    def draw_circle(self, cx, cy, r, color, alpha=1.0):
        x0 = max(0, int(cx - r - 1))
        y0 = max(0, int(cy - r - 1))
        x1 = min(self.w, int(cx + r + 2))
        y1 = min(self.h, int(cy + r + 2))
        buf, cw = self.buf, self.w
        cr, cg, cb = color
        for y in range(y0, y1):
            dy = y - cy
            dy2 = dy * dy
            row = y * cw
            for x in range(x0, x1):
                d = math.sqrt((x - cx) ** 2 + dy2)
                cov = max(0.0, min(1.0, r + 0.5 - d)) * alpha
                if cov > 0.0:
                    idx = (row + x) * 3
                    ic = 1.0 - cov
                    buf[idx]     = clamp(buf[idx] * ic + cr * cov)
                    buf[idx + 1] = clamp(buf[idx + 1] * ic + cg * cov)
                    buf[idx + 2] = clamp(buf[idx + 2] * ic + cb * cov)

    def draw_ring(self, cx, cy, r, thickness, color, alpha=1.0):
        x0 = max(0, int(cx - r - thickness - 2))
        y0 = max(0, int(cy - r - thickness - 2))
        x1 = min(self.w, int(cx + r + thickness + 2))
        y1 = min(self.h, int(cy + r + thickness + 2))
        buf, cw = self.buf, self.w
        cr, cg, cb = color
        half_t = thickness * 0.5
        for y in range(y0, y1):
            dy = y - cy
            dy2 = dy * dy
            row = y * cw
            for x in range(x0, x1):
                d = math.sqrt((x - cx) ** 2 + dy2)
                dist = abs(d - r)
                cov = max(0.0, min(1.0, half_t + 0.6 - dist)) * alpha
                if cov > 0.0:
                    idx = (row + x) * 3
                    ic = 1.0 - cov
                    buf[idx]     = clamp(buf[idx] * ic + cr * cov)
                    buf[idx + 1] = clamp(buf[idx + 1] * ic + cg * cov)
                    buf[idx + 2] = clamp(buf[idx + 2] * ic + cb * cov)

    def measure_text(self, text, scale=4, spacing=1):
        if not text:
            return 0
        return len(text) * (5 + spacing) * scale - spacing * scale

    def draw_text(self, text, x, y, scale=4, color=INK, alpha=1.0, align="left", spacing=1):
        text = text.upper()
        total_w = self.measure_text(text, scale, spacing)
        if align == "center":
            x = int(x - total_w / 2)
        elif align == "right":
            x = int(x - total_w)
        cursor_x = int(x)
        step = (5 + spacing) * scale
        for ch in text:
            glyph = FONT_5X7.get(ch, FONT_5X7[" "])
            for ry, row in enumerate(glyph):
                for rx, bit in enumerate(row):
                    if bit == "1":
                        self.fill_rect(cursor_x + rx * scale, y + ry * scale, scale, scale, color, alpha)
            cursor_x += step

    def save(self, path):
        write_png(path, self.w, self.h, self.buf)
        print(f"  Generated {os.path.relpath(path, ROOT)} ({self.w}x{self.h})")


def sweep_pastel_fn(nx, ny):
    """Restrained alabaster + warm sand -> pearl -> mist blue diagonal sweep."""
    d = nx * 0.78 + ny * 0.34
    base = lerp_rgb(WARM_SAND, MIST_BLUE, smoothstep(0.0, 1.05, d))
    base = lerp_rgb(base, ALABASTER, 0.38)
    # Soft diagonal pearl luminous band
    band = math.exp(-((d - 0.56) ** 2) / 0.032)
    base = lerp_rgb(base, PEARL, band * 0.86)
    # Secondary gentle mist highlight
    mist_glow = math.exp(-((nx - 0.82) ** 2) / 0.14 - ((ny - 0.25) ** 2) / 0.18)
    base = lerp_rgb(base, COOL_MIST, mist_glow * 0.45)
    # Subtle warm vignette at bottom-left
    warm_glow = math.exp(-((nx - 0.15) ** 2) / 0.16 - ((ny - 0.82) ** 2) / 0.20)
    base = lerp_rgb(base, WARM_SAND, warm_glow * 0.35)
    return base


def draw_aperture_mark(c, cx, cy, r):
    """Minimalist geometric studio aperture emblem."""
    # Soft outer halo circle
    c.draw_circle(cx, cy, r * 1.18, PEARL, 0.55)
    # Crisp outer ring
    c.draw_ring(cx, cy, r, max(2, int(r * 0.055)), INK, 0.82)
    # Inner offset harmonic ring
    c.draw_ring(cx - r * 0.14, cy + r * 0.10, r * 0.56, max(1.5, int(r * 0.032)), SLATE, 0.55)
    # Center luminous pearl core
    c.draw_circle(cx + r * 0.10, cy - r * 0.08, r * 0.20, WHITE, 0.72)
    c.draw_circle(cx + r * 0.10, cy - r * 0.08, r * 0.09, INK, 0.85)


def make_icon(size, out_path):
    c = Canvas(size, size)
    c.fill_from_fn(sweep_pastel_fn, scale=2 if size <= 130 else 4)
    # Subtle inner border frame
    pad = max(3, size // 16)
    c.stroke_rect(pad, pad, size - 2 * pad, size - 2 * pad, max(1, size // 128), INK, 0.12)
    draw_aperture_mark(c, size / 2.0, size / 2.0, size * 0.28)
    c.save(out_path)


def make_banner(w, h, out_path, show_subtitle=True):
    c = Canvas(w, h)
    c.fill_from_fn(sweep_pastel_fn, scale=4 if w >= 1000 else 2)

    # Frosted minimalist card
    mx = int(w * 0.06)
    my = int(h * 0.11)
    c.draw_rounded_rect(mx, my, w - 2 * mx, h - 2 * my, max(8, h // 24), PEARL, 0.52)
    c.stroke_rect(mx, my, w - 2 * mx, h - 2 * my, max(1, h // 240), INK, 0.10)

    # Left aperture emblem
    cx = mx + (h - 2 * my) * 0.52
    cy = h * 0.50
    draw_aperture_mark(c, cx, cy, h * 0.20)

    # Right typography
    tx = int(cx + h * 0.30)
    title_scale = max(2, int(round(h / 52.0)))
    sub_scale = max(1, int(round(h / 115.0)))
    if show_subtitle:
        c.draw_text("ATELIER", tx, int(cy - title_scale * 7.2), scale=title_scale, color=INK, alpha=0.92, spacing=2)
        c.draw_text("STUDIO PRO", tx, int(cy + title_scale * 1.6), scale=sub_scale, color=SLATE, alpha=0.88, spacing=2)
        if w >= 1000:
            c.draw_text("AMBIENT • LIGHT • GOBOS • VFX KEY", tx, int(cy + title_scale * 5.0),
                        scale=max(2, sub_scale - 1), color=SLATE, alpha=0.65, spacing=1)
    else:
        c.draw_text("ATELIER", tx, int(cy - title_scale * 3.5), scale=title_scale, color=INK, alpha=0.92, spacing=2)

    c.save(out_path)


def make_roku_splash(out_path):
    w, h = 1920, 1080
    c = Canvas(w, h)
    c.fill_from_fn(sweep_pastel_fn, scale=8)
    draw_aperture_mark(c, w / 2.0, h * 0.44, 130)
    c.draw_text("ATELIER STUDIO", w / 2, int(h * 0.63), scale=8, color=INK, alpha=0.90, align="center", spacing=2)
    c.draw_text("PRO V2.1.0", w / 2, int(h * 0.715), scale=4, color=SLATE, alpha=0.72, align="center", spacing=3)
    c.save(out_path)


def make_screenshot_backdrop(out_path):
    w, h = 1920, 1080

    def bg_fn(nx, ny):
        d = nx * 0.68 + ny * 0.42
        base = lerp_rgb(ALABASTER, WARM_SAND, 0.35 * (1.0 - nx))
        base = lerp_rgb(base, MIST_BLUE, smoothstep(0.28, 1.0, d) * 0.62)
        # Soft bokeh orbs
        b1 = math.exp(-((nx - 0.24) ** 2 + (ny - 0.34) ** 2 * 0.55) / 0.045)
        b2 = math.exp(-((nx - 0.76) ** 2 + (ny - 0.42) ** 2 * 0.55) / 0.055)
        b3 = math.exp(-((nx - 0.52) ** 2 + (ny - 0.72) ** 2 * 0.55) / 0.060)
        base = lerp_rgb(base, PEARL, b1 * 0.68)
        base = lerp_rgb(base, WARM_SUN, b2 * 0.52)
        base = lerp_rgb(base, COOL_MIST, b3 * 0.48)
        return base

    c = Canvas(w, h)
    c.fill_from_fn(bg_fn, scale=8)

    # Frosted minimalist showcase card
    c.draw_rounded_rect(140, 110, 1640, 860, 28, PEARL, 0.46)
    c.stroke_rect(140, 110, 1640, 860, 2, INK, 0.10)

    # Header inside card
    c.draw_text("ATELIER STUDIO", 220, 178, scale=5, color=INK, alpha=0.88, spacing=2)
    c.draw_text("BACKDROP • ALABASTER SAND", 1700, 186, scale=3, color=SLATE, alpha=0.72, align="right", spacing=2)
    c.fill_rect(220, 240, 1480, 2, INK, 0.10)

    # Center calm emblem + subtle caption
    draw_aperture_mark(c, w / 2.0, 520, 128)
    c.draw_text("CALM MATTE AMBIENT DISPLAY", w / 2, 720, scale=4, color=INK, alpha=0.72, align="center", spacing=2)

    # Subtle bottom mode dock preview
    c.draw_rounded_rect(280, 810, 1360, 100, 20, PEARL, 0.80)
    c.stroke_rect(280, 810, 1360, 100, 2, INK, 0.12)
    labels = ["BACKDROP", "SWEEP", "FILL", "GOBOS", "VFX KEY", "SMPTE", "CLOCK"]
    slot_w = 1320 // len(labels)
    for i, lbl in enumerate(labels):
        cx = 300 + i * slot_w + slot_w // 2
        if i == 0:
            c.draw_rounded_rect(300 + i * slot_w + 10, 826, slot_w - 20, 68, 12, INK, 0.88)
            c.draw_text(lbl, cx, 850, scale=3, color=PEARL, alpha=0.95, align="center", spacing=1)
        else:
            c.draw_text(lbl, cx, 850, scale=3, color=SLATE, alpha=0.82, align="center", spacing=1)

    c.save(out_path)


def make_screenshot_sweep(out_path):
    w, h = 1920, 1080

    def sweep_fn(nx, ny):
        # Diagonal luminous sweep band moving across matte alabaster
        d = nx * 0.82 + ny * 0.28
        base = lerp_rgb((0xDC, 0xD4, 0xC8), (0xCF, 0xDC, 0xE5), smoothstep(0.0, 1.0, d))
        shadow_band = math.exp(-((d - 0.36) ** 2) / 0.018)
        base = lerp_rgb(base, (0xBE, 0xB4, 0xA6), shadow_band * 0.45)
        core_band = math.exp(-((d - 0.56) ** 2) / 0.011)
        base = lerp_rgb(base, (0xFE, 0xFC, 0xF7), core_band * 0.94)
        mist_edge = math.exp(-((d - 0.72) ** 2) / 0.016)
        base = lerp_rgb(base, MIST_BLUE, mist_edge * 0.55)
        return base

    c = Canvas(w, h)
    c.fill_from_fn(sweep_fn, scale=8)

    # Minimal floating studio label
    c.draw_rounded_rect(96, 864, 520, 112, 18, PEARL, 0.78)
    c.stroke_rect(96, 864, 520, 112, 2, INK, 0.12)
    c.draw_text("LIGHT SWEEP", 140, 892, scale=5, color=INK, alpha=0.90, spacing=2)
    c.draw_text("STUDIO GLIDE • 60 FPS", 140, 938, scale=3, color=SLATE, alpha=0.80, spacing=1)
    c.save(out_path)


def make_screenshot_gobos(out_path):
    w, h = 1920, 1080

    def gobo_fn(nx, ny):
        # Warm afternoon wall wash
        sun = math.exp(-((nx - 0.48) ** 2) / 0.36 - ((ny - 0.45) ** 2) / 0.44)
        base = lerp_rgb((0xC9, 0xBE, 0xAE), (0xF7, 0xED, 0xDA), sun * 0.92)
        # Soft Venetian blind angled shadows
        coord = ny * 11.2 + nx * 2.15
        phase = coord - math.floor(coord)
        slat = smoothstep(0.36, 0.44, phase) * (1.0 - smoothstep(0.84, 0.92, phase))
        base = lerp_rgb(base, (0x54, 0x4B, 0x42), slat * 0.48)
        # Subtle window mullion vertical beam shadow
        mullion = math.exp(-((nx - 0.48) ** 2) / 0.0007)
        base = lerp_rgb(base, (0x4A, 0x42, 0x3A), mullion * 0.36)
        return base

    c = Canvas(w, h)
    c.fill_from_fn(gobo_fn, scale=4)

    # Top-right PRO badge
    c.draw_rounded_rect(1640, 68, 196, 56, 12, INK, 0.86)
    c.draw_text("PRO", 1738, 84, scale=4, color=PEARL, alpha=0.95, align="center", spacing=3)

    # Bottom-left minimal label
    c.draw_rounded_rect(96, 864, 620, 112, 18, PEARL, 0.80)
    c.stroke_rect(96, 864, 620, 112, 2, INK, 0.12)
    c.draw_text("WINDOW & GOBOS", 140, 892, scale=5, color=INK, alpha=0.90, spacing=1)
    c.draw_text("VENETIAN BLINDS SHADOW", 140, 938, scale=3, color=SLATE, alpha=0.80, spacing=1)
    c.save(out_path)


def make_screenshot_vfx(out_path):
    w, h = 1920, 1080
    c = Canvas(w, h, bg=CHROMA_G)

    # Subtle 3x3 guide lines
    xs = [384, 960, 1536]
    ys = [270, 540, 810]
    for x in xs:
        c.fill_rect(x - 1, 80, 2, h - 160, WHITE, 0.14)
    for y in ys:
        c.fill_rect(80, y - 1, w - 160, 2, WHITE, 0.14)

    # Crisp 3x3 tracking crosshairs
    for x in xs:
        for y in ys:
            c.draw_ring(x, y, 22, 3, WHITE, 0.82)
            c.fill_rect(x - 36, y - 2, 72, 4, WHITE, 0.92)
            c.fill_rect(x - 2, y - 36, 4, 72, WHITE, 0.92)
            c.draw_circle(x, y, 5, (0x14, 0x3A, 0x24), 0.72)

    # Corner registration brackets
    bl = 76
    bt = 6
    m = 64
    # TL
    c.fill_rect(m, m, bl, bt, WHITE, 0.92)
    c.fill_rect(m, m, bt, bl, WHITE, 0.92)
    # TR
    c.fill_rect(w - m - bl, m, bl, bt, WHITE, 0.92)
    c.fill_rect(w - m - bt, m, bt, bl, WHITE, 0.92)
    # BL
    c.fill_rect(m, h - m - bt, bl, bt, WHITE, 0.92)
    c.fill_rect(m, h - m - bl, bt, bl, WHITE, 0.92)
    # BR
    c.fill_rect(w - m - bl, h - m - bt, bl, bt, WHITE, 0.92)
    c.fill_rect(w - m - bt, h - m - bl, bt, bl, WHITE, 0.92)

    # Top-left studio plate label
    c.draw_rounded_rect(108, 96, 560, 68, 12, (0x14, 0x3A, 0x24), 0.55)
    c.draw_text("VFX KEY • #39A96B", 136, 118, scale=4, color=WHITE, alpha=0.92, spacing=1)
    c.save(out_path)


def copy_asset(src, dst):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copy2(src, dst)
    print(f"  Copied    -> {os.path.relpath(dst, ROOT)}")


def main():
    os.makedirs(STORE_KIT, exist_ok=True)
    print("=== Generating Atelier Studio Pro v2.1.0 Store Assets ===")

    # Icons
    icon_512 = os.path.join(STORE_KIT, "icon-512x512.png")
    make_icon(512, icon_512)
    copy_asset(icon_512, os.path.join(ROOT, "platforms", "android-tv", "app", "src", "main", "res", "mipmap-xxxhdpi", "ic_launcher.png"))

    tizen_117 = os.path.join(STORE_KIT, "tizen-icon-117x117.png")
    make_icon(117, tizen_117)
    copy_asset(tizen_117, os.path.join(ROOT, "platforms", "tizen", "icon.png"))

    webos_80 = os.path.join(STORE_KIT, "webos-icon-80x80.png")
    webos_130 = os.path.join(STORE_KIT, "webos-large-icon-130x130.png")
    make_icon(80, webos_80)
    make_icon(130, webos_130)
    copy_asset(webos_80, os.path.join(ROOT, "platforms", "webos", "icon.png"))
    copy_asset(webos_130, os.path.join(ROOT, "platforms", "webos", "largeIcon.png"))

    # Banners & Feature Graphic
    banner_320 = os.path.join(STORE_KIT, "tv-banner-320x180.png")
    make_banner(320, 180, banner_320, show_subtitle=True)
    copy_asset(banner_320, os.path.join(ROOT, "platforms", "android-tv", "app", "src", "main", "res", "drawable-xhdpi", "tv_banner.png"))

    make_banner(1280, 720, os.path.join(STORE_KIT, "tv-banner-1280x720.png"), show_subtitle=True)
    make_banner(1024, 500, os.path.join(STORE_KIT, "feature-graphic-1024x500.png"), show_subtitle=True)

    # Roku posters & splash (store-standard 290x218 HD + 540x405 FHD)
    roku_hd_290 = os.path.join(STORE_KIT, "roku-poster-hd-290x218.png")
    roku_fhd_540 = os.path.join(STORE_KIT, "roku-poster-hd-540x405.png")
    roku_fhd_1080 = os.path.join(STORE_KIT, "roku-poster-fhd-1080x720.png")
    roku_splash = os.path.join(STORE_KIT, "roku-splash-fhd-1920x1080.png")
    make_banner(290, 218, roku_hd_290, show_subtitle=False)
    make_banner(540, 405, roku_fhd_540, show_subtitle=True)
    make_banner(1080, 720, roku_fhd_1080, show_subtitle=True)
    make_roku_splash(roku_splash)

    roku_images = os.path.join(ROOT, "platforms", "roku", "images")
    copy_asset(roku_hd_290, os.path.join(roku_images, "roku-poster-hd-290x218.png"))
    copy_asset(roku_fhd_540, os.path.join(roku_images, "roku-poster-fhd-540x405.png"))
    copy_asset(roku_fhd_540, os.path.join(roku_images, "roku-poster-hd-540x405.png"))
    copy_asset(roku_fhd_1080, os.path.join(roku_images, "roku-poster-fhd-1080x720.png"))
    copy_asset(roku_splash, os.path.join(roku_images, "roku-splash-fhd-1920x1080.png"))

    # 4 crisp 1920x1080 store screenshots
    make_screenshot_backdrop(os.path.join(STORE_KIT, "screenshot-1-backdrop.png"))
    make_screenshot_sweep(os.path.join(STORE_KIT, "screenshot-2-light-sweep.png"))
    make_screenshot_gobos(os.path.join(STORE_KIT, "screenshot-3-gobos-pro.png"))
    make_screenshot_vfx(os.path.join(STORE_KIT, "screenshot-4-vfx-key.png"))

    print("DONE: All store assets generated.")


if __name__ == "__main__":
    main()
