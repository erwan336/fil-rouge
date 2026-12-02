# À la découverte d’Abidjan

Jeu de carte 3D, simple et tout public, sur deux villes de Côte d'Ivoire : **Abidjan** (10 communes) et **Daloa** (22 quartiers).
Le choix de la ville se fait sur l'accueil (adresse avec `#daloa` pour ouvrir directement Daloa).

## Accueil : centre de contrôle en direct

Survoler une commune (ou la toucher sur téléphone) fait passer tout le tableau de bord sur cette commune : fiche, météo, vent, humidité et qualité de l'air mesurés à son emplacement.

Fond satellite sombre, anneaux animés sur les 10 communes, fiche de la commune surveillée, et données **en direct 24 h/24** (gratuites, sans clé) : heure d'Abidjan, météo, vent, humidité, lever et coucher du soleil, qualité de l'air (PM2,5), état de la mer à Port-Bouët (Open-Meteo). Un journal affiche les mises à jour et les alertes (vent fort, pluie, chaleur, air médiocre, mer agitée).

Trafic routier **réel** : optionnel, avec une clé gratuite TomTom à coller dans `js/config.js`. Sans clé, la circulation affichée est une simulation.

## Grand Prix d'Abidjan (course de karts, Abidjan seulement)

Deux circuits tracés sur de vraies rues, en 3D (Three.js) :

- **Circuit du Plateau** (2,6 km) : technique, dans le quartier des affaires, avec une épingle.
- **Circuit des Deux Ponts** (4,2 km) : rapide, traverse la lagune par les ponts Félix-Houphouët-Boigny et Général-de-Gaulle.

Choix du circuit, de la difficulté et du nombre de tours, 12 pilotes, feux de départ, 7 adversaires, drift (Espace) avec mini-turbo, bonus « gnamakoudji » (E), aspiration derrière un kart, remise en piste (R), pause (Échap), feux d'artifice à la victoire, record par circuit. Clavier ZQSD, WASD ou flèches ; souris ou doigt (maintenir et viser) ; boutons tactiles sur téléphone.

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
js/course.js             le Grand Prix d'Abidjan, course de karts (règles, tableau de bord)
js/course3d.js           le décor et les karts en vraie 3D (Three.js)
js/icons.js              icônes dessinées (trait fin, style instrument de cartographie)
js/config.js             réglages (clé TomTom et compteur de visites GoatCounter, optionnels)
js/visites.js            compteur de visites GoatCounter (actif seulement si un nom est mis dans js/config.js)
js/abidjan-communes.js   contours des 10 communes
data/communes-abidjan.geojson   les mêmes contours au format GeoJSON
data/batiments-abidjan.geojson  14 670 bâtiments dont le type est connu (OpenStreetMap)
js/daloa.js              réglages de Daloa (missions, aéroport, textes)
js/daloa-quartiers.js    zones des 22 quartiers de Daloa
data/quartiers-daloa.geojson   les mêmes zones au format GeoJSON
data/batiments-daloa.geojson   659 bâtiments typés de Daloa (OpenStreetMap)
```

## Daloa : des zones approximatives

OpenStreetMap ne donne que des **points** pour les quartiers de Daloa, pas leurs contours. Le jeu trace donc des **polygones de Thiessen** : chaque endroit est rattaché au point de quartier le plus proche, dans la commune de Daloa et à moins de 1,6 km d'un quartier. Les limites sont donc approximatives.

## Bus SOTRA et itinéraires

Bouton « Bus SOTRA » : 112 lignes réelles et 5 845 arrêts nommés (OpenStreetMap, `data/sotra.json`), filtre par commune, lignes listées par commune, itinéraire d'une seule ligne. **Itinéraire** : on touche un départ et une arrivée, le site propose la marche et une ou deux lignes SOTRA (temps estimé). Les bus qui roulent sont **simulés**.

## Vie quotidienne

Bouton « Vie quotidienne » (`js/ville.js`, `data/ville.json`) : santé, pharmacies, écoles, universités, marchés, banques, gares routières et taxis, bateaux-bus (STL, SOTRA, Citrans) et débarcadères. La fiche de chaque commune donne le nombre de services et un indicateur « accès aux services » (services essentiels et arrêts de bus par km², classement sur 10).

## Données et outils

- Carte 3D : [MapLibre GL JS](https://maplibre.org/) (libre) et tuiles [OpenFreeMap](https://openfreemap.org/) (gratuites, sans clé).
- Course en 3D : [Three.js](https://threejs.org/) (libre).
- Données en direct : [Open-Meteo](https://open-meteo.com/) (météo, air, mer).
- Fond satellite : imagerie © Esri, Maxar, Earthstar Geographics (Esri World Imagery).
- Contours des communes, routes, eau et bâtiments : © contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).
- Le jeu a besoin d'Internet pour le fond de carte ; sans connexion, les contours des communes restent jouables.
