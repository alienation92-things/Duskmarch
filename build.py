from pathlib import Path
s=Path(__file__).parent/'src'
js="\n".join((s/f).read_text().replace("'use strict';\n","") for f in ['assets.js','data.js','data2.js','data3.js','data4.js','game.js','render.js','ui.js'])
html=(s/'index.html').read_text().replace('/*CSS*/',(s/'style.css').read_text()).replace('/*JS*/',"'use strict';\n"+js)
(s.parent/'duskmarch.html').write_text(html)
print(len(html))
