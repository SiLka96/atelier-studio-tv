#!/usr/bin/env python3
"""
Pure-Python Multi-Platform Release Packager for Atelier Studio Pro v2.1.0.
Uses ONLY Python standard library (zipfile, tarfile, io, hashlib, os, time).
Builds release archives into c:\\Project\\wallpaper\\releases\\.
"""

import hashlib
import io
import os
import tarfile
import time
import zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
RELEASES = os.path.join(ROOT, "releases")
VERSION = "2.1.0"
APP_ID = "com.atelier.studio"


def make_ar_member(name, data, mtime=None):
    if mtime is None:
        mtime = int(time.time())
    header = f"{name:<16}{mtime:<12}{'0':<6}{'0':<6}{'100644':<8}{len(data):<10}`\n".encode("ascii")
    assert len(header) == 60
    pad = b"\n" if (len(data) % 2 == 1) else b""
    return header + data + pad


def make_tar_gz(entries):
    """entries: list of (arcname, bytes_data, mode)."""
    buf = io.BytesIO()
    now = int(time.time())
    with tarfile.open(fileobj=buf, mode="w:gz", format=tarfile.GNU_FORMAT) as tf:
        for arcname, data, mode in entries:
            ti = tarfile.TarInfo(name=arcname)
            ti.size = len(data)
            ti.mtime = now
            ti.mode = mode
            ti.uid = 0
            ti.gid = 0
            ti.uname = "root"
            ti.gname = "root"
            tf.addfile(ti, io.BytesIO(data))
    return buf.getvalue()


def collect_dir_files(base_dir):
    """Return list of (rel_posix_path, abs_path) sorted."""
    result = []
    if not os.path.isdir(base_dir):
        return result
    for dirpath, _, filenames in os.walk(base_dir):
        for fn in filenames:
            abs_p = os.path.join(dirpath, fn)
            rel_p = os.path.relpath(abs_p, base_dir).replace("\\", "/")
            result.append((rel_p, abs_p))
    result.sort(key=lambda x: x[0])
    return result


def build_webos_ipk():
    out_path = os.path.join(RELEASES, f"{APP_ID}_{VERSION}_all.ipk")
    source_dir = os.path.join(ROOT, "dist", "webos")
    if not os.path.isdir(source_dir) or not os.listdir(source_dir):
        source_dir = os.path.join(ROOT, "public")

    app_files = {}
    for rel_p, abs_p in collect_dir_files(source_dir):
        with open(abs_p, "rb") as f:
            app_files[rel_p] = f.read()

    # Overlay authoritative webOS metadata & icons from platforms/webos/
    webos_meta = os.path.join(ROOT, "platforms", "webos")
    for rel_p, abs_p in collect_dir_files(webos_meta):
        with open(abs_p, "rb") as f:
            app_files[rel_p] = f.read()

    control_txt = (
        f"Package: {APP_ID}\n"
        f"Version: {VERSION}\n"
        f"Section: misc\n"
        f"Priority: optional\n"
        f"Architecture: all\n"
        f"Installed-Size: {sum(len(v) for v in app_files.values()) // 1024 + 1}\n"
        f"Maintainer: Atelier Studio <rudenko.slk@gmail.com>\n"
        f"Description: Calm matte ambient wallpaper, studio fill light, gobos and VFX calibration display for LG webOS Smart TV.\n"
    ).encode("utf-8")

    control_tgz = make_tar_gz([("./control", control_txt, 0o644)])

    data_entries = []
    for rel_p in sorted(app_files.keys()):
        data_entries.append((f"./usr/palm/applications/{APP_ID}/{rel_p}", app_files[rel_p], 0o644))
    data_tgz = make_tar_gz(data_entries)

    debian_binary = b"2.0\n"
    ar_bytes = (
        b"!<arch>\n"
        + make_ar_member("debian-binary", debian_binary)
        + make_ar_member("control.tar.gz", control_tgz)
        + make_ar_member("data.tar.gz", data_tgz)
    )
    with open(out_path, "wb") as f:
        f.write(ar_bytes)
    print(f"  Built {os.path.basename(out_path)} ({len(ar_bytes):,} bytes, {len(app_files)} files)")
    return out_path


