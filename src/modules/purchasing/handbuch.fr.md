---
stand: 2027-01-01
rollen: projektleitung, innendienst, geschaeftsleitung
---

# Achats & matériel

Saisir le matériel par projet, commander chez les fournisseurs (Krannich, Solarmarkt, Tritec, PM Green et d’autres), surveiller les délais de livraison et comptabiliser l’entrée de marchandise. Notre stock est à Bulle : quantités par emplacement, réservation par commande, stock minimum, prix d’achat et valeur du stock.

## Qui travaille ici {#wer}

- **Direction de projet** : liste de matériel par projet, proposition de commande, entrée de marchandise.
- **Avec le droit Prix** : voit les prix d’achat, approuve les commandes.
- **Stock Bulle** : comptabilise les entrées et sorties, fait l’inventaire et corrige le stock.

## Comment faire {#so}

### Le tableau de bord

Vue de départ des achats. En haut les chiffres clés (à commander, en attente de validation, sans confirmation, montages en danger), en dessous chaque commande à son étape : validation, confirmation attendue, en route, partiellement livré, facture à contrôler. **En rouge** : la marchandise arrive après le montage ou n’est pas encore commandée. Un clic sur une carte ouvre la commande.

### Établir la liste de matériel d’un projet

1. Onglet **Plan matériel**, choisir le projet. Le plan matériel montre par chantier la couverture en pour cent et la date « commander d’ici ».
2. **Proposer** reprend la liste du calcul ou de l’offre. Adapter ou compléter les lignes.
3. Pour chaque ligne, Halora Work montre ce qui est **Là**, **En route** ou **Manque**.

### Commander

1. Onglet **Commander** : tout ce dont les chantiers et le stock ont besoin, par fournisseur, avec « commander d’ici » (début des travaux moins délai et marge, en jours ouvrables), seuil franco de port et commande minimale.
2. **Créer le brouillon** (ou pour tous les fournisseurs) : le disponible en stock est réservé d’abord, le reste va dans un brouillon, arrondi aux unités d’emballage. S’il y a plusieurs brouillons d’un fournisseur vers le stock, **Regrouper les brouillons** en fait une commande groupée.
3. Ouvrir la commande, vérifier les positions, **Valider** (droit Prix). Au-dessus de la limite : **Soumettre pour validation**, la direction reçoit une notification et valide.
4. **Commander par e-mail** : PDF et e-mail sont dans la [Boîte d’envoi](kapitel:outbox). L’envoi vaut commande.
5. Commandé par téléphone ou en ligne : **Commandée sans e-mail**. Pour les fournisseurs avec boutique en ligne, **Ouvrir la boutique** ouvre la page.

### Contrôler la confirmation de commande

1. Ouvrir la commande, section **Confirmation et livraison**, **Saisir la confirmation**.
2. L’IA lit la confirmation dans un e-mail de la boîte de réception ou dans un PDF (**Lire un PDF**). Vérifier numéro, date, quantités et prix, **Enregistrer**.
3. Les écarts de quantité ou de prix sont signalés. La date confirmée devient la date de livraison.
4. Confirmée brièvement, sans détails : **Confirmation reçue** dans les indications. Rien ne vient : noter **Relancé**.
5. Suivi, indication de livraison et contact sur place dans la même section.

### Comptabiliser l’entrée de marchandise

1. Ouvrir la commande, **Entrée de marchandise**, saisir quantité livrée, date et n° de bulletin de livraison. Numéros de série au besoin avec **Saisir les numéros de série**.
2. **Comptabiliser l’entrée**. La marchandise pour le stock est réservée au projet ; celle livrée directement au chantier compte pour le projet.

### Contrôler la facture fournisseur

1. Après la livraison, dans la commande, section **Facture fournisseur** : Halora Work propose les factures correspondantes d’AbaNinja, avec le montant attendu.
2. Choisir la facture, **Marquer comme contrôlée**. Si elle diffère nettement (plus de CHF 50 ou 1 %), une note est nécessaire (p. ex. port). La facture est alors aussi contrôlée dans les finances.

