---
stand: 2027-01-02
rollen: verkauf, innendienst, buchhaltung, geschaeftsleitung
---

# Contrats d’entreprise

L’offre acceptée devient la commande : projet, plan de paiement et contrat d’entreprise selon le modèle de Muri (allemand ou français, avec CG). Le contrat part en PDF avec la facture d’acompte au client ; envoi, signature ou annulation sont notés ici.

## Qui travaille ici {#wer}

- **Vente et service interne** : créent la commande et envoient le contrat.
- **Comptabilité (droit Finances)** : crée la facture d’acompte.
- **Signataire** : Chris Rosenberg ; dans le mandat Halora Andreas Meyer ou Chris Rosenberg (une signature suffit). Ta propre signature se dépose sous **Mon compte**.

## Comment faire {#so}

### Créer un contrat d’entreprise

1. **Nouveau contrat**, choisir l’offre acceptée (ou **Créer la commande** dans l’offre).
2. Choisir les conditions de paiement d’un clic : 50 / 30 / 20 est présélectionné, 70 / 30 au choix, ou **Échéances libres** avec libellé et pourcentage (jusqu’à quatre ; de préférence « acompte », « paiement intermédiaire », « solde » avec pourcentage).
3. Sous **Dans le document**, vérifier :
   - **Document** : normalement **Contrat d’entreprise** (le client signe). **Confirmation de commande** seulement si le client a déjà signé l’offre et ne doit plus rien signer.
   - **Positions de l’offre** : reprises 1:1 de l’offre. Pour les options, cocher ce que le client a commandé ; les autres figurent dans le document comme « non commandées ».
   - **Date de montage**, **Objectifs du client / fonctionnalités convenues** (d’un clic ou texte libre) et **Remarques du client**.
   - **Convenu en plus** : monitoring, contrat d’entretien, divers.
4. **Préparer le contrat**. Le contrat et son PDF sont créés, le plan de paiement y figure en aperçu sans échéance. Le projet, la date « Signé » et les acomptes ne sont créés qu’une fois le client signataire : dans le portail client ou avec **Signé** dans le dossier. Halora Work arrondit les tranches au franc.
5. Si le client a déjà signé sur papier (ou pour une **confirmation de commande**) : cocher **Le client a déjà signé**, saisir la date, **Créer la commande**. Tout est alors créé tout de suite.

### Envoyer contrat et facture d’acompte

1. Ouvrir le contrat. Halora Work crée la **Facture d’acompte** à l’envoi (droit Finances) ; si elle existe déjà, elle est jointe.
2. **Envoyer au client** et regarder sous **À vérifier avant l’envoi** ce qui manque encore (objectifs du client, date de montage) ; plus rien à cocher. Puis **Préparer l’e-mail** : contrat et facture avec section de paiement QR sont dans la [Boîte d’envoi](kapitel:outbox) pour approbation.
3. Après l’envoi, le contrat est **Envoyé**.

### Validation dans le mandat Halora

Dans le mandat Halora, seules les personnes qui signent pour l’entreprise valident un contrat d’entreprise : Andreas Meyer et Chris Rosenberg. Une des deux suffit. Cela vaut pour l’e-mail comme pour le portail client.

1. Tu ne signes pas pour l’entreprise : ouvrir le contrat, écrire au besoin un message sous les boutons et **Demander la validation**. Les deux reçoivent une notification. Tu ne vois pas **Envoyer au client** ni **Envoyé**.
2. Tu signes pour l’entreprise : le contrat montre en haut qui demande la validation. Vérifier, puis **Envoyer au client** (avec **Signer avec ma signature**) ou **Valider pour le portail**. Le contrat est alors validé, la personne l’apprend par notification.
3. Quelque chose ne va pas : **Renvoyer à …** avec le motif. La personne reçoit une notification, corrige et choisit **Redemander la validation**.
4. **Annuler** et **Mettre à la corbeille** ne sont visibles, dans le mandat Halora, que pour ces deux personnes. Les autres lisent sous les boutons à qui s’adresser.

### Valider le contrat pour le portail client (Halora)

La section **Portail client** du dossier de contrat n’apparaît que lorsque le portail est activé pour Halora.

