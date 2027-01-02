---
stand: 2027-01-02
rollen: innendienst, verkauf, buchhaltung, geschaeftsleitung
---

# Contrats d’entretien

Contrats d’entretien selon les trois formules du site : **Essentiel**, **Comfort** (recommandée) et **Premium**. On y saisit le contrat, note l’inspection, enregistre la résiliation et prépare la facture annuelle. Le contrat existe en PDF dans la langue du client.

## Qui travaille ici {#wer}

- **Service interne et vente** : saisir les nouveaux contrats, PDF au client, résiliations.
- **Montage et service** : noter l’inspection effectuée.
- **Comptabilité (droit Finances)** : émettre les factures annuelles.

## Comment faire {#so}

### Saisir un nouveau contrat

1. **Nouveau contrat**, choisir le client.
2. Choisir l’installation : puissance, batterie, mise en service et onduleur sont repris de l’installation existante. Sans installation dans Halora Work : **Saisir à la main**. Pas installée par nous : cocher **Installation tierce**.
3. Choisir la **Formule**. Le prix annuel hors TVA arrive comme tarif selon la tranche de kWc. Un prix plus bas est possible et s’affiche comme **Rabais**.
4. Pour une installation tierce ou de 2 ans et plus, **État des lieux nécessaire** apparaît : **Facturer** ou **Offrir**.
5. Fixer **Début du contrat** et **Langue du contrat**, **Enregistrer**. Numéro (W001 …), rythme et première inspection sont fixés par Halora Work.
6. Dans le dossier, **Contrat en PDF**, imprimer ou envoyer par mail et faire signer.

### Noter une inspection

1. Ouvrir le contrat, **Entretien effectué**.
2. **Effectué le** et en bref ce qui a été fait. Halora Work calcule la prochaine inspection selon la formule.

### Planifier une inspection

1. Onglet **Inspections** : inspections dues dans les 90 jours sans rendez-vous, avec **Planifiées** celles déjà planifiées.
2. **Planifier** : jour, de, à et qui y va. **Enregistrer**.
3. 14 jours avant, l’annonce au client attend dans la [Corbeille de sortie](kapitel:outbox). Elle ne part qu’après ta validation. Tout de suite : dans le rendez-vous, **Annoncer maintenant**.
4. L’inspection apparaît sur le mobile de la personne dans [Chantier](kapitel:fieldwork) sous «Ma journée».

### Envoyer une offre aux clients sans contrat

1. Onglet **Sans contrat** : nos installations après la mise en service sans contrat en cours, avec formule et prix adaptés.
2. **Envoyer l’offre** pour un client, ou en cocher plusieurs et envoyer à tous. Le clic vaut validation, le mail part dans la langue du client.
3. Réponse du client : **Acceptée** ouvre «Nouveau contrat», sinon **Refusée**. Le filtre **À relancer** montre les offres ouvertes après 14 jours.

### Saisir une résiliation

1. Ouvrir le contrat, **Saisir une résiliation**, date de réception.
2. Halora Work indique quand le contrat prend fin (fin de l’année contractuelle en cours). Jusque-là, il court normalement.
3. Erreur ou le client reste : **Annuler la résiliation**.

### Créer une facture annuelle à la main

1. Ouvrir le contrat, **Créer la facture annuelle** (seulement avec le droit Finances).
2. La facture est créée comme brouillon dans [Factures](kapitel:invoices) et y est émise.

## Statuts {#staende}

- **Actifs** : en cours, inspections et factures suivent.
- **Résiliable dans 90 jours** : le délai de résiliation (3 mois avant l’échéance) approche.
- **Résiliés** : court jusqu’à **Prend fin le**.
- **Terminé** : après la fin, fixé par Halora Work.

## Automatique {#automatisch}

- 14 jours avant un rendez-vous planifié, Halora Work met l’annonce au client dans la corbeille de sortie (attend la validation). Après «Entretien effectué», le rendez-vous est à nouveau vide.
- 30 jours avant chaque année contractuelle, Halora Work crée la facture annuelle en brouillon. « facturé jusqu’au » évite les doublons.
- Les entretiens dus dans les 30 jours figurent sur [Ma journée](kapitel:today).
- Après la durée minimale (3 ans), le contrat se prolonge d’une année à chaque fois.

## Règles {#regeln}

- Seule l’administration modifie formules, prix et conditions. Les contrats en cours gardent leur prix.
- Les prix dans la liste et le dossier sont hors TVA, le PDF montre aussi le total TVA incluse.
- Les anciens contrats sans formule gardent leurs prestations et n’ont pas de facture automatique.

## Questions fréquentes {#fragen}

### L’installation dépasse 100 kWc.

La formule indique « sur devis ». Saisir le prix soi-même, il apparaît alors comme écart au tarif.

### Pourquoi le contrat affiche-t-il « Rabais » ?

Le prix est inférieur au tarif de la formule. C’est visible exprès, aussi dans le PDF et sur la facture.

### La facture annuelle n’est pas arrivée.

Seuls les contrats avec formule la reçoivent automatiquement. Pour les anciens contrats, **Créer la facture annuelle** à la main.

## Nouveautés {#neu}

- 02.01.2027 : le prix TTC du contrat correspond exactement au montant de la facture annuelle (TVA au centime près, sans arrondi à 5 centimes). La ligne **Arrondi** disparaît.
- 01.01.2027: Halora uniquement en allemand : les contrats de maintenance de Halora sont en allemand, le champ **Langue du contrat** disparaît dans le mandat Halora. Dimension Solaire ne change pas.
- 01.01.2027 : un début de contrat avant 2000, plus de deux ans à l’avance ou (pour un nouveau contrat) plus d’un an en arrière est refusé. La TVA est indiquée au centime près, le prix TTC arrondi à 5 centimes ; la différence figure sur la ligne **Arrondi**.
- 09.12.2026 : En haut du contrat, la chaîne **Client › … › Projet › Maintenance** ; chaque élément ouvre son dossier. Les chiffres en haut ne montrent que ce qui n’est pas 0.
- 03.12.2026: Comme dans l’ancien CRM, sans onglets : la liste des contrats. Le bouton **Inspections** en haut les ouvre.
- 20.11.2026 : Les tuiles du haut montrent le filtre choisi (encadré) ; la valeur annuelle est un simple chiffre, pas un bouton.
- 19.11.2026 : les contrats d’entretien se trouvent dans la barre latérale sous **Contrats** ; en haut, on passe de **Contrats d’entreprise** à **Contrats d’entretien**.
- 03.11.2026: «Mettre à la corbeille» pour les contrats de maintenance (en bas du dossier), avec confirmation et «Annuler». Restaurer depuis la corbeille (menu en haut à droite).
- 03.11.2026: Planifier les inspections avec annonce 14 jours avant, onglet «Sans contrat» avec offre seule ou en série, inspection sur mobile avec les valeurs de la dernière fois.
- 02.11.2026: Contrats selon les formules du site, tarif selon les kWc avec rabais visible, résiliation avec « résiliable jusqu’au », facture annuelle automatique en brouillon.
- 31.10.2026: Recherche et fenêtre de détail uniformes comme dans tous les domaines.
