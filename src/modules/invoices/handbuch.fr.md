---
stand: 2027-01-02
rollen: buchhaltung, projektleitung, geschaeftsleitung
---

# Factures

Factures issues du plan de paiement d’un projet (acompte, montage, facture finale avec avenants), des rapports de service, des contrats d’entretien ou libres. On y émet, transmet à AbaNinja ou envoie par mail avec la section paiement QR, saisit les paiements et envoie les rappels.

## Qui travaille ici {#wer}

- **Comptabilité (droit Finances)** : émettre, paiements, rappels, synchronisation AbaNinja ; données des sociétés en lecture seule.
- **Direction de projet** : voit dans l’onglet **À facturer** quelle tranche est due et crée des brouillons. Donne le premier visa pour les brouillons de ses projets.
- **Direction** : vue d’ensemble de l’ouvert et des retards.
- **Direction de projet et vente** : voient dans l’onglet **Mes projets** l’état des paiements de leurs projets (lecture seule). La direction de projet clique **Lancer la facturation** quand le jalon est atteint et donne le premier visa des factures fournisseurs.
- **Personne qui valide les relances (Chris)** : valide les rappels et relances. Sans elle, rien ne part.

## Comment faire {#so}

### Facturer une tranche due

1. Onglet **À facturer**. En haut les **Tranches du plan de paiement**, les dues d’abord, en dessous les **Rapports de service (payants)**.
2. Sur la ligne, **Créer la facture**. Le brouillon reprend client, projet, montant et texte.
3. Vérifier les positions, puis continuer comme sous « Émettre et envoyer une facture ».

### Une nouvelle facture à la main

1. Onglet **Du CRM**, **Nouvelle facture**, choisir le client.
2. Choisir le **Modèle** : **Acompte (30 %)**, **Montage (60 %)**, **Facture finale (solde avec avenants)**, **Montant total (100 %)**, **Contrat d’entretien** ou **Facture libre**.
3. **Créer le brouillon**. Dans le brouillon, on peut modifier et ajouter des lignes.

### Donner le premier visa (direction de projet)

1. Sur [Ma journée](kapitel:today), ouvrir la carte **Factures à viser**.
2. Cliquer sur la facture : contrôler positions, quantité et montant.
3. Si tout joue : **Donner le premier visa**. Sinon, écrire sous **Correction pour la comptabilité** ce qui ne joue pas et **Signaler une correction**.
4. La comptabilité reçoit une notification et voit dans le brouillon qui a visé.

### Émettre et envoyer une facture

1. Ouvrir le brouillon, **Émettre**. Une question de contrôle montre ce qui frappe (montant différent du plan de paiement, pas encore de premier visa, pas d’IBAN ou de numéro TVA). C’est seulement maintenant qu’elle reçoit son numéro (R2026-001 …) et son échéance. Ensuite, elle est figée. Une facture au total négatif ne peut pas être émise.
2. Voie normale : **Vers AbaNinja**. La facture y est en brouillon avec facture QR, l’envoi se fait depuis AbaNinja.
3. Solution de repli : **Par e-mail**. Le PDF avec section paiement QR est avec le mail dans la [Boîte d’envoi](kapitel:outbox) et ne part qu’après validation. S’il manque l’IBAN ou le numéro TVA sous Paramètres › Sociétés et banque, **Par e-mail** est bloqué.

### Saisir un paiement

1. Le plus souvent rien à faire : **Synchroniser AbaNinja** récupère les paiements et met à jour l’état.
2. À la main : ouvrir la facture, **Saisir un paiement**, montant et **Reçu le** (pas dans le futur, montant supérieur à 0). Plus que le montant ouvert seulement avec la case cochée ; le dossier indique alors **Trop-perçu**. Supprimer un paiement erroné avec la corbeille à côté ; cela figure dans l’historique.
3. Paiement partiel ? Le reste reste ouvert, état **Payée partiellement**.

