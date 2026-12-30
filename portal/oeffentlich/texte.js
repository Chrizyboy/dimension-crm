// Alle Wörter der Oberfläche, Deutsch und Französisch mit denselben Schlüsseln. Sätze zum Stand eines Vorhabens
// kommen dagegen aus der Datenbank (einstellungen.portal.phasen), nicht von hier.

import { ANLIEGEN } from './texte-anliegen.js'
import { HOCHLADEN } from './texte-hochladen.js'
import { TERMIN } from './texte-termin.js'
import { ZUGANG } from './texte-zugang.js'

const DE = {
  anliegen: ANLIEGEN.de,
  zugang: ZUGANG.de,
  hochladen: HOCHLADEN.de,
  termin: TERMIN.de,
  sprung: 'Zum Inhalt springen',
  laden: 'Einen Moment bitte …',
  reiter: { start: 'Start', unterlagen: 'Unterlagen', hilfe: 'Hilfe' },
  bereiche: 'Bereiche',
  fehler: {
    verbindung: 'Keine Verbindung. Bitte prüfen Sie Ihr Internet und versuchen Sie es noch einmal.',
    allgemein: 'Das hat nicht geklappt. Bitte versuchen Sie es in ein paar Minuten noch einmal oder rufen Sie uns an.',
    nicht_eingerichtet: 'Mein Halora ist im Moment nicht erreichbar. Bitte versuchen Sie es später noch einmal.',
    sitzung: 'Sie waren längere Zeit nicht aktiv. Bitte melden Sie sich neu an.',
  },
  anmelden: {
    zeile: 'Ihr Kundenportal',
    titel: 'Willkommen bei Mein Halora.',
    kopf: 'Anmelden',
    text: 'Geben Sie die E-Mail-Adresse ein, an die wir Ihre Einladung geschickt haben. Sie erhalten einen Code. Ein Passwort brauchen Sie nicht.',
    email: 'Ihre E-Mail-Adresse',
    senden: 'Code senden',
    gesendet:
      'Wenn diese Adresse bei uns hinterlegt ist, haben wir Ihnen soeben einen Code geschickt. Er gilt zehn Minuten.',
    code: 'Code aus der E-Mail (sechs Ziffern)',
    los: 'Anmelden',
    falsch: 'Der Code stimmt nicht oder ist abgelaufen. Bitte prüfen Sie ihn oder fordern Sie einen neuen an.',
    andere: 'Andere Adresse eingeben',
    neu: 'Neuen Code senden',
    versand: 'Wir konnten den Code gerade nicht senden. Bitte versuchen Sie es in ein paar Minuten noch einmal.',
    hinweis: 'Kein Code angekommen? Schauen Sie im Spam-Ordner nach oder rufen Sie uns an.',
    sprache: 'Français',
  },
  start: {
    gruss: 'Guten Tag',
    stand: 'Wo wir stehen',
    naechstes: 'Als Nächstes',
    stationen: ['Beratung', 'Offerte', 'Vertrag', 'Vorbereitung', 'Montage', 'Übergabe'],
    station: 'Schritt {n} von 6: {name}',
    fertig: 'Alle Schritte sind abgeschlossen.',
    treffen: 'Wir sehen uns',
    melden: 'Wir melden uns',
    spaetestens: 'spätestens',
    montage: 'Montagebeginn',
    verzug: 'Wir sind im Verzug. Zugesagt war {tag}. Das tut uns leid. Wir melden uns so schnell wie möglich.',
    zustaendig: 'Für Sie zuständig',
    offerte: 'Offerte ansehen',
    vertrag: 'Werkvertrag ansehen und bestätigen',
    vertragLesen: 'Werkvertrag ansehen',
    erledigt: 'Das haben wir bereits für Sie erledigt',
    alle: 'Alle bisherigen Schritte ansehen',
    leer: 'Im Moment läuft bei uns kein Vorhaben für Sie. Haben Sie eine Frage? Wir sind gern für Sie da.',
    vorhaben: 'Ihr Vorhaben',
  },
  unterlagen: {
    titel: 'Ihre Unterlagen',
    offerten: 'Offerten',
    vertraege: 'Werkverträge',
    leer: 'Hier erscheinen Ihre Offerte und Ihr Werkvertrag, sobald wir sie für Sie bereitgestellt haben.',
    fassung: 'Fassung {n} vom {tag}',
    bis: 'gültig bis {tag}',
    vorbei: 'Die Frist ist abgelaufen. Bitte melden Sie sich bei uns.',
    oeffnen: 'Öffnen',
    bestaetigen: 'Ansehen und bestätigen',
    unterzeichnet: 'bestätigt',
    wartetSie: 'wartet auf Sie',
    wartetAndere: 'wartet auf eine weitere Person',
    nichtDa: 'Dieses Dokument ist nicht mehr verfügbar. Bitte laden Sie die Seite neu.',
    gebaeude: 'Ihre Gebäude',
  },
  vertrag: {
    titel: 'Werkvertrag bestätigen',
    zurueck: 'Zurück zu den Unterlagen',
    schritt1: '1. Werkvertrag lesen',
    lesen: 'Bitte lesen Sie den Werkvertrag in Ruhe. Sie bestätigen genau diese Fassung.',
    oeffnen: 'Werkvertrag öffnen',
    schritt2: '2. Erklären und Code anfordern',
    anfordern: 'Code anfordern',
    schritt3: '3. Mit dem Code verbindlich bestätigen',
    gesendetSms: 'Wir haben Ihnen einen Code per SMS an {an} geschickt. Er gilt {min} Minuten.',
    gesendetMail: 'Wir haben Ihnen einen Code per E-Mail an {an} geschickt. Er gilt {min} Minuten.',
    code: 'Code (sechs Ziffern)',
    bestaetigen: 'Werkvertrag verbindlich bestätigen',
    falsch: 'Der Code stimmt nicht oder ist abgelaufen. Bitte prüfen Sie ihn oder fordern Sie einen neuen an.',
    fertig: 'Vielen Dank. Sie haben den Werkvertrag verbindlich bestätigt.',
    fertigTeil:
      'Vielen Dank. Ihre Bestätigung ist gespeichert. Der Werkvertrag gilt, sobald auch die weiteren Personen bestätigt haben.',
    schon: 'Sie haben diesen Werkvertrag bereits bestätigt.',
    personen: 'Wer bestätigt',
    offen: 'offen',
    am: 'bestätigt am {tag}',
    papier: 'auf Papier unterzeichnet',
    sie: 'Sie',
    papierweg: 'Lieber auf Papier? Rufen Sie uns an, wir bringen den Vertrag vorbei oder senden ihn per Post.',
    gruende: {
      keine_nummer:
        'Für die Bestätigung per SMS fehlt uns Ihre Handynummer. Bitte rufen Sie uns an. Sie können auch auf Papier unterschreiben.',
      gebremst:
        'Sie haben eben erst einen Code angefordert. Bitte warten Sie einen Moment und versuchen Sie es dann noch einmal.',
      unterzeichnet: 'Dieser Werkvertrag ist bereits bestätigt.',
      frist:
        'Die Frist für diese Fassung ist abgelaufen. Bitte melden Sie sich bei uns, wir stellen Ihnen eine neue Fassung bereit.',
      unterschrift_aus: 'Die Bestätigung im Portal ist im Moment nicht möglich. Bitte melden Sie sich bei uns.',
      berechtigung: 'Mit Ihrem Zugang können Sie diesen Vertrag lesen, aber nicht bestätigen.',
      dokument:
        'Diese Fassung gibt es nicht mehr. Bitte laden Sie die Seite neu: Vielleicht liegt eine neue Fassung bereit.',
      versand: 'Wir konnten den Code gerade nicht senden. Bitte versuchen Sie es in ein paar Minuten noch einmal.',
    },
    nurLesen: 'Mit Ihrem Zugang können Sie diesen Vertrag lesen. Bestätigen können ihn nur die eingetragenen Personen.',
  },
  hilfe: {
    titel: 'Hilfe und Kontakt',
    person: 'Ihre Ansprechperson',
    schreiben: 'E-Mail schreiben',
    ohne: 'Schreiben Sie uns oder rufen Sie uns an. Wir sind gern für Sie da.',
    zugang: 'Ihr Zugang',
    angemeldet: 'Angemeldet als {name}',
    abmelden: 'Abmelden',
    sicher:
      'Sie melden sich immer mit einem Code an, den wir Ihnen per E-Mail schicken. Wir fragen Sie nie am Telefon oder per E-Mail nach diesem Code.',
  },
}

