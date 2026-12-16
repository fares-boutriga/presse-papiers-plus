# Presse-papiers+ V3 — GNOME 46

Extension native GNOME, sans serveur ni dépendance supplémentaire.

## Installation

Téléchargez et décompressez le code source, puis exécutez ces commandes à la racine du projet.

```bash
zip -q presse-papiers-plus.zip extension.js history.js metadata.json stylesheet.css schemas/*.xml
gnome-extensions install --force presse-papiers-plus.zip
```

Déconnectez-vous puis reconnectez-vous. Si Super+V ouvre les notifications, vous pouvez modifier ce raccourci. Pour libérer ce raccourci tout en gardant Super+M pour les notifications :

```bash
gsettings get org.gnome.shell.keybindings toggle-message-tray
gsettings set org.gnome.shell.keybindings toggle-message-tray "['<Super>m']"
gnome-extensions enable presse-papiers-plus@clipboard-manager
```

Si nécessaire, l'icône du presse-papiers dans la barre du haut permet également d'ouvrir l'historique.

## Utilisation

- Copier du texte ou une image, puis ouvrir Super+V près du pointeur.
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
gsettings reset org.gnome.shell.keybindings toggle-message-tray
```

Pour supprimer l’historique enregistré, passez en mode session avant la désinstallation.
