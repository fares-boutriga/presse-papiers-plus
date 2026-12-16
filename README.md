# Presse-papiers+ — Linux Clipboard Manager for GNOME Shell

Find a link you copied earlier, reuse a screenshot or paste a saved snippet without leaving your current app. Presse-papiers+ is a GNOME Shell extension that keeps a searchable clipboard history of text, links and images on your Linux desktop.

Open the clipboard icon in the top bar, type a few words and press **Enter** to paste. Pin frequently used items, preview images on hover and pause capture before copying sensitive text.

**GNOME Shell 46** · **French interface** · [Guide en français](README.fr.md)

## [⬇ Download Presse-papiers+ for GNOME 46 (.zip)](https://github.com/fares-boutriga/presse-papiers-plus/releases/latest/download/presse-papiers-plus.zip)

Keep the ZIP file intact. Open a terminal in the folder where you saved it and run

```bash
gnome-extensions install --force presse-papiers-plus.zip
```

Sign out and back in, then enable **Presse-papiers+** in the Extensions app or run

```bash
gnome-extensions enable presse-papiers-plus@clipboard-manager
```

The GitHub ZIP includes **Super + V** for quick access. [If notifications open instead](#if-super--v-opens-notifications), use the clipboard icon in the top bar or change the shortcut.

![Presse-papiers+ on GNOME Shell showing clipboard history, search, favorites and paste actions](aperçu-menu.png)

## Using the clipboard

1. Copy some text, a link or an image. Place the cursor where you want to paste.
2. Click the clipboard icon in the top bar or press **Super + V** if configured.
3. Type to filter the current tab. Use **↑** and **↓** to move through matches, then press **Enter** or click a result.

| Control | What it does |
| --- | --- |
| Tout · Textes · Images · Liens · Favoris | Show all items, text, images, standalone HTTP(S) links or favorites. |
| Hover | Preview long text or enlarge an image after half a second. |
| ★ | Pin an item so it stays at the top and survives clearing. |
| ⋯ · Right-click · Shift + F10 | Paste, copy, pin, unpin or delete the selected item. Escape closes the menu. |
| Coller / Copier | Switch between direct paste and copying for manual paste. |
| Pause | Temporarily stop recording new items. |
| Effacer | Clear all unpinned items across every tab. |

Direct paste uses **Ctrl + V**, or **Ctrl + Shift + V** in recognized terminals such as GNOME Terminal. If your application uses a different shortcut, choose **Copier** and paste manually. The extension cancels automatic paste if the active window or clipboard contents change before the shortcut is sent.

## If Super + V opens notifications

You can keep using the top bar icon. To use the shortcut instead, first record your current notification shortcuts, then assign notifications to **Super + M** only. The second command replaces the existing list.

```bash
gsettings get org.gnome.shell.keybindings toggle-message-tray
gsettings set org.gnome.shell.keybindings toggle-message-tray "['<Super>m']"
```

### Optional shortcut for the GNOME Extensions build

The GNOME Extensions package starts with no keyboard shortcut. If **Super + V** is available, you can assign it with `dconf`.

```bash
dconf write /org/gnome/shell/extensions/presse-papiers-plus/open-history "['<Super>v']"
```

## Privacy and storage

**Saved history is unencrypted.** History is stored locally by default. Switch **Stockage** to session mode to remove the saved file and keep history in memory. Deleting the file does not guarantee secure erasure.

Capture pauses while the screen is locked. The extension skips some clipboard formats marked as sensitive, but applications may copy secrets as ordinary text. Pause capture before copying passwords or access tokens.

History normally holds up to 100 items or roughly 24 MiB. Pinned items can exceed these limits. Each text entry is limited to 200,000 characters. PNG, JPEG and WebP images are limited to 3 MiB each.

## Development

Run the history and terminal detection tests with GJS and validate the settings schema.

```bash
gjs -m tests/history.js
glib-compile-schemas --strict --dry-run schemas
```

To build the GNOME Extensions submission ZIP, run `python3 package-gnome.py`. The script declares clipboard access, leaves version numbering to GNOME and removes the default shortcut in the packaged settings schema.

When reporting a bug, include your GNOME Shell version, session type and steps to reproduce it. Use sample clipboard contents in screenshots.

## Uninstall

Switch to session storage first if you want to delete saved history. Then run the following commands.

```bash
gnome-extensions disable presse-papiers-plus@clipboard-manager
gnome-extensions uninstall presse-papiers-plus@clipboard-manager
```

If you changed the notification shortcut, restore the value you recorded during installation.

## License

Copyright 2026 Presse-papiers+ contributors. Licensed under the [Apache License, Version 2.0](LICENSE).
