// Wörter für «Unterlagen für uns» (Stromrechnung, Fotos hochladen), Deutsch und Französisch mit denselben Schlüsseln.

export const HOCHLADEN = {
  de: {
    titel: 'Unterlagen für uns',
    text: 'Hier schicken Sie uns Ihre Stromrechnung, Fotos oder andere Dokumente. Sie kommen direkt bei Ihrer Ansprechperson an.',
    worum: 'Was möchten Sie schicken?',
    arten: { stromrechnung: 'Stromrechnung', foto: 'Fotos', dokument: 'Anderes Dokument' },
    hilfe: {
      stromrechnung: 'Am besten die letzte Jahresrechnung mit allen Seiten.',
      foto: 'Zum Beispiel vom Dach, vom Zählerkasten, vom Sicherungskasten oder von der Heizung.',
      dokument: 'Zum Beispiel ein Plan des Hauses oder eine Baubewilligung.',
    },
    grenze: 'PDF oder Foto, höchstens {mb} MB je Datei.',
    gebaeude: 'Für welches Gebäude?',
    waehlen: { stromrechnung: 'Stromrechnung wählen', foto: 'Fotos wählen', dokument: 'Datei wählen' },
    laeuft: 'wird hochgeladen …',
    wartet: 'wartet',
    nochmal: 'Noch einmal versuchen',
    trotzdem: 'Trotzdem hochladen',
    weg: 'Entfernen',
    dank: {
      eins: 'Vielen Dank. Ihre Datei ist bei uns angekommen.',
      mehr: 'Vielen Dank. {n} Dateien sind bei uns angekommen.',
    },
    liste: 'Von Ihnen hochgeladen',
    angekommen: 'angekommen',
    namen: { stromrechnung: 'Stromrechnung', foto: 'Foto', dokument: 'Dokument' },
    am: '{art} · {tag} · {groesse}',
    gruende: {
      typ: 'Dieses Format können wir nicht annehmen. Bitte wählen Sie ein PDF oder ein Foto (JPG, PNG oder WebP).',
      doppelt:
        'Eine Datei mit dieser Grösse haben Sie uns schon geschickt. Ist es eine andere, laden Sie sie trotzdem hoch.',
      zuGross:
        'Diese Datei ist grösser als {mb} MB. Bitte wählen Sie eine kleinere Datei oder schicken Sie mehrere einzelne Seiten.',
      leer: 'Diese Datei ist leer.',
      verbindung: 'Noch nicht hochgeladen: Es besteht keine Verbindung. Bitte versuchen Sie es noch einmal.',
      gebremst:
        'Sie haben heute schon viele Dateien geschickt. Bitte versuchen Sie es morgen wieder oder schreiben Sie uns.',
      berechtigung: 'Mit Ihrem Zugang können Sie für dieses Gebäude nichts hochladen.',
      allgemein: 'Das Hochladen hat nicht geklappt. Bitte versuchen Sie es noch einmal.',
    },
  },
  fr: {
    titel: 'Documents pour nous',
    text: 'Envoyez-nous ici votre facture d’électricité, des photos ou d’autres documents. Ils arrivent directement chez votre interlocuteur.',
    worum: 'Que souhaitez-vous envoyer ?',
    arten: { stromrechnung: 'Facture d’électricité', foto: 'Photos', dokument: 'Autre document' },
    hilfe: {
      stromrechnung: 'De préférence la dernière facture annuelle, avec toutes les pages.',
      foto: 'Par exemple du toit, du compteur, du tableau électrique ou du chauffage.',
      dokument: 'Par exemple un plan de la maison ou un permis de construire.',
    },
    grenze: 'PDF ou photo, {mb} Mo au maximum par fichier.',
    gebaeude: 'Pour quel bâtiment ?',
    waehlen: { stromrechnung: 'Choisir la facture', foto: 'Choisir des photos', dokument: 'Choisir un fichier' },
    laeuft: 'envoi en cours …',
    wartet: 'en attente',
    nochmal: 'Réessayer',
    trotzdem: 'Envoyer quand même',
    weg: 'Retirer',
    dank: { eins: 'Merci. Nous avons bien reçu votre fichier.', mehr: 'Merci. Nous avons bien reçu {n} fichiers.' },
    liste: 'Envoyé par vous',
    angekommen: 'reçu',
    namen: { stromrechnung: 'Facture d’électricité', foto: 'Photo', dokument: 'Document' },
    am: '{art} · {tag} · {groesse}',
    gruende: {
      typ: 'Nous ne pouvons pas accepter ce format. Veuillez choisir un PDF ou une photo (JPG, PNG ou WebP).',
      doppelt:
        'Vous nous avez déjà envoyé un fichier de cette taille. S’il s’agit d’un autre fichier, envoyez-le quand même.',
      zuGross: 'Ce fichier dépasse {mb} Mo. Veuillez choisir un fichier plus petit ou envoyer les pages séparément.',
      leer: 'Ce fichier est vide.',
      verbindung: 'Pas encore envoyé : il n’y a pas de connexion. Veuillez réessayer.',
      gebremst: 'Vous avez déjà envoyé beaucoup de fichiers aujourd’hui. Veuillez réessayer demain ou nous écrire.',
      berechtigung: 'Votre accès ne permet pas d’envoyer des fichiers pour ce bâtiment.',
      allgemein: 'L’envoi n’a pas fonctionné. Veuillez réessayer.',
    },
  },
}
