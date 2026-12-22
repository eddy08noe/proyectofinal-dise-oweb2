"""Empaqueta únicamente archivos del proyecto seleccionados para la entrega."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent.parent
files = [root / name for name in (
    'README.md', 'package.json', 'package-lock.json', 'index.html',
    'vite.config.js', 'Modelfile', 'opencode.json', '.gitignore',
)]
for folder in ('src', 'server', 'public'):
    files.extend(p for p in (root / folder).rglob('*') if p.is_file())
for name in ('informe-entrega.md', 'Informe_IMRyD.pdf', 'verificacion.md',
             'registro-opencode.md', 'generar-informe.py', 'crear-entrega.py'):
    files.append(root / 'docs' / name)
evidence = root / 'docs' / 'evidencias'
if evidence.exists():
    files.extend(p for p in evidence.rglob('*') if p.is_file())
target = root / 'Sazon-SCZ-entrega.zip'
with ZipFile(target, 'w', ZIP_DEFLATED) as archive:
    for file in files:
        archive.write(file, 'Sazon-SCZ/' + file.relative_to(root).as_posix())
print(target)
