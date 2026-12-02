/* =====================================================================
   RÉGLAGES DU SITE
   ---------------------------------------------------------------------
   Trafic routier RÉEL (optionnel) : créez une clé gratuite sur
   https://developer.tomtom.com (offre gratuite), autorisez votre domaine
   (fil-rouge.erwangeo.com) dans le tableau de bord TomTom, puis collez
   la clé entre les guillemets ci-dessous. Sans clé, la circulation
   affichée est une simulation.
   ===================================================================== */
const CONFIG = {
  tomtomKey: '',
  /* Compteur de visites (optionnel, gratuit, sans cookies) : créez un compte sur https://www.goatcounter.com,
     choisissez un nom (ex. abidjanquest) et écrivez-le entre les guillemets. Tableau de bord : https://NOM.goatcounter.com */
  goatcounter: 'abidjanquest',
  /* Connexion Google / Facebook (optionnelle, gratuite) : créez un projet sur https://console.firebase.google.com,
     ajoutez une « application Web », activez Authentication > Google (et Facebook), autorisez le domaine
     fil-rouge.erwangeo.com, puis collez ici l'objet firebaseConfig affiché par Firebase, par exemple :
     firebase: { apiKey: '...', authDomain: '....firebaseapp.com', projectId: '...', appId: '...' }
     Ces valeurs sont publiques : ce ne sont pas des mots de passe. Laisser null = connexion désactivée. */
  firebase: null
};