### Envoyer un rappel

1. Filtre **En retard**, ouvrir la facture, **Rappel**.
2. Vérifier le niveau et le nouveau délai, regarder l’**Aperçu**, **Enregistrer le … rappel**.
3. Envoyer le rappel en PDF par mail via la boîte d’envoi.

### Lancer la facturation (direction de projet)

1. Onglet **Mes projets**. Chaque tranche indique si le jalon est atteint.
2. Pour **Étape atteinte**, cliquer **Lancer la facturation**. C’est seulement là que le brouillon est créé.
3. La comptabilité reçoit une notification, vérifie et émet la facture.

### Valider les relances (le lundi)

1. Chaque lundi, Halora Work prépare l’onglet **Relances** : rappel, 1re à 3e relance ou sautée avec motif (blocage, promesse, déjà dans la boîte d’envoi, réclamation).
2. La personne qui valide choisit les lignes (**Tout choisir**) et clique **Valider …**.
3. Les e-mails passent par la boîte d’envoi ; pour la poste, le PDF s’ouvre pour l’impression.

### Viser les factures fournisseurs

1. Onglet **Factures fournisseurs**. Elles arrivent avec **Synchroniser AbaNinja** ou via **Saisir une facture**.
2. La direction de projet compare avec la commande et clique **Viser** ou **Refuser** avec motif.
3. Dès CHF 5'000 ou sans commande, le visa de la direction est aussi nécessaire. Ensuite elle passe à **Prête au paiement** ; le paiement se fait dans AbaNinja.

### Déposer une facture fournisseur (tous)

1. Onglet **Factures fournisseurs**. Glisser le PDF (scan de la lettre ou reçu par mail) ou une photo dans le champ **Glisser la facture ici ou la choisir**. Plusieurs fichiers passent l’un après l’autre.
2. Halora Work lit la facture : émetteur, n° de facture, date, objet, montant, TVA, échéance, escompte, IBAN, référence et période de prestation. Tout vérifier, corriger si besoin, **Voir le PDF** pour comparer.
3. En bas figurent le nom du fichier (p. ex. «20261106_Strassenverkehrsamt Kanton Aargau_2026-1511295_KIA EV9.pdf»), le classement dans SharePoint et, si nécessaire, la **Régularisation** avec le montant par année.
4. **En validation**. Erich et Chris reçoivent une cloche.

### Valider une facture déposée (Erich ou Chris)

1. Cloche ou onglet **Factures fournisseurs**, filtre **Mes visas**. Ouvrir la facture, comparer avec **Ouvrir le justificatif**, **Modifier** si besoin.
2. **Valider**, ou **Refuser** avec motif (la personne qui l’a déposée reçoit une cloche). Une validation suffit, mais jamais par la personne qui l’a déposée.
3. Ensuite elle passe à **Prête au paiement** ; le paiement se fait dans AbaNinja.

### Adresse de facturation, blocage, promesse, perte

1. Ouvrir la facture, **Modifier** : adresse de facturation différente, e-mail pour les factures, référence du client, envoi.
2. Si le client a dans sa [fiche client](kapitel:customers) une adresse de facturation, un e-mail de facturation ou un délai de paiement, chaque nouvelle facture les reprend automatiquement.
3. **Blocage relance** (avec motif) ou **Promesse de paiement** arrêtent les relances. **Passer en perte** clôt un petit reste (arrondi, escompte, geste commercial, perte).

### Annuler une facture

1. Ouvrir la facture émise, **Annuler**, indiquer le motif. Elle reste visible avec le motif.
2. Un brouillon va à la corbeille avec **Supprimer le brouillon**.

### Gérer les données des sociétés

1. Onglet **Sociétés & réglages** : adresse, n° TVA, IBAN, banque et délai de paiement par site (Muri GmbH, Bulle Sàrl).
2. On y trouve aussi **Délai de rappel (jours)** et **Tarif horaire service** pour les factures issues du rapport.

