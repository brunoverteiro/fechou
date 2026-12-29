"""Gera os ícones do Fechou em public/icones, um conjunto por tema.
Uso: pip install pillow playwright && playwright install chromium && python3 ferramentas/icones.py"""
import io, json, os
from PIL import Image
from playwright.sync_api import sync_playwright

DESTINO = os.path.join(os.path.dirname(__file__), '..', 'public', 'icones')
ACO = '<linearGradient id="aco" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6f6f7"/><stop offset=".34" stop-color="#bcbec2"/><stop offset=".56" stop-color="#ececed"/><stop offset=".82" stop-color="#a8aaae"/><stop offset="1" stop-color="#d9dadd"/></linearGradient>'
# nome: fundo, recibo, linhas do recibo, selo, fundo do app instalado, título
TEMAS = {
    'azul': ('#2547f4', '#ffffff', '#2547f4', '#7ef0bf', '#f1f3f7'),
    'azul-escuro': ('#141926', '#ffffff', '#2547f4', '#7ef0bf', '#0f1218'),
    'grafite': ('#292b2f', '#ffffff', '#34363a', '#d9a441', '#eeeff1'),
    'grafite-escuro': ('#141517', 'url(#aco)', '#1c1d1f', '#d9a441', '#1a1b1d'),
}

def cheio(fundo, recibo, linha, selo):
    return f'''<g transform="translate(-16 0)"><path d="M150 92h180a30 30 0 0 1 30 30v292l-40-32-40 32-40-32-40 32-40-32-40 32V122a30 30 0 0 1 30-30z" fill="{recibo}"/><rect x="164" y="156" width="152" height="30" rx="15" fill="{linha}"/><rect x="164" y="218" width="98" height="30" rx="15" fill="{linha}" opacity=".45"/><circle cx="352" cy="338" r="98" fill="{fundo}"/><circle cx="352" cy="338" r="76" fill="{selo}"/><path d="M318 340l24 25 45-50" fill="none" stroke="{fundo}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/></g>'''

# versão simples para 16 e 32 px: menos detalhe e traço mais grosso
def mini(fundo, recibo, linha, selo):
    recibo = '#e4e5e7' if recibo.startswith('url') else recibo
    return f'''<path d="M96 48h232a32 32 0 0 1 32 32v368l-53-46-53 46-53-46-53 46-53-46-52 46V80a32 32 0 0 1 32-32z" fill="{recibo}" transform="translate(6 6)"/><rect x="132" y="134" width="170" height="48" rx="24" fill="{linha}"/><circle cx="348" cy="340" r="142" fill="{fundo}"/><circle cx="348" cy="340" r="112" fill="{selo}"/><path d="M298 344l36 38 66-76" fill="none" stroke="{fundo}" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/>'''

def svg(desenho, fundo, canto=0, px=None, escala=1):
    tam = f' width="{px}" height="{px}" style="display:block"' if px else ''
    d = 256 * (1 - escala)
    defs = f'<defs>{ACO}</defs>' if 'url(#aco)' in desenho else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"{tam}>{defs}<rect width="512" height="512" rx="{canto}" fill="{fundo}"/><g transform="translate({d} {d}) scale({escala})">{desenho}</g></svg>'

with sync_playwright() as p:
    navegador = p.chromium.launch()
    def png(conteudo, n):
        pagina = navegador.new_page(viewport={'width': n, 'height': n})
        pagina.set_content('<body style="margin:0;background:transparent">' + conteudo)
        foto = pagina.screenshot(omit_background=True)
        pagina.close()
        return foto
    for nome, (*cores, fundo_app) in TEMAS.items():
        pasta = os.path.join(DESTINO, nome)
        os.makedirs(pasta, exist_ok=True)
        f = cores[0]
        abre = lambda arq, modo='wb': open(os.path.join(pasta, arq), modo)
        with abre('icone.svg', 'w') as a: a.write(svg(cheio(*cores), f, 112) + '\n')
        for arq, n, e in (('180.png', 180, 1), ('192.png', 192, 1), ('512.png', 512, 1), ('mascara-512.png', 512, .86)):
            with abre(arq) as a: a.write(png(svg(cheio(*cores), f, 0, n, e), n))
        ims = [Image.open(io.BytesIO(png(svg((mini if n < 48 else cheio)(*cores), f, 96 if n < 48 else 112, n), n))).convert('RGBA') for n in (16, 32, 48, 256)]
        ims[-1].save(os.path.join(pasta, 'favicon.ico'), sizes=[i.size for i in ims], append_images=ims[:-1])
        with abre('app.webmanifest', 'w') as a:
            json.dump({'id': '/controle-de-gastos/', 'name': 'Fechou', 'short_name': 'Fechou', 'description': 'Controle de gastos por mês, com contas e dívidas.', 'lang': 'pt-BR',
                       'start_url': '/controle-de-gastos/', 'scope': '/controle-de-gastos/', 'display': 'standalone', 'background_color': fundo_app, 'theme_color': fundo_app,
                       'icons': [{'src': '192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': '512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': 'mascara-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}, a, ensure_ascii=False, indent=2)
    navegador.close()
