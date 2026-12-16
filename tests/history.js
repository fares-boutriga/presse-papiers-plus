import {History, isTerminal} from '../history.js';

const history = new History([
    {id: 'a', mime: 'text/plain', data: 'Texte https://example.com'},
    {id: 'b', mime: 'text/plain', data: ' HTTPS://example.com ', pinned: true},
    {id: 'c', mime: 'image/png', data: 'AQ=='},
]);
function check(tab, query, ids) {
    const result = history.search(query, tab).map(item => item.id).join('');
    if (result !== ids) throw new Error(tab + ' ' + result);
}
check('Tout', '', 'bac');
check('Liens', 'example', 'b');
check('Textes', '', 'a');
check('Images', '', 'c');
check('Favoris', '', 'b');
check('Favoris', 'absent', '');
if (!isTerminal('Gnome-terminal-server') || !isTerminal(null, 'org.gnome.Console.desktop') ||
    isTerminal('code', 'terminal-notes.desktop')) throw new Error('terminal');
