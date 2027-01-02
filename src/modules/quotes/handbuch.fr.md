---
stand: 2027-01-02
rollen: innendienst, verkauf, geschaeftsleitung
---

# Offres

Ici, un lead devient une offre : le service interne la prépare, le service externe la vérifie, le client la reçoit, puis on relance jusqu’à l’accord ou au refus. En cas d’accord, **Créer la commande** mène au contrat d’entreprise. La planification se fait dans Eturnity, les valeurs arrivent dans Halora Work par PDF.

## Qui travaille ici {#wer}

- **Service interne** : prépare les nouvelles offres (par défaut Andy, Chris en appui).
- **Vente** : vérifie, relance et note la décision.
- **Direction** : vue d’ensemble Muri et Bulle.

## Comment faire {#so}

### Lire le travail en cours

1. **Travail en cours** montre chaque offre comme une carte dans sa phase, de « À offrir » à « Gagnée ». **Offres** s’ouvre la première fois sur **Nouvelles offres** (comme dans l’ancien CRM), ensuite sur la dernière vue utilisée.
2. Traiter d’abord les indications rouges et orange : en retard (visite il y a plus de 5 jours ouvrables), relance due, question.
3. Cliquer une carte : l’offre s’ouvre en pleine page avec étapes, la liste **Jusqu’au contrat** et prochaine étape.

### Préparer une nouvelle offre

1. Ouvrir l’onglet **Nouvelles offres**. Tous les leads au statut « Offre en préparation » y figurent.
2. Cliquer la ligne et choisir **Traiter**. Les autres voient « En traitement par … ».
3. Planifier l’installation dans Eturnity et glisser le PDF sous **Reprendre les valeurs du PDF**. Date, montant, kWc, batterie et la **liste de matériel** (toutes les positions des coûts détaillés) se remplissent. Offres indicatives sans Eturnity : dans l’entrée, **Créer l'offre indicative**. Halora Work calcule à partir de la surface de toit (sonnendach.ch), de la consommation et des prix Eturnity (liste de prix, sinon offre la plus récente) les modules, l’onduleur, la batterie, les lignes avec « pourquoi », la subvention et la fourchette. Adapter les données, **Voir le PDF**, cocher la check-list, **Créer l'offre** : l’offre est créée pour ce lead avec le PDF et s’ouvre pour l’envoi. Déjà planifié dans Eturnity ? Déposer le PDF sous **Offre indicative rapide**. Si Eturnity regroupe la sous-construction en « K2 Systems », glisser ensuite le **rapport K2 Base** et **Reprendre dans la liste de prélèvement**.
4. S’il manque une information du service externe : **Question** sous **Que manque-t-il ?**.
5. Terminé : **À valider** au service externe.

### Envoyer l’offre

1. Après accord, ouvrir l’offre et choisir **Envoyer par e-mail**. Le texte est dans la langue du client, le PDF de l’offre est joint. Sans PDF coché, l’e-mail ne part pas.
2. L’e-mail est dans la [Boîte d’envoi](kapitel:outbox) et part après ton approbation. Dès qu’il est envoyé, l’offre passe d’elle-même à « Envoyée » et la relance démarre.
3. Si elle a été envoyée autrement (poste, en main propre) : mettre **Envoyée**.

### Relancer

1. Onglet **Relances** ou carte « relance due » : en haut, ce qui est dû aujourd’hui.
2. Appeler le client. Pas atteint : **Pas atteint**, l’offre revient dans 2 jours ouvrables.
3. Atteint : choisir le **Résultat** (compare, intéressé, nouvelle version, plus tard, oui, non). Halora Work fixe la prochaine relance selon le plan (jours 3, 10, 21, 30 après l’envoi). Avec **Oui**, on passe directement au contrat d’entreprise.
4. **Écrire avec l’IA** crée au besoin un e-mail de relance, que tu vérifies et approuves.

### Filtrer la liste de relance

