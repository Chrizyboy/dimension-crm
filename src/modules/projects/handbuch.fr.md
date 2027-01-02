---
stand: 2027-01-02
rollen: projektleitung, geschaeftsleitung, innendienst
---

# Projets & montage

Chaque commande signée passe ici par les autorisations, la préparation et le montage jusqu’à la mise en service (MES) et la clôture. Avec la planification des chantiers par site et par semaine, les sous-traitants et les absences.

## Qui travaille ici {#wer}

- **Direction de projet (Andy, José)** : mène les projets, planifie chantiers et interventions.
- **Service interne** : dépose les demandes et suit les autorisations.
- **Direction** : vue d’ensemble de tous les chantiers.

## Comment faire {#so}

### Commencer la journée au poste de pilotage

1. Vue **Poste de pilotage** : tous les projets en cours en **Muri · Bulle** (une colonne par site, selon le prochain jour de chantier, comme la planification de l’ancien CRM), **Par phase** ou en **Liste**. Le choix reste mémorisé. Les cartes avec une indication rouge sont bloquées (commander le matériel, autorisation en retard, paiement ouvert, défauts).
2. Vue **Ma semaine** : ce qui est dû cette semaine et la suivante, en haut **En retard et bloqués**. Basculer entre **Mes projets** et **Tous les projets**.
3. Un clic sur une carte ouvre le dossier du projet en pleine page.

### Noter défauts et travaux restants

1. Dans le dossier, la carte **Défauts et travaux restants** : choisir le type (**Défaut** ou **Travail restant**), texte, délai, **Saisir**.
2. La coche le marque réglé ; les éléments réglés peuvent être rouverts.
3. Tant que quelque chose est ouvert, la **remise** ne peut pas être clôturée.
4. Halora avec portail client : si le client doit voir le point, cocher **Visible pour le client** avant **Saisir**. Plus tard, l’œil à droite du point l’active ou le désactive.

### Saisir les intervenants

1. Dans le dossier, la carte **Intervenants**, **Ajouter** : rôle (électricien, échafaudage, gestionnaire de réseau …) et contact du carnet d’adresses.
2. Téléphone et e-mail figurent alors directement dans le dossier. Les rôles sont une liste de choix dans les paramètres.

### Planifier une nouvelle commande

1. Vue **Chantiers**, en haut **Commandes sans date de chantier** (les plus récentes d’abord).
2. **Date de chantier** : avec date (date fixée, intervention de l’équipe interne), sans date (**Reprendre sans date**) ou dans le passé (considérée comme construite, seulement avec la case **Oui, l’installation est déjà construite**).
3. Chaque reprise s’annule avec **Annuler la dernière étape de chantier**.

### Suivre la feuille de route d’un projet

1. Ouvrir le projet, onglet **Feuille de route** : six phases de la commande à la clôture.
2. Un clic sur une étape pose le statut suivant ; date, délai et note peuvent être saisis.
3. Les étapes **posées automatiquement** viennent du contrat, du plan de paiement, du planning ou de la date de MES. Pas à la main.

### Déposer et suivre les autorisations

1. Vue **Autorisations** : toutes les autorisations ouvertes, en retard et bientôt dues de tous les projets.
2. Dans le projet, imprimer les demandes pré-remplies : **Demande de raccordement (TAG)**, **Annonce à la commune**, **Subvention (Pronovo)**.
3. Noter dépôt et autorisation avec la date.

### Planifier les interventions

1. Vue **Planning** : vue **Chantiers** ou **Équipe**, période 2 semaines, 6 semaines ou trimestre.
2. À droite sous **À planifier** : chantiers sans date ; les glisser sur le planning.
3. Glisser une barre déplace l’intervention, au bord droit on change la fin. Rouge = conflit (absent ou en double).
4. **Imprimer / PDF** pour l’affichage.

### Demander un sous-traitant

1. Ouvrir le projet, onglet **Sous-traitants**, **Mandat au sous-traitant** : prestation, montant, date.
2. **Demande par e-mail** met la demande dans la [Boîte d’envoi](kapitel:outbox).
3. Noter la réponse : **Confirmé** ou **Annulé**.

### Saisir des absences

1. Vue **Absences**, **Saisir une absence** : personne, du, au, demi-journée.
2. Vacances et « absent » d’Outlook apparaissent tout seuls.
3. Pour tout le monde : direction et comptabilité ; le ou la supérieur·e direct·e (dossier du personnel) aussi pour son équipe, les autres seulement pour eux-mêmes.

### Mise en service et clôture

1. Le monteur remplit le procès-verbal de MES sur mobile, voir [Chantier & rapports](kapitel:fieldwork).
2. Avec la MES, l’installation est créée dans [Service & garantie](kapitel:aftersales).

## Statuts {#staende}