1. Ouvrir le contrat, dans la section **Portail client**, cliquer sur **Valider pour le portail** et confirmer.
2. Halora Work fige l’état actuel en PDF (le même PDF que **Imprimer**). C’est cette version que voit le client.
3. Après une modification de la commande : **Valider une nouvelle version**. La précédente est retirée automatiquement.
4. **Retirer** enlève le contrat du portail ; le motif est obligatoire.

### Noter la signature

1. Seulement pour le contrat d’entreprise (le client ne signe pas une confirmation de commande). Quand le contrat revient signé : **Signé**, saisir la date, joindre le PDF signé.
2. Le projet passe ainsi à la planification, voir [Projets & montage](kapitel:projects).

### Signature dans le portail client (Halora)

Si la signature dans le portail est activée, le client signe lui-même le contrat validé : il coche deux déclarations, signe à la main avec le doigt ou la souris, reçoit un code par SMS et conclut ainsi de manière ferme.

- Dans la section **Portail client**, chaque personne est marquée **signature en attente** ou **signé le … (dans le portail)**.
- À côté du nom, tu vois la signature que le client a tracée dans le portail. Elle figure aussi sur sa **preuve en PDF**.
- **Contrat signé (PDF)** ouvre le contrat d’entreprise avec les signatures dans le champ de signature : celle du client et, si le contrat est né de son choix dans le portail, la nôtre. Le client télécharge le même fichier dans son portail.
- Si le contrat d’entreprise naît dans le portail à partir du choix du client (voir [Offres](kapitel:quotes)), Halora Work le crée lui-même. Après la signature, l’offre est acceptée et la commande créée ; tu reçois une tâche avec la cloche.
- Quand tout le monde a signé, le contrat passe automatiquement à **Signé**, tu reçois un message dans la cloche.
- Si le client préfère signer sur papier, tu le notes comme d’habitude avec **Signé**. Le portail indique alors « sur papier ».
- Si deux personnes doivent signer (par exemple un couple), chacune a besoin de son propre accès au portail (fiche client, section **Portail client**, **Personnes**). Choisis ensuite dans le contrat **Une autre personne signe** et inscris la personne. La croix à côté du nom retire une personne tant qu’elle n’a pas signé.

### Modifier ou annuler la commande

1. Avant la signature : **Modifier la commande** et recréer.
2. Si la commande tombe : **Annuler** avec motif.
3. Après la signature du client (Halora) : seuls Andreas Meyer et Chris Rosenberg modifient encore le prix et les conditions de paiement via **Modifier la commande**. Le document signé reste tel quel ; l’historique indique qui a modifié. Les autres lisent en haut de la fenêtre à qui s’adresser et peuvent enregistrer tout le reste.

## Statuts {#staende}

- **Brouillon** : pas encore terminé.
- **Créé** : le PDF existe, pas encore envoyé.
- **Envoyé** : chez le client pour signature.
- **Signé** : en vigueur, le projet démarre.
- **Annulé** : tombe, avec motif.

En haut du dossier, **Avancement de la commande** montre où en est la commande : offre signée, contrat (ou confirmation) envoyé, contrat signé, acompte payé, montage, mise en service, facture finale. Montage et mise en service viennent du planning du projet, l’acompte du plan de paiement.

## Automatique {#automatisch}

- Le plan de paiement génère ensuite les factures des tranches dans le chapitre [Factures](kapitel:invoices).
- Texte, signataire et téléphone par langue viennent des paramètres. Partie au contrat, adresse, téléphone, e-mail et signataire valent par mandat : dans le mandat Halora, Dimension Solaire n’apparaît jamais dans le contrat. Le contrat Halora est établi sur le papier à en-tête Halora (style Hünenberg), le client y signe une seule fois pour le contrat et les CG.
- Portail client (Halora, dès que la signature est activée) : quand tout le monde a signé dans le portail, Halora Work passe le contrat à **Signé**, l’inscrit dans l’historique du client et l’annonce dans la cloche.

## Règles {#regeln}

