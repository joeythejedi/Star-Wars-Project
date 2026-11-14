"""Encode reviewed generated originals for the game; originals stay in the generation directory."""
from pathlib import Path
from PIL import Image
import json,hashlib
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'assets/portraits/repainted'
import argparse
parser=argparse.ArgumentParser();parser.add_argument('--sources',type=Path,default=ROOT/'work/portrait-source-map.json');args=parser.parse_args()
sources=json.loads(args.sources.read_text());manifest=[]
for ident,source in sources.items():
 path=Path(source);dest=OUT/(ident+'.webp');image=Image.open(path).convert('RGB');image.save(dest,'WEBP',quality=88,method=6)
 manifest.append({'hero':ident,'file':str(dest.relative_to(ROOT)),'source':'Original AI-assisted fan-art portrait for this project; tools/portrait-briefs.json','original':path.name,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'width':image.width,'height':image.height})
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
(ROOT/'src/ui/portrait-collection.js').write_text('// Reviewed cohesive portrait collection; archived source artwork remains available.\nexport const paintedPortraits = new Set('+json.dumps(sorted(sources))+');\n')
print('Exported',len(manifest),'portraits')
