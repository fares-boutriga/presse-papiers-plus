import Pango from 'gi://Pango';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';
import GObject from 'gi://GObject';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as BoxPointer from 'resource:///org/gnome/shell/ui/boxpointer.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import {History, category, isTerminal} from './history.js';

const CLIP = St.ClipboardType.CLIPBOARD;
const MAX_IMAGE = 3 * 1024 * 1024;
const MAX_TEXT = 200000;
const DIR = GLib.build_filenamev([GLib.get_user_data_dir(), 'presse-papiers-plus']);
const PATH = GLib.build_filenamev([DIR, 'history.json']);

const ClipboardPanel = GObject.registerClass(class ClipboardPanel extends PanelMenu.Button {
    _init(settings) {
        super._init(0.5, 'Presse-papiers+', false);
        this.settings = settings;
        this.active = true;
        this.serial = 0;
        this.pasteTimer = 0;
        this.autoPaste = true;
        this.keyboard = Clutter.get_default_backend().get_default_seat().create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);
        this.anchor = new Clutter.Actor({width: 1, height: 1, reactive: false, opacity: 0});
        Main.uiGroup.add_child(this.anchor);
        this.history = new History();
        if (settings.get_boolean('persist')) {
            try {
                const [, bytes] = GLib.file_get_contents(PATH);
                const parsed = JSON.parse(new TextDecoder().decode(bytes));
                if (Array.isArray(parsed)) this.history = new History(parsed);
            } catch (_) { /* first launch or unreadable history */ }
        }
        this.clipboard = St.Clipboard.get_default();
        this.add_child(new St.Icon({icon_name: 'edit-paste-symbolic', style_class: 'system-status-icon'}));
        const section = new PopupMenu.PopupMenuSection();
        this.menu.addMenuItem(section);
        const box = new St.BoxLayout({vertical: true, style_class: 'pp-container'});
        section.box.add_child(box);
        const top = new St.BoxLayout({style_class: 'pp-top'});
        top.add_child(new St.Label({text: 'Presse-papiers', style_class: 'pp-title', x_expand: true}));
        top.add_child(this._button('Effacer', () => { this.history.clear(); this._changed(); }));
        box.add_child(top);
        this.search = new St.Entry({hint_text: 'Rechercher dans l’historique…', style_class: 'pp-search', can_focus: true, x_expand: true});
        this.search.set_primary_icon(new St.Icon({icon_name: 'edit-find-symbolic', icon_size: 16}));
        box.add_child(this.search);
        this.tab = 'Tout';
        this.tabs = new Map();
        const tabs = new St.BoxLayout({style_class: 'pp-tabs'});
        for (const name of ['Tout', 'Textes', 'Images', 'Liens', 'Favoris']) {
            const button = this._button(name, () => {
                this.tab = name;
                this._render();
                this.search.clutter_text.grab_key_focus();
            });
            button.style_class = 'pp-tab';
            button.x_expand = true;
            this.tabs.set(name, button);
            tabs.add_child(button);
        }
        box.add_child(tabs);
        this.search.clutter_text.connect('text-changed', () => this._render());
        this.search.clutter_text.connect('key-press-event', (_actor, event) => {
            const key = event.get_key_symbol();
            if (key === Clutter.KEY_Down && this.rows.length) {
                this.rows[0].grab_key_focus();
                return Clutter.EVENT_STOP;
            }
            if ((key === Clutter.KEY_Return || key === Clutter.KEY_KP_Enter) && this.visibleItems.length) {
                this._select(this.visibleItems[0]);
                return Clutter.EVENT_STOP;
            }
            return Clutter.EVENT_PROPAGATE;
        });
        this.scroll = new St.ScrollView({style_class: 'pp-scroll', overlay_scrollbars: true});
        this.scroll.set_policy(St.PolicyType.NEVER, St.PolicyType.AUTOMATIC);
        this.list = new St.BoxLayout({vertical: true, style_class: 'pp-list'});
        this.scroll.set_child(this.list);
        box.add_child(this.scroll);
        this.status = new St.Label({style_class: 'pp-hint'});
        box.add_child(this.status);
        const footer = new St.BoxLayout({style_class: 'pp-footer'});
        this.pause = this._button('', () => {
            this.settings.set_boolean('paused', !this.settings.get_boolean('paused'));
            this.serial++;
            this._render();
        });
        this.persist = this._button('', () => {
            this.settings.set_boolean('persist', !this.settings.get_boolean('persist'));
            this._save(); this._render();
        });
        footer.add_child(this.pause);
        footer.add_child(this.persist);
        this.mode = this._button('', () => { this.autoPaste = !this.autoPaste; this._render(); });
        footer.add_child(this.mode);
        this.actionManager = new PopupMenu.PopupMenuManager(this);
        box.add_child(footer);
        this.scroll.connect('scroll-event', () => {
            this._hidePreview();
            return Clutter.EVENT_PROPAGATE;
        });
        this.menu.connect('open-state-changed', (_menu, open) => {
            if (open) {
                this.targetWindow = global.display.focus_window;
                this.tab = 'Tout';
                if (this.search.get_text()) this.search.set_text('');
                else this._render();
            } else {
                this._hidePreview();
                this._closeActions();
            }
        });
        this.selection = global.display.get_selection();
        this.selectionId = this.selection.connect('owner-changed', (_selection, type) => {
            if (type === Meta.SelectionType.SELECTION_CLIPBOARD) this._capture();
        });
        this._render();
    }
    _button(label, action) {
        const b = new St.Button({label, style_class: 'pp-button', reactive: true, can_focus: true});
        b.connect('clicked', action);
        return b;
    }
    openAtPointer() {
        if (this.menu.isOpen) { this.menu.close(); return; }
        const [x, y] = global.get_pointer();
        this.anchor.set_position(x, y);
        this.menu.open(BoxPointer.PopupAnimation.NONE);
        // GNOME 46 BoxPointer keeps the popup inside the monitor work area.
        this.menu._boxPointer.setPosition(this.anchor, 0.2);
    }
    _capture() {
        const serial = ++this.serial;
        if (!this.active || this.settings.get_boolean('paused') || Main.sessionMode.isLocked) return;
        const types = this.clipboard.get_mimetypes(CLIP) ?? [];
        // Respect common password-manager hints; applications that don't provide a hint may still be recorded.
        if (types.some(t => /password|secret|concealed|keepass/i.test(t))) return;
        const valid = () => this.active && serial === this.serial && !this.settings.get_boolean('paused') && !Main.sessionMode.isLocked;
        const mime = ['image/png', 'image/jpeg', 'image/webp'].find(m => types.includes(m));
        if (mime) {
            this.clipboard.get_content(CLIP, mime, (_clip, bytes) => {
                if (!valid() || !bytes || bytes.get_size() > MAX_IMAGE) return;
                const data = bytes.get_data();
                this._add(mime, GLib.base64_encode(data), data);
            });
        } else if (types.some(t => t.startsWith('text/plain') || t === 'UTF8_STRING')) {
            this.clipboard.get_text(CLIP, (_clip, value) => {
                if (!valid() || !value || !value.trim() || value.length > MAX_TEXT) return;
                this._add('text/plain', value, new TextEncoder().encode(value));
            });
        }
    }
    _add(mime, data, raw) {
        const id = mime + ':' + GLib.compute_checksum_for_data(GLib.ChecksumType.SHA256, raw);
        this.history.add({id, mime, data, date: Date.now()});
        this._changed();
    }
    _save() {
        try {
            if (!this.settings.get_boolean('persist')) {
                if (Gio.File.new_for_path(PATH).query_exists(null)) Gio.File.new_for_path(PATH).delete(null);
                return;
            }
            GLib.mkdir_with_parents(DIR, 0o700);
            GLib.file_set_contents_full(PATH, new TextEncoder().encode(JSON.stringify(this.history.items)), GLib.FileSetContentsFlags.CONSISTENT, 0o600);
        } catch (e) { console.warn(`Presse-papiers+: ${e.message}`); }
    }
    _changed() { this._save(); if (this.menu.isOpen) this._render(); }
    _select(item, autoPaste = this.autoPaste) {
        const target = this.targetWindow;
        if (item.mime === 'text/plain') this.clipboard.set_text(CLIP, item.data);
        else this.clipboard.set_content(CLIP, item.mime, new GLib.Bytes(GLib.base64_decode(item.data)));
        this.menu.close(BoxPointer.PopupAnimation.NONE);
        if (this.pasteTimer) GLib.source_remove(this.pasteTimer);
        this.pasteTimer = 0;
        const terminal = target && isTerminal(target.get_wm_class(), target.get_gtk_application_id(),
            Shell.WindowTracker.get_default().get_window_app(target)?.get_id());
        const hint = terminal ? 'Copié · Ctrl + Maj + V pour coller' : 'Copié · Ctrl + V pour coller';
        if (!autoPaste || !target) {
            Main.notify('Presse-papiers+', hint);
            return;
        }
        this.pasteTimer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 200, () => {
            this.pasteTimer = 0;
            const serial = this.serial;
            const paste = matches => {
                if (!this.active) return;
                const [, , modifiers] = global.get_pointer();
                const blocked = Clutter.ModifierType.SHIFT_MASK | Clutter.ModifierType.CONTROL_MASK |
                    Clutter.ModifierType.MOD1_MASK | Clutter.ModifierType.SUPER_MASK;
                if (!matches || Main.sessionMode.isLocked || this.menu.isOpen ||
                    global.display.focus_window !== target || this.serial !== serial || (modifiers & blocked)) {
                    Main.notify('Presse-papiers+', hint);
                    return;
                }
                const t = GLib.get_monotonic_time();
                this.keyboard.notify_keyval(t, Clutter.KEY_Control_L, Clutter.KeyState.PRESSED);
                try {
                    if (terminal) this.keyboard.notify_keyval(t, Clutter.KEY_Shift_L, Clutter.KeyState.PRESSED);
                    this.keyboard.notify_keyval(t, Clutter.KEY_v, Clutter.KeyState.PRESSED);
                    this.keyboard.notify_keyval(t, Clutter.KEY_v, Clutter.KeyState.RELEASED);
                } finally {
                    if (terminal) this.keyboard.notify_keyval(t, Clutter.KEY_Shift_L, Clutter.KeyState.RELEASED);
                    this.keyboard.notify_keyval(t, Clutter.KEY_Control_L, Clutter.KeyState.RELEASED);
                }
            };
            if (!this.active || global.display.focus_window !== target) return GLib.SOURCE_REMOVE;
            if (item.mime === 'text/plain') this.clipboard.get_text(CLIP, (_clip, value) => paste(value === item.data));
            else this.clipboard.get_content(CLIP, item.mime, (_clip, bytes) => paste(!!bytes && bytes.get_size() <= MAX_IMAGE && GLib.base64_encode(bytes.get_data()) === item.data));
            return GLib.SOURCE_REMOVE;
        });
    }
    _hidePreview() {
        if (this.previewTimer) GLib.source_remove(this.previewTimer);
        this.previewTimer = 0;
        this.preview?.destroy();
        this.preview = null;
    }
    _preview(body, item) {
        this._hidePreview();
        if (!body.hover || this.actionCard || !this.menu.isOpen) return;
        this.previewTimer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 500, () => {
            this.previewTimer = 0;
            const preview = new St.BoxLayout({vertical: true, style_class: 'pp-preview'});
            this.preview = preview;
            if (item.mime === 'text/plain') {
                const text = item.data.length > 1200 ? item.data.slice(0, 1200) + '…' : item.data;
                const label = new St.Label({text, x_expand: true, y_expand: true});
                label.clutter_text.single_line_mode = false;
                label.clutter_text.line_wrap = true;
                label.clutter_text.line_wrap_mode = Pango.WrapMode.WORD_CHAR;
                label.clutter_text.ellipsize = Pango.EllipsizeMode.NONE;
                label.clip_to_allocation = true;
                preview.add_child(label);
            } else {
                preview.add_child(this._image(item, 240));
            }
            Main.uiGroup.add_child(preview);
            const [x] = this.menu.actor.get_transformed_position();
            const [width] = this.menu.actor.get_transformed_size();
            const area = Main.layoutManager.getWorkAreaForMonitor(Main.layoutManager.findIndexForActor(body));
            const [, w] = preview.get_preferred_width(-1);
            const node = preview.get_theme_node();
            const [, natural] = preview.get_first_child().get_preferred_height(node.adjust_for_width(w));
            const limit = 320 * St.ThemeContext.get_for_stage(global.stage).scale_factor;
            const height = Math.min(natural, limit);
            const h = height + node.get_padding(St.Side.TOP) + node.get_padding(St.Side.BOTTOM);
            if (natural > limit && item.mime === 'text/plain') {
                const label = preview.get_first_child();
                label.clutter_text.ellipsize = Pango.EllipsizeMode.END;
                label.set_height(height);
            }
            preview.set_size(w, h);

            const right = x + width + 6;
            const left = x - w - 6;
            const px = right + w <= area.x + area.width ? right : left;
            const [, rowY] = body.get_transformed_position();
            preview.set_position(Math.max(area.x, px), Math.max(area.y, Math.min(rowY, area.y + area.height - h)));
            return GLib.SOURCE_REMOVE;
        });
    }
    _image(item, size) {
        const bytes = new GLib.Bytes(GLib.base64_decode(item.data));
        return new St.Icon({gicon: Gio.BytesIcon.new(bytes), icon_size: size, x_expand: true});
    }
    _closeActions() {
        if (!this.actionMenu) return;
        this.actionMenu.close(BoxPointer.PopupAnimation.NONE);
        this.actionMenu.destroy();
        this.actionMenu = null;
    }
    _toggleActions(card, item, more) {
        const same = this.actionCard === card;
        this._hidePreview();
        this._closeActions();
        if (same) return;

        // GNOME flips the popover when the monitor ends beside the button.
        const menu = new PopupMenu.PopupMenu(more, 0.5, St.Side.LEFT);
        this.actionMenu = menu;
        menu.actor.add_style_class_name('pp-actions');
        const ink = more.get_theme_node().get_foreground_color();
        if (ink.red + ink.green + ink.blue > 382) menu.actor.add_style_class_name('pp-dark');
        Main.uiGroup.add_child(menu.actor);
        menu.actor.hide();
        this.actionManager.addMenu(menu);
        menu.connect('open-state-changed', (_menu, open) => {
            this.actionCard = open ? card : null;
            if (open) {
                card.add_style_pseudo_class('selected');
                more.add_style_pseudo_class('checked');
            } else {
                card.remove_style_pseudo_class('selected');
                more.remove_style_pseudo_class('checked');
            }
        });

        menu.addAction('Coller', () => this._select(item, true), 'edit-paste-symbolic');
        menu.addAction('Copier', () => this._select(item, false), 'edit-copy-symbolic');
        menu.addAction(item.pinned ? 'Détacher' : 'Épingler', () => {
            this.history.toggle(item.id);
            this._changed();
        }, item.pinned ? 'non-starred-symbolic' : 'starred-symbolic');
        menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        const remove = menu.addAction('Supprimer', () => {
            this.history.remove(item.id);
            this._changed();
        }, 'edit-delete-symbolic');
        remove.add_style_class_name('pp-delete');
        menu.open(BoxPointer.PopupAnimation.FADE);
    }
    _render() {
        this._hidePreview();
        this._closeActions();
        for (const [name, button] of this.tabs)
            button.set_style_pseudo_class(this.tab === name ? 'checked' : null);
        this.list.destroy_all_children();
        const items = this.history.search(this.search.get_text(), this.tab);
        this.visibleItems = items;
        this.rows = [];
        this.status.set_text(`${items.length} résultat${items.length > 1 ? 's' : ''}  · ${this.autoPaste ? 'Entrée ou clic pour coller' : 'Clic puis Ctrl + V'}`);
        this.mode.set_label(this.autoPaste ? 'Coller' : 'Copier');
        this.scroll.set_height(Math.min(340, Math.max(76, items.length * 70)));
        this.pause.set_label(this.settings.get_boolean('paused') ? '▶ Reprendre' : 'Ⅱ Pause');
        this.persist.set_label(this.settings.get_boolean('persist') ? 'Stockage : actif' : 'Stockage : session');
        if (!items.length) this.list.add_child(new St.Label({text: this.history.items.length ? 'Aucun résultat dans cet onglet.' : 'Copiez du texte ou une image pour commencer.', style_class: 'pp-empty'}));
        for (const [index, item] of items.entries()) {
            const card = new St.BoxLayout({style_class: 'pp-card'});
            const body = new St.Button({style_class: 'pp-body', x_expand: true, can_focus: true});
            const content = new St.BoxLayout({style_class: 'pp-content', x_expand: true});
            const kind = category(item);
            if (kind === 'Images') {
                content.add_child(this._image(item, 40));
                body.accessible_name = 'Image';
            } else {
                content.add_child(new St.Icon({icon_name: kind === 'Liens' ? 'insert-link-symbolic' : 'text-x-generic-symbolic',
                    icon_size: 18, style_class: 'pp-kind'}));
                const label = new St.Label({text: item.data.slice(0, 250).replace(/\s+/g, ' '),
                    x_expand: true, y_align: Clutter.ActorAlign.CENTER});
                content.add_child(label);
            }
            body.set_child(content);
            body.button_mask = St.ButtonMask.ONE | St.ButtonMask.THREE;
            body.connect('clicked', (_actor, button) => {
                if (button === 3) this._toggleActions(card, item, more);
                else this._select(item);
            });
            body.connect('notify::hover', () => this._preview(body, item));
            body.connect('key-press-event', (_body, event) => {
                const key = event.get_key_symbol();
                if (key === Clutter.KEY_Menu || (key === Clutter.KEY_F10 &&
                    (event.get_state() & Clutter.ModifierType.SHIFT_MASK))) {
                    this._toggleActions(card, item, more);
                    return Clutter.EVENT_STOP;
                }
                if (key === Clutter.KEY_Up) {
                    (this.rows[index - 1] ?? this.search.clutter_text).grab_key_focus();
                    return Clutter.EVENT_STOP;
                }
                if (key === Clutter.KEY_Down && this.rows[index + 1]) {
                    this.rows[index + 1].grab_key_focus();
                    return Clutter.EVENT_STOP;
                }
                if (key === Clutter.KEY_Return || key === Clutter.KEY_KP_Enter) {
                    this._select(item);
                    return Clutter.EVENT_STOP;
                }
                return Clutter.EVENT_PROPAGATE;
            });
            this.rows.push(body);
            card.add_child(body);
            const star = this._button(item.pinned ? '★' : '☆', () => { this.history.toggle(item.id); this._changed(); });
            star.accessible_name = item.pinned ? 'Détacher' : 'Épingler';
            star.style_class = item.pinned ? 'pp-icon pp-star' : 'pp-icon';
            card.add_child(star);
            const more = this._button('⋯', () => this._toggleActions(card, item, more));
            more.accessible_name = 'Actions';
            more.style_class = 'pp-icon';
            more.y_align = Clutter.ActorAlign.CENTER;
            card.add_child(more);
            this.list.add_child(card);
        }
    }
    destroy() {
        this._closeActions();
        this._hidePreview();
        this.active = false;
        this.serial++;
        if (this.pasteTimer) GLib.source_remove(this.pasteTimer);
        this.pasteTimer = 0;
        this.anchor?.destroy();
        this.keyboard = null;
        if (this.selectionId) this.selection.disconnect(this.selectionId);
        super.destroy();
    }
});

export default class ClipboardExtension extends Extension {
    enable() {
        this.panel = new ClipboardPanel(this.getSettings());
        Main.panel.addToStatusArea(this.uuid, this.panel);
        // Let the menu manager save the previous focus before focusing search.
        this.panel.menu.connect('open-state-changed', (_menu, open) => {
            if (open) this.panel.search.clutter_text.grab_key_focus();
        });
        Main.wm.addKeybinding('open-history', this.panel.settings, Meta.KeyBindingFlags.NONE, Shell.ActionMode.NORMAL, () => this.panel.openAtPointer());
    }
    disable() {
        Main.wm.removeKeybinding('open-history');
        this.panel?.destroy();
        this.panel = null;
    }
}
