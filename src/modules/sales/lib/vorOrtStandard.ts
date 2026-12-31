import type { VorOrtEinstellung } from './vorOrt'
import { JA_NEIN_UNKLAR, o, t } from './vorOrtBausteine'
import { VOR_ORT_BEREICHE } from './vorOrtBereiche'

/**
 * Standard-Checklisten des Vor-Ort-Termins (Chris 31.12.2026, Ablauf «Vor-Ort-Termin Halora», ergänzt nach der
 * Prüfung durch ChatGPT): Allgemein für jeden Termin, Zusatz-Teile erscheinen von selbst (Sicherheit,
 * Mehrfamilienhaus, Gewerbe), dazu je Bereich Angaben und Pflichtfotos. Eine Einstellung `vor_ort` ersetzt sie.
 */
export const VOR_ORT_STANDARD: VorOrtEinstellung = {
  allgemein: {
    schluessel: 'allgemein',
    text: t('Bei jedem Termin', 'À chaque rendez-vous'),
    hinweis: t(
      'Sicher arbeiten: keine Schaltschränke und Abdeckungen öffnen, keine Plomben lösen, Dach nur mit Sicherung. Hausanschlusskasten nur von aussen fotografieren.',
      'Travailler en sécurité : ne pas ouvrir d’armoires ni de capots, ne pas toucher aux plombs, toit seulement avec protection. Photographier le coffret de raccordement de l’extérieur.',
    ),
    felder: [
      {
        schluessel: 'objektart',
        text: t('Objekt', 'Objet'),
        art: 'wahl',
        optionen: [
          o('efh', 'Einfamilienhaus', 'Maison individuelle'),
          o('mfh', 'Mehrfamilienhaus', 'Immeuble locatif'),
          o('stwe', 'Stockwerkeigentum', 'PPE'),
          o('gewerbe', 'Gewerbe / Industrie', 'Commerce / industrie'),
          o('andere', 'Anderes', 'Autre'),
        ],
      },
      { schluessel: 'baujahr', text: t('Baujahr Gebäude', 'Année de construction'), art: 'zahl' },
      {
        schluessel: 'entscheider',
        text: t('Wer entscheidet? (Eigentümer, wer entscheidet mit)', 'Qui décide ? (propriétaire, qui co-décide)'),
        art: 'text',
      },
      {
        schluessel: 'alle_da',
        text: t('Alle, die entscheiden, waren dabei', 'Tous les décideurs étaient présents'),
        art: 'wahl',
        optionen: [o('ja', 'Ja', 'Oui'), o('nein', 'Nein', 'Non')],
      },
      {
        schluessel: 'fotofreigabe',
        text: t('Fotos im Haus erlaubt?', 'Photos à l’intérieur autorisées ?'),
        art: 'wahl',
        hinweis: t(
          '«Wir fotografieren die Technik und die Montageorte für Ihre Offerte und bei einem Auftrag für die Montage. Private Gegenstände und Personen lassen wir weg.»',
          '« Nous photographions la technique et les emplacements de montage pour votre offre et, en cas de commande, pour le montage. Nous évitons les objets privés et les personnes. »',
        ),
        optionen: [
          o('ja', 'Ja', 'Oui'),
          o('technik', 'Nur Technik, keine Wohnräume', 'Technique seulement, pas les pièces'),
          o('nein', 'Keine Fotos im Haus', 'Pas de photos à l’intérieur', true),
        ],
      },
      { schluessel: 'wuensche', text: t('Wünsche des Kunden', 'Souhaits du client'), art: 'notiz' },
      {
        schluessel: 'kaufkriterium',
        text: t('Was ist am wichtigsten?', 'Qu’est-ce qui compte le plus ?'),
        art: 'wahl',
        optionen: [
          o('preis', 'Preis', 'Prix'),
          o('unabhaengig', 'Unabhängigkeit', 'Indépendance'),
          o('umwelt', 'Umwelt', 'Environnement'),
          o('komfort', 'Komfort', 'Confort'),
          o('wert', 'Wert des Hauses', 'Valeur du bien'),
        ],
      },
      {
        schluessel: 'varianten',
        text: t('Was sollen wir offerieren?', 'Que devons-nous offrir ?'),
        art: 'text',
        hinweis: t('z. B. «A ohne Batterie, B mit Batterie»', 'p. ex. « A sans batterie, B avec batterie »'),
      },
      { schluessel: 'zeitplan', text: t('Wann soll gebaut werden?', 'Quand réaliser les travaux ?'), art: 'text' },
      {
        schluessel: 'finanzierung',
        text: t('Finanzierung', 'Financement'),
        art: 'wahl',
        optionen: [
          o('eigen', 'Eigenmittel', 'Fonds propres'),
          o('kredit', 'Finanzierung', 'Financement'),
          o('contracting', 'Contracting', 'Contracting'),
          o('offen', 'Noch offen', 'Pas encore décidé'),
        ],
      },
      { schluessel: 'budget', text: t('Budgetrahmen', 'Budget'), art: 'text', pflicht: false },
      {
        schluessel: 'vergleich',
        text: t('Hat schon andere Offerten', 'A déjà d’autres offres'),
        art: 'wahl',
        optionen: [o('ja', 'Ja', 'Oui'), o('nein', 'Nein', 'Non')],
      },
      {
        schluessel: 'zugang',
        text: t(
          'Zugang Baustelle (Zufahrt, Gerüst, Kran, Parkplatz)',
          'Accès au chantier (accès, échafaudage, grue, parking)',
        ),
        art: 'text',
      },
      {
        schluessel: 'zusagen',
        text: t('Was haben wir zugesagt?', 'Qu’avons-nous promis ?'),
        art: 'notiz',
        pflicht: false,
        hinweis: t(
          'z. B. «Gerüst separat ausweisen». Andy muss es in der Offerte einhalten.',
          'p. ex. « Montrer l’échafaudage séparément ». Andy doit le respecter dans l’offre.',
        ),
      },
      {
        schluessel: 'notiz',
        text: t('Besonderheiten (Denkmalschutz, Nachbarn …)', 'Particularités (patrimoine, voisins …)'),
        art: 'notiz',
        pflicht: false,
      },
      { schluessel: 'naechster_schritt', text: t('Nächster Schritt', 'Prochaine étape'), art: 'text' },
      { schluessel: 'naechster_schritt_am', text: t('Bis wann', "Jusqu'au"), art: 'datum' },
    ],
    fotos: [
      {
        schluessel: 'rechnung',
        text: t('Strom- oder Heizkostenrechnung', 'Facture d’électricité ou de chauffage'),
        hinweis: t('Bleibt intern, geht nie an die Montage.', 'Reste interne, jamais transmise au montage.'),
      },
      { schluessel: 'umgebung', text: t('Haus mit Umgebung', 'Maison et environs') },
    ],
  },
  zusatz: [
    {
      schluessel: 'sicherheit',
      text: t('Sicherheit: Asbest möglich', 'Sécurité : amiante possible'),
      wenn: [
        { feld: 'baujahr', vor: 1990 },
        { feld: 'material', ist: ['eternit'] },
      ],
      hinweis: t(
        'Gebäude vor 1990 oder Eternit: mit Asbest rechnen (Dachplatten, Dämmungen, Rohrisolationen, alte Verteilungen). Nichts anbohren, abbrechen oder betreten, was nicht sicher ist.',
        'Bâtiment avant 1990 ou Eternit : compter avec de l’amiante (plaques, isolations, calorifugeages, anciens tableaux). Ne rien percer, casser ni marcher sur ce qui n’est pas sûr.',
      ),
      felder: [
        {
          schluessel: 'asbest',
          text: t('Asbest', 'Amiante'),
          art: 'wahl',
          optionen: [
            o('kein', 'Kein Verdacht', 'Aucun soupçon'),
            o('verdacht', 'Verdacht, Fachabklärung nötig', 'Soupçon, expertise nécessaire', true),
            o('gutachten', 'Gutachten vorhanden', 'Expertise existante'),
          ],
        },
      ],
      fotos: [],
    },
    {
      schluessel: 'mehrparteien',
      text: t('Mehrfamilienhaus / Stockwerkeigentum', 'Immeuble / PPE'),
      wenn: { feld: 'objektart', ist: ['mfh', 'stwe'] },
      felder: [
        { schluessel: 'wohnungen', text: t('Anzahl Wohnungen', 'Nombre de logements'), art: 'zahl' },
        {
          schluessel: 'verwaltung',
          text: t('Verwaltung / Eigentümer, Kontakt', 'Gérance / propriétaires, contact'),
          art: 'text',
        },
        {
          schluessel: 'versammlung',
          text: t('Nächste Eigentümerversammlung', 'Prochaine assemblée des propriétaires'),
          art: 'datum',
          pflicht: false,
        },
        {
          schluessel: 'zev',
          text: t('Interesse an ZEV', 'Intérêt pour un RCP'),
          art: 'wahl',
          optionen: JA_NEIN_UNKLAR,
        },
      ],
      fotos: [],
    },
    {
      schluessel: 'gewerbe',
      text: t('Gewerbe / Industrie', 'Commerce / industrie'),
      wenn: { feld: 'objektart', ist: ['gewerbe'] },
      felder: [
        {
          schluessel: 'betrieb',
          text: t('Betriebszeiten und Betriebsart', 'Horaires et type d’activité'),
          art: 'text',
        },
        {
          schluessel: 'lastgang',
          text: t('Lastgang (15-Minuten-Werte, 12 Monate)', 'Courbe de charge (valeurs 15 min, 12 mois)'),
          art: 'wahl',
          optionen: [
            o('ja', 'Vorhanden', 'Disponible'),
            o('anfordern', 'Beim Netzbetreiber anfordern', 'À demander au gestionnaire', true),
            o('nein', 'Nicht vorhanden', 'Pas disponible', true),
          ],
        },
        {
          schluessel: 'modell',
          text: t('Kauf oder Contracting', 'Achat ou contracting'),
          art: 'wahl',
          optionen: [
            o('kauf', 'Kauf', 'Achat'),
            o('contracting', 'Contracting / PPA', 'Contracting / PPA'),
            o('dachmiete', 'Dachmiete', 'Location du toit'),
            o('offen', 'Offen', 'Ouvert'),
          ],
        },
      ],
      fotos: [],
    },
  ],
  bereiche: VOR_ORT_BEREICHE,
}
