from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
index = (ROOT / "index.html").read_text(encoding="utf-8")
css = (ROOT / "css" / "app.css").read_text(encoding="utf-8")
js = (ROOT / "js" / "app.js").read_text(encoding="utf-8")
hero_source = "https://nlhbedssakkafrvvbqyt.supabase.co/storage/v1/object/public/practica-pais-videos/Subachoque_V6_web_1080p.mp4"
hero_tag = re.search(r'<video id="heroLocalVideo"[^>]*>', index)
errors=[]
def require(cond,msg):
    if not cond: errors.append(msg)
require(('data-build="territorio-demo-functional-v2.4-da-contract"' in index) or ('data-build="territorio-demo-functional-v2.5-da-editorial-rebuild"' in index), 'Marcador de build ausente')
require('Conoce la oferta institucional disponible' not in index, 'Banner viejo sigue presente')
require('class="announcement"' not in index, 'Contenedor announcement sigue presente')
require('hero-frame' not in index, 'Fotografias del hero siguen presentes')
require('hero-index' not in index, 'Indicadores del carrusel viejo siguen presentes')
require(hero_tag and f'src="{hero_source}"' in hero_tag.group(), 'Video institucional ausente en la portada')
require(hero_tag and 'poster=' not in hero_tag.group(), 'La portada sigue mostrando un poster anterior')
require('--ti-announcement-height:0px' in css, 'Altura del banner no esta anulada')
require(f"const HERO_SUBACHOQUE_VIDEO = '{hero_source}';" in js, 'URL Supabase del hero incorrecta')
require('tryHeroVideo(HERO_SUBACHOQUE_VIDEO' in js, 'Carga del video institucional incompleta')
require('tryYouTubeHero' not in js and 'youtube.com' not in js and 'getYouTubeId' not in js, 'YouTube sigue presente en la logica del hero')
require('heroYoutube' not in index, 'Iframe de YouTube sigue presente en el DOM')
require('startPhotoRotation' not in js, 'Rotacion fotografica vieja sigue en JS')
require('history.pushState' in js and 'popstate' in js, 'Navegacion de historial incompleta')
require("event.key === 'Escape'" in js and 'menu.inert' in js, 'Accesibilidad del menu incompleta')
require('@media(prefers-reduced-motion:reduce)' in css, 'Reduced motion ausente')
views=set(re.findall(r'data-view="([^"]+)"',index))
routes=set(re.findall(r'data-route="([^"]+)"',index))
core_views = {'home','data','desarrollo','cumplimiento','politicas','insights','servicios','login','equipo'}
require(core_views <= views, f'Vistas principales faltantes: {sorted(core_views-views)}')
require(all(view in core_views or view.startswith('perfil-') for view in views), f'Vistas inesperadas: {sorted(views-core_views)}')
require(routes <= views, f'Rutas sin vista: {sorted(routes-views)}')
for resource in re.findall(r'(?:src|href)="((?:js|css|data)/[^"?]+)', index):
    require((ROOT / resource).is_file(), f'Recurso local ausente: {resource}')
require('data-core.js' in index and 'data-workspace.js' in index, 'Modulos de importacion ausentes')
if errors:
    print('RECOVERY CHECK: FAIL')
    for e in errors: print(' - '+e)
    sys.exit(1)
print('RECOVERY CHECK: OK')
print(f'Views: {len(views)} | Routes: {len(routes)} | Video institucional V6')
