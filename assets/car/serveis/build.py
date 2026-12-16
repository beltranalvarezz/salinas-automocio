"""Monta el recorregut de serveis de la v2.

Uneix c1.mp4 ... c9.mp4 (clips Seedance entre fotos clau) en un sol vídeo sense àudio:
1. normalitza cada clip a 1280x720 i 24 fps;
2. arregla les unions on el clip no acaba on comença el següent
   (retalla el clip si més endavant ja passa pel pla bo; si no, hi afegeix un apropament amb fosa);
3. dobla els fotogrames (48 fps) amb interpolació de moviment;
4. codifica amb un fotograma clau cada 3 perquè el navegador salti ràpid amb el scroll.
Escriu els vídeos a v2/assets/video/ i imprimeix els data-times per posar al <video>.

Ús: python build.py
"""
import json, pathlib, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from numpy.lib.stride_tricks import sliding_window_view

AQUI = pathlib.Path(__file__).parent
WEB = AQUI.parents[2] / 'v2' / 'assets' / 'video'
TMP = AQUI / 'tmp_build'
CLIPS = [AQUI / f'c{i}.mp4' for i in range(1, 10)]
W, H, FPS, FPS_OUT = 1280, 720, 24, 48


def ff(*args, **kw):
    subprocess.run(['ffmpeg', '-y', '-v', 'error', *map(str, args)], check=True, **kw)


def durada(p):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'json', str(p)],
                         capture_output=True, text=True, check=True).stdout
    return float(json.loads(out)['format']['duration'])


def fotogrames(p, w=W, h=H, gris=False, n=None):
    fmt, ch = ('gray', 1) if gris else ('rgb24', 3)
    lim = ['-frames:v', str(n)] if n else []
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-vf', f'scale={w}:{h}', *lim, '-f', 'rawvideo',
                          '-pix_fmt', fmt, '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.uint8)
    return a.reshape(-1, h, w) if gris else a.reshape(-1, h, w, ch)


def desa(frames, p):
    """Escriu una llista de fotogrames RGB com a clip sense pèrdua visible."""
    proc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                             '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow',
                             '-pix_fmt', 'yuv420p', str(p)], stdin=subprocess.PIPE)
    for f in frames:
        proc.stdin.write(np.ascontiguousarray(f, np.uint8).tobytes())
    proc.stdin.close()
    if proc.wait():
        raise SystemExit('ffmpeg ha fallat escrivint ' + p.name)


def dif(a, b):
    return float(np.abs(a.astype(np.float32) - b.astype(np.float32)).mean())


def troba_zoom(gran, detall):
    """On és el pla de detall dins del pla general: (x, y, w, h) en píxels del pla general."""
    g = np.asarray(Image.fromarray(gran).convert('L').resize((320, 180)), np.float32)
    millor = None
    for s in np.arange(1.2, 4.01, 0.05):
        w, h = int(round(320 / s)), int(round(180 / s))
        t = np.asarray(Image.fromarray(detall).convert('L').resize((w, h)), np.float32)
        d = np.abs(sliding_window_view(g, (h, w))[::2, ::2] - t).mean(axis=(2, 3))
        iy, ix = np.unravel_index(np.argmin(d), d.shape)
        if millor is None or d[iy, ix] < millor[0]:
            millor = (d[iy, ix], ix * 2, iy * 2, w, h)
    _, x, y, w, h = millor
    k = W / 320
    return x * k, y * k, w * k, h * k


def apropament(a, b, n=22):
    """Fotogrames que van del pla general `a` al detall `b`: zoom cap al detall i fosa."""
    tx, ty, tw, th = troba_zoom(a, b)
    S = W / tw                                  # zoom final
    fx, fy = tx / (1 - 1 / S), ty / (1 - 1 / S)  # punt fix del zoom
    A, B = Image.fromarray(a), Image.fromarray(b)
    yy, xx = np.mgrid[0:H, 0:W]
    out = []
    for i in range(1, n):
        p = i / n
        e = p * p * (3 - 2 * p)
        z = S ** e
        x, y = fx * (1 - 1 / z), fy * (1 - 1 / z)
        va = np.asarray(A.resize((W, H), Image.LANCZOS, box=(x, y, x + W / z, y + H / z)), np.float32)
        # el detall, col·locat on toca a la pantalla
        X, Y, BW, BH = (tx - x) * z, (ty - y) * z, tw * z, th * z
        u, v = (xx - X) / BW, (yy - Y) / BH
        feather = 0.08
        m = np.clip(np.minimum.reduce([u, 1 - u, v, 1 - v]) / feather, 0, 1)
        m = m + (1 - m) * np.clip((e - 0.75) / 0.25, 0, 1)
        alpha = np.clip((e - 0.3) / 0.6, 0, 1)
        alpha = alpha * alpha * (3 - 2 * alpha)
        bx = np.clip(u * W, 0, W - 1).astype(int)
        by = np.clip(v * H, 0, H - 1).astype(int)
        vb = np.asarray(B, np.float32)[by, bx]
        k = (m * alpha)[..., None]
        out.append(va * (1 - k) + vb * k)
    return out


