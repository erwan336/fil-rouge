/* ===== Version anglaise (bouton FR / EN) =====
   Le site est écrit en français. En anglais, chaque texte affiché est remplacé à la volée
   (y compris ceux qui apparaissent plus tard) grâce au dictionnaire ci-dessous.
   Les noms de lieux et de lignes restent en français. */
(() => {
  let lang = 'fr'; try { lang = localStorage.getItem('aq-lang') || 'fr'; } catch (e) { /* rien */ }
  window.AQ_LANG = lang;

  const D = {
    'Cookies de statistiques': 'Statistics cookies', 'Refuser': 'Decline', 'Accepter': 'Accept', 'Supprimer mon compte': 'Delete my account', 'Supprimer définitivement': 'Delete permanently', 'Supprimer définitivement votre compte ?': 'Permanently delete your account?',
    'Acceptez-vous que Google Analytics compte les visites ? Cela nous aide à améliorer l’application. Tout fonctionne aussi si vous refusez.': 'Do you allow Google Analytics to count visits? It helps us improve the app. Everything also works if you decline.',
    "À la découverte d'": 'Discover ', 'Commune': 'District', 'Toutes les communes': 'All districts', 'Communes': 'Districts', 'Quartiers': 'Areas', 'Tous les quartiers': 'All areas', 'Quartier': 'Area',
    'Fond de carte': 'Base map', 'Imagerie réelle': 'Real imagery', 'Plan clair': 'Light map', "Fond blanc d'atlas": 'White atlas background', 'Atlas ivoirien': 'Ivorian atlas',
    'Carte papier aux couleurs du pays': "Paper map in the country's colours", 'Plan sombre': 'Dark map', 'Nuit lagunaire': 'Lagoon night', 'Lagune de nuit': 'Lagoon by night', 'Classification satellite': 'Satellite classification', 'Occupation du sol': 'Land cover', 'Eau': 'Water', 'Lagune, mer, fleuves': 'Lagoon, sea, rivers', 'Arbres et forêts': 'Trees and forests', 'Mangroves': 'Mangroves', 'Zones humides': 'Wetlands', 'Marais, herbes inondées': 'Marshes, flooded grass', 'Arbustes': 'Shrubs', 'Broussailles, jachères': 'Scrub, fallow land', 'Forêts, plantations arborées': 'Forests, tree plantations', 'Prairies, pelouses': 'Grassland, lawns', 'Savane et herbes': 'Savanna and grass', 'Cultures': 'Crops', 'Champs, maraîchage': 'Fields, market gardens', 'Bâti': 'Built-up', 'Maisons, routes, port, zones aménagées': 'Houses, roads, port, developed areas', 'Sol nu': 'Bare ground', 'Sable, terre, chantiers': 'Sand, soil, building sites', 'Occupation du sol affichée': 'Land cover shown', 'Évolution de la ville': 'City growth', 'Le bâti de 2000 à 2025, tous les 5 ans': 'Built-up areas 2000 to 2025, every 5 years', 'Déjà bâti en 2000': 'Already built in 2000', 'Évolution de la ville affichée': 'City growth shown', 'Évolution de la ville masquée': 'City growth hidden', 'Indice de végétation': 'Vegetation index', 'NDVI : quantité de verdure': 'NDVI: amount of greenery', 'Sol nu, bâti': 'Bare, built-up', 'Herbes, jardins': 'Grass, gardens', 'Forêt dense': 'Dense forest', 'Indice de végétation affiché': 'Vegetation index shown', 'Indice de végétation masqué': 'Vegetation index hidden', 'Occupation du sol masquée': 'Land cover hidden', 'Routes dorées, ville éclairée': 'Golden roads, city lights',
    'Trouve la commune': 'Find the district', 'Trouve le quartier': 'Find the area', 'Indice': 'Hint', 'Piste suivante': 'Next clue', 'Suivant': 'Next', 'Précédent': 'Previous',
    'Légende · bâtiments': 'Legend · buildings', "Touche une ligne pour l'afficher ou la masquer.": 'Tap a row to show or hide it.', 'Habitat': 'Housing', 'Commerces et bureaux': 'Shops and offices',
    'Industrie et entrepôts': 'Industry and warehouses', 'Écoles et universités': 'Schools and universities', 'Santé': 'Health', 'Églises et mosquées': 'Churches and mosques', 'Administration': 'Government',
    'En construction': 'Under construction', 'Autres bâtiments (type inconnu)': 'Other buildings (unknown type)', 'Types déclarés dans OpenStreetMap. Zoome pour voir les volumes.': 'Types from OpenStreetMap. Zoom in to see the 3D volumes.',
    'Mesurer': 'Measure', 'Volumes': '3D', 'Noms': 'Names', 'Recentrer': 'Recenter', 'En direct': 'Live', 'Météo': 'Weather', 'Vent': 'Wind', 'Humidité': 'Humidity', 'Médiocre': 'Poor', 'Mauvais': 'Bad', 'Bon': 'Good', 'Moyen': 'Fair',
    'Soleil': 'Sun', 'Visites': 'Visits', 'Replier': 'Fold', 'Déplier': 'Unfold', 'Commune observée': 'District in view', 'Relevé en cours': 'Measuring', 'Superficie': 'Area', 'Taille': 'Size', 'Bâtiments typés': 'Typed buildings', 'Position': 'Position',
    'Santé · pharmacies': 'Health · pharmacies', 'Écoles · marchés': 'Schools · markets', 'Arrêts de bus': 'Bus stops', 'Accès aux services': 'Access to services', 'faible': 'low', 'moyen': 'average', 'bon': 'good', 'élevé': 'high',
    'Capteurs': 'Sensors', 'Trafic': 'Traffic', 'Journal de bord': 'Logbook', 'Tout': 'All', 'Alertes': 'Alerts', 'Infos': 'Info', 'Ville': 'City', 'VILLE': 'CITY',
    "Atlas d'exploration · Lagune Ébrié": 'Exploration atlas · Ébrié Lagoon', "Un nom s'affiche : touche la commune sur la carte.": 'A name appears: tap that district on the map.', "Un nom s'affiche : touche la bonne commune.": 'A name appears: tap the right district.',
    'Pas encore de record': 'No record yet', 'Missions': 'Missions', "Retrouve un lieu célèbre à l'aide des pistes.": 'Find a famous place using the clues.', "Grand Prix d'Abidjan": 'Abidjan Grand Prix',
    'Course de voitures sur quatre circuits, dans les vraies rues, jusqu’à la Basilique de Yamoussoukro.': 'Car racing on four circuits in the real streets, up to the Yamoussoukro Basilica.', 'Explorer': 'Explore', 'Carte libre, fiches, mesures de distance.': 'Free map, fact sheets, distance measuring.', 'Carte libre, fiches et mesures de distance.': 'Free map, fact sheets and distance measuring.',
    'Sans chrono': 'No timer', 'Partie terminée': 'Game over', 'Rejouer': 'Play again', 'Accueil': 'Home', 'Fond de carte indisponible (pas d\'Internet ?) : le jeu continue avec les contours des communes.': 'Base map unavailable (no Internet?): the game continues with district outlines.',
    'Transports & itinéraires': 'Transport & routes', 'Coche les communes : seules les lignes qui y passent restent affichées. Bus simulés.': 'Tick districts: only the lines through them stay on the map. Simulated buses.',
    'Itinéraire': 'Route', '+ Maison': '+ Home', '+ Travail': '+ Work', '+ École': '+ School', 'Maison': 'Home', 'Travail': 'Work', 'École': 'School', 'Effacer': 'Clear', 'Y aller': 'Go there', 'Localisation…': 'Locating…', 'Ma position': 'My location', "L'auteur": 'The author', "Ce projet est personnel. Une collaboration, une question, un retour plus long ? Écrivez-moi directement.": 'This is a personal project. A collaboration, a question, longer feedback? Write to me directly.', 'Liens bientôt disponibles.': 'Links coming soon.', 'La carte en 3D': 'The 3D map', 'Bâtiments en relief, routes, lignes de bus et lieux utiles. Touchez pour explorer.': 'Buildings in 3D, roads, bus lines and useful places. Tap to explore.', 'Dix communes, dix ambiances. Touchez-en une pour la découvrir sur la carte.': 'Ten districts, ten different vibes. Tap one to explore it on the map.', "Guide gratuit · Côte d'Ivoire": 'Free guide · Côte d’Ivoire', 'Se déplacer à Abidjan,': 'Getting around Abidjan,', 'simplement.': 'made simple.', "Gbaka, wôrô-wôrô, bus SOTRA ou bateau-bus : dites-nous où vous allez, on vous montre comment y aller. Besoin d'une pharmacie ou d'un marché ? On trouve le plus proche.": 'Gbaka, wôrô-wôrô, SOTRA bus or water bus: tell us where you are going and we will show you how to get there. Need a pharmacy or a market? We will find the nearest one.', 'Bus, gbaka, taxi': 'Bus, gbaka, taxi', 'Gares routières': 'Bus stations', 'Tous les services': 'All services', 'Près de chez vous': 'Near you', 'Hôpitaux, cliniques': 'Hospitals, clinics', 'Grands marchés': 'Main markets', 'Écoles, universités': 'Schools, universities', 'Sur la lagune': 'On the lagoon', 'Tous droits réservés': 'All rights reserved', 'Confidentialité': 'Privacy', 'Lignes de bus SOTRA': 'SOTRA bus lines', 'Tout cocher': 'Select all', 'Tout décocher': 'Unselect all', 'Voir les lignes': 'Show lines',
    'Vie quotidienne': 'Daily life', 'Coche ce que tu veux voir sur la carte. Données OpenStreetMap : certains lieux peuvent manquer.': 'Tick what you want to see on the map. OpenStreetMap data: some places may be missing.',
    'Transports': 'Transport', 'Lignes de bus SOTRA': 'SOTRA bus lines', 'itinéraires': 'routes', 'Réseaux de transport': 'Transport networks', 'gbaka, wôrô-wôrô, monbus, bateaux': 'gbaka, wôrô-wôrô, monbus, boats', 'Afficher la liste des réseaux': 'Show the list of networks',
    'Source :': 'Source:', '(data354-CI, Licence Ouverte) · tracés indicatifs.': '(data354-CI, Open Licence) · approximate paths.', 'Jeux': 'Games', 'Carte': 'Map', 'Lignes': 'Lines', 'Akwaba !': 'Akwaba!',
    'Départ': 'From', 'Destination': 'To', 'Arrivée': 'To', 'Chercher': 'Search', 'Que souhaitez-vous faire ?': 'What would you like to do?', 'Bus, gbaka, bateaux': 'Bus, gbaka, boats', 'bus, gbaka, taxi': 'bus, gbaka, taxi', 'gares routières': 'bus stations', 'tous les services': 'all services',
    'Pharmacies': 'Pharmacies', 'près de chez vous': 'near you', 'hôpitaux, cliniques': 'hospitals, clinics', 'Marchés': 'Markets', 'grands marchés': 'main markets', 'Écoles': 'Schools', 'écoles, universités': 'schools, universities', 'Bateaux-bus': 'Water buses', 'sur la lagune': 'on the lagoon',
    'Communes à découvrir': 'Districts to discover', 'Quartiers à découvrir': 'Areas to discover', 'Photo': 'Photo', 'Nord': 'North', 'Commerce': 'Trade', 'Nature': 'Nature', 'Résidentiel': 'Residential', 'Industrie': 'Industry', 'Ambiance': 'Nightlife', 'Affaires': 'Business', 'Océan': 'Ocean', 'Histoire': 'History',
    "Tout au nord de la ville, Abobo est l'une des deux communes les plus peuplées d'Abidjan": "In the far north, Abobo is one of Abidjan's two most populated districts",
    "Tout au nord de la ville, Abobo est l'une des deux communes les plus peuplées d'Abidjan : marchés, gares et quartiers très animés.": "In the far north, Abobo is one of Abidjan's two most populated districts: markets, stations and lively neighbourhoods.",
    'Le grand carrefour du commerce et des transports': 'The great crossroads of trade and transport', 'Au bord de la lagune Ébrié, Attécoubé touche la forêt du Banco, un parc national en pleine ville': 'On the Ébrié Lagoon, Attécoubé borders the Banco forest, a national park inside the city',
    'Quartiers résidentiels, Riviera, université Félix-Houphouët-Boigny et le célèbre Hôtel Ivoire': 'Residential areas, Riviera, Félix-Houphouët-Boigny University and the famous Hôtel Ivoire',
    'Au sud de la lagune, Koumassi accueille une grande zone industrielle et des quartiers populaires très denses': 'South of the lagoon, Koumassi has a large industrial zone and very dense neighbourhoods',
    'Le quartier des affaires': 'The business district', "Face à l'océan Atlantique": 'Facing the Atlantic Ocean', 'Commune historique, reliée au Plateau par les ponts Félix-Houphouët-Boigny et Charles-de-Gaulle, avec son marché et le port tout proche': 'Historic district, linked to the Plateau by the Félix-Houphouët-Boigny and Charles-de-Gaulle bridges, with its market and the nearby port',
    "« Yop City », la plus grande commune d'Abidjan": "“Yop City”, Abidjan's largest district", 'La carte': 'The map', 'Prochains départs': 'Next departures', 'exemples fictifs': 'fictional examples', 'Tout voir': 'See all', 'Bus': 'Bus',
    'Horaires fictifs, donnés en exemple sur les vraies lignes : ce ne sont pas les passages réels des bus.': 'Fictional times, shown as examples on the real lines: these are not actual bus times.', 'Confidentialité': 'Privacy', 'Nos jeux': 'Our games', 'Compte': 'Account', 'Mon compte': 'My account',
    'Retour à l\'accueil': 'Back to home', 'Retour': 'Back', 'Carte 3D d\'Abidjan': '3D map of Abidjan', 'Filtrer par commune': 'Filter by district', 'Légende des bâtiments': 'Building legend',
    'Vie quotidienne : santé, écoles, marchés, gares, bateaux-bus': 'Daily life: health, schools, markets, stations, water buses', 'Transports et itinéraires': 'Transport and routes', 'Transports et itinéraires : bus SOTRA, gbaka, wôrô-wôrô, bateaux': 'Transport and routes: SOTRA buses, gbaka, wôrô-wôrô, boats',
    'Circulation': 'Traffic', 'Mode jour ou nuit': 'Day or night mode', 'Mode jour / nuit': 'Day / night mode', 'Son': 'Sound', 'Fermer': 'Close', 'Replier le panneau': 'Fold the panel', 'Bâtiments par type': 'Buildings by type', 'Choisir la ville': 'Choose the city', 'Fermer le panneau': 'Close the panel',
    'Départ : adresse, quartier, lieu…': 'From: address, area, place…', 'Choisir le départ sur la carte': 'Pick the start on the map', 'Choisir sur la carte': 'Pick on the map', 'Arrivée : adresse, quartier, lieu…': 'To: address, area, place…', "Choisir l'arrivée sur la carte": 'Pick the destination on the map',
    "Enregistrer l'arrivée (B) comme Maison": 'Save destination (B) as Home', "Enregistrer l'arrivée (B) comme Travail": 'Save destination (B) as Work', "Enregistrer l'arrivée (B) comme École": 'Save destination (B) as School', 'Rubriques': 'Sections',
    'Éteindre la lampe : mode sombre': 'Turn off the lamp: dark mode', 'Allumer la lampe : mode clair': 'Turn on the lamp: light mode', 'Mode sombre': 'Dark mode', 'Ma position, adresse, lieu…': 'My location, address, place…', 'Où allez-vous ?': 'Where are you going?', "Chercher l'itinéraire": 'Find the route',
    'Ouvrir la carte': 'Open the map', 'Navigation': 'Navigation', 'Chargement des lignes…': 'Loading lines…', 'Connecté avec Google': 'Signed in with Google',
    'Ensoleillé': 'Sunny', 'Ciel clair': 'Clear sky', 'Peu nuageux': 'Partly cloudy', 'Nuageux': 'Cloudy', 'Couvert': 'Overcast', 'Bruine': 'Drizzle', 'Pluie': 'Rain', 'Averses': 'Showers', 'Orage': 'Thunderstorm', 'Brouillard': 'Fog', 'Jour': 'Day', 'Nuit': 'Night',
    '1 tour': '1 lap', '2 tours': '2 laps', '3 tours': '3 laps', 'Tour': 'Lap', 'Défier des amis en ligne': 'Challenge friends online', 'Défier des amis': 'Challenge friends', 'Tournez votre téléphone': 'Turn your phone',
    "Le Grand Prix d'Abidjan se joue à l'horizontale : plus de vue sur la route, un pouce de chaque côté.": 'The Abidjan Grand Prix is played in landscape: more road in view, one thumb on each side.', 'Continuer à la verticale': 'Continue in portrait',
    'Crée une partie et envoie le code à tes amis, ou entre le code que tu as reçu.': 'Create a game and send the code to your friends, or enter the code you received.', 'Créer une partie': 'Create a game', 'Rejoindre': 'Join', 'Code de la partie': 'Game code', 'Inviter sur WhatsApp': 'Invite on WhatsApp', 'Lancer la course': 'Start the race',
    "En attente du lancement par l'hôte…": 'Waiting for the host to start…', 'Facile': 'Easy', 'Normal': 'Normal', 'Choisir mon pilote': 'Choose my driver', 'Choisis ton pilote': 'Choose your driver', 'Démarrer la course': 'Start the race', 'Quitter la course': 'Quit the race', 'Changer de circuit': 'Change track',
    'Choisir le circuit': 'Choose the track', 'Difficulté': 'Difficulty', 'Nombre de tours': 'Number of laps', 'Pause (Échap)': 'Pause (Esc)', 'Plan du circuit': 'Track map', 'Accélérer': 'Accelerate', 'Frein': 'Brake', 'Gauche': 'Left', 'Droite': 'Right', 'Vitesse': 'Speed', 'Reprendre': 'Resume', 'Recommencer': 'Restart', 'Pause': 'Pause',
    'Remise en piste': 'Back on track', 'Remise en piste (R)': 'Back on track (R)', 'remise en piste': 'back on track', 'conduire': 'drive', 'ou flèches : conduire': 'or arrows: drive', ': boire le gnamakoudji (turbo)': ': drink gnamakoudji (turbo)', 'Reste juste derrière une voiture : aspiration': 'Stay right behind a car: slipstream',
    'Souris ou doigt : maintiens appuyé et vise': 'Mouse or finger: hold and aim', 'Échap': 'Esc', 'Espace': 'Space', 'dans un virage : drift, puis mini-turbo': 'in a corner: drift, then mini-turbo', ': remise en piste ·': ': back on track ·', 'sur 8': 'of 8', 'très bon': 'very good', 'Très bon': 'Very good',
    'Le grand carrefour du commerce et des transports : son immense marché et ses gares routières relient Abidjan au reste du pays.': 'The great crossroads of trade and transport: its huge market and bus stations link Abidjan to the rest of the country.',
    'Nouveau': 'New', 'Nouvelle version · Mettre à jour': 'New version · Update', 'Une idée, une erreur ?': 'An idea, a mistake?', "Un bug, une idée, un lieu qui manque sur la carte ? Écrivez-nous : on lit tous les messages.": "A bug, an idea, a place missing from the map? Write to us: we read every message.",
    'Votre message…': 'Your message…', 'Votre message': 'Your message', 'Rester anonyme': 'Stay anonymous', 'Donner mon nom': 'Give my name', 'Signer le message': 'Sign the message', 'Votre nom': 'Your name',
    'Téléphone ou e-mail (facultatif)': 'Phone or email (optional)', 'Téléphone ou e-mail': 'Phone or email', 'Envoyer': 'Send', 'Envoi…': 'Sending…', 'Merci ! Votre message a bien été envoyé.': 'Thank you! Your message has been sent.',
    "Envoi impossible pour l'instant. Réessayez plus tard.": 'Could not send right now. Please try again later.', 'Ma position actuelle': 'My current location', 'Marché': 'Market', 'Pharmacie': 'Pharmacy', 'Université': 'University', 'NOUVEAU': 'NEW', 'Partager sur WhatsApp': 'Share on WhatsApp', 'Partager': 'Share', 'à pied': 'on foot', 'Marche': 'Walk', 'Taxi': 'Taxi', 'Prix estimé': 'Estimated fare', 'Durée': 'Duration', 'Distance': 'Distance', 'Aucun trajet trouvé': 'No route found', 'Itinéraires': 'Routes',
  };
  // textes qui contiennent des nombres ou des noms
  const P = [
    [/^Les plus proches · (.+)$/, (m, x) => "Nearest · " + (D[x] || x)], [/^Depuis : (.+)$/, (m, x) => "From: " + (D[x] || x)],
    [/^(\d+)(?:e|re|er) \/ (\d+)$/, '#$1 / $2'], [/^environ ([\d\s]+) F$/, 'about $1 CFA'], [/^gratuit$/, 'free'], [/^environ 5,6 millions d'habitants$/, 'about 5.6 million people'], [/^environ (?:plus de )?([\d\s]+) habitants$/, 'about $1 people'], [/^(\d+) quartiers$/, '$1 neighbourhoods'], [/^(\d+) communes$/, '$1 districts'],
    [/^(\d+) lignes?$/, '$1 lines'], [/^(\d+) min$/, '$1 min'], [/^(\d+) ligne affichée sur (\d+)$/, '$1 line shown out of $2'], [/^(\d+) lignes affichées sur (\d+)$/, '$1 lines shown out of $2'],
    [/^Heure d(?:e |')(.+) · GMT$/, 'Time in $1 · GMT'], [/^Heure d(?:e |')(.+)$/, 'Time in $1'], [/^Météo · (.+)$/, 'Weather · $1'], [/^Mer · (.+)$/, 'Sea · $1'], [/^Océan · (.+)$/, 'Ocean · $1'],
    [/^mis à jour (.+)$/, 'updated $1'], [/^simulation · (.+) véhicules$/, 'simulation · $1 vehicles'], [/^(.+) dans la commune$/, '$1 in the district'], [/^(.+) lignes SOTRA · bus simulés$/, '$1 SOTRA lines · simulated buses'],
    [/^vagues (.+) · eau (.+)$/, 'waves $1 · water $2'], [/^Centre de contrôle en ligne · (.+)\. Données en direct : Open-Meteo\.$/, 'Online control centre · $1. Live data: Open-Meteo.'],
    [/^(.+) communes · (.+)$/, '$1 districts · $2'], [/^(.+) quartiers · (.+)$/, '$1 areas · $2'], [/^À la découverte de$/, 'Discover'], [/^À la découverte d'(.+)$/, 'Discover $1'],
    [/^(\d+) circuits · (.+)$/, '$1 tracks · $2'], [/^Mer à (.+) : vagues de (.+), eau à (.+)\.$/, 'Sea at $1: waves of $2, water at $3.'], [/^Qualité de l'air moyen : (.+)\.$/, 'Average air quality: $1.'],
    [/^Météo : (.+), humidité (.+)\.$/, 'Weather: $1, humidity $2.'], [/^(.+) : (\d+)$/, (m, a, n) => (D[a] ? D[a] + ': ' + n : m)], [/^Air · (.+)$/, 'Air · $1'],
  ];
  const tr = t => {
    const k = t.trim(); if (!k) return null; let r = D[k];
    if (r == null) for (const [re, to] of P) if (re.test(k)) { r = k.replace(re, to); break; }
    if (r == null && k.includes(' · ')) { const parts = k.split(' · '), t2 = parts.map(x => D[x] || x); if (t2.some((x, i) => x !== parts[i])) r = t2.join(' · '); }
    return r == null || r === k ? null : t.replace(k, r);
  };

  const ATTR = ['placeholder', 'aria-label', 'title'];
  const run = root => {
    if (root.nodeType === 3) { const r = tr(root.nodeValue); if (r) root.nodeValue = r; return; }
    if (root.nodeType !== 1 || root.closest('script,style')) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const list = [];
    for (let n; (n = w.nextNode());) list.push(n);
    list.forEach(n => { if (n.parentElement && !n.parentElement.closest('script,style')) { const r = tr(n.nodeValue); if (r) n.nodeValue = r; } });
    [root, ...root.querySelectorAll('[placeholder],[aria-label],[title]')].forEach(e => ATTR.forEach(a => { const v = e.getAttribute && e.getAttribute(a); if (v) { const r = tr(v); if (r) e.setAttribute(a, r); } }));
  };

  // bouton FR / EN : à l'accueil (en haut à droite) et sur la carte (barre d'outils)
  const btn = cls => { const b = document.createElement('button'); b.className = cls + ' aq-lang'; b.textContent = lang === 'en' ? 'FR' : 'EN';
    b.setAttribute('aria-label', lang === 'en' ? 'Passer en français' : 'Switch to English');
    b.onclick = () => { try { localStorage.setItem('aq-lang', lang === 'en' ? 'fr' : 'en'); } catch (e) { /* rien */ } location.reload(); }; return b; };
  const addBtns = () => {
    const h = document.querySelector('.pt-right'); if (h && !h.querySelector('.aq-lang')) h.insertBefore(btn('pt-round'), h.querySelector('#ptTheme'));
    const t = document.querySelector('.hud-tools'); if (t && !t.querySelector('.aq-lang')) t.appendChild(btn('icon'));
  };

  const start = () => {
    addBtns();
    if (lang === 'en') { document.documentElement.lang = 'en'; run(document.body); }
    new MutationObserver(ms => { addBtns(); if (lang !== 'en') return;
      ms.forEach(m => { if (m.type === 'characterData') { const r = tr(m.target.nodeValue); if (r) m.target.nodeValue = r; }
        else if (m.type === 'attributes') { const v = m.target.getAttribute(m.attributeName), r = v && tr(v); if (r) m.target.setAttribute(m.attributeName, r); }
        else m.addedNodes.forEach(run); }); })
      .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