### Réserver du matériel pour une commande

1. Dans la liste de matériel de la commande, **Ligne**, chercher et choisir l’article.
2. Halora Work montre ce qui est libre au stock, avec emplacement et prix d’achat.
3. Sous **Réserver au stock**, saisir la quantité (proposée : ce qui est libre), **Enregistrer**. La réservation se fait dans le stock du site du projet. Si le stock passe ensuite sous le minimum, un avertissement s’affiche.
4. Pour une ligne existante, passer par le menu de la ligne : **réserver … du stock** ou **Libérer la réservation**.

### Sortir du stock à la fin

1. Dans la liste de matériel, **Sortir du stock** : liste par emplacement avec numéro d’article, **stock** et quantité par position (proposée). La colonne **Libre en stock** de la liste de matériel montre déjà avant ce qui est là.
2. Adapter la quantité si moins a été utilisé (le reste reste en stock), au besoin **Imprimer** : la liste de matériel montre le stock, la sortie, ce qui doit rester et un champ « Compté ».
3. Si le stock est faux : symbole **Corriger le stock** à côté de la ligne, saisir la quantité comptée, **Enregistrer** (seule la différence est comptabilisée).
4. **Sortir … positions** : la réservation est livrée, Halora Work comptabilise la sortie (moins).

### Ranger un article

**Stock** a sa propre entrée dans la barre latérale (sous Planification) : chercher un article, **Mouvement de stock**, la liste par zone et à côté le stock de Bulle en 3D. Tous les emplacements sont étiquetés dans l’image. **Cliquer une étagère** s’en approche et montre à côté le plan de l’étagère vu de face avec le contenu de chaque case ; **cliquer une case** (dans l’image ou en bouton) montre son contenu dans la liste, **← K7** revient à l’étagère ; pour une case vide, **Ranger ici**. La **recherche** fait briller les cases des résultats, l’**emplacement** en tête de ligne montre la case dans l’image, **Tout afficher** annule la sélection. La **recherche** tolère les fautes, le pluriel, les dimensions («6x80» trouve «6,0 x 80 mm») et les abréviations («wr», «tk»). En haut : **Valeur du stock**, **Sous le minimum**, **Réservé pour projets** et **Sans PA** (un clic filtre la liste), à côté **Inventaire** et **Réapprovisionner**. Un clic sur un article ouvre sa **fiche article** (stock, case en 3D, données de base, derniers mouvements) ; de là **Ranger**, **Prélever** ou **Inventaire**, et dans ce masque on saisit aussi le PA et la quantité minimale. L’onglet **Historique** montre tous les mouvements par jour ; l’horloge sur l’article montre les siens.

1. **Stock** (barre latérale), **Mouvement de stock**, chercher l’article. S’il n’existe pas encore : **Saisir un nouvel article**, indiquer l’unité.
2. Quantité, **Zone** (câbles, rails, palettes, sous-construction / onduleurs, petit matériel) et **Emplacement** en texte libre (de préférence le code de l’étiquette, p. ex. « R1A1 »), avec le droit « Prix » aussi le prix d’achat. **Enregistrer**.
3. La liste montre par article emplacement et zone, stock, réservé, libre, minimum, prix d’achat et valeur, en haut la valeur totale. Cliquer l’article pour comptabiliser ou modifier emplacement, zone, minimum, prix d’achat et remarque.
4. Saisir le **numéro d’article** (figure sur la liste et l’étiquette). Le **symbole d’impression** à côté de l’emplacement (aussi dans la liste) imprime l’étiquette pour marquer l’emplacement.
5. À droite, l’**aperçu 3D** du dépôt de Bulle montre où va l’article : avec un code comme « R1A1 » le niveau exact, sinon toute la zone s’allume. Glisser pour tourner, molette ou deux doigts pour zoomer.
6. **Inventaire** : saisir le stock compté, seules les différences sont comptabilisées.

### Ancien stock

Ce qui a été compté dans l’ancien stock figure dans l’onglet **Ancien stock** de la page **Stock**, séparé du nouveau stock : sans emplacement ni réservation ; la proposition de commande et le stock du nouveau stock n’en tiennent pas compte.

