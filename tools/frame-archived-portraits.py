"""Presentation viewports; credited source bitmaps remain unchanged."""
from pathlib import Path
import base64
ROOT=Path(__file__).resolve().parents[1]
for ident,ext,viewport,size in [('savage','png',(194,263,330,386),(745,1005)),('rex','jpg',(295,0,590,710),(1080,1350)),('ahsoka','jpg',(350,0,620,770),(1080,1350))]:
 source=ROOT/f'assets/portraits/{ident}.{ext}';mime='image/jpeg' if ext=='jpg' else 'image/png';uri='data:'+mime+';base64,'+base64.b64encode(source.read_bytes()).decode()
 (ROOT/f'assets/portraits/repainted/{ident}-framed.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800" viewBox="'+ ' '.join(map(str,viewport))+f'"><image width="{size[0]}" height="{size[1]}" href="{uri}"/></svg>')
