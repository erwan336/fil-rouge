/* =====================================================================
   YAMOUSSOUKRO et BOUAKÉ · réglages des villes pour « À la découverte d'Abidjan »
   - zones et gares : js/villes-zones.js (OpenStreetMap, zones approximatives)
   - lieux des missions : coordonnées OpenStreetMap
   ===================================================================== */
const NO_BT = { type: 'FeatureCollection', features: [] };   // pas encore de bâtiments typés pour ces villes

const YAMOUSSOUKRO = {
  id: 'yamoussoukro', name: 'Yamoussoukro', of: 'de Yamoussoukro', geo: YAMOUSSOUKRO_ZONES, outline: YAMOUSSOUKRO_OUTLINE,
  zone: 'quartier', zones: 'quartiers', fem: false,
  missions: [
    { name: 'Basilique Notre-Dame de la Paix', type: 'Un lieu de culte', at: [-5.29709, 6.81133], r: .5,
      pistes: [null, "Mon dôme est l'un des plus grands du monde.", 'Je suis la basilique de la capitale.'] },
    { name: 'Fondation Félix Houphouët-Boigny', type: 'Un lieu de rencontre', at: [-5.26475, 6.79669], r: .5,
      pistes: [null, 'On y tient de grandes conférences pour la paix.', 'Je porte le nom du premier président.'] },
    { name: 'Palais présidentiel', type: 'Un lieu de pouvoir', at: [-5.28131, 6.82454], r: .5,
      pistes: [null, 'Des caïmans vivent dans le lac à côté de moi.', 'Je suis le palais du président.'] },
    { name: 'INP-HB', type: "Un lieu d'études", at: [-5.23539, 6.87322], r: .8,
      pistes: ['Je suis au nord-est de la ville.', 'Les futurs ingénieurs étudient chez moi.', "Je suis l'Institut national polytechnique."] },
    { name: 'Hôtel de ville', type: 'Un lieu de pouvoir', at: [-5.26657, 6.83589], r: .35,
      pistes: [null, 'Le maire travaille chez moi.', "Je suis l'hôtel de ville de Yamoussoukro."] },
    { name: 'Aéroport de Yamoussoukro', type: 'Un lieu de transport', at: [-5.3668, 6.90249], r: 1.2,
      pistes: ['Je suis loin des quartiers, au nord-ouest.', 'Une très longue piste traverse mon terrain.', 'Les avions atterrissent chez moi.'] }
  ],
  facts: { 'Habitat': { tag: 'Centre-ville', text: 'Le cœur de la capitale politique : commerces, administrations et grandes avenues.', hint: 'Je suis le centre de la capitale.' } },
  center: 'Habitat',
  airport: [-5.3668, 6.90249], airportName: "l'aéroport de Yamoussoukro",
  btypes: 'data/batiments-yamoussoukro.geojson', btTotal: 4763,
  btCount: {"Energie":[1,7,0,0,0,0,0,0],"N'zuéssy":[1,13,0,0,0,3,0,41],"Sopim":[0,52,1,0,0,5,1,390],"Assabou":[0,7,1,0,1,3,1,37],"Habitat":[31,26,0,0,1,2,0,6],"Dioulabougou":[1,1,0,0,2,5,0,33],"Riviera":[7,1,0,0,0,1,0,5],"Morofé":[1,16,1,0,0,0,0,97],"Nanan":[6,6,1,0,0,0,0,150],"Corridor Sud":[0,4,0,0,0,1,0,116],"Morofé Ebenezer":[1,0,0,0,0,1,0,247],"Millionnaire":[4,7,12,2,0,5,0,47],"Kokrenou":[1,79,0,0,0,3,1,423],"M'Lock Ambassade":[0,3,0,0,0,3,0,32],"Thérèse":[0,1,0,2,1,0,0,8],"220 Logements":[2,41,1,0,0,7,0,84],"Belleville":[0,15,0,0,0,0,0,854],"Tricassou":[0,7,0,0,0,0,0,94],"N'Kloidjo":[0,3,0,0,0,0,0,242],"Boigny Résidendiel":[14,27,0,0,0,0,0,20],"M'Lock Extension":[76,2,0,4,1,4,0,27]},
  grid: [-5.40, -5.17, 6.72, 6.93],
  live: { lat: 6.82, lon: -5.27, label: 'Habitat' }, sea: null,
  kicker: "Atlas d'exploration · Capitale politique", coords: '6°49′N · 5°16′O',
  titles: ['Touriste curieux', 'Visiteur de la capitale', 'Enfant de Yamoussoukro', 'Boss de Yakro'],
  best: 'yamoussoukro-',
  gares: YAMOUSSOUKRO_GARES,
  tarifs: [['200 F', 'dans la ville'], ['300 à 500 F', "quartiers éloignés, selon la distance et l'état de la route"]]
};