def build_tizen_wgt():
    out_path = os.path.join(RELEASES, f"AtelierStudio-{VERSION}.wgt")
    source_dir = os.path.join(ROOT, "dist", "tizen")
    if not os.path.isdir(source_dir) or not os.listdir(source_dir):
        source_dir = os.path.join(ROOT, "public")

    files = {}
    for rel_p, abs_p in collect_dir_files(source_dir):
        with open(abs_p, "rb") as f:
            files[rel_p] = f.read()

    # Overlay config.xml and icon.png from platforms/tizen/
    tizen_dir = os.path.join(ROOT, "platforms", "tizen")
    for fname in ("config.xml", "icon.png"):
        fpath = os.path.join(tizen_dir, fname)
        if os.path.isfile(fpath):
            with open(fpath, "rb") as f:
                files[fname] = f.read()

    with zipfile.ZipFile(out_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for rel_p in sorted(files.keys()):
            zf.writestr(rel_p, files[rel_p])

    print(f"  Built {os.path.basename(out_path)} ({os.path.getsize(out_path):,} bytes, {len(files)} files)")
    return out_path


def build_zip_from_dir(out_name, src_dir, required_root_file=None, fallback_dir=None):
    out_path = os.path.join(RELEASES, out_name)
    chosen = src_dir
    if (not os.path.isdir(chosen) or not os.listdir(chosen)) and fallback_dir:
        chosen = fallback_dir
    items = collect_dir_files(chosen)
    if not items:
        print(f"  SKIP  {out_name} (source dir empty or missing: {os.path.relpath(src_dir, ROOT)})")
        return None
    if required_root_file:
        names = {rel_p for rel_p, _ in items}
        if required_root_file not in names:
            raise RuntimeError(f"Required archive root file '{required_root_file}' missing in {chosen}")
    with zipfile.ZipFile(out_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for rel_p, abs_p in items:
            zf.write(abs_p, arcname=rel_p)
    print(f"  Built {out_name} ({os.path.getsize(out_path):,} bytes, {len(items)} files)")
    return out_path


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def main():
    os.makedirs(RELEASES, exist_ok=True)
    print(f"=== Building Atelier Studio Pro v{VERSION} Releases ===")

    artifacts = []
    artifacts.append(build_webos_ipk())
    artifacts.append(build_tizen_wgt())
    artifacts.append(
        build_zip_from_dir(
            f"atelier-roku-channel-v{VERSION}.zip",
            os.path.join(ROOT, "platforms", "roku"),
            required_root_file="manifest",
        )
    )
    artifacts.append(
        build_zip_from_dir(
            f"atelier-tvos-project-v{VERSION}.zip",
            os.path.join(ROOT, "platforms", "tvos"),
        )
    )
    artifacts.append(
        build_zip_from_dir(
            f"atelier-web-pwa-v{VERSION}.zip",
            os.path.join(ROOT, "dist", "web-pwa"),
            fallback_dir=os.path.join(ROOT, "public"),
        )
    )
    artifacts.append(
        build_zip_from_dir(
            f"atelier-store-kit-v{VERSION}.zip",
            os.path.join(ROOT, "releases", "store-kit"),
        )
    )

    sums_path = os.path.join(RELEASES, "SHA256SUMS.txt")
    lines = []
    for p in artifacts:
        if p and os.path.isfile(p):
            lines.append(f"{sha256_file(p)}  {os.path.basename(p)}")
    with open(sums_path, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines) + "\n")
    print(f"  Wrote SHA256SUMS.txt ({len(lines)} entries)")
    print("DONE: Release build complete.")


if __name__ == "__main__":
    main()
