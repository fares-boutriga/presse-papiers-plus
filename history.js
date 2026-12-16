export const MAX_ITEMS = 100;
export const MAX_BYTES = 24 * 1024 * 1024;

export class History {
    constructor(items = []) {
        this.items = items.filter(i => i && typeof i.id === 'string' &&
            typeof i.data === 'string' && typeof i.mime === 'string' &&
            (i.mime === 'text/plain' || /^image\/(png|jpeg|webp)$/.test(i.mime)));
        this.trim();
    }
    add(item) {
        const existing = this.items.find(i => i.id === item.id);
        this.items = this.items.filter(i => i.id !== item.id);
        this.items.unshift({...item, pinned: existing?.pinned ?? false});
        this.trim();
    }
    trim() {
        let size = this.items.reduce((sum, i) => sum + i.data.length * 2, 0);
        while (this.items.length > MAX_ITEMS || size > MAX_BYTES) {
            const index = this.items.findLastIndex(i => !i.pinned);
            if (index < 0) break;
            size -= this.items[index].data.length * 2;
            this.items.splice(index, 1);
        }
    }
    toggle(id) { const i = this.items.find(i => i.id === id); if (i) i.pinned = !i.pinned; }
    remove(id) { this.items = this.items.filter(i => i.id !== id); }
    clear() { this.items = this.items.filter(i => i.pinned); }
    search(query, tab = 'Tout') {
        const q = query.toLocaleLowerCase().trim();
        return this.items.filter(i => tab === 'Tout' || (tab === 'Favoris' ? i.pinned : category(i) === tab))
            .filter(i => !q || (i.mime === 'text/plain' ? i.data : 'image').toLocaleLowerCase().includes(q))
            .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
    }
}

export function category(item) {
    if (item.mime !== 'text/plain') return 'Images';
    return /^https?:\/\/[^\s/]+\S*$/i.test(item.data.trim()) ? 'Liens' : 'Textes';
}

const TERMINALS = new Set([
    'gnome-terminal', 'gnome-terminal-server', 'org.gnome.terminal',
    'kgx', 'org.gnome.console', 'org.gnome.ptyxis', 'ptyxis',
    'tilix', 'com.gexperts.tilix', 'terminator', 'xfce4-terminal',
    'konsole', 'org.kde.konsole', 'kitty', 'alacritty', 'com.alacritty.alacritty',
    'wezterm', 'org.wezfurlong.wezterm', 'com.mitchellh.ghostty', 'ghostty',
]);

export function isTerminal(...ids) {
    return ids.some(id => id && TERMINALS.has(id.toLowerCase().replace(/\.desktop$/, '')));
}