1. **Stock** (barre latérale), onglet **Ancien stock** : liste par type avec fabricant, numéro, état et quantité (« ? » = quantité encore incertaine).
2. Cliquer une ligne pour modifier la quantité, l’état, **À vendre ?** ou la note ; **Saisir un comptage** pour ajouter ce qui reste dans l’ancien stock.
3. Quand un article entre dans le nouveau stock : le ranger dans l’onglet **Nouveau stock** avec **Mouvement de stock**, puis adapter la ligne de l’ancien stock ou **Mettre à la corbeille**.

### Importer le tableau du stock

1. **Stock** (barre latérale), **Import**.
2. Choisir l’Excel avec la feuille **Articles** (zone, article, emplacement, quantité, unité, prix d’achat), p. ex. la liste d’inventaire remplie. Les feuilles **Mouvements** et **Réservations** sont aussi lues.
3. Halora Work montre d’abord ce qui est nouveau, ce qui sera comptabilisé et quelles lignes ne conviennent pas (p. ex. commande inconnue). **Reprendre**.

### Comptabiliser sans commande

**Stock** (barre latérale), **Mouvement de stock** avec entrée, sortie, correction ou inventaire.

### Réapprovisionner le stock

1. **Stock** (barre latérale), filtre **Sous la quantité minimale**.
2. **Réapprovisionner** crée les commandes.

### Gérer les fournisseurs

1. Onglet **Fournisseurs** : adresse de commande, contact et conditions (délai, port, franco dès, commande minimale, délai de paiement, escompte, mode de commande).
2. La liste montre par fournisseur les achats des 12 derniers mois, la ponctualité et le délai effectif.

## Statuts {#staende}

- **Brouillon** : la commande est en préparation.
- **Approuvée** : peut être commandée.
- **Commandée** : e-mail envoyé ou commandée sans e-mail.
- **Partiellement livrée / Livrée** : entrée comptabilisée.
- **Livraison en retard** : la date de livraison est passée.
- **Annulée** : tombe.

## Automatique {#automatisch}

- Avec « Commandée » et l’entrée de marchandise, Halora Work pose le statut du matériel dans la feuille de route du projet.
- Le stock ne change que par les entrées et écritures de stock, jamais directement.
- Chaque heure une notification si une confirmation manque, si un montage est en danger ou si la date « commander d’ici » est atteinte.

## Règles {#regeln}

