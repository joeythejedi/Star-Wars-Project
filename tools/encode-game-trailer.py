"""Encode the captured game shots into a portable H.264/AAC trailer.

Run from the repository root after tools/capture-game-trailer.mjs.
Requires FFmpeg with libx264 and the DejaVu Sans fonts.
"""
import argparse
import json
import pathlib
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('--frames', type=pathlib.Path, default=pathlib.Path('browser-review/trailer-release'))
parser.add_argument('--output', type=pathlib.Path, required=True)
args = parser.parse_args()
manifest = json.loads((args.frames / 'capture.json').read_text())
if manifest['draft']:
    raise SystemExit('Capture the full shots before encoding; the draft only has one frame per shot.')
fps = manifest['fps']
work = args.frames / 'encoded'
work.mkdir(exist_ok=True)
args.output.parent.mkdir(parents=True, exist_ok=True)
font = pathlib.Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
if not font.exists():
    raise SystemExit('Install DejaVu Sans fonts or update the font path in this script.')

def run(arguments):
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'warning', '-y', *arguments], check=True)

def caption(text):
    return (f"drawbox=x=0:y=ih-92:w=iw:h=92:color=0x07101b@0.82:t=fill,"
            f"drawtext=fontfile={font}:text='{text}':x=48:y=h-61:fontsize=29:fontcolor=0xffdf9d")

shots = [
    ('opening', 3.0, None),
    ('ship', manifest['shots']['ship'] / fps, 'YOUR NEXT ADVENTURE STARTS ABOARD'),
    ('arena', manifest['shots']['arena'] / fps, 'SURVIVE THE ARENA'),
    ('kaiju', manifest['shots']['kaiju'] / fps, 'FACE THE KAIJU'),
    ('flight', manifest['shots']['flight'] / fps, 'TAKE THE FIGHT TO THE STARS'),
    ('ending', 5.0, 'PLAY FREE IN YOUR DESKTOP BROWSER'),
]
for name, duration, text in shots:
    destination = work / f'{name}.mp4'
    if name in ('opening', 'ending'):
        source = ['-loop', '1', '-framerate', str(fps), '-i', str(args.frames / 'title.jpg')]
    else:
        source = ['-framerate', str(fps), '-i', str(args.frames / name / '%04d.jpg')]
    filters = 'scale=1280:720,setsar=1,format=yuv420p'
    if text:
        filters += ',' + caption(text)
    run([*source, '-t', str(duration), '-vf', filters, '-an', '-c:v', 'libx264', '-preset', 'fast',
         '-crf', '21', '-threads', '2', '-r', str(fps), str(destination)])

# Fade between actual rendered scenes. Each frame advances the simulation by 40 ms.
inputs = []
filters = []
for index, (name, _, _) in enumerate(shots):
    inputs += ['-i', str(work / f'{name}.mp4')]
    filters.append(f'[{index}:v]setpts=PTS-STARTPTS,fps={fps},format=yuv420p[v{index}]')
fade = .36
length = shots[0][1]
previous = 'v0'
for index, (_, duration, _) in enumerate(shots[1:], 1):
    label = f'cut{index}'
    filters.append(f'[{previous}][v{index}]xfade=transition=fade:duration={fade}:offset={length-fade},fps={fps}[{label}]')
    previous = label
    length += duration - fade
filters.append(f'[6:a]atrim=0:{length},asetpts=PTS-STARTPTS,loudnorm=I=-16:TP=-1.5:LRA=9,afade=t=in:d=1,afade=t=out:st={length-2.2}:d=2.2[music]')
run([*inputs, '-ss', '12', '-i', 'assets/audio/battle-frontline.mp3', '-filter_complex_threads', '1',
     '-filter_complex', ';'.join(filters), '-map', f'[{previous}]', '-map', '[music]',
     '-t', str(length), '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-threads', '2',
     '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000',
     '-movflags', '+faststart', '-metadata', 'title=Whilst you wait for - Star Wars Battlefront 3 fan game',
     '-metadata', 'comment=Unofficial fan project. Staged in-game captures. Original project score; FluidR3 GM instruments under MIT licence.',
     str(args.output)])
print(json.dumps({'output': str(args.output), 'seconds': length, 'dimensions': [1280, 720], 'fps': fps}))
