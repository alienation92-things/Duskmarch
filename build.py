from pathlib import Path
s=Path(__file__).parent/'src'
js="\n".join((s/f).read_text().replace("'use strict';\n","") for f in ['assets.js','data.js','data2.js','data3.js','data4.js','data5.js','data6.js','data7.js','data8.js','data9.js','data10.js','game.js','render.js','audio.js','ui.js','ext.js','ext2.js','ext3.js','fx.js'])
html=(s/'index.html').read_text().replace('/*CSS*/',(s/'style.css').read_text()).replace('/*JS*/',"'use strict';\n"+js)
(s.parent/'duskmarch.html').write_text(html)
print(len(html))

# installable, offline copy for static hosting (GitHub Pages: serve the /docs folder)
import hashlib, json
docs = s.parent / 'docs'; docs.mkdir(exist_ok=True)
head = '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-192.png"><meta name="theme-color" content="#0d0914"><meta name="apple-mobile-web-app-capable" content="yes">'
page = html.replace('</head>', head + '</head>', 1).replace('</body>', "<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')</script></body>")
(docs / 'index.html').write_text(page)
(docs / 'manifest.webmanifest').write_text(json.dumps({'name': 'Duskmarch Survivors', 'short_name': 'Duskmarch', 'start_url': './', 'display': 'standalone', 'background_color': '#0d0914', 'theme_color': '#0d0914',
    'icons': [{'src': f'icon-{n}.png', 'sizes': f'{n}x{n}', 'type': 'image/png'} for n in (192, 512)]}))
version = hashlib.sha1(page.encode()).hexdigest()[:10]
(docs / 'sw.js').write_text("""const C='duskmarch-%s',F=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('duskmarch-')&&x!==C).map(x=>caches.delete(x))))));
addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
""" % version)
