---
stand: 2027-01-01
rollen: projektleitung, innendienst, montage, geschaeftsleitung
---

# Après-vente

Tout ce qui suit la construction : pannes, réclamations, cas de garantie chez le fabricant et contrôles. La **Centrale** montre chaque cas ouvert par étape et le temps restant jusqu’à la réaction. L’onglet **Installations** contient les données de chaque installation construite avec garantie et composants.

## Qui travaille ici {#wer}

- **Service interne** : prend les appels et mails, saisit le cas, planifie le rendez-vous.
- **Andy (attribue)** : reçoit chaque nouveau cas et choisit le collaborateur qui le reprend.
- **Direction de projet et responsables du service** : diagnostic, cas de garantie chez le fabricant, clôture et facturation.
- **Montage** : voit l’intervention sur le portable et rédige le [Rapport](kapitel:fieldwork).

## Comment faire {#so}

### Saisir un nouveau cas

1. **Nouveau cas**, choisir la source sous **Provenance ?** (appel, mail …).
2. Choisir client et installation. Halora Work indique tout de suite si une **Garantie** court encore.
3. Fixer **Gravité ?** (par exemple « Installation à l’arrêt »), puis **Composant**, **Code d’erreur**, **Sur place**, **Accès** et photos.
4. **Enregistrer**. Numéro (S001 …), priorité, délai de réaction et liste de contrôle sont fixés par Halora Work. Le cas va d’abord à Andy pour attribution.

### Attribuer un cas

1. Dans la centrale, choisir **À attribuer**. Ces cartes portent l’étiquette **À attribuer**.
2. Ouvrir la carte. En haut : « Qui reprend le cas ? » : choisir la personne sous **Choisir le collaborateur**.
3. Elle reçoit une cloche, l’historique indique « Zugeteilt an … ». Pour réattribuer plus tard : en haut à droite **Attribuer à**.

### Traiter un cas

1. Dans la centrale, cliquer sur la carte. Le dossier s’ouvre en pleine page.
2. En haut, les **Étapes** : Entrée, Diagnostic, Rendez-vous, Sur place, Pièces / RMA, Terminé, Facturé.
3. Sous **Historique**, noter ce qui se passe : **Note**, **Appel**, **E-mail** ou **SMS**, puis **Noter**.
4. Cocher la **Liste de contrôle** ; s’il manque un point, **Ajouter une étape**.
5. Dans la centrale, une carte peut aussi passer à la colonne suivante avec **Changer l’état**.

### Gérer un cas de garantie chez le fabricant

1. Dans le dossier, **Saisir un cas de garantie** : fabricant, composant, numéro de série, **Numéro RMA**.
2. Mettre à jour le statut jusqu’à l’arrivée de la pièce ; saisir une **Note de crédit** si le fabricant paie.

### Clôturer et facturer

1. Après l’intervention, le rapport figure sous **Rapports et facturation**.
2. Payant ? **Créer la facture** crée un brouillon dans [Factures](kapitel:invoices).
3. **Terminé** et indiquer ce qui a été fait (va dans l’historique). Les points ouverts de la liste de contrôle et une intervention encore à venir sont signalés. Si le client revient : **Rouvrir**.

### Traiter une annonce du site web

1. Filtre rapide **Site web**. Halora Work a cherché client et installation via numéro de projet, adresse, mail ou téléphone.
2. Pas trouvé : filtre **Sans client**, ouvrir le cas et choisir le client ou **Créer comme nouveau client**.

### Gérer les installations

1. Onglet **Installations**, filtre **Contrôle à faire** ou **Garantie échue bientôt**.
2. Ouvrir l’installation : mise en service, **Garantie jusqu’au**, **Prochain contrôle**, lien de monitoring et composants avec numéro de série (**Ajouter un composant**).

## Statuts {#staende}

- **Entrée** : nouveau, personne dessus.
- **En cours** : diagnostic en cours.
- **Planifié** : rendez-vous sur place fixé.
- **Attente pièces** : pièce de rechange ou RMA chez le fabricant.
- **Terminé** : clôturé ; visible 14 jours dans le tableau.
- La carte montre le délai de réaction : **encore …** ou **… de retard**.

## Automatique {#automatisch}

- Chaque nouveau cas, aussi du site ou d’un mail, va d’abord à Andy (en cas d’absence au remplaçant). Il reçoit une cloche.
- Halora Work complète projet, lieu, priorité, délai de réaction, liste de contrôle et garantie à l’enregistrement.
- Les annonces du formulaire de panne du site deviennent des cas ; le client reçoit une confirmation via la [Boîte d’envoi](kapitel:outbox), les responsables une notification.
- Un cas peut naître directement d’un mail dans la [Boîte de réception](kapitel:inbox).
- Les installations sont créées avec la mise en service dans le [Projet](kapitel:projects).
- Les cas urgents et ouverts ainsi que les contrôles dans 30 jours figurent sur [Ma journée](kapitel:today).

## Règles {#regeln}

- Seule l’administration règle délais de réaction, listes de contrôle, responsables et textes de confirmation.
- Ce qui part vers le client passe par la boîte d’envoi.
- Halora avec portail client : le client y voit son installation telle qu’elle figure dans la fiche d’installation (composants, numéros de série, dates de garantie, lien de monitoring, contrat d’entretien), et chaque cas de service avec numéro, type, état et rendez-vous. Il ne voit jamais le titre, la description, l’historique ni la liste de contrôle d’un cas.

