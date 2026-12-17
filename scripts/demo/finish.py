#!/usr/bin/env python3
"""EagleForge reel finisher — voice, captions, cards, concat, SRT, hero loop.
Reads reel/timeline.json + reel/scenes/*.webm (from capture.mjs), emits:
  reel/reel.mp4  (narrated, captioned film)
  reel/tour.srt  (subtitles)
  apps/web/public/shots/hero.gif + hero.mp4 (site montage loop)
Per-scene captioned parts stay in reel/work/ for re-edits.
"""
import json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REEL = ROOT / 'reel'
SCENES = REEL / 'scenes'
WORK = REEL / 'work'
SHOTS = ROOT / 'apps' / 'web' / 'public' / 'shots'
FONT = '/System/Library/Fonts/Helvetica.ttc'
FPS = 30
TAIL = 0.9
LEAD = 0.6

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print('CMD FAILED:', ' '.join(str(c) for c in cmd[:6]), '…')
        print((r.stderr or '')[-600:])
        sys.exit(1)

def dur(f):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                        '-of', 'csv=p=0', str(f)], capture_output=True, text=True)
    return float(r.stdout.strip())

def voice_for(text, wav):
    aiff = wav.with_suffix('.aiff')
    run(['say', '-v', 'Samantha', '-o', str(aiff), text])
    run(['ffmpeg', '-y', '-i', str(aiff), '-ar', '48000', '-ac', '2', str(wav)])
    aiff.unlink()
    return dur(wav)

def ts(sec):
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f'{h:02d}:{m:02d}:{s:02d},{ms:03d}'

