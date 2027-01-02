---
stand: 2027-01-02
rollen: verkauf, innendienst, projektleitung, buchhaltung, geschaeftsleitung
---

# Clients

Tous les ménages et entreprises avec statut, dernier contact et toutes les affaires. Le dossier client montre tout au même endroit : ce qu’il faut faire maintenant, coordonnées, bâtiments, leads, offres, projets, factures, la chronologie avec e-mails et notes ainsi que les documents.

## Qui travaille ici {#wer}

- **Tous ceux en contact avec les clients** : consultent, saisissent contacts et notes.
- **Comptabilité** : relie le client à AbaNinja et voit les factures ouvertes.

## Comment faire {#so}

### Trouver un client

1. Taper dans la recherche : nom, localité, e-mail, téléphone ou numéro client (p. ex. K0042).
2. Avec le filtre par statut, n’afficher par exemple que les clients « Chantier en cours ».
3. Cliquer la ligne : le dossier client s’ouvre à droite.

### Que faut-il faire chez le client ?

1. Ouvrir le dossier, en haut **Que faire ?** : rappels, relances, paiements, cas de service.
2. Un clic mène directement au lead, à l’offre ou au cas.

### Saisir un contact ou une note

1. Dans le dossier, **Saisir un contact** : appel, e-mail, visite ou note avec un court texte.
2. L’entrée figure dans la **Chronologie** avec date et personne.

### Écrire un e-mail au client

1. **E-mail** ouvre la fenêtre avec l’adresse et la langue du client.
2. L’e-mail passe par la [Boîte d’envoi](kapitel:outbox) et figure ensuite dans la chronologie.

### Saisir des bâtiments

1. Section **Bâtiments**, **Ajouter un bâtiment** : adresse, toit, chauffage, compteur.
2. Un client peut avoir plusieurs bâtiments, chacun avec ses installations.

### Déposer et trouver des documents

1. Onglet **Documents** : glisser des fichiers ou les ouvrir.
2. Les fichiers d’offres et de projets sont dans SharePoint ; le lien mène directement au dossier.
3. Les photos et PDF de l’ancien CRM figurent ici chez le client, y compris ceux de ses leads et offres. **Dossier de l'ancienne sauvegarde CRM** ouvre le dossier client que l’ancien CRM a créé dans SharePoint.

### Inviter un client au portail client (Halora)

La section **Portail client** n’apparaît que lorsque le portail est activé pour Halora.

1. Ouvrir la fiche client, à droite dans la section **Portail client**, cliquer sur **Inviter au portail**. Le client doit avoir une adresse e-mail.
2. L’invitation est dans la corbeille d’envoi et ne part qu’après validation. D’ici là s’affiche **Invitation en attente de validation**.
3. **Ce que voit le client** montre ce que le client voit après la connexion : sous **Vos projets** l’étape (conseil, offre, contrat, préparation, montage, remise), la phrase correspondante, la date à laquelle nous nous voyons ou le contactons et le responsable ; en plus ses bâtiments, ses documents et ce qui est déjà fait. Si **Réponse en retard** s’affiche, le client le voit aussi : merci de le contacter tout de suite.
4. **Bloquer l’accès** déconnecte le client tout de suite, par exemple après la vente de la maison. Le motif est obligatoire. **Rétablir l’accès** lève le blocage.
5. **Journal** montre qui a invité, bloqué ou s’est connecté, et quand.

### Inviter une autre personne au portail (Halora)

1. Dans la fiche client, section **Portail client**, cliquer sur **Personnes**. La fenêtre montre qui voit les bâtiments de ce client dans le portail.
2. Sous **Inviter une autre personne**, saisir prénom, nom, adresse e-mail et **Rôle** (par exemple cohabitant ou gérance), choisir le bâtiment s’il y en a plusieurs, puis **Inviter**.
3. La personne est créée comme contact (ou le contact existant avec cette adresse e-mail est utilisé) et figure chez le client parmi les interlocuteurs. L’invitation se trouve dans la corbeille d’envoi et part avec la validation.
4. Si le client demande lui-même une autre personne dans le portail, cela arrive comme message avec nom, adresse e-mail et droit souhaité : inviter ensuite comme ci-dessus et répondre au message.

### Répondre aux questions et demandes du portail (Halora)