## Questions fréquentes {#fragen}

### En combien de temps devons-nous réagir ?

Cela dépend de **Gravité ?** et figure sur la carte comme « Rendez-vous au plus tard … ». L’administration fixe les délais.

### Le client a deux installations.

Choisir la bonne installation dans le cas. **Cas précédents** montre ce qui s’est déjà passé sur cette installation.

## Nouveautés {#neu}

- 01.01.2027: Portail client (Halora, encore désactivé) : pour une **panne** ou un **défaut**, le client peut joindre jusqu’à trois photos. Elles se trouvent dans les fichiers du cas, l’historique indique « Foto aus dem Kundenportal ». Si le client revient sur une réponse, la **question complémentaire** figure dans le dossier du cas sous le premier message, et la personne qui a répondu reçoit une tâche.
- 01.01.2027 : Quand un client signale une **panne** ou un **défaut** dans le portail client (Halora, encore désactivé), le cas est rattaché d’emblée à son installation s’il n’y en a qu’une sur le bâtiment. Le projet et la garantie sont ainsi déjà là. Le titre commence par le texte du client. Le délai de réaction ne dépasse jamais le jour promis au client dans le portail.
- 01.01.2027: Si un cas vient du portail client (Halora), le **Message du portail client** figure dans le dossier du cas, au-dessus de l’historique. Avec **Répondre**, tu écris au client directement dans le portail, sans ouvrir le dossier client. La réponse figure aussi dans l’historique du cas.
- 01.01.2027 : Halora, dès que le portail client est activé : le client dispose d’une rubrique **Installation**. On y trouve la puissance, la mise en service, les composants avec fabricant, modèle et numéro de série, les dates de garantie de la fiche d’installation, le lien vers le monitoring du fabricant, le contrat d’entretien avec le prochain entretien et tous les cas de service avec leur état (signalé, en cours, rendez-vous fixé, terminé). Un délai de garantie n’apparaît que si une date est saisie ici. Le client y voit aussi les cas que vous saisissez par téléphone.
- 01.01.2027 : Sous **Choisir le collaborateur**, **Attribuer à** et **Responsable**, seules les personnes qui peuvent ouvrir l’après-vente apparaissent. S’il manque quelqu’un, activer d’abord le domaine après-vente sous Paramètres › Personnes.
- 01.01.2027 : **Terminé** demande ce qui a été fait et signale les points ouverts de la liste de contrôle et une intervention encore à venir. Une intervention antérieure à l’entrée du cas est refusée ; l’historique indique les noms de l’équipe. **Planifier** avertit si la date est dans le passé ; avant la réception du cas, la base de données la refuse.
- 16.12.2026 : Dans la fiche du cas, **Déplacer vers Halora Energie** : tout le mandat (lead, offre, contrat, projet, factures, service) avec tâches, documents et historique passe au mandat Halora. Avant, Halora Work montre ce qui sera déplacé. Si le client a encore d’autres mandats chez Dimension, il y reste et Halora en reçoit une copie.
- 03.12.2026: Comme dans l’ancien CRM, sans onglets : seulement la liste des cas avec les colonnes N°, Client, Sujet, Catégorie, Priorité, Responsable, Rendez-vous, État. Filtrer par état, catégorie et personne (en haut à droite **Toutes les personnes**). Les installations s’ouvrent depuis le cas ou Ma journée.
- 02.12.2026 : En haut du dossier, la chaîne **Client › Lead › Offre › Contrat › Projet › Facture › Service**. Chaque élément ouvre son dossier en un clic, les étapes manquantes sont en pointillé.
- 27.11.2026: « Service & garantie » s’appelle de nouveau **Après-vente**, sous Réalisation, comme dans l’ancien CRM.
- 19.11.2026 : Les **pièces jointes** du cas s’ouvrent dans l’app (photo avec agrandissement et copie, PDF), ✉ envoie un fichier au client, **Les … en ZIP** par ex. pour le fabricant.
- 19.11.2026 : Dans le dossier du cas **Historique des modifications** : qui a modifié quoi et quand.
- 19.11.2026: Tous les nouveaux cas vont d’abord à Andy ; dans le dossier, il choisit avec **Choisir le collaborateur** qui reprend. Nouveau filtre **À attribuer**.
- 04.11.2026: La fiche n’affiche les champs vides qu’après **+ autres informations** ; les champs remplis restent visibles.
- 04.11.2026: Le tableau de bord n’affiche que les chiffres différents de 0 ; « cas ouverts » reste toujours affiché.
- 03.11.2026: «Mettre à la corbeille» pour les cas de service, les installations et les cas de garantie, avec confirmation et «Annuler». Restaurer depuis la corbeille (menu en haut à droite).
- 02.11.2026: Centrale en tableau avec délai de réaction, dossier en pleine page avec étapes, liste de contrôle et coûts ; annonces du formulaire de panne du site.
- 31.10.2026: Cas de service directement depuis un mail de la boîte de réception.
- 22.10.2026: Cas de garantie chez le fabricant dans le cas de service.
