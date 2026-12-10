/* =====================================================================
   RÉGLAGES DU SITE
   ---------------------------------------------------------------------
   Trafic routier RÉEL (optionnel) : créez une clé gratuite sur
   https://developer.tomtom.com (offre gratuite), autorisez votre domaine
   (decouverte-d-abidjan.erwangeo.com) dans le tableau de bord TomTom, puis collez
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
     decouverte-d-abidjan.erwangeo.com, puis collez ici l'objet firebaseConfig affiché par Firebase, par exemple :
     firebase: { apiKey: '...', authDomain: '....firebaseapp.com', projectId: '...', appId: '...' }
     Ces valeurs sont publiques : ce ne sont pas des mots de passe. Laisser null = connexion désactivée. */
  auteur: { linkedin: 'https://www.linkedin.com/in/erwan-n%E2%80%99guessan-24ba5232a', portfolio: 'https://portfolio.erwangeo.com' },   // liens « Contacter l'auteur » (accueil)
  firebase: { apiKey: 'AIzaSyDo2FJ0ASMnlTykj_svMunkUX9g4nIi8Rc', authDomain: 'a-la-decouverte-d-abidjan.firebaseapp.com', projectId: 'a-la-decouverte-d-abidjan',
    storageBucket: 'a-la-decouverte-d-abidjan.firebasestorage.app', databaseURL: 'https://a-la-decouverte-d-abidjan-default-rtdb.europe-west1.firebasedatabase.app', messagingSenderId: '489665518229', appId: '1:489665518229:web:b485ac2e56d7aa0eef999c', measurementId: 'G-0SR27C60F3' }
};
