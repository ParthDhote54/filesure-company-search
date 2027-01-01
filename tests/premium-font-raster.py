"""Rasterize the actual shipped WOFF2 faces via FreeType (Pillow is QA-only)."""
from PIL import ImageFont, Image, ImageDraw
from pathlib import Path
from hashlib import sha256
import json

out=Path("reports/typography-final")
out.mkdir(parents=True,exist_ok=True)
faces=[(f"Plus Jakarta Sans {w}",Path(f"web/plus-jakarta-sans-{w}.woff2")) for w in (400,500,600,700,800)]+[(f"IBM Plex Mono {w}",Path(f"web/ibm-plex-mono-{w}.woff2")) for w in (500,600)]
image=Image.new("RGB",(1000,620),"#f3f6fa")
draw=ImageDraw.Draw(image)
draw.rounded_rectangle((20,20,980,600),radius=18,fill="white",outline="#dce4ee")
records=[]
for i,(label,path) in enumerate(faces):
    font=ImageFont.truetype(str(path),32)
    mask=Image.new("L",(800,72),0)
    m=ImageDraw.Draw(mask)
    phrase="Find a company" if i<5 else "U53131KA2023PTC103014"
    m.text((8,10),phrase,font=font,fill=255)
    ink=sum(mask.tobytes())
    records.append(dict(label=label,font_name=font.getname(),ink=ink,mask_sha256=sha256(mask.tobytes()).hexdigest(),advance=font.getlength(phrase)))
    y=38+i*78
    draw.text((40,y+5),label,fill="#526781",font=ImageFont.truetype(str(path),15))
    draw.text((280,y-1),phrase,fill="#142844",font=font)
    if i<6:draw.line((40,y+60,960,y+60),fill="#dce4ee")
assert all(records[i]["ink"]<records[i+1]["ink"] for i in range(4))
assert records[5]["ink"]<records[6]["ink"]
image.save(out/"static-font-specimen.png")
(out/"font-raster.json").write_text(json.dumps(records,indent=2)+"\n",encoding="utf-8")
print("All seven genuine static faces rasterized; glyph ink coverage increases from 400 through 800 and from 500 to 600.")
