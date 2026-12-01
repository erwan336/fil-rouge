/* =====================================================================
   DALOA (Haut-Sassandra) · réglages de la ville pour « À la découverte d’Abidjan »
   - zones : js/daloa-quartiers.js (22 quartiers, zones approximatives)
   - lieux des missions : coordonnées OpenStreetMap
   La première piste de chaque mission (« Je suis dans le quartier … »)
   est calculée par le jeu à partir des zones, sauf si elle est écrite ici.
   ===================================================================== */
const DALOA_MISSIONS = [
  { name: 'Aéroport de Daloa', type: 'Un lieu de transport', at: [-6.47285, 6.79361], r: 1.2,
    pistes: ['Je suis loin des quartiers, au sud de la ville.', 'Une longue piste droite traverse mon terrain.', 'Les avions atterrissent chez moi.'] },
  { name: 'Université Jean Lorougnon Guédé', type: "Un lieu d'études", at: [-6.43890, 6.91203], r: .8,
    pistes: ['Je suis au nord-est de la ville.', "Des milliers d'étudiants viennent chez moi chaque jour.", 'Je porte le nom de Jean Lorougnon Guédé.'] },
  { name: 'Cathédrale du Christ-Roi', type: 'Un lieu de culte', at: [-6.44799, 6.88321], r: .35,
    pistes: [null, "Je suis au bord de la route d'Issia.", 'Je suis la cathédrale de la ville.'] },
  { name: 'Grande mosquée', type: 'Un lieu de culte', at: [-6.44947, 6.87655], r: .35,
    pistes: [null, 'Je suis au sud du centre-ville.', 'Je suis la grande mosquée de Daloa.'] },
  { name: 'Mairie de Daloa', type: 'Un lieu de pouvoir', at: [-6.45153, 6.88615], r: .35,
    pistes: [null, 'Je suis sur la route de Man, en plein centre.', 'Le maire et le conseil municipal travaillent chez moi.'] },
  { name: 'Centre hospitalier régional', type: 'Un lieu de santé', at: [-6.43963, 6.88270], r: .4,
    pistes: [null, 'Une rue de la ville porte mon nom.', 'Je suis le grand hôpital de la région.'] },
  { name: 'Marché de Kennedy', type: 'Un lieu de commerce', at: [-6.47059, 6.88975], r: .4,
    pistes: [null, "Je suis sur la route de Man, à l'ouest du centre.", 'On vient chez moi acheter de tout, chaque jour.'] },
  { name: 'Gare CTE', type: 'Un lieu de transport', at: [-6.44392, 6.87033], r: .35,
    pistes: [null, "Je suis au bord de la route d'Issia, au sud du centre.", 'Les cars partent de chez moi vers les autres villes.'] },
  { name: 'Place de la Solidarité', type: 'Un monument', at: [-6.44922, 6.87982], r: .3,
    pistes: [null, 'Je suis tout près de la cathédrale du Christ-Roi.', 'Je suis une place publique avec un monument.'] },
  { name: 'Lycée moderne 2', type: "Un lieu d'études", at: [-6.43898, 6.88713], r: .35,
    pistes: [null, 'Je suis sur la route de Bouaflé.', 'Je suis un grand lycée de la ville.'] },
  { name: 'Mosquée du Grand-Marché', type: 'Un lieu de culte', at: [-6.46181, 6.88220], r: .3,
    pistes: [null, 'Je suis sur la route de Man.', 'Je suis la mosquée qui porte le nom du grand marché.'] }
];

const DALOA = {
  id: 'daloa', name: 'Daloa', of: 'de Daloa', geo: DALOA_ZONES, missions: DALOA_MISSIONS,
  zone: 'quartier', zones: 'quartiers', fem: false,
  facts: {
    'Commerce': { tag: 'Centre-ville', text: 'Le centre-ville de Daloa : mairie, préfecture, hôtels et commerces le long de la route de Man.',
                  hint: 'Je suis le centre-ville, avec la mairie et la préfecture.' }
  },
  center: 'Commerce',
  airport: [-6.47285, 6.79361], airportName: "l'aéroport de Daloa",
  btypes: 'data/batiments-daloa.geojson',
  grid: [-6.53, -6.37, 6.78, 6.96],
  live: { lat: 6.887, lon: -6.452, label: 'Commerce' }, sea: null,
  kicker: "Atlas d'exploration · Haut-Sassandra", coords: '6°53′N · 6°27′O',
  titles: ['Touriste curieux', 'Voyageur du Haut-Sassandra', 'Enfant de Daloa', 'Boss de Daloa'],
  best: 'daloa-',
  /* bâtiments typés par quartier (calculés depuis data/batiments-daloa.geojson, même ordre que BTYPES) */
  btCount: {"Gbokora":[0,0,0,0,2,0,0,137],"Commerce":[0,0,0,0,2,0,0,7],"Lobia":[0,0,0,0,0,0,0,1],"Piscine":[0,2,0,0,0,0,0,5],"Tazibouo":[0,0,0,0,0,0,0,12],"Ségou":[0,1,0,0,0,0,0,1],"Dioulabougou":[0,0,0,0,2,0,0,0],"Labia":[0,0,0,0,0,0,0,0],"Évêché":[1,0,0,0,0,0,0,2],"Kirman":[0,1,0,0,0,0,0,0],"Abattoir":[0,0,0,0,0,0,0,0],"Sud C (Collège)":[0,0,0,0,0,0,0,1],"Sud A":[3,0,0,0,1,0,0,1],"Sud B":[15,0,0,0,9,0,0,9],"Orly Extension 1":[0,0,0,0,0,0,0,17],"Orly Extension 3":[0,0,0,0,0,0,0,112],"Orly":[2,0,0,0,1,0,0,28],"Kennedy":[0,0,0,0,1,0,0,165],"Zone Industrielle":[0,0,0,0,0,0,0,28],"Balouzon":[0,0,0,0,0,0,0,29],"Gogoguhé":[0,0,0,0,0,0,0,0],"Dérahouan":[5,0,0,0,2,0,0,0]}
};
