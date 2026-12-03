"""Crea la cartolina 1080x1350 di un articolo del blog.
Uso: python3 fai.py "Titolo dell'articolo" uscita.jpg ["DATI E SPORT"]
Serve Playwright con Chromium (pip install playwright; playwright install chromium)."""
import sys, os, urllib.parse
from playwright.sync_api import sync_playwright
titolo, uscita = sys.argv[1], sys.argv[2]
rubrica = sys.argv[3] if len(sys.argv) > 3 else "DATI E SPORT"
qui = os.path.dirname(os.path.abspath(__file__))
url = "file://" + os.path.join(qui, "cartolina.html") + "#t=" + urllib.parse.quote(titolo) + "&r=" + urllib.parse.quote(rubrica)
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1080, "height": 1350})
    pg.goto(url)
    pg.evaluate("window.ready")
    pg.locator("#c").screenshot(path=uscita, type="jpeg", quality=90)
    b.close()
print("ok", uscita, os.path.getsize(uscita))