## Statuts {#staende}

- **Brouillon** : encore modifiable, sans numéro.
- **Émise** : numéro et échéance fixés, contenu figé.
- **Payée partiellement** : une partie est payée.
- **Payée** : entièrement payée. La tranche du plan de paiement est considérée comme payée.
- **Annulée** : n’est plus valable, le motif est indiqué.
- **En retard** et **1er à 3e rappel** s’affichent en plus comme indication.

## Automatique {#automatisch}

- Avec le paiement, Halora Work met à jour le plan de paiement et la feuille de route du [Projet](kapitel:projects).
- Les factures annuelles des [Contrats d’entretien](kapitel:contracts) sont créées 30 jours avant en brouillon.
- La facture d’acompte peut être créée directement depuis le [Contrat d’entreprise](kapitel:workcontracts).

- Chaque lundi, Halora Work prépare les relances ; elles ne partent qu’après validation.
- Les nouvelles factures reprennent l’adresse de facturation, l’e-mail de facturation et le délai de paiement du client.
- Halora Work classe les factures déposées en quelques minutes dans SharePoint, pour Dimension Solaire dans **Administration › Compta › factures <année>**, pour un autre mandat seulement si un dossier propre est défini (sinon le dossier indique « n’est pas classée dans SharePoint »), année de la période de prestation (l’impôt sur les véhicules 2027 va dans 2027, même si la facture date de 2026). Si le nom ou l’année est corrigé plus tard, il renomme ou déplace le fichier.
- Après la validation, le PDF part vers AbaNinja dès qu’une adresse figure dans Réglages › **Sociétés et banque**, champ **Adresse justificatifs AbaNinja (DeepBox)**. Quand la facture revient avec la synchronisation, Halora Work la relie par numéro et montant au lieu de la créer deux fois.
- **Synchroniser AbaNinja** (chaque nuit et sur clic) reprend aussi les factures émises directement dans AbaNinja, avec numéro, montant et état de paiement. Le client est trouvé par le lien avec AbaNinja ou le même numéro client, le projet par le numéro de projet dans le titre. Les brouillons d’AbaNinja ne sont pas repris. Aucune automatisation ne démarre pour ces factures ; les rappels restent dans AbaNinja.

## Règles {#regeln}

- Numéro, échéance, état de paiement, niveaux de rappel et annulation sont fixés uniquement par Halora Work.
- Une facture émise n’est pas modifiée, mais annulée puis recréée.
- L’envoi se fait uniquement via AbaNinja ou la boîte d’envoi avec validation.
- Seule l’administration modifie les données des sociétés et les réglages, aussi sous Réglages › **Sociétés et banque**. La comptabilité les voit en lecture seule.
- Seule la personne qui valide les relances valide rappels et relances.
- Halora avec portail client : le client y voit son plan de paiement et chaque facture émise avec « ouvert » ou « payé ». Il ne voit jamais les brouillons, les annulations ni les niveaux de rappel. « Payé » n’apparaît chez lui que lorsque le paiement est enregistré ici ; il faut donc garder la synchronisation à jour.
- Les factures fournisseurs déposées sont validées par Erich ou Chris (une validation suffit, jamais par la personne qui l’a déposée). Si une facture validée est modifiée, elle doit être validée à nouveau.
- Factures fournisseurs : premier visa direction de projet, second visa direction dès CHF 5'000 ou sans commande.
- Seul le chef de projet responsable peut lancer la facturation, et seulement quand le jalon est atteint.

## Questions fréquentes {#fragen}

### Le client a payé, mais la facture est encore ouverte.

Lancer **Synchroniser AbaNinja**. Si rien n’arrive, saisir le paiement à la main.

### Une facture d’AbaNinja manque.

Lancer **Synchroniser AbaNinja**. S’il signale des factures sans client correspondant, choisir **Chercher dans AbaNinja** dans la fiche client et lier le client, puis relancer. Les brouillons d’AbaNinja n’apparaissent qu’une fois émis.

