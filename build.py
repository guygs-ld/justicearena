"""Assemble les sources en une seule page index.html, minifiée.
Usage : python3 build.py            (page minifiée)
        python3 build.py --debug    (page lisible, sans minification)"""
import os, re, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = HERE if os.path.exists(os.path.join(HERE, 'data.js')) else os.path.join(HERE, 'src')
sys.path.insert(0, HERE); sys.path.insert(0, SRC)
import cssparse
DEBUG = '--debug' in sys.argv
rd = lambda f: open(os.path.join(SRC, f), encoding='utf-8').read()
FILES = ['data.js','art.js','engine.js','app1.js','app2.js','app3.js','app4.js','app5.js','app6.js']
js = '\n'.join(rd(f) for f in FILES).replace("if(typeof module!=='undefined') module.exports = SNAP;", "")
css = rd('style.css'); body = rd('body.html')
if not DEBUG:
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as t: t.write(js); tmp = t.name
    js = subprocess.run(['node', os.path.join(HERE, 'minjs.js'), tmp], capture_output=True, text=True, check=True).stdout
    os.unlink(tmp)
    css = cssparse.emit(cssparse.parse(css), True)
    body = re.sub(r'>\s+<', '><', re.sub(r'\n\s*', '\n', body)).strip()
meta = '<meta name="claude:search" content="Justice Arena is a superhero card collecting and duel game: open booster packs of 60 comic-style cards, pick one of four heroes with a unique hero power and exclusive card, build 12-card decks and play three-location duels against an AI by dragging cards, mixing Marvel Snap and Hearthstone. Navy and gold comic look, playable on phones. Players can edit cards in a workshop and trade collections.">'
html = f'''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#080f22">
<title>Justice Arena</title>
{meta}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bangers&family=Barlow+Condensed:ital,wght@0,800;1,700;1,800&display=swap" rel="stylesheet">
<style>{css}</style>
</head>
<body>
{body}
<script>
{js}
</script>
</body>
</html>'''
open(os.path.join(HERE, 'index.html'), 'w', encoding='utf-8').write(html)
print(f'index.html : {len(html.encode("utf-8"))//1024} Ko')