const BOUAKE = {
  id: 'bouake', name: 'Bouaké', of: 'de Bouaké', geo: BOUAKE_ZONES, outline: BOUAKE_OUTLINE,
  zone: 'quartier', zones: 'quartiers', fem: false,
  missions: [
    { name: 'Stade de la Paix', type: 'Un lieu de sport', at: [-5.04456, 7.68299], r: .5,
      pistes: [null, 'Les grands matchs de football se jouent chez moi.', 'Je suis le stade de la Paix.'] },
    { name: 'Université Alassane Ouattara', type: "Un lieu d'études", at: [-5.07724, 7.67641], r: .8,
      pistes: ["Je suis à l'ouest, sur la route de Béoumi.", "Des milliers d'étudiants viennent chez moi.", "Je porte le nom d'Alassane Ouattara."] },
    { name: 'Grand marché', type: 'Un lieu de commerce', at: [-5.0248, 7.68984], r: .4,
      pistes: [null, 'On vient de toute la région pour acheter chez moi.', 'Je suis le grand marché de Bouaké.'] },
    { name: 'Cathédrale Sainte-Thérèse', type: 'Un lieu de culte', at: [-5.02856, 7.6881], r: .35,
      pistes: [null, "Je suis sur la route de l'aéroport.", 'Je suis la cathédrale de la ville.'] },
    { name: 'Mairie de Bouaké', type: 'Un lieu de pouvoir', at: [-5.00136, 7.71609], r: .35,
      pistes: [null, 'Le maire travaille chez moi.', 'Je suis la mairie de Bouaké.'] },
    { name: 'Aéroport de Bouaké', type: 'Un lieu de transport', at: [-5.0686, 7.74042], r: 1.2,
      pistes: ['Je suis au nord-ouest de la ville.', 'Une longue piste traverse mon terrain.', 'Les avions atterrissent chez moi.'] }
  ],
  facts: { 'Municipal': { tag: 'Centre-ville', text: 'Le centre de Bouaké, deuxième ville du pays : commerces, marché et administrations.', hint: 'Je suis le centre de Bouaké.' } },
  center: 'Municipal',
  airport: [-5.0686, 7.74042], airportName: "l'aéroport de Bouaké",
  btypes: 'data/batiments-bouake.geojson', btTotal: 13530,
  btCount: {"Koko":[7,8,6,29,0,21,0,76],"TSF Nord":[11,2,2,1,0,2,1,72],"Ngattakro":[18,7,3,13,1,7,0,308],"Zone Industrielle":[12,0,0,15,0,10,0,198],"Air France I":[7,0,0,10,0,11,0,47],"Gonfreville":[0,0,6,5,1,10,0,999],"Sokoura":[4,0,0,0,0,1,0,121],"Air France II":[9,0,0,9,0,0,0,198],"Liberté":[1,0,0,0,0,5,0,197],"Nimbo":[14,7,0,2,10,0,1,313],"Dar-Es-Salam":[6,0,19,9,0,2,0,278],"Dougouba":[17,2,0,14,0,6,0,109],"Cité résidentielle Sicogi":[23,7,0,40,1,2,0,56],"Belleville 2":[9,4,0,11,2,6,0,806],"Attienkro":[0,0,0,1,2,2,0,792],"Belleville 1":[0,0,0,16,0,6,0,1381],"Kennedy":[26,0,0,0,0,3,0,270],"Broukro":[0,0,0,6,0,2,0,875],"Ahougnansou":[47,5,0,0,1,1,0,333],"Municipal":[7,1,0,8,0,6,0,306],"Cité M'Bahia":[2,1,0,0,0,2,0,319],"Favelle de Gonfreville":[8,0,17,44,0,11,1,357]},
  grid: [-5.12, -4.95, 7.62, 7.78],
  live: { lat: 7.69, lon: -5.03, label: 'Municipal' }, sea: null,
  kicker: "Atlas d'exploration · Vallée du Bandama", coords: '7°41′N · 5°02′O',
  titles: ['Touriste curieux', 'Voyageur du Gbêkê', 'Enfant de Bouaké', 'Boss de Bouaké'],
  best: 'bouake-',
  gares: BOUAKE_GARES,
  tarifs: [['200 F', 'dans la ville'], ['300 à 500 F', "quartiers éloignés, selon la distance et l'état de la route"]]
};
