---
stand: 2027-01-01
rollen: innendienst, verkauf, geschaeftsleitung, buchhaltung
---

# Appels d’offres

Le moniteur trouve les appels d’offres publics, demandes de permis et adjudications jusqu’à 60 minutes autour de Muri, les classe en trois voies et les mène jusqu’à l’adjudication ou au courrier. Aucun e-mail ne part automatiquement : Andy approuve, Chris envoie.

## Qui travaille ici {#wer}

- **Service interne** : vérifie les nouveaux résultats, saisit à la main les annonces des cantons AG et LU et tient la liste de contrôle du dépôt.
- **Andy (direction)** : décide Go ou No-Go et approuve les courriers.
- **Chris** : contrôle les grands dépôts (quatre yeux) et envoie les courriers approuvés.
- **Comptabilité** : dépose les attestations comme l’extrait des poursuites, SUVA et AVS.

## Comment faire {#so}

### Vérifier les nouveaux résultats

1. Dans la liste, filtres **Ouvert** et **Faire** : nouveaux appels d’offres à décider. Cliquer la ligne, vérifier le dossier.
2. Ouvrir la carte. Le dossier montre la proposition **Go/No-Go** de 0 à 100 points et pourquoi.
3. **Participer** ou **Ne pas participer** (avec un motif de la liste).

### Mener une soumission jusqu’au dépôt

1. Dans le dossier, **Modifier** les données clés : puissance, estimation, délais et critères d’adjudication (100 % au total).
2. **Ouvrir l’offre** et calculer, voir [Offres](kapitel:quotes).
3. Cocher la liste de contrôle. « Attestations » et « Contrôle » sont gérés par Halora Work.
4. Dès CHF 100'000, une deuxième personne confirme avec **Confirmer le contrôle**.
5. **Déposé** avec date, forme et montant hors TVA.

### Ouverture et adjudication

1. Dans le bloc **Procès-verbal d’ouverture**, **Saisir** : toutes les offres avec montant, la nôtre marquée « nous ».
2. **Adjugé** : Halora Work crée le projet, chez la personne responsable. Ou **Refusé** avec le gagnant ; le délai de recours apparaît alors dans les délais. Seuls Andy, son remplaçant ou la personne responsable saisissent l’un ou l’autre.
3. Si le moniteur annonce une adjudication en notre faveur, la tâche « Saisir l’adjudication » est créée ; elle se saisit comme ci-dessus.

### Écrire à une entreprise (voie Acquisition)

1. Dans la liste, cliquer la ligne (dossier), ajouter le contact, vérifier le brouillon.
2. Onglet **Approuver** : Andy valide le brouillon.
3. Onglet **Envoyer** : Chris envoie via la [corbeille de sortie](kapitel:outbox). Un lead « Contacté » est créé chez Andy avec relance après 5 jours ouvrables. Un seul lead par dossier ; les autres personnes contactées (par exemple architecte et maître d’ouvrage) sont rattachées au même lead.
4. Les demandes de permis d’entreprises (halle, artisanat, industrie) passent par les [grands projets](kapitel:contracting) : ici figure alors « Entreprise : passe par les grands projets », sans courrier. Si les grands projets ne le retiennent pas plus tard (p. ex. toit trop petit), le dossier revient en acquisition.

### Attestations et références

1. Onglet **Attestations & références** : par société, ce qui est valable et ce qui manque.
2. **Déposer une attestation** avec fichier ; la validité est calculée selon le type.
3. Reprendre des références **Depuis les projets** et indiquer si la personne de contact peut être contactée.

### Saisir un résultat à la main

1. **Saisir à la main**, coller le texte de la publication et **Lire avec l’IA**, ou remplir les champs soi-même.
2. Vérifier chaque champ, puis **Saisir**. Points et voie sont calculés par la base de données.

## Statuts {#staende}

- **Offre** : nous soumissionnons (Go/No-Go, calcul, déposé, adjugé ou refusé).
- **Acquisition** : un maître d’ouvrage ou planificateur doit nous connaître.
- **Observer** : encore trop tôt.