- Commandes, prix d’achat, valeur du stock et import seulement avec le droit **Prix**.
- Halora Work calcule toujours : stock = inventaire + mouvements, libre = stock − réservé, valeur = stock × prix d’achat.
- L’e-mail de commande ne part que pour les commandes approuvées.
- Au-dessus de la limite de validation (par défaut CHF 5'000), seules les personnes définies valident. Limite et personnes : seulement l’administration.

## Questions fréquentes {#fragen}

### Il manque l’adresse de commande du fournisseur.

La saisir sous **Fournisseurs** ou à la main dans l’e-mail.

### Le stock n’est pas juste.

Cliquer l’article, **Vérifier le stock**, saisir la quantité comptée, **Confirmer** ; la correction reste visible dans les mouvements. À 10 ou moins, le champ est déjà ouvert.

### J’importe le tableau du stock une deuxième fois.

C’est possible. Articles, zone et emplacement sont mis à jour, mouvements et réservations ne sont pas comptés deux fois. La quantité d’inventaire ne compte que la première fois ; ensuite, c’est l’**inventaire** de Halora Work qui compte.

### Où se trouve la commande dans le tableau ?

La colonne **Commande** des mouvements et réservations est le numéro de projet dans Halora Work. Sans projet correspondant, la réservation est ignorée.

## Nouveautés {#neu}

- 01.01.2027 : Dans le mandat Halora, il n'y a plus de dépôt à Bulle : les textes disent seulement **Stock**, le dépôt intermédiaire s'appelle **Zwischenlager Sprinter Logistik Muri**. Étiquettes et commandes portent la société du mandat actif. Dimension reste inchangé.
- 01.01.2027 : dans le mandat Halora, il n’y a que l’entrepôt intermédiaire Sprinter Logistik à Muri. L’entrepôt de Bulle appartient à Dimension Solaire.
- 30.12.2026 : La page **Stock** n’a plus d’entrée dans la barre latérale : le dépôt de Bulle n’existe plus, le matériel va directement sur le chantier. Les bons de prélèvement de l’offre et de la commande l’ouvrent toujours, les données restent.
- 09.12.2026 : Le stock n’est plus accessible que par **Stock** dans la barre latérale ; l’onglet **Stock** sous Achats & matériel a disparu (les anciens liens mènent à la page **Stock**). Inventaire, réapprovisionnement, import et ancien stock s’y trouvent.
- 09.12.2026 : Nouvel onglet **Articles** sur la page **Stock** : le fichier articles, chaque article une seule fois, liste de prix et stock ensemble (n° d’article, désignation, fournisseur, emplacement, stock, minimum, PA, PV). Filtres **En stock**, **Liste de prix seule**, **Sans prix**. La même marchandise de plusieurs fournisseurs est **un** article : les autres numéros (p. ex. K2, Solarstand) figurent en gris sous le n° d’article et retrouvent l’article dans la recherche et sur le bon de prélèvement. Un clic ouvre la fiche article, sans stock l’article dans les prix. Sans PRA estimé, le PA de la liste de prix s’applique. Un clic sur un casier dans l’image 3D (étagère R, mur à câbles, rails) montre à côté ce qu’il contient. Le mur à câbles s’appelle **R3** (A rouge, B vert-jaune, C noir).
- 08.12.2026 : **Bon de prélèvement** en deux parties : **Du stock** (emplacement, quantité à prélever, en stock) et **À commander**. **Imprimer** est en haut. **N sur la liste de commande** place tout ce qui est à commander dans le nouvel onglet **Liste de commande** (par chantier, cocher **Commandé** et **Arrivé**) ; sur le bon, on coche **Arrivé**. Retour depuis le bon : une étape en arrière, pas dans le stock. Nouvelle règle : si le stock affiche **10 ou moins**, compter rapidement et **Confirmer** ; si le chiffre est faux, le stock est corrigé tout de suite. Ensuite le bon demande **Recommander ?** (**Sur la liste de commande**), le collaborateur décide.
- 08.12.2026 : Page **Stock** plus calme : chiffres clés sur une ligne (ceux qui demandent une action filtrent d’un clic), **Inventaire** et **Réapprovisionner** en haut à côté de **Mouvement de stock**, emplacements neutres au lieu de jaunes. Dans l’image 3D, chaque emplacement est rempli selon la marchandise qu’il contient ; les emplacements vides restent vides, et l’image change à chaque mouvement. **Imprimer** (bon de prélèvement, liste de matériel, étiquette) ouvre d’abord un aperçu PDF avec **Imprimer** et **Enregistrer le PDF**. Sur le bon, seules les propositions ont des boutons ; **Stock incorrect** et **Autre article** apparaissent sur PC au survol.
- 08.12.2026 : **Bon de prélèvement de la commande** (dossier du projet › **Bon de prélèvement**) : montre la liste de matériel de la commande avec emplacement, réservé et ce qu’il faut commander. Ce qui n’est pas sur l’offre : **Ajouter un article du stock**, chercher l’article, quantité, **Ajouter** ; ce qui est libre est réservé tout de suite. Ce qui est ajouté à la main porte **À la main** et peut être retiré avec le bouton corbeille. Si une offre a déjà une commande, son bon ouvre celui de la commande.
- 08.12.2026 : **Bon de prélèvement** à partir de l’offre Eturnity : montre par emplacement ce qui est en stock et ce qu’il faut commander, avec **Imprimer**. Si un article n’est qu’une **Proposition**, choisir une fois **Correct** ou **Autre article**, ensuite le bon le retrouve pour chaque offre. La réservation se fait dès que la commande est là ; la sortie se fait toujours au prélèvement. Nouveau pour tous : signaler **Stock incorrect** sur l’article, sur le téléphone et sur le bon (quantité comptée facultative) ; l’administration reçoit une cloche et règle avec **Inventaire** ou **C’est correct**.
- 08.12.2026 : L’étagère sous-construction et onduleurs s’appelle **R** : deux côtés R1 (devant, côté porte) et R2 (derrière), niveaux A (haut) à D, code d’emplacement comme pour le petit matériel « R1A1 », « R2D1 ». Les anciens emplacements « U1 »–« U5 » montrent encore la même hauteur dans l’image.
- 08.12.2026 : Stock sur le téléphone : en haut **Scanner** et la recherche. Scanner le code QR du casier montre son contenu, avec **Ranger ici** ; scanner le code-barres de l’emballage ou le numéro d’article montre en grand dans quel casier se trouve l’article, avec le casier en 3D et **Ranger**, **Prélever**, **Compter**. Si le stock ne connaît pas encore le code, toucher une fois l’article, ensuite il est reconnu. L’étiquette de l’emplacement porte maintenant un code QR (fonctionne aussi avec l’appareil photo du téléphone).
- 07.12.2026 : stock de Bulle en 3D directement sur la page **Stock** avec les étagères petit matériel K1–K7 : tous les emplacements étiquetés, cliquer d’abord l’étagère puis la case montre son contenu, à côté plan de l’étagère vu de face avec le contenu de chaque case et aperçu des emplacements (cliquer une zone filtre), liste en tableau (emplacement, n° article, désignation, stock, réservé, libre, minimum, PA, valeur, statut ; cliquer un titre de colonne trie, les boutons de zone filtrent), cliquer un article ouvre sa fiche (stock, case en 3D, données de base, derniers mouvements, **Ranger**, **Prélever**, **Inventaire**), recherche tolérant les fautes et les dimensions, chiffres clés (valeur du stock, sous le minimum) avec **Inventaire** et **Réapprovisionner**, onglet **Historique** avec tous les mouvements, la recherche fait briller les cases, **Ranger ici**. Le mur à câbles s’appelle maintenant KW1–KW5.
- 02.12.2026 : onglet **Ancien stock** sur la page Stock : la liste comptée de l’ancien stock, séparée du nouveau stock.
- 01.12.2026 : numéro d’article en rangeant et dans la liste, **symbole d’impression** pour l’étiquette de l’emplacement, liste de matériel de la commande avec stock et sortie, **Corriger le stock** directement là.
- 01.12.2026 : **Stock** a sa propre entrée dans la barre latérale : chercher, **Mouvement de stock**, liste par zone. Un aperçu 3D montre où va l’article.
- 30.11.2026 : Stock Bulle : en rangeant, choisir la zone et saisir l’emplacement librement, saisir les nouveaux articles directement, prix d’achat et valeur du stock, import du tableau du stock et de la liste d’inventaire. En saisissant une ligne de matériel, vous voyez ce qui est libre et réservez directement ; **Sortir du stock** à la fin. Emplacement et inventaire sont de nouveau visibles.

- 27.11.2026: Achats & matériel se trouve sous **Planification** (bascule en haut).
- 27.11.2026 : Emplacement, inventaire en un passage, liste de préparation, retour du chantier et réclamations sont masqués (jamais convenus).
- 03.11.2026: «Mettre à la corbeille» pour les fournisseurs et les commandes en brouillon; les commandes dès validation sont annulées, avec confirmation et «Annuler». Restaurer depuis la corbeille (menu en haut à droite).
- 03.11.2026: Emplacement, liste de préparation imprimable, retour du chantier, inventaire en un passage, réclamations au fournisseur.
- 02.11.2026: Tableau de bord, commande groupée par fournisseur, plan matériel, limite de validation, confirmation de commande avec IA, contrôle de la facture fournisseur, conditions des fournisseurs.
- 31.10.2026: Recherche et fenêtre de détail uniformes comme dans tous les domaines.