- **Commande** : signée, pas encore en chantier.
- **Date en attente / Date fixée** : en planification.
- **En chantier** : montage en cours.
- **MES en attente** : construit, mise en service manquante.
- **En service** : mise en service faite, planning, défauts ou tranches encore ouverts.
- **Terminé** : tout est fait, dossier fermé.
- Matériel : **Matériel ouvert**, **Matériel commandé**, **Matériel en stock**.

## Automatique {#automatisch}

- Un projet naît avec le contrat d’entreprise signé.
- Contrat, date, montage, MES et paiements posent leurs étapes dans la feuille de route.
- Le matériel du projet vient du chapitre [Achats & matériel](kapitel:purchasing).

## Règles {#regeln}

- Ne jamais poser à la main les étapes automatiques. Annuler seulement avec **Annuler la dernière étape de chantier**.
- La check-list électricien fait partie de la feuille de route et doit être faite avant la MES.
- Remise seulement quand aucun défaut ni travail restant n’est ouvert.
- Les infos client aux étapes clés ne partent qu’après validation dans la [Boîte d’envoi](kapitel:outbox).
- Halora avec portail client : la feuille de route informe aussi le client. Ne marquer une étape comme faite que si elle l’est vraiment ; la date apparaît dans le portail.
- Halora avec portail client : les **réserves de la réception** et les défauts que le client signale lui-même apparaissent dans le portail sous « Projet », comme « Points en suspens », avec le texte du rapport ou le sien. Les défauts que tu saisis à la main dans le projet n’y apparaissent qu’avec la case **Visible pour le client**, alors avec ton texte (sans lieu, délai ni responsable) ; sans la case, ils restent internes. Un point réglé reste affiché 30 jours comme réglé ; ta note reste interne.

## Questions fréquentes {#fragen}

### Je ne peux pas cliquer une étape.

Elle est posée automatiquement ; l’indication montre d’où elle vient (p. ex. « Vient du plan de paiement »).

### La date est dans le passé.

L’installation est alors considérée comme construite : projet terminé, toutes les étapes jusqu’à la mise en service faites, installation créée avec la date de mise en service. Réservé aux anciens projets ; **Planifier** ne fonctionne qu’avec la case **Oui, l’installation est déjà construite et en service**. Tout peut être annulé.

### Pourquoi l’historique affiche « Info client en attente de validation » ?

Au contrat, à la date, au montage, à la MES et à la réception, l’automation prépare une info pour le client. Elle ne part que lorsque quelqu’un la valide dans la boîte d’envoi.

## Nouveautés {#neu}