### L’IBAN n’est pas accepté.

Le chiffre de contrôle est faux. Comparer l’IBAN chiffre par chiffre avec le relevé bancaire.

### Comment obtenir une liste pour la fiduciaire ?

Choisir les filtres et **Exporter la liste** (CSV).

## Nouveautés {#neu}

- 02.01.2027 : les factures fournisseurs de Halora ne vont plus dans le dossier de Dimension Solaire. Elles restent dans Halora Work et partent comme avant vers AbaNinja ; dans SharePoint seulement quand un dossier est défini pour Halora. Le dossier affiché est le bon.
- 02.01.2027 : la tâche « … vérifier et émettre » se termine d’elle-même dès que la facture est émise et qu’aucun autre brouillon du projet n’est ouvert.
- 01.01.2027 : Les personnes qui valident les factures Halora sont désormais nommées (aussi pour les factures fournisseurs, le second visa et les relances). Qui ne peut pas valider clique sur **Transmettre pour validation** ; les personnes habilitées reçoivent une notification. Seules les personnes habilitées annulent une facture Halora émise. Si personne n’est enregistré, la direction valide. Rappel, relance et e-mail de facture commencent par le nom du client et se terminent par votre nom et la société ; un e-mail avec un espace réservé vide ne peut plus être validé.
- 01.01.2027 : Halora, dès que le portail client est activé : une facture n’apparaît dans le portail qu’une fois **envoyée** (transmise à AbaNinja ou envoyée par e-mail depuis la corbeille d’envoi). **Établir** ne suffit pas : jusque-là, la tranche s’appelle « Sera facturé plus tard » chez le client.
- 01.01.2027 : Halora, dès que le portail client est activé : le client voit sous **Paiements et factures** son plan de paiement (chaque tranche avec « à venir », « ouvert, payable jusqu’au » ou « payé le ») et ses autres factures. **Ouvrir la facture** y apparaît quand le PDF est enregistré ici (après **Par e-mail** ou pour la facture d’acompte du contrat). Le portail n’envoie pas de rappels ; les relances restent dans la tournée de relances.
- 01.01.2027 : **Émettre** demande confirmation et montre les écarts ; si l’étape de la tranche (p. ex. « après la MES ») n’est pas encore atteinte, seulement avec la case **Émettre quand même**. La tranche du plan de paiement reprend ensuite le délai de paiement de la facture. Sans nom de banque, le PDF indique seulement l’IBAN, le numéro TVA sans « TVA » répété. Pas de factures négatives ni rien d’un contrat d’entreprise annulé. Paiements à la main seulement supérieurs à 0 et pas dans le futur ; trop seulement avec la case, visible comme **Trop-perçu**. **Supprimer le paiement** avec confirmation, suppression et annulation figurent dans l’historique. **Par e-mail** est bloqué sans IBAN ou numéro TVA. Les brouillons du plan de paiement sont nommés selon l’ordre des tranches (dernière = facture finale). Si la liste est vide, un bouton **À facturer** l’ouvre. **Nouvelle facture** avertit si le projet a encore des tranches ouvertes dans le plan de paiement. Dans le PDF, le numéro client est comme partout (K0010), la ligne TVA s’appelle « TVA 8.1 % » et le titre n’est plus répété. En haut figurent **À facturer** et **Relances** avec leur nombre ; un clic ouvre l’onglet. Le niveau de relance suivant n’est possible qu’une fois le délai du précédent écoulé (10 jours après le rappel). **Émettre** n’est possible qu’une fois les positions modifiées enregistrées. La mail de facture se termine par votre nom et la société et parle de la « section paiement QR ». Un paiement daté de plus d’un an avant la facture est refusé. Dans le mandat Halora, seuls Chris ou Andy valident les factures (**Valider et émettre**) ; ensuite le PDF au style Halora est classé avec la facture et part de lui-même dans l’AbaNinja de Halora. Les factures fournisseurs téléversées sont aussi validées par Chris ou Andy, puis envoyées à l’adresse justificatifs de Halora (onglet **Sociétés & réglages**). La facture entre l’acompte et le solde s’appelle désormais **Facture intermédiaire** ; avec quatre tranches, il y en a deux, « 1re facture intermédiaire » et « 2e facture intermédiaire ». À l’émission de la facture finale, le nombre de défauts encore ouverts dans le projet est indiqué.
- 01.01.2027 : Dans le mandat Halora, le filtre **Bulle** est masqué.
- 30.12.2026 : Dans le mandat Halora, la société sur les factures s’appelle **Halora Energie AG**, et le PDF (**PDF**, **Par e-mail**, rappel) est établi sur le papier à en-tête Halora comme la facture d’acompte de Hünenberg : logo en haut à gauche, encadré **Facture à**, positions en tableau, section paiement QR en bas. **Synchroniser AbaNinja** reprend désormais aussi les positions des factures émises directement dans AbaNinja, si elles correspondent au total au centime près ; sinon il reste comme avant une ligne avec le total. Ainsi une facture AbaNinja apparaît aussi au format Halora via **PDF**. Les factures déjà reprises ne changent pas. Pour Dimension Solaire, le PDF reste identique.
- 29.12.2026 : Dans le mandat Halora, les nouvelles factures portent la société Halora Energie. Les factures émises par Dimension Solaire avant le transfert réapparaissent dans la liste et gardent leur société. Les brouillons sont passés à Halora Energie.
- 03.12.2026 : nouveau champ **Adresse justificatifs AbaNinja (DeepBox)** dans Réglages › Sociétés et banque. Les factures fournisseurs validées y partent en PDF.
- 03.12.2026: Onglets comme dans l’ancien CRM : **Du CRM** et **AbaNinja**, puis **Factures fournisseurs**. Filtres comme V234 : **Tous · Muri · Bulle** et **Planifiées · Émises · En retard · Payées** (cliquer à nouveau affiche tout). Finances est de nouveau une entrée propre, les frais sont sous Ma journée.
- 02.12.2026 : En haut du dossier, la chaîne **Client › Lead › Offre › Contrat › Projet › Facture › Service**. Chaque élément ouvre son dossier en un clic, les étapes manquantes sont en pointillé.
- 27.11.2026: glisser les factures fournisseurs en PDF : Halora Work les lit, nomme le fichier, le classe dans Compta, signale les régularisations et les envoie en validation à Erich ou Chris.
- 04.11.2026: **Synchroniser AbaNinja** reprend aussi les factures émises directement dans AbaNinja ; le message indique combien ont été lues et reprises et lesquelles n’ont pas de client.
- 03.11.2026: L’adresse de facturation, l’e-mail de facturation et le délai de paiement de la fiche client valent pour les nouvelles factures.
- 03.11.2026: Aperçu, relances avec validation, Mes projets avec Lancer la facturation, factures fournisseurs avec visa, blocage, promesse et passage en perte.
- 03.11.2026: Factures fournisseurs saisies à la main (pas encore payées) «Mettre à la corbeille», avec confirmation et «Annuler» ; les factures émises sont annulées. Restaurer depuis la corbeille (menu en haut à droite).
- 03.11.2026: Premier visa de la direction de projet avant l’émission.
- 03.11.2026: Seule l’administration modifie les données des sociétés et les réglages des factures ; aussi sous Réglages › Sociétés et banque.
- 31.10.2026: Le PDF de facture sert aussi pour la facture d’acompte du contrat d’entreprise.
- 31.10.2026: Recherche et fenêtre de détail uniformes comme dans tous les domaines.
- 22.10.2026: Factures avec À facturer, rappels, paiements et PDF avec section paiement QR.
