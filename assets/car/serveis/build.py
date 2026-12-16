"""Monta el recorregut de serveis de la v2.

Uneix c1.mp4 ... c9.mp4 (clips Seedance entre fotos clau) en un sol vídeo sense àudio,
amb fotogrames clau freqüents perquè el navegador pugui saltar ràpid amb el scroll.
Escriu els vídeos a v2/assets/video/ i imprimeix els data-times per posar al <video>.

Ús: python build.py
"""
import json, pathlib, subprocess

AQUI = pathlib.Path(__file__).parent
WEB = AQUI.parents[2] / 'v2' / 'assets' / 'video'
CLIPS = [AQUI / f'c{i}.mp4' for i in range(1, 10)]
FPS = 24


def durada(p):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'json', str(p)],
                         capture_output=True, text=True, check=True).stdout
    return float(json.loads(out)['format']['duration'])


def main():
    falten = [c.name for c in CLIPS if not c.exists()]
    if falten:
        raise SystemExit('Falten clips: ' + ', '.join(falten))
    # 1) normalitza cada clip a 1280x720, 24 fps, sense àudio
    norm = []
    for c in CLIPS:
        n = AQUI / ('n_' + c.name)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(c), '-an', '-vf',
                        f'scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps={FPS}',
                        '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', str(n)], check=True)
        norm.append(n)
    # 2) temps de cada parada (portada, 8 serveis, final)
    temps, t = [0.0], 0.0
    for n in norm:
        t += durada(n)
        temps.append(round(t, 3))
    # la parada final ha de ser un fotograma que existeixi: una mica abans del final
    temps[-1] = round(temps[-1] - 1.5 / FPS, 3)
    # 3) concatena
    llista = AQUI / 'llista.txt'
    llista.write_text(''.join(f"file '{n.name}'\n" for n in norm), encoding='utf-8')
    WEB.mkdir(parents=True, exist_ok=True)
    comuns = ['-an', '-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-g', '8', '-keyint_min', '8',
              '-sc_threshold', '0', '-movflags', '+faststart', '-tune', 'film']
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', str(llista),
                    '-crf', '28', *comuns, str(WEB / 'recorregut.mp4')], check=True, cwd=AQUI)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(WEB / 'recorregut.mp4'), '-vf', 'scale=854:480',
                    '-crf', '29', *comuns, str(WEB / 'recorregut-mobil.mp4')], check=True)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(WEB / 'recorregut.mp4'), '-frames:v', '1',
                    '-q:v', '80', str(WEB / 'recorregut-poster.webp')], check=True)
    for f in ['recorregut.mp4', 'recorregut-mobil.mp4']:
        print(f, round((WEB / f).stat().st_size / 1e6, 2), 'MB')
    print('data-times="' + ','.join(f'{x:g}' for x in temps) + '"')


if __name__ == '__main__':
    main()
