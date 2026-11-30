# Abidjan Quest

Jeu de carte 3D, simple et tout public, sur les **10 communes d'Abidjan** (Abobo, Adjamé, Attécoubé, Cocody,
Koumassi, Marcory, Plateau, Port-Bouët, Treichville, Yopougon).

## Accueil : centre de contrôle en direct

Fond satellite sombre, anneaux animés sur les 10 communes, fiche de la commune surveillée, et données **en direct 24 h/24** (gratuites, sans clé) : heure d'Abidjan, météo, vent, humidité, lever et coucher du soleil, qualité de l'air (PM2,5), état de la mer à Port-Bouët (Open-Meteo). Un journal affiche les mises à jour et les alertes (vent fort, pluie, chaleur, air médiocre, mer agitée).

Trafic routier **réel** : optionnel, avec une clé gratuite TomTom à coller dans `js/config.js`. Sans clé, la circulation affichée est une simulation.

## Les 4 modes

- **🎯 Trouve la commune** : un nom s'affiche, il faut toucher la commune sur la carte. Plus on est rapide, plus on gagne de points ; série de bonnes réponses = bonus.
- **✈️ Survol en avion** : un avion décolle de l'aéroport FHB, survole un quartier en 3D ; il faut deviner la commune parmi 4 choix.
- **🕵️ Missions** : retrouver un lieu célèbre (cathédrale, pont, stade, marché…) grâce à des pistes ; 3 essais, avec « chaud / froid », la distance et la direction.
- **🧭 Explorer** : balade libre, fiche de chaque commune (superficie calculée par le SIG), bulle d'information sur les bâtiments, outil « Mesurer ».

Bouton ☀️ / 🌙 : mode clair ou sombre. Bouton 🛰️ : fond satellite (imagerie Esri). Bouton 🚦 : circulation animée (voitures lumineuses sur les grandes routes, colorées par type de voie). Bouton 🎨 : légende des bâtiments par type (habitat, commerces, industrie, écoles, santé, culte, administration, chantiers), chaque type peut être allumé ou éteint.

Un indice est disponible à chaque manche (−30 points). Le meilleur score est gardé dans le navigateur.

## Structure

```
index.html               le jeu
css/abidjan.css          style « SIG néon »
js/abidjan.js            logique du jeu et style de la carte
js/abidjan-live.js       page d'accueil « centre de contrôle » et données en direct
js/icons.js              icônes dessinées (trait fin, style instrument de cartographie)
js/config.js             réglages (clé TomTom optionnelle)
js/abidjan-communes.js   contours des 10 communes
data/communes-abidjan.geojson   les mêmes contours au format GeoJSON
data/batiments-abidjan.geojson  14 670 bâtiments dont le type est connu (OpenStreetMap)
```

## Données et outils

- Carte 3D : [MapLibre GL JS](https://maplibre.org/) (libre) et tuiles [OpenFreeMap](https://openfreemap.org/) (gratuites, sans clé).
- Données en direct : [Open-Meteo](https://open-meteo.com/) (météo, air, mer).
- Fond satellite : imagerie © Esri, Maxar, Earthstar Geographics (Esri World Imagery).
- Contours des communes, routes, eau et bâtiments : © contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).
- Le jeu a besoin d'Internet pour le fond de carte ; sans connexion, les contours des communes restent jouables.
