# Presse-papiers+ — Gestionnaire de presse-papiers Linux pour GNOME Shell

Retrouvez un lien copié hier, réutilisez une capture d’écran ou collez un extrait de texte sans quitter votre application. Cette extension GNOME Shell conserve sur votre ordinateur un historique consultable des textes, liens et images copiés.

Cliquez sur l’icône du presse-papiers dans la barre du haut, tapez quelques mots puis appuyez sur **Entrée** pour coller. Le ZIP GitHub permet aussi d’ouvrir l’historique avec **Super + V**.

**GNOME Shell 46** · **Interface en français** · [English guide](README.md)

## [⬇ Télécharger Presse-papiers+ pour GNOME 46 (.zip)](https://github.com/fares-boutriga/presse-papiers-plus/releases/latest/download/presse-papiers-plus.zip)

Gardez le ZIP intact. Ouvrez un terminal dans le dossier où vous avez enregistré le fichier et exécutez la commande suivante.

```bash
gnome-extensions install --force presse-papiers-plus.zip
```

Déconnectez-vous puis reconnectez-vous. Activez **Presse-papiers+** dans l’application Extensions ou exécutez cette commande.

```bash
gnome-extensions enable presse-papiers-plus@clipboard-manager
```

## Si Super + V ouvre les notifications

Utilisez l’icône du presse-papiers dans la barre du haut ou réservez **Super + M** aux notifications. Notez la valeur renvoyée par la première commande avant de la remplacer avec la seconde.

```bash
gsettings get org.gnome.shell.keybindings toggle-message-tray
gsettings set org.gnome.shell.keybindings toggle-message-tray "['<Super>m']"
```

### Raccourci facultatif pour la version GNOME Extensions

Le paquet destiné à GNOME Extensions ne définit aucun raccourci par défaut. Si **Super + V** est disponible, vous pouvez l’attribuer avec `dconf`.

```bash
dconf write /org/gnome/shell/extensions/presse-papiers-plus/open-history "['<Super>v']"
```

## Utilisation

![Historique du presse-papiers sous GNOME avec recherche, favoris et menu de collage](aperçu-menu.png)

- Copier du texte ou une image, puis ouvrir l’historique depuis la barre du haut ou avec Super+V si le raccourci est activé.
- Rechercher, utiliser les flèches haut/bas et Entrée, ou cliquer pour coller directement dans la fenêtre précédente. Si le focus ou le contenu du presse-papiers a changé, le collage automatique est annulé.
- Basculer le bouton Coller/Copier pour choisir entre collage direct et copie dans le presse-papiers. Les terminaux reconnus, dont GNOME Terminal et Console, utilisent Ctrl+Maj+V. Pour les raccourcis personnalisés ou les terminaux intégrés à un éditeur, utiliser Copier.
- Étoile pour épingler ou détacher. Effacer supprime tous les éléments non épinglés, même hors du filtre actif.
- Filtrer par onglet (Tout, Textes, Images, Liens, Favoris). Une adresse HTTP ou HTTPS seule est classée dans Liens. La recherche filtre l’onglet actif.
- Survoler un élément pendant une demi-seconde pour afficher un extrait ou agrandir une image.
- Le bouton ⋯, le clic droit ou Maj+F10 sur un élément ouvre un menu à côté de la ligne. Choisir Coller, Copier, Épingler ou Détacher, ou Supprimer. Échap referme le menu et laisse l’historique ouvert.
- Pause : suspendre la capture. Stockage : désactiver la persistance sur disque sans perdre l'historique de la session.
- Les textes sont limités à 200 000 caractères et les images à 3 Mio. Historique limité à 100 éléments / 24 Mio environ, hors éléments épinglés.

## Confidentialité

L'historique reste exclusivement sur l'ordinateur, dans un fichier privé non chiffré. Les données sensibles sans indication de confidentialité peuvent être conservées comme tout autre texte : utilisez Pause avant de copier un mot de passe, puis supprimez toute entrée sensible. L'historique ne capture pas pendant le verrouillage de session. Désactiver le stockage supprime le fichier d'historique, mais ne garantit pas son effacement physique du disque.

## Désinstallation

```bash
gnome-extensions disable presse-papiers-plus@clipboard-manager
gnome-extensions uninstall presse-papiers-plus@clipboard-manager
```

Pour supprimer l’historique enregistré, passez en mode session avant la désinstallation.
