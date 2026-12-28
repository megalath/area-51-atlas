"""Rebuild the static credits and software notices after npm ci."""
from html import escape
from pathlib import Path
import json

from studio.supplies import HOME, MODELS, TEXTURES, SKIES

PUBLIC = HOME / 'public'
SOURCE = '\n'.join(path.read_text() for path in sorted((HOME / 'tools').glob('*/*.py'))
                   if path.name != 'supplies.py')


def assets(title, names):
    links = []
    for key in sorted(names):
        if key not in SOURCE:
            continue
        name = key.replace('puresky', 'pure sky').replace('_', ' ').capitalize()
        links.append(f'<li><a href="https://polyhaven.com/a/{key}">{escape(name)}</a></li>')
    return f'<details><summary>{title} <small>{len(links)}</small></summary><ul>{"".join(links)}</ul></details>'


def notice(label, text):
    text = '\n'.join(line.rstrip() for line in text.splitlines())
    return f'<details><summary>{escape(label)}</summary><pre>{escape(text.strip())}</pre></details>'


def license_for(label, package, filename='LICENSE'):
    path = HOME / 'node_modules' / package
    version = json.loads((path / 'package.json').read_text())['version']
    text = (path / filename).read_text()
    if package == 'vite':
        text = text.split('# Licenses of bundled dependencies')[0]
    return notice(f'{label} · {version}', text)


def credits():
    mark = (PUBLIC / 'mark.svg').read_text()
    return f"""<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="no-referrer">
<meta name="color-scheme" content="dark">
<title>Credits &amp; licenses · Area 51 Atlas</title>
<style>
*{{box-sizing:border-box}}
body{{margin:0;background:#0c1115;color:#e9eff0;font:16px/1.62 system-ui,sans-serif}}
main{{max-width:816px;margin:auto;padding:clamp(25px,6vw,76px) 6% 100px}}
header{{display:flex;align-items:center;gap:12px;font-weight:680;font-size:14px;letter-spacing:.07em}}
svg{{width:42px;height:42px}}
h1,h2{{line-height:1.08;letter-spacing:-.044em;font-weight:575}}
h1{{font-size:clamp(37px,6vw,62px);margin:48px 0 19px}}
h2{{font-size:28px;margin:48px 0 13px}}
p{{color:#bcc9d0;margin:1em 0}}
a{{color:#fba077;text-underline-offset:4px}}
summary{{cursor:pointer;padding:15px 0;letter-spacing:-.02em;font-weight:535}}
summary:hover,a:hover{{color:#ffab87}}
details{{border-bottom:1px solid #ffffff21}}
summary::marker{{color:#ff8654}}
ul{{padding-left:23px;columns:2 200px;list-style:none}}
li{{margin:0 0 10px;font-size:14px;break-inside:avoid}}
small{{color:#96a8b0;padding-left:.5em}}
pre{{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.6 ui-monospace,monospace;color:#c3cfd4;background:#131b20;padding:20px;border-radius:12px}}
@media print{{body{{background:white;color:black}}p,pre,a{{color:inherit}}}}
</style>
<main>
<header>{mark} AREA 51 ATLAS</header>
<h1>Credits &amp; licenses</h1>
<p>The atlas combines a documented flight test history at Groom Lake with a speculative reconstruction of Bob Lazar’s account near Papoose Lake. Open Research in the tour for the two illustrated specifications and the evidence behind each choice.</p>
<h2>Scenes and sound</h2>
<p>We built the aircraft, Sport Model and sets for this project. Blender Cycles produced the panoramic views. Walk uses the same sets with simplified geometry, precomputed lighting and live reflections. The room layouts, equipment placement and test flight choreography are artistic interpretations.</p>
<p>OpenAI Sound generated original ambient effects and the narrated voice for the atlas. The narration is an interpretation of published accounts. The movies’ images, voices, soundtracks and production files are absent from this edition.</p>
<h2>Landscape and materials</h2>
<p>U.S. Geological Survey <a href="https://www.usgs.gov/3d-elevation-program">3D Elevation Program</a> data supplied the distant ridges. The foreground is a fictional set. The render studio also draws on <a href="https://polyhaven.com/license">Poly Haven’s CC0 library</a>. Each asset page credits its creator.</p>
{assets('Equipment and scenery', MODELS)}
{assets('Surface textures', TEXTURES)}
{assets('Sky and lighting', SKIES)}
<h2>Software and type</h2>
<p>Three.js renders the live scenes. Meshoptimizer compresses geometry for delivery. Lucide supplies interface icons. The interface uses Inter, Space Grotesk and IBM Plex Mono through Fontsource. Some lettering in the sets uses the <a href="https://github.com/liberation-fonts/liberation-fonts">Liberation</a> family.</p>
{notice('Area 51 Atlas', (HOME / 'LICENSE').read_text())}
{license_for('Three.js', 'three')}
{license_for('Meshoptimizer', 'meshoptimizer', 'LICENSE.md')}
{license_for('Lucide and Feather', 'lucide')}
{license_for('Fontsource · Inter', '@fontsource-variable/inter')}
{license_for('Fontsource · Space Grotesk', '@fontsource-variable/space-grotesk')}
{license_for('Fontsource · IBM Plex Mono', '@fontsource/ibm-plex-mono')}
{license_for('Vite runtime', 'vite', 'LICENSE.md')}
</main>
</html>
"""


if __name__ == '__main__':
    (PUBLIC / 'credits.html').write_text(credits())
