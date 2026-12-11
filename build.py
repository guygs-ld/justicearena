"""Assemble les sources en une seule page index.html, minifiée.
Usage : python3 build.py              page minifiée + application installable (manifest, service worker)
        python3 build.py --debug      page lisible, sans minification
        python3 build.py --no-pwa     sans les fichiers d'application (version publiée sur claude.ai)"""
import os, re, subprocess, sys, tempfile, hashlib
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = HERE if os.path.exists(os.path.join(HERE, 'data.js')) else os.path.join(HERE, 'src')
sys.path.insert(0, HERE); sys.path.insert(0, SRC)
import cssparse
DEBUG = '--debug' in sys.argv
PWA = '--no-pwa' not in sys.argv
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
pwa_head = '''<link rel="manifest" href="manifest.json">
<link rel="icon" type="image/png" href="icons/favicon.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Justice Arena">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">''' if PWA else ''
pwa_js = '''<script>
if('serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost') && window.top===window.self){
  window.addEventListener('load', ()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); });
}
</script>''' if PWA else ''
html = f'''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#080f22">
<title>Justice Arena</title>
{meta}
{pwa_head}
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
{pwa_js}
</body>
</html>'''
open(os.path.join(HERE, 'index.html'), 'w', encoding='utf-8').write(html)
if PWA and os.path.exists(os.path.join(HERE, 'sw.template.js')):
    ver = hashlib.sha1(html.encode('utf-8')).hexdigest()[:10]
    sw = open(os.path.join(HERE, 'sw.template.js'), encoding='utf-8').read().replace('__VERSION__', ver)
    open(os.path.join(HERE, 'sw.js'), 'w', encoding='utf-8').write(sw)
print(f'index.html : {len(html.encode("utf-8"))//1024} Ko' + (' + sw.js (application installable)' if PWA else ''))