- Contrat et valeur du contrat sont **TTC**, l’offre hors TVA.
- Les échéances libres doivent faire 100 % ensemble, quatre au plus.
- Formuler les objectifs du client comme fonctionnalité (« utiliser l’électricité solaire le soir »), **jamais** comme pourcentage garanti. Le document le précise de lui-même.
- Ne jamais promettre « en une seule intervention » : montage, raccordement par l’électricien et mise en service ont souvent lieu à des jours différents ; c’est aussi écrit dans le document.
- Dans le mandat Halora, seules les personnes qui signent pour l’entreprise (Andreas Meyer, Chris Rosenberg, une signature suffit) envoient et valident un contrat d’entreprise, l’administration non plus. Les autres demandent la validation. **Signé** ne peut être saisi que si le contrat est validé ou envoyé. Chez Dimension Solaire, l’administration ou une personne désignée valide pour le portail client. Une version validée ne peut pas être modifiée, seulement retirée.
- Dans le mandat Halora, seuls Andreas Meyer et Chris Rosenberg peuvent aussi **annuler** un contrat ou le **mettre à la corbeille**, même un brouillon, et l’administration non plus. Chez Dimension Solaire, rien ne change : annuler avec motif, un contrat signé ne va à la corbeille que par l’administration.
- Dans le mandat Halora, seuls Andreas Meyer et Chris Rosenberg modifient aussi un contrat **signé** par le client (prix, conditions de paiement, date de signature, retour à « Créé »), l’administration non plus. Écrire une note ou déposer le PDF reste possible pour tous. Chez Dimension Solaire, rien ne change.
- Une version signée dans le portail ne peut être ni retirée ni remplacée. Une modification ultérieure est un avenant.
- Notre signature n’entre dans un contrat d’entreprise du portail client que de la personne choisie lors de l’activation, seulement si elle a elle-même autorisé sa signature pour cela, et seulement après la signature du client.

## Questions fréquentes {#fragen}

### Dans quelle langue est le contrat ?

Dans la langue du client, avec les CG dans la même langue.

### Contrat d’entreprise ou confirmation de commande ?

Le standard est le contrat d’entreprise. La confirmation de commande est pour les clients qui ont déjà signé l’offre ; elle confirme l’offre et ne demande pas de deuxième signature. La direction clarifie si une offre signée suffit seule comme contrat.

### Ma signature manque dans le PDF.

Déposer ta signature sous **Mon compte**, puis recréer le contrat.

## Nouveautés {#neu}