1. En haut : Échues, Aujourd’hui, Dans 14 jours, Ouvert, **Échue depuis (Ø)** et **Plus de 180 jours**.
2. Filtrer par site, **Échue depuis** (aussi **Bientôt échue**), **Montant** dès 10'000, 25'000 ou 50'000 ; la recherche en haut vaut pour tous les onglets.
3. En dessous, les personnes avec leur nombre : un clic n’affiche que leurs offres, **Les miennes** seulement les tiennes.
4. Sous **⋯** par ligne : **Pas joint**, **E-mail de relance** (texte prêt dans la langue du client, la prochaine relance recule de 5 jours ouvrables), **Déjà construite**, **Retour à l'offre**.

### Noter la décision

1. Ouvrir l’offre, **Décision**.
2. **Gagnée** : continuer avec **Créer la commande** dans le chapitre [Contrats d’entreprise](kapitel:workcontracts).
3. **Perdue** : choisir le motif du refus. **Reportée** : motif et nouvelle date.

### Saisir une version révisée

1. Ouvrir l’offre, **Nouvelle version**, glisser le nouveau PDF et noter brièvement ce qui a changé.
2. Le montant et les kWc doivent être supérieurs à 0, sinon le champ indique ce qui manque.
3. **Reprendre comme offre actuelle** reprend les valeurs. L’offre ne compte pas pour autant comme envoyée, seul **Envoyée** le fait. Si elle est déjà envoyée, la relance recommence au premier jour du plan.
4. Toutes les versions restent visibles sous **Versions**.

### Valider l’offre pour le portail client (Halora)

La section **Portail client** du dossier d’offre n’apparaît que lorsque le portail est activé pour Halora.

1. Ouvrir l’offre, à droite dans la section **Portail client**, cliquer sur **Valider pour le portail**.
2. Choisir le PDF exactement tel que le client doit le voir (l’offre d’Eturnity) et confirmer.
3. Le client voit cette version dans son portail, acceptable jusqu’à la date **Valable jusqu’au** de l’offre.
4. En cas de changement : **Valider une nouvelle version**. La version précédente est alors retirée automatiquement.
5. Si le client ne doit plus voir l’offre : **Retirer** et indiquer le motif.

### Laisser le client choisir des options dans le portail (Halora)

Si l’offre Eturnity contient des **composants optionnels** (par exemple une batterie plus grande ou une borne de recharge), le client peut les ajouter lui-même dans le portail. Il voit tout de suite le nouveau prix. Son choix est un souhait, pas une commande.

1. D’abord **Valider pour le portail** (ci-dessus).
2. En dessous, la section **Choix dans le portail** liste les composants optionnels avec le prix client.
3. Pour un composant, ouvrir **Modifier les règles** et cocher : **Le client ne peut le choisir que s’il choisit aussi l’un de ceux-ci**, par exemple le secours uniquement avec une batterie. **Le client ne peut jamais le choisir avec**, par exemple une borne et une gestion de charge d’un autre fabricant. Les coches sont des règles, rien n’est choisi pour autant. **Recommander au client** affiche la marque «Recommandé» dans le portail. Sous chaque composant, une phrase indique ce qui s’applique (**Règle : …**). Deux variantes du même type (deux batteries, deux onduleurs, deux types de modules, deux sous-constructions) s’excluent d’elles-mêmes, même si tu ne coches rien. Si exceptionnellement les deux doivent pouvoir être choisies, enlève la coche sous **jamais avec** ; la mention **Autorisé par toi** apparaît alors.
4. **Activer le choix**. Ce n’est qu’alors que le client voit les éléments. Sans activation, il ne voit que le PDF.
5. Si le client choisit quelque chose, tu reçois la tâche **Wunsch zur Offerte … (Kundenportal)** avec la cloche : elle indique ce qu’il souhaite et le nouveau prix. Réponds-lui dans le dossier client sous **Portail client** dans les messages, adapte l’offre dans Eturnity et valide-la comme **nouvelle version**.

