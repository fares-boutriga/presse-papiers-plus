"""Build the GNOME Extensions submission without a default clipboard shortcut."""
import json
from pathlib import Path
from xml.etree import ElementTree
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
metadata = json.loads((root / 'metadata.json').read_text())
metadata.pop('version', None)  # Assigned by extensions.gnome.org
metadata['url'] = 'https://github.com/fares-boutriga/presse-papiers-plus'
metadata['description'] = (
    'Clipboard manager for GNOME Shell on Linux. Search copied text, links and images, '
    'pin favorites and paste into the active window. Open history from the top bar. '
    'The interface is in French.\n\n'
    'This extension reads and writes your clipboard. It saves history locally without '
    'encryption by default. Use Pause before copying secrets or switch Stockage to '
    'session mode to disable disk storage. Clipboard data is never sent to a server.'
)
schema = Path('schemas') / (metadata['settings-schema'] + '.gschema.xml')
tree = ElementTree.parse(root / schema)
tree.find("./schema/key[@name='open-history']/default").text = '[]'
output = root / 'dist' / (metadata['uuid'] + '.shell-extension.zip')
output.parent.mkdir(exist_ok=True)
with ZipFile(output, 'w', compression=ZIP_DEFLATED) as archive:
    for name in ('extension.js', 'history.js', 'stylesheet.css', 'LICENSE'):
        archive.writestr(name, (root / name).read_bytes())
    archive.writestr('metadata.json', json.dumps(metadata, indent=2) + '\n')
    archive.writestr(schema.as_posix(), ElementTree.tostring(tree.getroot()))