## Automatique {#automatisch}

- simap est lu à 06:52, 12:00 et 17:00, la feuille officielle à 06:52 (lundi à samedi).
- La base de données détecte les doublons ; un pouvoir adjudicateur reste bloqué jusqu’à l’adjudication, plus après « ne pas participer ».
- L’onglet **Délais** planifie le contrôle et l’envoi postal à rebours depuis le dépôt.
- 30 jours avant l’échéance d’une attestation, une tâche « Renouveler l’attestation » est créée, pour une attestation manquante « Attestation manquante ». Seules comptent les attestations de Halora Energie AG.
- Les rappels de délai (« Dépôt dans 7 jours ») vont à la personne responsable ; après dépôt, adjudication, refus ou « ne pas participer », ils sont clos.
- Les décisions urgentes vont à Andy ; son remplaçant ne les reçoit que s’il est absent.
- Les lots électriques globaux (le titre mentionne « Gesamtlos », « CFC 23 » ou « lot électricité ») vont toujours dans **Observer**, même avec du PV. Un appel d’offres PV qui mentionne seulement l’installation électrique reste une offre.
- Chaque annonce est aussi vérifiée par le moniteur des [grands projets](kapitel:contracting).

## Règles {#regeln}

- Aucun courrier sans approbation ; une seule relance au maximum.
- La personne responsable ne contrôle pas elle-même.
- Adjudication et refus seulement avec procès-verbal ou un motif expliquant son absence.
- Qui peut approuver, contrôler et envoyer est défini dans les paramètres.

## Questions fréquentes {#fragen}

### Pourquoi pas d’e-mail pour le nouveau résultat ?

Le moniteur n’envoie pas d’e-mails. Les nouveaux résultats sont dans la liste (Nouveau aujourd’hui) et sur Ma journée.

### Halora Work calcule-t-il la capacité de montage ?

Non. Le dossier rappelle de la vérifier soi-même pour la période d’exécution.

### Où est l’entonnoir ?

Dans l’onglet **Analyse**, avec le taux de succès, les concurrents et les motifs de No-Go.

## Nouveautés {#neu}

- 01.01.2027 : Tout dans le mandat Halora : résultats, courriers avec signature Halora, attestations de Halora Energie AG, adjudication à Halora. Zone uniquement autour de Muri. Onglets **Liste du jour**, **Approuver**, **Envoyer**, **Délais**, **Attestations & références**, **Évaluation**, **Sources & règles** toujours visibles. Tuile **Oui – en cours**, filtres **Tous les états** et **Toutes les recommandations**. Ma journée affiche « Attestations manquantes » et « Délais dépassés » séparément ; l’onglet **Délais** montre le retard en haut. Un lead par dossier, chez Andy ; les demandes de permis d’entreprises passent par les grands projets.
- 03.12.2026: Comme dans l’ancien CRM, sans onglets. Devant, comme avant, la **liste du jour du moniteur** : tuiles **Ouvert à décider**, **Oui – à approuver**, **Réalisé**, **Nouveau aujourd’hui**, filtres **Ouvert · Oui · Décidé · Tous** et **Faire · Observer · Ne pas faire**, canton et recherche. Un clic ouvre le dossier.
- 04.11.2026: La fiche n’affiche les champs vides qu’après **+ autres informations** ; les champs remplis restent visibles.
- 03.11.2026: «Mettre à la corbeille» pour les appels d'offres, les contacts et les attestations, avec confirmation et «Annuler». Restaurer depuis la corbeille (menu en haut à droite).
- 03.11.2026 : tableau de bord, dossier en pleine page, Go/No-Go, liste de contrôle, contrôle à quatre yeux, procès-verbal d’ouverture, l’adjudication crée le projet, délais, attestations, références, analyse, saisie par IA.
- 31.10.2026 : recherche et fenêtre de détail uniformes dans tous les domaines.
