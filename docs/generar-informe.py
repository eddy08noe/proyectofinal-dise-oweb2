"""Genera el informe PDF con bibliotecas estándar de Python."""
from pathlib import Path
import textwrap
import json
import struct
import zlib
from io import BytesIO

base = Path(__file__).resolve().parent
source = (base / 'informe-entrega.md').read_text(encoding='utf8')
pages = []
ops = []
y = 720

def literal(s):
    return s.encode('cp1252', 'replace').replace(b'\\', b'\\\\').replace(b'(', b'\\(').replace(b')', b'\\)')

def line(s, x, yy, font='F1', size=12):
    command = f'BT /{font} {size} Tf 1 0 0 1 {x} {yy} Tm '.encode()
    for index, part in enumerate(s.split('*')):
        command += f'/{ "F3" if index % 2 else font } {size} Tf ('.encode() + literal(part) + b') Tj '
    ops.append(command + b'ET')

def finish():
    global ops, y
    line(str(len(pages) + 1), 532, 748, size=12)
    pages.append(b'\n'.join(ops))
    ops = []
    y = 720

def ensure():
    if y < 72:
        finish()

def center(s, font='F2', size=12):
    global y
    ensure()
    # Approximate Times width for centering.
    line(s, max(72, (612 - len(s) * size * .46) / 2), y, font, size)
    y -= 24

def png_rgb(path):
    """Lee PNG de 8 bits RGB/RGBA sin entrelazado y compone sobre blanco."""
    data = path.read_bytes()
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError('Archivo PNG inválido.')
    pos, chunks = 8, []
    while pos < len(data):
        size = struct.unpack_from('>I', data, pos)[0]
        kind, payload = data[pos+4:pos+8], data[pos+8:pos+8+size]
        if kind == b'IHDR':
            width, height, depth, color, _, _, interlace = struct.unpack('>IIBBBBB', payload)
        if kind == b'IDAT': chunks.append(payload)
        pos += size + 12
        if kind == b'IEND': break
    if depth != 8 or color not in (2, 6) or interlace:
        raise ValueError('Se requiere PNG RGB o RGBA de 8 bits sin entrelazado.')
    channels = 3 if color == 2 else 4
    stride = width * channels
    raw = zlib.decompress(b''.join(chunks))
    previous = bytearray(stride)
    pixels = bytearray()
    for row_index in range(height):
        offset = row_index * (stride + 1)
        filt = raw[offset]
        row = bytearray(raw[offset+1:offset+1+stride])
        for i in range(stride):
            a = row[i-channels] if i >= channels else 0
            b = previous[i]
            c = previous[i-channels] if i >= channels else 0
            if filt == 1: prediction = a
            elif filt == 2: prediction = b
            elif filt == 3: prediction = (a+b)//2
            elif filt == 4:
                p = a+b-c
                distances = (abs(p-a), abs(p-b), abs(p-c))
                prediction = (a,b,c)[distances.index(min(distances))]
            elif filt == 0: prediction = 0
            else: raise ValueError('Filtro PNG inválido.')
            row[i] = (row[i]+prediction) & 255
        if channels == 3:
            pixels.extend(row)
        else:
            for i in range(0, stride, 4):
                alpha = row[i+3]
                pixels.extend((row[i+j]*alpha + 255*(255-alpha) + 127)//255 for j in range(3))
        previous = row
    return width, height, zlib.compress(bytes(pixels)), 'FlateDecode'

blocks = [b.strip() for b in source.split('\n\n') if b.strip()]
refs = False
for b in blocks:
    if b.startswith('## ') or b.startswith('### '):
        heading = b.lstrip('# ').strip()
        refs = heading == 'Referencias' or refs
        if y < 120: finish()
        center(heading)
        continue
    if refs:
        # Keep references separate and apply a hanging indent.
        lines = textwrap.wrap(b, 77, break_long_words=False, break_on_hyphens=False)
        for i, s in enumerate(lines):
            ensure()
            line(s, 72 if i == 0 else 108, y)
            y -= 24
        continue
    lines = textwrap.wrap(b.replace('\n', ' '), width=83, break_long_words=False, break_on_hyphens=False)
    for i,s in enumerate(lines):
        ensure()
        line(s, 108 if i == 0 else 72, y)
        y -= 24
if ops: finish()

objects = [b'<< /Type /Catalog /Pages 2 0 R >>', b'', 
           b'<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>',
           b'<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>',
           b'<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>']
kids = []
for content in pages:
    page_id = len(objects) + 1
    kids.append(f'{page_id} 0 R')
    objects.append(f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents {page_id+1} 0 R >>'.encode())
    objects.append(f'<< /Length {len(content)} >>\nstream\n'.encode() + content + b'\nendstream')

manifest = base / 'evidencias' / 'manifest.json'
if manifest.exists():
    for entry in json.loads(manifest.read_text(encoding='utf8')):
        image_path = (manifest.parent / entry['archivo']).resolve()
        if not image_path.is_relative_to(manifest.parent.resolve()):
            raise ValueError('La imagen debe estar dentro de evidencias.')
        if image_path.suffix.lower() == '.png':
            width, height, image_data, image_filter = png_rgb(image_path)
        else:
            from PIL import Image
            with Image.open(image_path) as original:
                image = original.convert('RGB')
                image.thumbnail((1800, 1800))
                width, height = image.size
                buffer = BytesIO()
                image.save(buffer, format='JPEG', quality=90)
            image_data, image_filter = buffer.getvalue(), 'DCTDecode'
        page_id = len(objects) + 1
        image_id = page_id + 2
        kids.append(f'{page_id} 0 R')
        ops = []
        y = 720
        center(entry['titulo'])
        for key, label in (('prompt', 'Prompt'), ('resultado', 'Resultado'), ('ajustes', 'Ajustes')):
            if entry.get(key):
                for part in textwrap.wrap(label + ' — ' + entry[key], 78):
                    if y < 300:
                        raise ValueError('La evidencia contiene demasiado texto para una página.')
                    line(part, 72, y)
                    y -= 24
        max_height = y - 72
        scale = min(468 / width, max_height / height)
        w, h = width * scale, height * scale
        ops.append(f'q {w:.2f} 0 0 {h:.2f} {(612-w)/2:.2f} {y-h:.2f} cm /Im1 Do Q'.encode())
        line(str(len(kids)), 532, 748)
        content = b'\n'.join(ops)
        objects.append(f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> /XObject << /Im1 {image_id} 0 R >> >> /Contents {page_id+1} 0 R >>'.encode())
        objects.append(f'<< /Length {len(content)} >>\nstream\n'.encode() + content + b'\nendstream')
        objects.append(f'<< /Type /XObject /Subtype /Image /Width {width} /Height {height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /{image_filter} /Length {len(image_data)} >>\nstream\n'.encode() + image_data + b'\nendstream')
objects[1] = f'<< /Type /Pages /Count {len(kids)} /Kids [{" ".join(kids)}] >>'.encode()
pdf = bytearray(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')
offsets = [0]
for i, obj in enumerate(objects, 1):
    offsets.append(len(pdf))
    pdf.extend(f'{i} 0 obj\n'.encode() + obj + b'\nendobj\n')
xref = len(pdf)
pdf.extend(f'xref\n0 {len(offsets)}\n0000000000 65535 f \n'.encode())
for offset in offsets[1:]:
    pdf.extend(f'{offset:010d} 00000 n \n'.encode())
pdf.extend(f'trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode())
(base / 'Informe_IMRyD.pdf').write_bytes(pdf)
print(f'Informe generado con {len(kids)} páginas.')