def card(text_lines, secs, name):
    vf = []
    for i, (t, size, color, dy) in enumerate(text_lines):
        esc = t.replace(':', '\\:').replace("'", "\\'")
        vf.append(f"drawtext=fontfile={FONT}:text='{esc}':fontcolor={color}:fontsize={size}:x=(w-text_w)/2:y=(h-text_h)/2+{dy}")
    run(['ffmpeg', '-y', '-f', 'lavfi', '-i', f'color=c=0x0b1220:s=1440x900:d={secs}:r={FPS}',
         '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo',
         '-vf', ','.join(vf), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', str(WORK / name)])
    return WORK / name

def caption_filter(text):
    esc = text.replace(':', '\\:').replace("'", "\\'")
    return (f"drawtext=fontfile={FONT}:text='{esc}':fontcolor=white@0.95:fontsize=25:"
            f'box=1:boxcolor=black@0.55:boxborderw=14:x=64:y=h-text_h-52')

def main():
    WORK.mkdir(parents=True, exist_ok=True)
    SHOTS.mkdir(parents=True, exist_ok=True)
    timeline = json.load(open(REEL / 'timeline.json'))
    parts, lens, srt = [], [], []
    cursor = 0.0

    parts.append(card([('EagleForge', 72, '0x3b82f6', -40),
                       ('Describe it. Drop your data. Get a working app.', 34, 'white@0.92', 60)], 3.2, 'part00-title.mp4'))
    lens.append(dur(parts[-1]))

    for item in timeline:
        n = item['n']
        if not item.get('file'):
            print(f'scene {n}: missing — skipped')
            continue
        webm = SCENES / item['file']
        if not webm.exists():
            print(f'scene {n}: missing — skipped')
            continue
        cap_dur = dur(webm)
        voice = WORK / f'voice{n:02d}.wav'
        v_dur = voice_for(item['voice'], voice)
        target = max(cap_dur, v_dur + LEAD + TAIL)
        pad_stop = max(0.0, target - cap_dur + 0.2)
        vf = f'tpad=stop_mode=clone:stop_duration={pad_stop:.2f},scale=1440:900,fps={FPS}'
        vf += ',' + caption_filter(item['caption'])
        out = WORK / f'part{n:02d}.mp4'
        delay = int(LEAD * 1000)
        fades = f'fade=t=in:st=0:d=0.28,fade=t=out:st={max(0.0, target - 0.3):.2f}:d=0.3,'
        afades = f'afade=t=in:st=0:d=0.25,afade=t=out:st={max(0.0, target - 0.35):.2f}:d=0.35,'
        fc = (f'[0:v]{vf},{fades.rstrip(',')}[v];'
              f'[1:a]adelay={delay}|{delay},apad,{afades.rstrip(',')}[a]')
        run(['ffmpeg', '-y', '-i', str(webm), '-i', str(voice),
             '-filter_complex', fc,
             '-map', '[v]', '-map', '[a]', '-t', f'{target:.3f}',
             '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
             '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2', str(out)])
        parts.append(out)
        lens.append(target)
        srt.append((cursor + LEAD, cursor + target - 0.3, item['caption']))
        cursor += target

    end = card([('Measured, never claimed.', 44, 'white@0.95', -30),
                ('Quality Ledger · tested commit = deployed commit', 24, '0x94a3b8', 46)], 3.4, 'part99-end.mp4')
    parts.append(end)
    lens.append(dur(end))

    lst = WORK / 'list.txt'
    lines = []
    for p in parts:
        lines.append("file '" + str(p) + "'")
    lst.write_text('\n'.join(lines) + '\n')
    run(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', str(REEL / 'reel-voiceonly.mp4')])
    total = sum(lens)
    score = WORK / 'score.wav'
    run(['ffmpeg', '-y', '-f', 'lavfi', '-i', f'sine=frequency=110:duration={total + 1:.2f}',
         '-f', 'lavfi', '-i', f'sine=frequency=164.81:duration={total + 1:.2f}',
         '-f', 'lavfi', '-i', f'sine=frequency=220:duration={total + 1:.2f}',
         '-filter_complex', '[0:a][1:a][2:a]amix=inputs=3,lowpass=f=420,tremolo=f=0.3:d=0.25,volume=0.05,aformat=sample_rates=48000:channel_layouts=stereo[s]',
         '-map', '[s]', str(score)])
    run(['ffmpeg', '-y', '-i', str(REEL / 'reel-voiceonly.mp4'), '-i', str(score),
         '-filter_complex', '[1:a]volume=0.5[bed];[0:a][bed]amix=inputs=2:duration=first',
         '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', str(REEL / 'reel.mp4')])

    srt_out = []
    for i, (a, b, text) in enumerate(srt, 1):
        srt_out += [str(i), f'{ts(a)} --> {ts(b)}', text, '']
    (REEL / 'tour.srt').write_text('\n'.join(srt_out))
    total = sum(lens)
    print(f'reel.mp4: {len(parts)} parts · {total:.1f}s')

    # hero loop for the site montage — 2s cuts from scenes 2, 3, 6
    cuts = []
    for i, (n, off) in enumerate([(2, 2.5), (3, 4.0), (6, 5.0)]):
        webm = SCENES / f'scene{n:02d}.webm'
        if not webm.exists():
            continue
        cut = WORK / f'hero{i}.mp4'
        run(['ffmpeg', '-y', '-ss', f'{off:.2f}', '-t', '2.2', '-i', str(webm),
             '-vf', 'scale=960:-2,fps=30', '-an', '-c:v', 'libx264', '-crf', '21',
             '-pix_fmt', 'yuv420p', str(cut)])
        cuts.append(cut)
    hl = WORK / 'herolist.txt'
    hlines = []
    for p in cuts:
        hlines.append("file '" + str(p) + "'")
    hl.write_text('\n'.join(hlines) + '\n')
    run(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', str(hl), '-c', 'copy', str(WORK / 'hero-cat.mp4')])
    run(['ffmpeg', '-y', '-i', str(WORK / 'hero-cat.mp4'),
         '-vf', 'fps=14,scale=840:-2:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=160[p];[s1][p]paletteuse=dither=bayer',
         str(SHOTS / 'hero.gif')])
    run(['ffmpeg', '-y', '-i', str(WORK / 'hero-cat.mp4'), '-an', '-c:v', 'libx264',
         '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(SHOTS / 'hero.mp4')])
    print('hero loop: apps/web/public/shots/hero.gif + hero.mp4')

if __name__ == '__main__':
    main()

def dur(f):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(f)], capture_output=True, text=True)
    return float(r.stdout.strip())

def voice_for(text, wav):
    aiff = wav.with_suffix('.aiff')
    run(['say', '-v', 'Samantha', '-o', str(aiff), text])
    run(['ffmpeg', '-y', '-i', str(aiff), '-ar', '48000', '-ac', '2', str(wav)])
    aiff.unlink()
    return dur(wav)

def ts(sec):
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f'{h:02d}:{m:02d}:{s:02d},{ms:03d}'