### Laisser le client signer tout de suite le contrat d’entreprise dans le portail (Halora)

Si le client ne doit pas seulement souhaiter, mais commander tout de suite, active dans la même section **Le client peut signer tout de suite le contrat d’entreprise**. C’est possible seulement quand la signature dans le portail est activée pour Halora, et seulement pour les personnes autorisées à valider des contrats pour le portail (dans le mandat Halora Andreas Meyer et Chris Rosenberg ; les autres voient qui le règle).

1. Dans la section **Choix dans le portail**, cocher **Le client peut signer tout de suite le contrat d’entreprise**.
2. Choisir les **Conditions de paiement dans le contrat**. La condition habituelle pour cette offre est proposée. Le choix est le même que pour la commande dans le domaine Contrats. Pour **Échéances libres**, saisir pour chaque tranche la désignation et le pour cent (100 % au total, le nombre maximal de tranches figure dans le titre) ; les désignations figurent telles quelles dans le contrat. Pour **Acompte libre (CHF)**, saisir le montant.
3. Sous **Signe pour nous**, choisir une personne. Une seule personne signe toujours. Sa signature doit être déposée sous **Mon compte** et y être autorisée pour le portail client, sinon la raison est indiquée et **Activer le choix** reste bloqué.
4. **Activer le choix**. Le client choisit dans le portail, clique sur **Établir et signer le contrat** et signe à la main avec un code par SMS.
5. Ensuite l’offre est acceptée, la commande est créée et tu reçois une tâche avec la cloche. Le contrat signé se trouve dans le dossier de contrat, section **Portail client**, sous **Contrat signé (PDF)**.

### Analyser

1. Onglet **Analyse** : choisir la période 30, 90 ou 365 jours.
2. En haut offertes, gagnées, perdues, taux de conclusion et durée moyenne jusqu’à la décision.
3. En dessous par personne, **Pourquoi perdues** et **Contre qui** (saisis lors de la relance).

### Attribuer les messages Eturnity

1. Onglet **Import PDF** : PDF et messages d’Eturnity pas encore attribués à une offre.
2. Choisir l’offre et attribuer.

## Statuts {#staende}

- **Nouveau** : prêt pour l’offre, personne n’y travaille encore.
- **En traitement** : quelqu’un du service interne y travaille.
- **Question** : il manque une information du service externe.
- **À valider** : terminée, le service externe la vérifie.
- **Offerte** : chez le client. L’offre passe à Muri ou Bulle, la première relance a lieu 3 jours après l’envoi.

## Automatique {#automatisch}

- Qui reçoit l’offre est réglé dans Paramètres › Responsabilités.
- Le dossier SharePoint est créé et déplacé en cas d’accord ou de refus.
- Les relances dues apparaissent sur Ma journée.
- Quand l’offre devient une commande, les achats proposent la liste de matériel du projet depuis la **liste de matériel** (matériel seulement, sans montage ni options).

## Règles {#regeln}

- La **chance** se saisit à la main ; vide = aucune chance saisie.

