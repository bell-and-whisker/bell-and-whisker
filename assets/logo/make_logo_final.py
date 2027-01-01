"""Bell and Whisker logo: a seal whose body is a true normal curve and whose
muzzle is an exact box-and-whisker plot (median line = nose line)."""
import math, cairosvg

NAVY="#22384E"; BODY="#8FAAC2"; BELLY="#D6E3ED"; FLIP="#7692AC"; SPOT="#7D99B3"
CREAM="#FFF6E3"; PINK="#F2A7A8"; BG="#D9EFF3"; ACCENT="#E0684F"

def art(cx=600, y0=760, s=205, H=480, P=2.5, Z=2.85):
    pts=[]
    for i in range(0,481):
        z=-Z+2*Z*i/480
        pts.append((cx+z*s, y0-H*math.exp(-abs(z)**P/2)))
    d="M"+" L".join(f"{x:.1f},{y:.1f}" for x,y in pts)
    body=d+" Z"
    g=[]
    g.append(f'<ellipse cx="{cx}" cy="{y0+14}" rx="{2.5*s}" ry="18" fill="#FFFFFF" opacity="0.85"/>')
    g.append(f'<clipPath id="b"><path d="{body}"/></clipPath>')
    g.append(f'<path d="{body}" fill="{BODY}"/>')
    # belly + flippers, clipped to body
    g.append(f'<g clip-path="url(#b)">'
             f'<ellipse cx="{cx}" cy="{y0-105}" rx="190" ry="100" fill="{BELLY}"/>'
             f'</g>')
    for sgn in (-1,1):
        fx=cx+sgn*200; fy=y0-66
        g.append(f'<ellipse cx="{fx}" cy="{fy}" rx="62" ry="38" transform="rotate({sgn*-28} {fx} {fy})" '
                 f'fill="{FLIP}" stroke="{NAVY}" stroke-width="10"/>')
    g.append(f'<path d="{d}" fill="none" stroke="{NAVY}" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"/>')
    g.append(f'<line x1="{cx-(Z+0.08)*s}" y1="{y0}" x2="{cx+(Z+0.08)*s}" y2="{y0}" stroke="{NAVY}" stroke-width="14" stroke-linecap="round"/>')
    # sigma ticks under the baseline
    for k in (-2,-1,0,1,2):
        x=cx+k*s
        g.append(f'<line x1="{x}" y1="{y0+34}" x2="{x}" y2="{y0+52}" stroke="{NAVY}" stroke-width="6" stroke-linecap="round" opacity="0.35"/>')
    # head spots
    for dx,dy,r in ((-34,y0-H+44,9),(0,y0-H+34,11),(34,y0-H+46,9)):
        g.append(f'<circle cx="{cx+dx}" cy="{dy}" r="{r}" fill="{SPOT}"/>')
    # eyes
    for sgn in (-1,1):
        ex=cx+sgn*90
        g.append(f'<ellipse cx="{ex}" cy="428" rx="42" ry="48" fill="#1B2A39"/>')
        g.append(f'<circle cx="{ex+13}" cy="411" r="15" fill="#FFFFFF"/>')
        g.append(f'<circle cx="{ex-13}" cy="447" r="7" fill="#FFFFFF"/>')
        g.append(f'<ellipse cx="{cx+sgn*156}" cy="485" rx="27" ry="14" fill="{PINK}"/>')
    # box-and-whisker muzzle
    wy=522; lo=cx-300; hi=cx+300; q1=cx-88; q3=cx+88; bh=62
    g.append(f'<line x1="{lo}" y1="{wy}" x2="{q1}" y2="{wy}" stroke="{NAVY}" stroke-width="11" stroke-linecap="round"/>')
    g.append(f'<line x1="{q3}" y1="{wy}" x2="{hi}" y2="{wy}" stroke="{NAVY}" stroke-width="11" stroke-linecap="round"/>')
    for x in (lo,hi):
        g.append(f'<line x1="{x}" y1="{wy-34}" x2="{x}" y2="{wy+34}" stroke="{NAVY}" stroke-width="11" stroke-linecap="round"/>')
    g.append(f'<rect x="{q1}" y="{wy-bh/2}" width="{q3-q1}" height="{bh}" rx="18" fill="{CREAM}" stroke="{NAVY}" stroke-width="11"/>')
    g.append(f'<line x1="{cx}" y1="{wy-bh/2}" x2="{cx}" y2="{wy+bh/2}" stroke="{NAVY}" stroke-width="11" stroke-linecap="round"/>')
    # nose sits on top of the median line
    ny=wy-bh/2
    g.append(f'<path d="M{cx-30},{ny-26} Q{cx},{ny-40} {cx+30},{ny-26} Q{cx+26},{ny-4} {cx},{ny+4} '
             f'Q{cx-26},{ny-4} {cx-30},{ny-26} Z" fill="#1B2A39"/>')
    # mouth
    my=wy+bh/2+22
    g.append(f'<path d="M{cx-40},{my} Q{cx-20},{my+22} {cx},{my} Q{cx+20},{my+22} {cx+40},{my}" '
             f'fill="none" stroke="{NAVY}" stroke-width="9" stroke-linecap="round"/>')
    return "\n".join(g)

def wordmark(y=950, size=84):
    from PIL import ImageFont
    f=ImageFont.truetype("/usr/share/fonts/truetype/sand-box/google/Nunito/Nunito-VariableFont_wght.ttf", size)
    try: f.set_variation_by_axes([800])
    except Exception: pass
    parts=[("Bell ",NAVY),("and",ACCENT),(" Whisker",NAVY)]
    widths=[f.getlength(t) for t,_ in parts]
    x=600-sum(widths)/2; out=[]
    for (t,c),w in zip(parts,widths):
        out.append(f'<text x="{x:.1f}" y="{y}" font-family="Nunito" font-weight="800" font-size="{size}" fill="{c}" xml:space="preserve">{t}</text>')
        x+=w
    return "\n".join(out)

def full():
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1040" viewBox="0 0 1200 1040">
<rect width="1200" height="1040" rx="60" fill="{BG}"/>
<g transform="translate(600,520) scale(0.9) translate(-600,-520)">{art()}</g>
{wordmark()}
</svg>'''

def icon():
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1200 1200">
<rect width="1200" height="1200" rx="240" fill="{BG}"/>
<g transform="translate(600,610) scale(0.9) translate(-600,-520)">{art()}</g>
</svg>'''

for name,svg in (("bell_and_whisker_logo",full()),("bell_and_whisker_icon",icon())):
    open(name+".svg","w").write(svg)
    cairosvg.svg2png(bytestring=svg.encode(), write_to=name+".png", output_width=1200 if "logo" in name else 1024)
print("done")
