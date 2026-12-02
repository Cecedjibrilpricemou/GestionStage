import { ArgumentAuth } from '../../shared/auth-layout/auth-layout';

/** Panneau de gauche commun aux 3 étapes du mot de passe oublié. */
export const ARGUMENTS_REINITIALISATION: ArgumentAuth[] = [
  { icone: 'ri-mail-send-line', titre: '1. Votre email', texte: 'Nous vous envoyons un code à 6 chiffres, valable 10 minutes.' },
  { icone: 'ri-shield-check-line', titre: '2. Le code', texte: 'Il prouve que la boîte mail vous appartient. Il ne sert qu’une fois.' },
  { icone: 'ri-lock-2-line', titre: '3. Nouveau mot de passe', texte: 'Choisissez-le, confirmez-le, puis reconnectez-vous.' },
];