1. Quand le client écrit une question ou un message dans le portail, la personne responsable reçoit une tâche et une notification. Dans la fiche client, elle figure à droite sous **Questions et demandes du portail**, avec la date jusqu’à laquelle nous avons promis une réponse.
2. **Répondre**, écrire le texte, **Envoyer la réponse**. La réponse apparaît ensuite dans le portail, la tâche est terminée et le client reçoit un court e-mail l’informant qu’une réponse l’attend (sans le contenu).
3. Une panne ou un défaut signalé dans le portail est un cas de service : le titre mène au dossier du cas. Le client voit dans le portail l’état du cas et le rendez-vous.
4. Si le client revient sur ta réponse, cela arrive comme **Question complémentaire** : une nouvelle tâche « Rückfrage aus dem Kundenportal » pour la personne qui a répondu. La tâche et le cas de service affichent tout le sujet, le premier message en haut. Le client ne peut reposer une question qu’une fois la question complémentaire traitée.
5. Si le client joint des photos à une panne ou à un défaut, le message indique **Photos de la cliente** avec les noms des fichiers. Les photos se trouvent dans les fichiers du cas de service.
6. Si le client retire un fichier téléversé dans le portail, il se trouve dans la corbeille et l’historique le mentionne. Nous ne l’utilisons plus.

### Imprimer la fiche client

1. **Autres actions**, **Imprimer la fiche client** : toutes les données importantes sur une page A4.

### Créer un nouveau client

1. **Nouveau client**. Si le nom ou l’adresse existe déjà, Halora Work indique un **doublon possible** : mieux vaut ouvrir l’existant.
2. Le plus souvent, un client naît tout seul d’un lead.

## Automatique {#automatisch}

- Les e-mails Outlook avec le client arrivent dans la chronologie.
- Le statut du client suit son affaire la plus avancée (lead, offre envoyée, chantier, construit …).
- Portail client (Halora, dès qu’il est activé) : rendez-vous, offre, contrat d’entreprise, demande à la commune, annonce au gestionnaire de réseau, matériel, montage et mise en service apparaissent d’eux-mêmes chez le client sous **Déjà fait**, dès que l’étape est terminée dans Halora Work. Si une étape est annulée, la phrase disparaît aussi.
- Portail client : l’étape sous **Vos projets** suit l’état dans Halora Work (rendez-vous, offre, contrat d’entreprise, date du chantier, mise en service). Tant que l’offre est en préparation, le portail dit « Nous vous contactons au plus tard le … » : c’est le rendez-vous plus notre objectif de cinq jours ouvrables pour l’offre. Après l’envoi, c’est la prochaine relance qui compte, avant le montage le début du chantier.

## Règles {#regeln}

- Rien n’est supprimé définitivement. **Mettre à la corbeille** range le client ; dans le [Carnet d’adresses](kapitel:contacts) sous **Corbeille**, on le récupère.
- **Blocage publicitaire** : ni e-mails en série, ni newsletter.
- **Exporter les données (LPD)** remet au client, sur demande, toutes ses données.
- Une réponse envoyée dans le portail client ne peut plus être modifiée. Chaque demande a exactement une réponse ; pour la suite, le client écrit un nouveau message.
- Personne n’est invité depuis le portail : le client peut seulement demander une autre personne, l’invitation est toujours validée par quelqu’un de Halora.
- Dans le portail client, le client ne voit jamais la marge, les prix d’achat ni les notes internes. Il se connecte avec son adresse e-mail et un code, sans mot de passe.

## Questions fréquentes {#fragen}

### Le client figure deux fois.

Ouvrir les deux et comparer ; mettre le mauvais à la corbeille et poursuivre les affaires chez le bon. En cas de doute, **Signaler un problème**.

### Pourquoi je ne vois pas les factures du client ?

Les factures ne sont visibles qu’avec le droit Finances.

### Comment un client passe-t-il chez Halora ?

Ouvrir la fiche client, dans le menu **…** choisir **Déplacer vers Halora Energie** et confirmer. Leads, offres, projets, contrats, factures, cas de service, tâches et documents suivent. Ensuite, le client n’est visible que dans le mandat Halora ; changer de mandat avec le bouton en haut. Réservé aux personnes avec Administration qui travaillent dans les deux mandats.

## Nouveautés {#neu}