- 02.01.2027: Halora : seuls Andreas Meyer et Chris Rosenberg modifient encore un contrat d’entreprise **signé** par le client. La fenêtre **Modifier la commande** l’indique en haut. Si l’une de ces deux personnes modifie le prix ou les conditions de paiement, le document signé reste tel quel et l’historique mentionne la modification.
- 02.01.2027: Portail client (Halora, encore désactivé) : avant de signer, le client voit, en plus du prix, **ce que nous construisons** (objet du contrat) et les **acomptes** avec leur montant, même s’il n’y a pas encore de projet.
- 01.01.2027: Portail client (Halora, encore désactivé) : le **code de confirmation** par e-mail et l’**accusé de réception** après la signature arrivent dans le design Halora comme tous les e-mails aux clients, avec logo, personne responsable et coordonnées de l’entreprise. Le texte reste le même, toujours sans lien.
- 01.01.2027: CG Halora comme sur halora.ch : chiffre 8.2 reformulé, au 15.3 c’est Halora Energie AG qui enlève l’ouvrage (au lieu de « l’entrepreneur »), le 20.1 s’intitule « Règlement des litiges ». Dimension Solaire reste inchangé.
- 01.01.2027: Halora uniquement en allemand : un mandat dans le mandat Halora est toujours créé en allemand, le champ **Langue du contrat** y disparaît. Les nouvelles offres, les nouveaux contrats d’entreprise et les nouvelles factures de Halora sont en allemand, même si le français est saisi chez le client. Dimension Solaire ne change pas.
- 01.01.2027 : Le contrat d’entreprise nomme toutes les installations de l’offre (p. ex. photovoltaïque et pompe à chaleur), et l’installation solaire figure dans le matériel même sans nombre de modules. **Créer la commande** coche déjà les options de la variante choisie (p. ex. batterie). Dès que la facture d’une tranche est émise, le contrat affiche son échéance. Si le client signe dans le portail, l’aperçu ne nomme la personne qui signe pour nous qu’à la validation.
- 01.01.2027: Halora : **Annuler** et **Mettre à la corbeille** ne sont proposés sur un contrat d’entreprise qu’à Andreas Meyer et Chris Rosenberg. Les autres ne voient pas ces boutons et lisent dessous à qui s’adresser.
- 01.01.2027: Halora : si un contrat validé est modifié, la validation n’est plus valable. Le bandeau vert disparaît et Chris et Andreas reçoivent la cloche. Si l’une des deux personnes a renvoyé le contrat avec un motif, l’autre le voit aussi avant d’envoyer.
- 01.01.2027: Dans le mandat Halora, chaque contrat d’entreprise est validé par Andreas Meyer ou Chris Rosenberg, par e-mail comme pour le portail client, et eux seuls signent pour l’entreprise. Les autres choisissent **Demander la validation** dans le dossier du contrat ; les deux reçoivent une notification et envoient, valident ou renvoient le contrat avec **Renvoyer à …** et le motif.
- 01.01.2027 : Le dossier de contrat montre **Jusqu’au contrat** jusqu’à la signature. **À vérifier avant l’envoi** montre ce qui manque, sans cases à cocher.
- 01.01.2027: Portail client (Halora, encore désactivé), après le quatrième contrôle : si deux personnes signent, la deuxième voit aussi sur sa page d’accueil **Un contrat d’entreprise attend votre signature**, et celle qui a déjà signé lit quelle signature manque encore. Sous **Une autre personne signe**, Halora Work avertit si aucun numéro de mobile n’est enregistré pour la personne : le code arrive par SMS et ne lui parviendrait pas. Un code expiré ou bloqué ramène le client à **Demander le code**.
- 01.01.2027: Portail client (Halora, encore désactivé) : avant de signer, le client voit **le prix de l’ouvrage, son choix et les acomptes** du plan de paiement et lit à quel numéro de portable le code est envoyé. S’il recharge la page ou passe au SMS, il reprend à l’étape du code. Après la signature, **Votre premier acompte** s’affiche avec le montant, tant qu’aucune facture n’est envoyée.
- 01.01.2027: Portail client (Halora, encore désactivé) : **… ne doit pas signer** demande désormais d’abord confirmation (**Oui, retirer**). Seules les personnes qui peuvent libérer des contrats pour le portail peuvent retirer quelqu’un. Si le client a déjà signé et que la deuxième personne est retirée, le contrat est aussitôt considéré comme signé. **Libérer pour le portail** indique dès l’ouverture si tu n’as pas ce droit et nomme les personnes qui l’ont.
- 01.01.2027: Portail client (Halora, encore désactivé) : après sa signature, le client reçoit automatiquement un court e-mail servant d’**accusé de réception** : quel contrat, le jour et l’heure, et que le contrat et la preuve se trouvent dans le portail sous « Documents ». L’e-mail ne contient ni lien ni prix. Tu n’as rien à faire.
- 01.01.2027: Portail client (Halora, encore désactivé) : **Libérer pour le portail** demande désormais, pour le contrat d’entreprise, **Signe pour nous**. On peut choisir une personne inscrite pour cela, qui a déposé sa signature dans **Mon compte** et l’a autorisée pour le portail client ; sinon la raison s’affiche et la libération est impossible. La signature n’entre dans le contrat qu’après celle du client. Un contrat n’est ainsi jamais « conclu » sans notre signature.
- 01.01.2027 : si une commande n’a ni modules ni batterie (p. ex. pompe à chaleur), le dossier avertit : le modèle promettrait une installation photovoltaïque. Merci de vérifier le texte avant **Envoyer au client**. S’il manque l’IBAN ou le numéro TVA de l’entreprise, **Préparer l’e-mail** le signale : envoyer alors sans facture d’acompte ou facturer via AbaNinja ; les anciennes versions du même fichier n’apparaissent plus plusieurs fois dans le mail. La « Note » n’affiche plus la clé technique de la condition de paiement (p. ex. « 40_30_30 »).
- 01.01.2027 : Dans le mandat Halora, les e-mails du contrat d'entreprise et de la confirmation de commande sont au nom de **Halora Energie AG**.
- 01.01.2027 : conditions de paiement selon Chris : 50 / 30 / 20 automatiquement, 70 / 30 au choix, sinon **Échéances libres** jusqu’à quatre. Les autres modèles n’apparaissent plus que pour les anciens contrats qui les ont déjà.
- 01.01.2027 : **Créer la commande** ne fait d’abord que préparer le contrat. Le projet, la date « Signé » et les acomptes sont créés avec la dernière signature (portail ou **Signé**) ; la facture d’acompte suit alors. Une offre indicative ne donne plus de contrat.
- 31.12.2026 : Portail client (Halora, encore désactivé) : le contrat d’entreprise peut naître dans le portail à partir du choix du client et y est signé directement. Dans le dossier de contrat, **Contrat signé (PDF)** ouvre le contrat avec les signatures. La personne qui signe pour nous autorise sa signature pour cela sous **Mon compte**.
- 31.12.2026 : Signature dans le portail client (Halora, encore désactivée) : le client signe désormais le contrat d’entreprise à la main, avec le doigt ou la souris, et confirme avec le code reçu par SMS. La signature figure dans le dossier du contrat à côté du nom et sur la preuve en PDF.
- 30.12.2026 : CG dans le mandat Halora : le chiffre 12.3 indique désormais **5 ans de garantie pour les défauts dès la réception** et renvoie au chiffre 15. Rien ne change pour Dimension Solaire.
- 30.12.2026 : Portail client (Halora, encore désactivé) : dans la section **Portail client** du dossier de contrat, **Une autre personne signe** inscrit une deuxième personne qui a déjà accès au bâtiment. Le contrat n’est considéré comme signé que lorsque toutes les personnes inscrites ont signé.
- 30.12.2026 : Dans le mandat Halora, le contrat d’entreprise est établi au nom de **Halora Energie AG**, Aarauerstrasse 7, 5630 Muri, et ressemble au contrat de Hünenberg : papier à en-tête Halora avec le logo en haut à gauche, encadrés **Entrepreneur** et **Maître d’ouvrage**, sections numérotées, plan de paiement en tableau, CG sur deux colonnes à la fin. Le client signe une seule fois et accepte ainsi aussi les CG. Chris Rosenberg signe ; la personne qui envoie le contrat avec sa propre signature enregistrée (par exemple Andreas Meyer) signe elle-même. L’IDE apparaît dès qu’il est saisi sous Réglages › **Sociétés et banque**. Rien ne change pour Dimension Solaire.
- 30.12.2026 : Justificatif dans le portail client (Halora) : une fois le contrat confirmé, le client peut y télécharger **Confirmation en PDF**. On y trouve le contrat, la version, qui a confirmé quand et le texte confirmé. Rien ne change dans Halora Work, l’état reste visible dans la section **Portail client**.
- 30.12.2026 : Signature dans le portail client (Halora, interrupteur séparé, encore désactivé) : le client confirme le contrat validé avec un code. Le dossier de contrat montre dans la section **Portail client** qui a signé et qui est en attente.
- 30.12.2026 : Section **Portail client** dans le dossier de contrat (Halora, dès que le portail est activé) : **Valider pour le portail** fige le contrat en version fixe, **Retirer** l’enlève à nouveau.
- 29.12.2026 : Dans le mandat Halora, Halora Energie est la partie contractante des nouveaux mandats (jusqu’ici la société du site de Muri, d’où l’absence des données de société dans le document). Les contrats déjà envoyés ou signés restent inchangés.
- 02.12.2026 : En haut du dossier, la chaîne **Client › Lead › Offre › Contrat › Projet › Facture › Service**. Chaque élément ouvre son dossier en un clic, les étapes manquantes sont en pointillé.
- 27.11.2026 : document repris 1:1 de l’offre (cocher les options, seules celles non commandées apparaissent comme options), au choix **Confirmation de commande** sans signature du client, **Objectifs du client**, **Date de montage** et **Remarques**, liste de contrôle avant l’envoi et **Avancement de la commande** dans le dossier.
- 19.11.2026 : contrats d’entreprise et contrats d’entretien forment une seule entrée **Contrats** dans la barre latérale (comme dans l’ancien CRM) ; en haut, on passe de **Contrats d’entreprise** à **Contrats d’entretien**.
- 03.11.2026: «Mettre à la corbeille» pour les contrats d'entreprise; signés seulement par l'administration, avec confirmation et «Annuler». Restaurer depuis la corbeille (menu en haut à droite).
- 02.11.2026: Bouton « Nouveau contrat » avec choix de l’offre.
- 31.10.2026: Modèle de Muri, conditions de paiement d’un clic et facture d’acompte.
