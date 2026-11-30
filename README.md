# Abidjan Quest

Jeu de carte 3D, simple et tout public, sur les **10 communes d'Abidjan** (Abobo, Adjamé, Attécoubé, Cocody,
Koumassi, Marcory, Plateau, Port-Bouët, Treichville, Yopougon).

## Les 3 modes

- **🎯 Trouve la commune** : un nom s'affiche, il faut toucher la commune sur la carte. Plus on est rapide, plus on gagne de points ; série de bonnes réponses = bonus.
- **🚁 Vue du ciel** : la caméra survole un quartier en 3D, il faut deviner la commune parmi 4 choix.
- **🧭 Explorer** : balade libre, fiche de chaque commune (superficie calculée par le SIG), outil « Mesurer » pour les distances.

Un indice est disponible à chaque manche (−30 points). Le meilleur score est gardé dans le navigateur.

## Structure

```
index.html               le jeu
css/abidjan.css          style « SIG néon »
js/abidjan.js            logique du jeu et style de la carte
js/abidjan-communes.js   contours des 10 communes
data/communes-abidjan.geojson   les mêmes contours au format GeoJSON
fil-rouge.html           l'ancien jeu « Fil Rouge » (journée SHS du Centre Léon Bérard), toujours jouable
```

## Données et outils

- Carte 3D : [MapLibre GL JS](https://maplibre.org/) (libre) et tuiles [OpenFreeMap](https://openfreemap.org/) (gratuites, sans clé).
- Contours des communes, routes, eau et bâtiments : © contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).
- Le jeu a besoin d'Internet pour le fond de carte ; sans connexion, les contours des communes restent jouables.
