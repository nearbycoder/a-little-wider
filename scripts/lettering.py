"""Optional lettering source for art/title.svg. Requires fonttools[woff] and skia-pathops."""
from pathlib import Path
import pathops
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.basePen import BasePen

root=Path(__file__).resolve().parents[1]
class Letter(BasePen):
    def __init__(self, table, warp):
        super().__init__(table)
        self.warp=warp
        self.parts=[]
    def point(self,xy):
        return ' '.join(f'{v:.2f}'.rstrip('0').rstrip('.') for v in self.warp(*xy))
    def _moveTo(self,v):
        self.parts.append('M'+self.point(v))
    def _lineTo(self,v):
        self.parts.append('L'+self.point(v))
    def _curveToOne(self,a,b,c):
        self.parts.append('C'+' '.join(self.point(v) for v in (a,b,c)))
    def _qCurveToOne(self,a,b):
        self.parts.append('Q'+self.point(a)+' '+self.point(b))
    def _closePath(self):
        self.parts.append('Z')

def word(s,width,base,height,arc,sp,style):
    face=instantiateVariableFont(TTFont(root/'fonts/fraunces.woff2'),style)
    glyphs=face.getGlyphSet()
    seq=[glyphs[face.getBestCmap()[ord(ch)]] for ch in s]
    spacing=[a.width+sp for a in seq]
    if s.startswith("A"): spacing[1]+=210
    if s.startswith("W"): spacing[0]+=55
    full=sum(spacing)-sp
    origin=0
    result=''
    def point(x,y):
        nx=(x+origin)/full-.5
        return 350+width*nx + y*height/1400*.035, base-y*height/1400+arc*nx*nx*4-8*nx
    for g,advance in zip(seq,spacing):
        pen=Letter(glyphs,point)
        contour=pathops.Path()
        g.draw(contour.getPen())
        contour.simplify()
        contour.draw(pen)
        result+=''.join(pen.parts)
        origin+=advance
    return result

a=word('A LITTLE',374,85,60,8,120,dict(wght=850,opsz=94,SOFT=60,WONK=1))
w=word('Wider',660,269,151,24,-34,dict(wght=883,opsz=110,SOFT=73,WONK=1))
logo=f"""<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 700 335" fill="none" stroke-linecap="round" stroke-linejoin="round">
<title>A Little Wider</title>
<defs>
 <linearGradient id="butter" x1="0" x2=".08" y1="0" y2="1">
  <stop stop-color="#fff9c9"/><stop offset=".48" stop-color="#ffe59a"/>
  <stop offset=".55" stop-color="#ffdb78"/><stop offset="1" stop-color="#ffb646"/>
 </linearGradient>
 <path id="a" d="{a}"/>
 <path id="w" d="{w}"/>
 <g id="wing">
 <path d="M35 89 Q76 71 149 69 Q93 75 35 89 M78 90 Q106 78 148 77 Q110 83 78 90" fill="#ffb34a" stroke="#ffbd5e" stroke-width="1.2"/>
 <path d="M116 12 Q116 44 140 45 Q117 49 117 66 Q112 49 92 49 Q114 45 116 12" fill="#ffeab0"/>
 <path d="M69 46 Q70 61 81 61 Q69 63 69 75 Q65 63 56 64 Q68 60 69 46" fill="#ffae45"/>
 <circle cx="145" cy="28" r="3.5" fill="#ffd77d"/>
 </g>
</defs>
<use xlink:href="#wing"/>
<use xlink:href="#wing" transform="translate(700 -7) scale(-1 1)"/>
<use xlink:href="#a" transform="translate(0 6)" stroke="#390f29" stroke-width="10"/>
<use xlink:href="#a" stroke="#4c1424" stroke-width="9"/>
<use xlink:href="#a" transform="translate(0 4)" fill="#af4326"/>
<use xlink:href="#a" fill="#fff3c5" stroke="#ffedae" stroke-width=".45"/>
<use xlink:href="#w" transform="translate(0 17)" stroke="#270d1c" stroke-width="15" fill="#270d1c"/>
<use xlink:href="#w" transform="translate(0 14)" stroke="#8c2330" stroke-width="10" fill="#8c2330"/>
<use xlink:href="#w" transform="translate(0 7)" stroke="#db4b26" stroke-width="10" fill="#ae2e21"/>
<use xlink:href="#w" stroke="#401020" stroke-width="11" fill="#310c20"/>
<use xlink:href="#w" transform="translate(0 3)" stroke="#ffa02c" stroke-width="4" fill="#ffa02c"/>
<use xlink:href="#w" fill="url(#butter)" stroke="#fff1b1" stroke-width="3"/>
<path d="M125 320Q322 264 584 306Q383 282 125 320Z" fill="#ffb545"/>
<path d="M290 308Q429 284 628 313Q465 296 290 308Z" fill="#dc4c27"/>
</svg>
"""
(root/'art/title.svg').write_text(logo)