const FR = {
  anliegen: ANLIEGEN.fr,
  zugang: ZUGANG.fr,
  hochladen: HOCHLADEN.fr,
  termin: TERMIN.fr,
  sprung: 'Aller au contenu',
  laden: 'Un instant, s’il vous plaît …',
  reiter: { start: 'Accueil', unterlagen: 'Documents', hilfe: 'Aide' },
  bereiche: 'Rubriques',
  fehler: {
    verbindung: 'Pas de connexion. Veuillez vérifier votre accès à Internet et réessayer.',
    allgemein: 'Cela n’a pas fonctionné. Veuillez réessayer dans quelques minutes ou nous appeler.',
    nicht_eingerichtet: 'Mein Halora n’est pas disponible pour le moment. Veuillez réessayer plus tard.',
    sitzung: 'Vous êtes resté inactif un certain temps. Veuillez vous reconnecter.',
  },
  anmelden: {
    zeile: 'Votre portail client',
    titel: 'Bienvenue sur Mein Halora.',
    kopf: 'Connexion',
    text: 'Saisissez l’adresse e-mail à laquelle nous avons envoyé votre invitation. Vous recevrez un code. Aucun mot de passe n’est nécessaire.',
    email: 'Votre adresse e-mail',
    senden: 'Envoyer le code',
    gesendet:
      'Si cette adresse est enregistrée chez nous, nous venons de vous envoyer un code. Il est valable dix minutes.',
    code: 'Code reçu par e-mail (six chiffres)',
    los: 'Se connecter',
    falsch: 'Le code est incorrect ou a expiré. Veuillez le vérifier ou en demander un nouveau.',
    andere: 'Saisir une autre adresse',
    neu: 'Envoyer un nouveau code',
    versand: 'Nous n’avons pas pu envoyer le code. Veuillez réessayer dans quelques minutes.',
    hinweis: 'Pas de code reçu ? Vérifiez votre dossier de courrier indésirable ou appelez-nous.',
    sprache: 'Deutsch',
  },
  start: {
    gruss: 'Bonjour',
    stand: 'Où nous en sommes',
    naechstes: 'Prochaine étape',
    stationen: ['Conseil', 'Offre', 'Contrat', 'Préparation', 'Montage', 'Remise'],
    station: 'Étape {n} sur 6 : {name}',
    fertig: 'Toutes les étapes sont terminées.',
    treffen: 'Nous nous voyons',
    melden: 'Nous vous contactons',
    spaetestens: 'au plus tard',
    montage: 'Début du montage',
    verzug:
      'Nous avons du retard. Nous avions promis {tag}. Veuillez nous en excuser. Nous vous contactons au plus vite.',
    zustaendig: 'Votre responsable',
    offerte: 'Voir l’offre',
    vertrag: 'Voir et confirmer le contrat',
    vertragLesen: 'Voir le contrat',
    erledigt: 'Ce que nous avons déjà fait pour vous',
    alle: 'Voir toutes les étapes précédentes',
    leer: 'Aucun projet n’est en cours pour vous actuellement. Une question ? Nous sommes à votre disposition.',
    vorhaben: 'Votre projet',
  },
  unterlagen: {
    titel: 'Vos documents',
    offerten: 'Offres',
    vertraege: 'Contrats d’entreprise',
    leer: 'Votre offre et votre contrat apparaîtront ici dès que nous les aurons mis à votre disposition.',
    fassung: 'Version {n} du {tag}',
    bis: 'valable jusqu’au {tag}',
    vorbei: 'Le délai est échu. Veuillez nous contacter.',
    oeffnen: 'Ouvrir',
    bestaetigen: 'Voir et confirmer',
    unterzeichnet: 'confirmé',
    wartetSie: 'en attente de votre part',
    wartetAndere: 'en attente d’une autre personne',
    nichtDa: 'Ce document n’est plus disponible. Veuillez recharger la page.',
    gebaeude: 'Vos bâtiments',
  },
  vertrag: {
    titel: 'Confirmer le contrat',
    zurueck: 'Retour aux documents',
    schritt1: '1. Lire le contrat',
    lesen: 'Veuillez lire le contrat tranquillement. Vous confirmez exactement cette version.',
    oeffnen: 'Ouvrir le contrat',
    schritt2: '2. Déclarer et demander le code',
    anfordern: 'Demander le code',
    schritt3: '3. Confirmer de manière ferme avec le code',
    gesendetSms: 'Nous vous avons envoyé un code par SMS au {an}. Il est valable {min} minutes.',
    gesendetMail: 'Nous vous avons envoyé un code par e-mail à {an}. Il est valable {min} minutes.',
    code: 'Code (six chiffres)',
    bestaetigen: 'Confirmer le contrat de manière ferme',
    falsch: 'Le code est incorrect ou a expiré. Veuillez le vérifier ou en demander un nouveau.',
    fertig: 'Merci. Vous avez confirmé le contrat de manière ferme.',
    fertigTeil:
      'Merci. Votre confirmation est enregistrée. Le contrat est valable dès que les autres personnes ont confirmé.',
    schon: 'Vous avez déjà confirmé ce contrat.',
    personen: 'Qui confirme',
    offen: 'en attente',
    am: 'confirmé le {tag}',
    papier: 'signé sur papier',
    sie: 'vous',
    papierweg:
      'Vous préférez le papier ? Appelez-nous, nous vous apportons le contrat ou vous l’envoyons par la poste.',
    gruende: {
      keine_nummer:
        'Il nous manque votre numéro de portable pour la confirmation par SMS. Veuillez nous appeler. Vous pouvez aussi signer sur papier.',
      gebremst: 'Vous venez de demander un code. Veuillez patienter un instant, puis réessayer.',
      unterzeichnet: 'Ce contrat est déjà confirmé.',
      frist: 'Le délai pour cette version est échu. Veuillez nous contacter, nous vous préparons une nouvelle version.',
      unterschrift_aus: 'La confirmation dans le portail n’est pas possible pour le moment. Veuillez nous contacter.',
      berechtigung: 'Votre accès vous permet de lire ce contrat, mais pas de le confirmer.',
      dokument:
        'Cette version n’existe plus. Veuillez recharger la page : une nouvelle version est peut-être disponible.',
      versand: 'Nous n’avons pas pu envoyer le code. Veuillez réessayer dans quelques minutes.',
    },
    nurLesen: 'Votre accès vous permet de lire ce contrat. Seules les personnes inscrites peuvent le confirmer.',
  },
  hilfe: {
    titel: 'Aide et contact',
    person: 'Votre interlocuteur',
    schreiben: 'Écrire un e-mail',
    ohne: 'Écrivez-nous ou appelez-nous. Nous sommes à votre disposition.',
    zugang: 'Votre accès',
    angemeldet: 'Connecté en tant que {name}',
    abmelden: 'Se déconnecter',
    sicher:
      'Vous vous connectez toujours avec un code que nous vous envoyons par e-mail. Nous ne vous demandons jamais ce code par téléphone ou par e-mail.',
  },
}

/** Die Texte einer Sprache. Unbekanntes fällt auf Deutsch zurück. */
export function texte(sprache) {
  return sprache === 'fr' ? FR : DE
}

/** Setzt Werte in einen Satz ein: fuelle('Fassung {n}', { n: 2 }). */
export function fuelle(satz, werte) {
  return satz.replace(/\{(\w+)\}/g, (_, name) => String(werte[name] ?? ''))
}

export const SPRACHEN = { de: DE, fr: FR }
