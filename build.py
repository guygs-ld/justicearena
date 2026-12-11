import re
css=open('src/style.css').read()
body=open('src/body.html').read()
js='\n'.join(open('src/'+f).read() for f in ['data.js','art.js','engine.js','app1.js','app2.js','app3.js','app4.js','app5.js','app6.js'])
js=js.replace("if(typeof module!=='undefined') module.exports = SNAP;","")
meta='<meta name="claude:search" content="Justice Arena is a superhero card collecting and duel game: open booster packs of 60 comic-style cards, pick one of four heroes with a unique hero power and exclusive legendary, build 12-card decks and play three-location duels against an AI, mixing Marvel Snap and Hearthstone. Navy and gold comic look with speed lines and halftone art. Players can view and trade collections.">'
html=f'''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Justice Arena</title>
{meta}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@400;500;700&family=Bangers&family=Barlow+Condensed:ital,wght@0,600;0,800;1,700;1,800&display=swap" rel="stylesheet">
<style>
{css}
</style>
</head>
<body>
{body}
<script>
{js}
</script>
</body>
</html>'''
open('index.html','w').write(html)
print(len(html))