- 02.01.2027 : Portail client (Halora, encore désactivé) : le client ne voit un défaut ou un travail restant saisi à la main que si tu coches **Visible pour le client** (à la saisie ou plus tard avec l’œil sur le point). Il lit alors ton texte sous « Points en suspens », avec « Consigné par nos soins le … ». Sans la case, le point reste interne comme avant. Aucun e-mail n’est envoyé.
- 02.01.2027 : la **Date de chantier** affiche des avertissements si le premier jour n’est pas ouvrable, si des autorisations sont ouvertes ou si la commande n’est pas complète (par exemple l’acompte). La carte du tableau de bord écrit « À faire : … » devant la prochaine étape. Le filtre **Site** n’apparaît que si des projets sont en cours sur plusieurs sites. Halora : seule une personne habilitée au visa devient responsable de projet ; sinon la personne des Réglages › Responsabilités, le rôle Direction de projet ou la direction. La **Remise** ne peut pas non plus être mise sur « Pas nécessaire » s’il reste des défauts ouverts.
- 01.01.2027 : Après la mise en service, le projet est **En service**. Il n’est **Terminé** que lorsque les étapes obligatoires, les défauts et toutes les tranches sont réglés. Le tableau de bord **Par site** ne montre que les sites avec des projets. **Planifié automatiquement** indique l’étape de l’e-mail au client.
- 01.01.2027 : Portail client (Halora, encore désactivé) : sous « Projet », le client voit désormais les **points en suspens** après la réception : réserves du rapport de réception et ses propres signalements, chacun une seule fois. Les défauts saisis à la main et tes notes restent internes.
- 01.01.2027 : Portail client (Halora, encore désactivé) : une étape clé n’est terminée pour le client que lorsque les travaux ont réellement eu lieu. Une étape ultérieure cochée à la main (par exemple « Pronovo annoncé ») ne termine plus **Préparation** ni **Montage** ; seul l’état du chantier le fait (montage commencé ou mise en service). Les étapes considérées comme faites uniquement pour cette raison ne figurent pas chez le client comme confirmées une à une.
- 01.01.2027 : L’étape **Acompte** de la feuille de route passe maintenant à coup sûr à « fait » dès que la première tranche du plan de paiement est payée, même si les tranches n’ont pas de date d’échéance. Avant, elle pouvait rester ouverte. Dans le portail client (Halora, pas encore activé), **Nous en sommes ici** se trouve à l’étape clé jusqu’où le travail est arrivé ; ce qui manque encore avant s’appelle « reste à faire » chez le client.
- 01.01.2027 : Halora, dès que le portail client est activé : le client voit la feuille de route de son projet sous forme d’**étapes clés** (commande, autorisations et subventions, préparation, montage, mise en service et réception, clôture). Ce que tu coches ou marques comme déposé dans la feuille de route apparaît aussitôt chez lui, avec la date. Il ne voit jamais les notes, les délais ni les étapes internes.
- 01.01.2027 : une **Date de chantier** dans le passé ne clôt le projet que si la case **Oui, l’installation est déjà construite et en service** est cochée. Une date mal saisie ne marque plus rien comme construit. **Annuler la dernière étape de chantier** demande confirmation et ne fonctionne que si le projet n’a pas évolué depuis (sinon corriger à la main) ; l’étape figure dans l’historique. La date de chantier et le planning ne proposent plus de jour férié du site comme jour ouvrable (p. ex. Nouvel An) et calculent la durée sans eux. Le calcul affiche « aucun coût saisi » au lieu d’une marge de 100 %. Une étape du planning n’accepte pas de date dans le futur, avant 2000 ou (pour un nouveau projet) plus d’un an avant sa création. Une réserve à la réception et un défaut signalé par le client au portail figurent aussi sous **Défauts et travaux restants**, avec leur origine (rapport ou cas de service). Si le cas de service est réglé, le défaut l’est aussi ; si toutes les réserves sont réglées, la tâche « Abnahme mit Vorbehalt » aussi.
- 16.12.2026 : Dans la fiche du projet, **Déplacer vers Halora Energie** (menu **⋯**) : tout le mandat (lead, offre, contrat, projet, factures, service) avec tâches, documents et historique passe au mandat Halora. Avant, Halora Work montre ce qui sera déplacé. Si le client a encore d’autres mandats chez Dimension, il y reste et Halora en reçoit une copie.
- 08.12.2026 : Si des offres acceptées n’ont pas encore de commande, la **planification des chantiers** montre en haut un avis avec **Reprendre comme commandes** : cocher, puis **Reprendre comme commande** (en cours, va dans la planification et réserve au stock) ou **Déjà construit** (repris comme terminé). Sans plan de paiement ni contrat d’entreprise. Dans le dossier du projet, nouveau en haut : **Bon de prélèvement**.
- 03.12.2026: Onglets comme dans l’ancien CRM : **Planification**, **Planning**, **Autorisations**. Ma semaine et Tous les projets sont masqués.
- 02.12.2026 : En haut du dossier, la chaîne **Client › Lead › Offre › Contrat › Projet › Facture › Service**. Chaque élément ouvre son dossier en un clic, les étapes manquantes sont en pointillé.
- 27.11.2026: L’entrée de la barre latérale s’appelle **Planification**. En haut, on passe à Chantier & rapports et Achats & matériel.
- 20.11.2026 : Dans le poste de pilotage, les tuiles du haut filtrent ; les filtres rapides à combiner se trouvent sous **Filtres**. Dans le **Planning**, l’état du chantier est sous **Filtres**, les conflits à côté du site.
- 19.11.2026 : Dans le menu **⋯** du dossier projet : **+ Tâche** (liée au projet) et **Historique des modifications** (qui a modifié quoi et quand).
- 19.11.2026 : poste de pilotage avec **Muri · Bulle** : une colonne par site, triée selon le prochain jour de chantier, la phase sur chaque carte. Dans la recherche (Ctrl K), « Bauplanung » trouve ce domaine.
- 11.11.2026: Les absences saisies ici partent comme dans « Saisie du temps » en demande à la direction du temps (Chris, Loris) ; maladie et accident valent tout de suite.
- 04.11.2026: La fiche n’affiche les champs vides qu’après **+ autres informations** ; les champs remplis restent visibles.
- 04.11.2026: Le tableau de bord n’affiche que les chiffres différents de 0 ; « projets en cours » reste toujours affiché.
- 03.11.2026: «Mettre à la corbeille» pour les projets (menu «⋯» dans le dossier du projet), avec confirmation et «Annuler». Restaurer depuis la corbeille (menu en haut à droite).
- 03.11.2026: Les supérieur·e·s direct·e·s saisissent les absences de leur équipe.
- 03.11.2026: Planning sur mobile : choisir plusieurs personnes à la fois.
- 03.11.2026: Interventions avec activités (nacelle, remorque, toit avant 1990) ; s’il manque un permis obligatoire dans l’équipe, le planning avertit en jaune.
- 03.11.2026: Poste de pilotage, Ma semaine et dossier de projet en pleine page ; défauts et travaux restants, intervenants avec rôle, info client aux étapes clés avec validation.
- 01.11.2026: Planning des chantiers avec vue chantiers ou équipe, conflits en rouge.
