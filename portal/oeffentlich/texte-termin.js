// Wörter für die Karte «Ihr Termin» (sehen, bestätigen, «passt nicht», Kalender, Vorbereitung), Deutsch und
// Französisch mit denselben Schlüsseln. Ablauf und Vorbereitung kommen als fertige Sätze aus der Datenbank.

export const TERMIN = {
  de: {
    etikett: 'Ihr Termin',
    dauer: { minuten: 'Dauer etwa {n} Minuten', stunde: 'Dauer etwa 1 Stunde', stunden: 'Dauer etwa {n} Stunden' },
    ort: 'Bei Ihnen: {ort}',
    mit: 'Es kommt {name}',
    bestaetigen: 'Termin bestätigen',
    bestaetigt: 'Von Ihnen bestätigt',
    kalender: 'In den Kalender eintragen',
    passtNicht: 'Der Termin passt Ihnen nicht?',
    wann: 'Wann passt es Ihnen besser?',
    wannHilfe: 'Zum Beispiel: «Am Freitag ab 16 Uhr oder nächste Woche am Vormittag.»',
    senden: 'Wunsch senden',
    nochmal: 'Noch einmal senden',
    wunsch:
      'Ihr Wunsch ist bei uns angekommen. Wir melden uns bis spätestens {tag} mit einem neuen Vorschlag. Der Termin oben bleibt eingetragen, bis wir ihn gemeinsam geändert haben.',
    wunschKnapp:
      'Ihr Wunsch ist bei uns angekommen. Ihr Termin ist schon bald: Rufen Sie uns bitte an, damit wir ihn rechtzeitig verschieben können. Der Termin oben bleibt eingetragen, bis wir ihn gemeinsam geändert haben.',
    wunschVerzug:
      'Ihr Wunsch ist bei uns angekommen. Zugesagt war eine Antwort bis {tag}. Das tut uns leid. Wir melden uns so schnell wie möglich.',
    ablauf: 'So läuft der Termin ab',
    hilft: 'Das hilft uns beim Termin',
    hochladen: 'Jetzt schon hochladen',
    da: 'bei uns angekommen',
    gruende: {
      leer: 'Bitte schreiben Sie uns kurz, wann es Ihnen besser passt.',
      geaendert: 'Der Termin wurde in der Zwischenzeit geändert. Oben steht jetzt der neue Termin.',
      gebremst: 'Sie haben uns heute schon viele Nachrichten geschickt. Bitte rufen Sie uns an.',
    },
  },
  fr: {
    etikett: 'Votre rendez-vous',
    dauer: {
      minuten: 'Durée : environ {n} minutes',
      stunde: 'Durée : environ 1 heure',
      stunden: 'Durée : environ {n} heures',
    },
    ort: 'Chez vous : {ort}',
    mit: 'Vous recevrez la visite de {name}',
    bestaetigen: 'Confirmer le rendez-vous',
    bestaetigt: 'Confirmé par vous',
    kalender: 'Ajouter au calendrier',
    passtNicht: 'Le rendez-vous ne vous convient pas ?',
    wann: 'Quand cela vous conviendrait-il mieux ?',
    wannHilfe: 'Par exemple : « Vendredi dès 16 h ou la semaine prochaine le matin. »',
    senden: 'Envoyer ma demande',
    nochmal: 'Envoyer à nouveau',
    wunsch:
      'Nous avons bien reçu votre demande. Nous vous proposons une nouvelle date au plus tard le {tag}. Le rendez-vous ci-dessus reste inscrit jusqu’à ce que nous l’ayons modifié ensemble.',
    wunschKnapp:
      'Nous avons bien reçu votre demande. Votre rendez-vous est très proche : merci de nous appeler pour que nous puissions le déplacer à temps. Le rendez-vous ci-dessus reste inscrit jusqu’à ce que nous l’ayons modifié ensemble.',
    wunschVerzug:
      'Nous avons bien reçu votre demande. Une réponse était promise pour le {tag}. Nous en sommes désolés et vous contactons au plus vite.',
    ablauf: 'Déroulement du rendez-vous',
    hilft: 'Ce qui nous aide pour le rendez-vous',
    hochladen: 'Envoyer dès maintenant',
    da: 'bien reçu',
    gruende: {
      leer: 'Merci de nous indiquer brièvement quand cela vous conviendrait mieux.',
      geaendert: 'Le rendez-vous a été modifié entre-temps. La nouvelle date figure maintenant ci-dessus.',
      gebremst: 'Vous nous avez déjà envoyé beaucoup de messages aujourd’hui. Merci de nous appeler.',
    },
  },
}