def main():
    falten = [c.name for c in CLIPS if not c.exists()]
    if falten:
        raise SystemExit('Falten clips: ' + ', '.join(falten))
    TMP.mkdir(exist_ok=True)
    # 1) normalitza
    norm = [TMP / f'n{i}.mp4' for i in range(1, 10)]
    with ThreadPoolExecutor(3) as ex:
        list(ex.map(lambda cn: ff('-i', cn[0], '-an', '-vf',
                                  f'scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS}',
                                  '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p', cn[1]),
                    zip(CLIPS, norm)))
    # 2) unions
    for i in range(len(norm) - 1):
        cur, seg = fotogrames(norm[i]), fotogrames(norm[i + 1], n=1)[0]
        salt = dif(cur[-1], seg)
        if salt < 12:
            continue
        petits = fotogrames(norm[i], 160, 90, True)
        seg_p = np.asarray(Image.fromarray(seg).convert('L').resize((160, 90)))
        d = [dif(f, seg_p) for f in petits]
        j = int(np.argmin(d[len(d) // 3:])) + len(d) // 3
        if d[j] < 8:
            print(f'unió c{i + 1}->c{i + 2}: salt {salt:.0f}, retallo c{i + 1} al fotograma {j}')
            frames = list(cur[:j])
        else:
            print(f'unió c{i + 1}->c{i + 2}: salt {salt:.0f}, hi afegeixo un apropament')
            frames = list(cur) + apropament(cur[-1], seg)
        fix = TMP / f'n{i + 1}_fix.mp4'
        desa(frames, fix)
        norm[i] = fix
    # 3) 48 fps amb interpolació de moviment
    interp = [TMP / f'i{i}.mp4' for i in range(1, 10)]
    with ThreadPoolExecutor(3) as ex:
        list(ex.map(lambda ni: ff('-i', ni[0], '-vf',
                                  f'minterpolate=fps={FPS_OUT}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1',
                                  '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', ni[1]),
                    zip(norm, interp)))
    # 4) temps de cada parada (portada, 8 serveis, final)
    temps, t = [0.0], 0.0
    for n in interp:
        t += durada(n)
        temps.append(round(t, 3))
    temps[-1] = round(temps[-1] - 1.5 / FPS_OUT, 3)   # la parada final ha de ser un fotograma que existeixi
    llista = TMP / 'llista.txt'
    llista.write_text(''.join(f"file '{n.name}'\n" for n in interp), encoding='utf-8')
    WEB.mkdir(parents=True, exist_ok=True)
    comuns = ['-an', '-c:v', 'libx264', '-preset', 'slow', '-tune', 'film', '-pix_fmt', 'yuv420p',
              '-g', '3', '-keyint_min', '3', '-bf', '0', '-sc_threshold', '0', '-movflags', '+faststart']
    ff('-f', 'concat', '-safe', '0', '-i', llista, '-crf', '31', *comuns, WEB / 'recorregut.mp4', cwd=TMP)
    ff('-i', WEB / 'recorregut.mp4', '-vf', 'scale=854:480:flags=lanczos', '-crf', '31', *comuns,
       WEB / 'recorregut-mobil.mp4')
    ff('-i', WEB / 'recorregut.mp4', '-frames:v', '1', '-q:v', '80', WEB / 'recorregut-poster.webp')
    for f in ['recorregut.mp4', 'recorregut-mobil.mp4']:
        print(f, round((WEB / f).stat().st_size / 1e6, 2), 'MB')
    print('data-times="' + ','.join(f'{x:g}' for x in temps) + '"')


if __name__ == '__main__':
    main()