- 02.01.2027 : Portail client (Halora, encore désactivé) : sous « Projet », les **points en suspens** comprennent désormais les défauts et travaux restants que nous avons saisis à la main et libérés avec la case **Visible pour le client**. Elle se coche dans le projet, sous Défauts et travaux restants ; sans la case, un point reste interne.
- 02.01.2027: Portail client (Halora, encore désactivé), corrections après le contrôle : la puissance de l’installation est affichée correctement (« 10 kWc », auparavant « 1 kWc »). Si une demande est devenue un **mandat** qui ne lui est pas relié, le portail n’affiche le projet qu’une fois et l’ancien rendez-vous de conseil disparaît. Une **demande de report** est réglée dès que le rendez-vous est passé ou déplacé ; si le rendez-vous a lieu avant le jour de notre réponse, le portail demande d’appeler. **« Annoncer une panne »** n’apparaît que lorsque le chantier a commencé ou qu’une installation fonctionne. La **barre des paiements** montre les acomptes selon leur part. Un **prix indicatif** figure dans le portail exactement comme dans le PDF de l’offre indicative (francs entiers, avec fourchette). Sur le téléphone : la confirmation d’« Inviter une autre personne » est visible, la même demande ne part pas deux fois, et pour une photo refusée le message nomme le fichier.
- 01.01.2027: Portail client (Halora, encore désactivé) : l’e-mail avec le **code de connexion** et l’**accusé de réception** d’une question, d’un message ou d’une annonce de panne arrivent dans le design Halora comme tous les e-mails aux clients : logo, texte, puis la personne responsable avec photo, numéro de portable et e-mail, et à la fin les coordonnées de l’entreprise. Ces e-mails ne contiennent toujours aucun lien.
- 01.01.2027: Halora uniquement en allemand : le **portail client** de Halora n’existe qu’en allemand (page de connexion sans bouton de langue, codes de connexion, accusés de réception, invitation). Chez le client, le champ **Langue de correspondance** disparaît dans le mandat Halora ; ce qui est saisi reste. Dimension Solaire ne change pas.
- 01.01.2027: Portail client (Halora, encore désactivé) : l’**interlocuteur** affiché dans le portail est, dès avant la première offre, la personne à qui la demande est attribuée ; les messages du client lui parviennent aussi. Le prix de l’ouvrage figure toujours sur la page avant la signature et, après le choix d’une variante, la page indique la suite.
- 01.01.2027: Portail client (Halora, encore désactivé) : chaque variante et chaque option a sa **propre image** dans le portail. Les variantes montrent la même maison équipée différemment, pour que le client puisse les comparer ; lors de la composition, la grande image montre ce qui est choisi. Ce sont des images d’exemple, c’est indiqué dessous. Pour la **pompe à chaleur, la climatisation et la toiture** aussi, chaque variante montre son type et chaque option sa propre image ; le portail le reconnaît au nom de la variante ou de l’option (par exemple « pose intérieure », « géothermique », « console », « fenêtre de toit »).
- 01.01.2027: Portail client (Halora, encore désactivé) : le portail montre des **images** pour l’offre, les variantes, l’installation et « Autres prestations » et, à côté du nom de l’interlocuteur, sa **photo** (depuis Mon compte › **Ma photo**, sinon l’initiale). Pour l’installation, « En ce moment » affiche les valeurs en direct dès que l’installation est reliée chez le fabricant ; sans liaison, rien n’y figure.
- 01.01.2027: Portail client (Halora, encore désactivé) : si une offre comporte plusieurs **variantes**, le client les voit sous « Documents » avec le prix et le PDF et en choisit une. Son choix figure dans l’historique du client. Pour une offre indicative, ce sont des prix indicatifs pour comparer, avec **Demander un rendez-vous**.
- 01.01.2027: Portail client (Halora, encore désactivé) : sous « Projet », le client voit les **points en suspens** après la réception (réserves du rapport, ses propres signalements). Ils se gèrent dans le projet sous Défauts ; ceux saisis à la main restent internes.
- 01.01.2027: Portail client (Halora, encore désactivé) : le client trouve le **procès-verbal de mise en service** sous « Documents » et dans son installation dès qu’il est validé dans le rapport de mise en service (Chantier › Rapport › **Valider pour le portail client**).
- 01.01.2027: Portail client (Halora, encore désactivé) : le client peut **voir** et **retirer** les fichiers qu’il a téléversés (ils vont alors dans la corbeille), joindre jusqu’à trois **photos** à une panne ou à un défaut et poser une **question complémentaire** après une réponse. La question complémentaire arrive comme tâche chez la personne qui a répondu ; la tâche et le cas de service affichent tout le sujet.
- 01.01.2027: Portail client (Halora, encore désactivé) : les clients existants peuvent **demander d’autres prestations** dans le portail (batterie, borne de recharge, pompe à chaleur, entretien, etc.). La demande arrive comme tâche « Anfrage weitere Leistung (Kundenportal) » chez la personne responsable ; le client voit la réponse dans le portail. Les prestations proposées figurent dans les réglages du portail (administration uniquement).
- 01.01.2027: Portail client (Halora, encore désactivé), après le contrôle indépendant : la page d’accueil du client affiche les mêmes jalons que **Projet** et, tout en haut, **Ce qui vous attend** (paiement ouvert avec montant et date, prochaine intervention de service). En bas figurent l’entreprise, l’adresse, les **mentions légales** et la **protection des données**. Comme personne de contact, le client voit qui suit son lead ou son offre en cours ; cette même personne reçoit ses questions comme tâche. Tu réponds désormais aussi directement dans la tâche ou dans le cas de service.
- 01.01.2027 : Dans le portail client (Halora), **le téléphone et l’e-mail de Halora** figurent sur la page de connexion et sous **Aide**. C’est le même numéro que dans le contrat d’entreprise ; pour un autre numéro dans le portail, adressez-vous à l’administration.
- 01.01.2027: Portail client (Halora, encore désactivé) : un **rendez-vous** à venir figure aussi dans le portail lorsque la demande est déjà à l’étape de l’offre (par exemple après « Demander un rendez-vous » pour une offre indicative). Sans intérêt du client, le portail n’affiche aucun rendez-vous.
- 30.12.2026 : Le client peut envoyer dans le portail sa **facture d’électricité, des photos et d’autres documents**. Ils se trouvent sous **Documents** dans le dossier **Du client (portail client)**, la personne responsable reçoit une notification.
- 30.12.2026 : Dans la section **Portail client**, nouveau **Personnes** : voir qui a accès et **Inviter une autre personne**. Dans le portail, le client choisit sa langue et peut se déconnecter de tous les appareils.
- 30.12.2026 : **Questions et demandes du portail** dans la fiche client : lire et répondre directement dans le portail avec **Répondre**. Les pannes et défauts signalés dans le portail sont des cas de service.
- 30.12.2026 : **Ce que voit le client** montre **Vos projets** avec l’étape, la date de réponse et le responsable.
- 30.12.2026 : Section **Portail client** dans la fiche client (Halora, dès que le portail est activé) : **Inviter au portail**, **Ce que voit le client**, **Bloquer l’accès** et **Journal**. L’invitation passe par la corbeille d’envoi.
- 29.12.2026 : Dans la chronologie, **E-mail envoyé** n’apparaît que si l’e-mail est vraiment parti. Ce qui attend dans la corbeille d’envoi s’appelle **E-mail en attente de validation** ou **E-mail validé, pas encore envoyé** ; ce qui a été rejeté n’apparaît pas.
- 16.12.2026 : Dans la fiche client, **Déplacer vers Halora Energie** : tout le mandat (lead, offre, contrat, projet, factures, service) avec tâches, documents et historique passe au mandat Halora. Avant, Halora Work montre ce qui sera déplacé. Si le client a encore d’autres mandats chez Dimension, il y reste et Halora en reçoit une copie.
- 15.12.2026 : Deux mandats. En haut, le bouton de mandat passe de **Dimension Solaire** à **Halora Energie** ; chacun ne montre que ses clients. Nouveau dans la fiche client : **Déplacer vers Halora Energie**.
- 02.12.2026 : Sous **Affaires**, les contrats d'entreprise apparaissent aussi ; le total des commandes compte le contrat signé si le projet n'a pas de valeur.
- 19.11.2026: Onglet **Documents** : un clic sur un fichier l’affiche directement dans l’app (images avec agrandissement et **Copier l'image**, PDF intégré, ← → pour le suivant). Le bouton ✉ envoie un fichier par e-mail au client, **Les … en ZIP** les télécharge tous d’un coup. **Charger les e-mails d'Outlook** récupère maintenant tout l’historique des e-mails avec ce client, pas seulement les derniers jours.
- 19.11.2026: **Clic droit** sur un client (sur mobile, appui long) : ouvrir, ouvrir dans Google Maps, appeler, écrire un e-mail. Ce menu existe dans toutes les listes avec **Ouvrir**.
- 05.11.2026: Les pièces jointes de l’ancien CRM n’apparaissent plus qu’une fois chez le client, les liens vers SharePoint s’ouvrent à nouveau, nouveau **Dossier de l'ancienne sauvegarde CRM**.
- 04.11.2026: La fiche n’affiche les champs vides qu’après **+ autres informations** ; les champs remplis restent visibles.
- 03.11.2026: «Mettre à la corbeille» pour les bâtiments, les documents et ses propres entrées d'historique, avec confirmation et «Annuler». Restaurer depuis la corbeille (menu en haut à droite).
- 31.10.2026: Fenêtre de détail et recherche uniformes comme dans tous les domaines.