- Le montant de l’offre est **hors TVA**. Contrat d’entreprise et valeur du contrat sont TTC.
- Prix d’achat, marge et calcul seulement avec le droit **Prix**.
- Une **offre indicative** est sans engagement (fourchette, hypothèses). La créer n’est possible qu’après avoir regardé le PDF avec **Voir le PDF** ; les points sous **À vérifier avant de créer** sont des rappels. Elle part via **Envoyer par e-mail**.
- Une offre a **jusqu’à trois variantes**. L’offre indicative les calcule elle-même (A installation solaire, B avec batterie, C avec borne de recharge, selon les cases cochées ; **Afficher les variantes A/B/C** les désactive). Une autre variante Eturnity entre dans la même offre avec **PDF Eturnity comme variante**. **Choisir** reprend dans l’offre le montant, la puissance, la batterie et la liste de matériel de la variante ; le contrat en découle. Avec plusieurs variantes, une offre ne peut être acceptée qu’une fois une variante choisie.
- **Pompe à chaleur** et **toit** figurent dans l’offre indicative comme prix indicatif avec fourchette, jamais dans le total (comme la climatisation). L’administration fixe les fourchettes sous `einstellungen.richtofferte.preise`.
- Dans le portail, le client ne peut choisir que des composants optionnels de l’offre Eturnity, et seulement après **Activer le choix**. Avec une nouvelle version dont les composants ou les prix ont changé, le choix est de nouveau désactivé jusqu’à ce que tu le réactives.
- Si l’offre comporte plusieurs **variantes**, le client les voit toutes dans le portail avec le prix et le PDF et en choisit une. Son choix fixe le montant, la puissance et la liste de pièces de l’offre, exactement comme quand tu choisis la variante ici. **Composer** n’apparaît dans le portail qu’après le choix et ne montre que les composants de cette variante. Si un élément est fixe dans une variante (par exemple la batterie), « possible uniquement avec » est rempli pour lui, et ce qui ne va jamais avec lui n’y est pas proposé. Pour une offre indicative, les variantes sont des prix indicatifs pour comparer, sans choix.
- Avec **Le client peut signer tout de suite le contrat d’entreprise**, le client commande de façon ferme. Notre signature n’entre dans le contrat qu’une fois que le client a signé. Une remarque du client ne figure jamais dans le contrat, elle t’arrive comme tâche.
- Les versions validées pour le portail client ne peuvent **pas être modifiées**, seulement retirées (avec motif). Le client ne voit que la version valable.

## Questions fréquentes {#fragen}

### Le PDF Eturnity ne remplit rien.

Seuls les PDF d’Eturnity sont lus en entier. Pour un devis de l’ancien outil de Bulle, seules les valeurs principales se remplissent, sans liste de matériel. Compléter le reste à la main.

### Comment accéder au calcul ?

Dans l’offre, choisir **Calcul**. Il s’ouvre dans le chapitre [Prix](kapitel:pricing).

## Nouveautés {#neu}

- 02.01.2027 : Le PDF de l’offre indicative montre en page 2 de nouvelles images propres (installation solaire, pompe à chaleur, climatisation, toit), un peu plus grandes. Si tu as déposé une photo dans **Mon compte**, elle apparaît ronde à côté de « Votre interlocuteur » en page 1 et dans l’encadré foncé en page 2.
- 02.01.2027 : **Établir l’offre ferme** fait le ménage dans l’offre indicative : les variantes au prix indicatif, la présélection et le choix dans le portail client disparaissent, l’offre indicative quitte le portail jusqu’à la validation de la version ferme, et le titre « Offre indicative » devient p. ex. « Photovoltaik 10.8 kWp mit Batterie ». Une offre acceptée est en lecture seule : **Nouvelle version**, **Envoyer par e-mail**, **PDF Eturnity comme variante** et **Saisir des variantes** disparaissent, la relance automatique s’arrête. Le PDF de l’offre indicative n’écrit plus « 0 m² » sans surface de toit connue et ne cite sonnendach.ch que s’il y avait des données de toit. Une batterie sans unité reçoit « kWh ».
- 01.01.2027 : Halora uniquement en allemand : les e-mails et SMS aux clients du mandat Halora sont toujours en allemand, même si le client est indiqué en français (offre, relance, offre indicative, facture, rappel, contrat d’entreprise, rapport, automatisations, maintenance, lien de rendez-vous). La langue du client reste enregistrée. Dimension Solaire reste inchangé.
- 01.01.2027 : **Envoyer par e-mail** a de nouveaux textes : l’offre cite son numéro et propose de la parcourir ensemble. L’offre indicative suit le modèle « Offres indicatives Halora » : remerciement, phrase sur Halora, investissement après subventions et fourchette comme dans le PDF, visite sur place possible dès une date. À l’envoi s’ajoute le cadre Halora avec votre photo et, si le client y a accès, le portail client.
- 01.01.2027 : Sur une offre indicative, **Établir l’offre ferme** mène à l’offre ferme : déposer le PDF Eturnity, vérifier le montant, la même offre devient ferme et peut ensuite être acceptée. Pour une demande de prix indicatif, **Créer l'offre indicative** est en haut ; **Traiter** ne crée plus d’offre ordinaire. L’offre indicative reprend surface de toit et consommation de la visite. **Variantes** et **Nouvelle version** signalent un montant invalide ou un PDF non reconnu.
- 01.01.2027: Portail client (Halora, encore désactivé) : **Valider pour le portail** indique dès la boîte de dialogue si le client n’a pas encore d’accès au portail. Aucun e-mail ne part alors ; invite-le d’abord depuis le dossier client (**Inviter au portail**).
- 01.01.2027: **Le client peut signer tout de suite le contrat d’entreprise** (Halora, encore désactivé) : les conditions de paiement sont les mêmes que pour la commande, avec en plus **Échéances libres** (désignation et pour cent). Dans le mandat Halora, seuls Andreas Meyer et Chris Rosenberg peuvent l’activer, car eux seuls valident les contrats d’entreprise et signent pour l’entreprise.
- 01.01.2027: Portail client (Halora, encore désactivé) : **variantes** dans le portail. Dans la section **Portail client** du dossier d’offre figure **3 variantes dans le portail** avec l’état **Aucune choisie** ou **Choisie : variante B**. Le client compare les variantes avec le prix et le PDF et en choisit une ; tu reçois la notification « Variante choisie dans le portail client », et cela figure dans l’historique du client. Ensuite, il compose exactement cette variante. Sous chaque composant figure **Dans la variante …** ; là où le client ne peut pas le choisir, une remarque le dit.
- 01.01.2027: Portail client (Halora, encore désactivé) : une **offre indicative** apparaît dans le portail comme **prix indicatif** : sans délai, sans commande possible, sans « Choix dans le portail ». Le client peut y **demander un rendez-vous** ; la demande arrive comme tâche « Terminanfrage zur Richtofferte … » chez la personne qui suit la demande. Une seule demande est en cours par offre indicative.
- 01.01.2027: Portail client (Halora, encore désactivé) : la fenêtre **Valider pour le portail** contient la case **Informer le client par e-mail** (cochée d’avance). Un bref e-mail sans prix, avec le lien de connexion, part alors, une seule fois par personne et par version. Si le client n’a pas encore d’accès, le message le dit ; **Informer le client** permet de le faire plus tard.
- 01.01.2027 : **Jusqu’au contrat** remplace les « Documents » à cocher. L’offre indicative n’a plus de cases à cocher, la créer est possible après **Voir le PDF**.
- 01.01.2027: Portail client (Halora, encore désactivé) : la personne qui suit l’offre est, dès avant le contrat, **l’interlocuteur** du client dans le portail et reçoit ses messages comme tâche. Une fois l’offre acceptée ou un contrat d’entreprise établi au bureau signé, le client ne peut plus la composer dans le portail.
- 01.01.2027: Portail client (Halora, encore désactivé) : le **souhait du client depuis le portail** figure désormais directement dans le dossier de l’offre sous « Choix dans le portail » : ce qu’il a choisi et écrit, s’il a déjà reçu une réponse, et le lien **Vers la tâche avec la réponse**. La cloche va en plus à la personne qui suit le lead. Dès qu’une offre est dans le portail, le client lit « Votre offre est prête ». Si une offre est perdue, elle disparaît d’elle-même du portail. Les prix du portail sont arrondis à 5 centimes, comme dans le contrat.
- 01.01.2027 : « Visite sur place dès le » de l’offre indicative se remplit seule avec la première visite libre dans l’agenda de Chris et Loris (Outlook, absences, visites réservées). En dessous figure qui est libre et quand ; la date reste modifiable. La photo de titre suit la sélection : les mêmes 7 images que le calculateur de halora.ch (solaire, pompe à chaleur, borne et chaque combinaison).
- 01.01.2027 : les **variantes** sont de retour, jusqu’à trois par offre. L’offre indicative calcule A, B et C elle-même et les compare dans le PDF ; **PDF Eturnity comme variante** ajoute une autre variante Eturnity à la même offre. L’offre indicative sait désormais aussi la **pompe à chaleur** (air-eau ou sonde géothermique) et le **toit** (nouvelle couverture, avec isolation) en prix indicatif ; une demande seulement pour pompe à chaleur, climatisation ou toit fonctionne aussi sans installation solaire. Une position supplémentaire compte tout de suite. **Calcul** n’apparaît plus qu’avec le droit « Prix » et ramène avec **Retour à l’offre**. Le PDF de l’offre indicative suit de nouveau exactement le modèle « Offres indicatives Halora » : mention « Reprend les activités de Dimension Solaire en Suisse alémanique », production annuelle selon sonnendach.ch, « Réponse en 1 jour ouvrable » ; les variantes figurent en page 2 sous les options, « Votre maison peut faire plus » reste.
- 01.01.2027 : **Nouvelle version** n’accepte plus de valeurs absurdes et ne met plus une offre pas encore envoyée sur « Envoyée ». **Envoyer par e-mail** ne part qu’avec le PDF joint. L’offre indicative signale quand les modules ne tiennent pas sur la surface du toit. Dans le PDF de l’offre indicative, la batterie figure en capacité utilisable, la note sur la climatisation seulement s’il y en a une, et un rendez-vous déjà fixé apparaît comme « Votre visite sur place ». Les montants des listes portent « hors TVA ». Une fois l’e-mail de l’offre envoyé, l’offre passe d’elle-même à « Envoyée » ; **Envoyée** n’accepte plus de date future. Une offre indicative porte la marque « Offre indicative (sans engagement) », n’a pas de « valable jusqu’au » et ne peut pas être acceptée ; elle ne donne pas non plus de contrat.
- 01.01.2027 : Dans le mandat Halora, les boutons **Bulle** sont masqués (onglets et filtres), car Halora travaille seulement à Muri. Les e-mails d'offre et de relance sont au nom de **Halora Energie AG** dans le mandat Halora.
- 31.12.2026 : **Le client peut signer tout de suite le contrat d’entreprise** dans la section **Choix dans le portail** (Halora, encore désactivé) : le choix du client donne tout de suite le contrat d’entreprise, qu’il signe dans le portail. Tu choisis les conditions de paiement et qui signe pour nous.
- 31.12.2026 : **Choix dans le portail** dans le dossier d’offre (Halora, dès que le portail est activé) : le client peut ajouter lui-même des composants optionnels de l’offre Eturnity. Tu coches sous **Modifier les règles** ce qui va ensemble et cliques sur **Activer le choix**. Le client ne peut jamais choisir deux batteries (ou deux onduleurs) ensemble, sauf si tu l’autorises expressément. Son souhait t’arrive comme tâche.
- 30.12.2026 : Section **Portail client** dans le dossier d’offre (Halora, dès que le portail est activé) : **Valider pour le portail**, **Voir**, **Retirer**. Chaque validation est une version figée.
- 28.12.2026 : Le PDF de l’offre indicative ressemble maintenant aux offres Halora d’Eturnity : titre à gauche, logo à droite, coûts en tableau encadré, en-tête de tableau noir, date et numéro en bas. En plus une photo en haut, « Votre maison peut faire plus » avec images et un appel clair « Fixer une visite sur place » avec téléphone.
- 27.12.2026 : Dans « Nouvelles offres », chaque entrée sans offre a **Offre indicative rapide** : **Créer l'offre indicative** calcule l’offre avec les vrais prix Eturnity et crée le PDF (style Halora ou Dimension, deux pages). Ou déposer directement le PDF Eturnity terminé.
- 16.12.2026 : Dans la fiche de l’offre, **Déplacer vers Halora Energie** (sous **Plus**) : tout le mandat (lead, offre, contrat, projet, factures, service) avec tâches, documents et historique passe au mandat Halora. Avant, Halora Work montre ce qui sera déplacé. Si le client a encore d’autres mandats chez Dimension, il y reste et Halora en reçoit une copie.
- 08.12.2026 : Glisser le **rapport K2 Base** (PDF de K2) dans **Reprendre les valeurs du PDF** : sa liste d’articles remplace la ligne « K2 Systems », et **Reprendre dans la liste de prélèvement** met chaque pièce K2 sur le bon de prélèvement (aussi pour la commande, réservée à nouveau). Montage et raccordement ne comptent plus comme matériel.
- 08.12.2026 : En glissant les PDF Eturnity, sans lead correspondant on peut **Choisir un client …** ; l’offre est alors créée directement chez le client. Après **Exécuter** et dans la liste de matériel du dossier, **Bon de prélèvement** ouvre dans le stock ce qui se trouve à quel emplacement et ce qu’il faut commander.
- 03.12.2026: Onglets comme dans l’ancien CRM : **Nouvelles offres**, **Offres Bulle**, **Offres Muri**, **Relances**. **Importer des offres PDF** dans Bulle/Muri ; réserve de travail et analyse sont masquées.
- 02.12.2026 : En haut du dossier, la chaîne **Client › Lead › Offre › Contrat › Projet › Facture › Service**. Chaque élément ouvre son dossier en un clic, les étapes manquantes sont en pointillé.
- 27.11.2026 : Variantes, validation rabais/marge et chance automatique sont masquées (jamais convenues). La chance se saisit à la main.
- 20.11.2026 : Relances : filtres moins utilisés (Échue depuis, Montant, Personne) sous **Filtres**, les tuiles à 0 disparaissent. Les documents de l’offre s’ouvrent dans l’aperçu avec ← → et **Envoyer par e-mail**.
- 19.11.2026 : Relance comme V234 et mieux : personnes avec nombre, montant dès 10'000/25'000/50'000, indicateurs **Échue depuis (Ø)** et **Plus de 180 jours**, par ligne **E-mail de relance** et **Retour à l'offre**. **Clic droit** sur une offre envoyée : **Résultat**, **Acceptée**, **Refusée**, **Reportée**, **Déjà construite**, **E-mail de relance**. Dans le dossier de l’offre **+ Tâche** et **Historique des modifications** (qui a modifié quoi et quand, aussi sur le lead).
- 19.11.2026: **Offres** s’ouvre la première fois sur **Nouvelles offres**, ensuite sur la dernière vue utilisée (mémorisée par personne).
- 19.11.2026: **Clic droit** sur une offre dans les listes Muri et Bulle (sur mobile, appui long) : ouvrir, ouvrir le dossier client, ouvrir dans Google Maps, appeler, écrire un e-mail.
- 04.11.2026: Six vues au plus, **Import PDF** est sous **Plus**. Dans « Chance et indications », seuls les champs remplis s’affichent, les vides après **+ autres informations**.
- 03.11.2026: «Mettre à la corbeille» pour les offres (en-tête du dossier d'offre), avec confirmation et «Annuler». Restaurer depuis la corbeille (menu en haut à droite).
- 03.11.2026: Liste de matériel du PDF Eturnity dans l’offre, puis liste de matériel aux achats ; les offres sans numéro CRM sont attribuées via le projet Eturnity (« hyd-… »).
- 03.11.2026: Onglet Analyse (taux, par personne, motifs de perte, concurrence).
- 03.11.2026: Travail en cours comme vue de départ, offre en pleine page, relance avec résultat selon le plan, variantes, validation et chance.

- 31.10.2026: Les dossiers d’offres dans SharePoint sont créés et déplacés automatiquement.
