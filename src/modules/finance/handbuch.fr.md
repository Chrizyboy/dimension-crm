---
stand: 2027-01-02
rollen: buchhaltung, geschaeftsleitung
---

# Finances

Les finances pour la direction et la comptabilité : l’argent sur les comptes, ce que les clients nous doivent et ce que nous devons, les factures fournisseurs prêtes à payer, les liquidités semaine par semaine avec les soldes des comptes et la marge des projets. En haut, tu choisis **Dimension Solaire GmbH**, **Dimension Solaire Sàrl** ou **Les deux**. Visible uniquement avec le droit **Finances**.

## Qui travaille ici {#wer}

- **Comptabilité** : valider les factures fournisseurs, planifier les paiements, mettre à jour les soldes.
- **Direction** : cockpit, liquidités, projets & marge.

## Comment faire {#so}

### Commencer la journée

1. Onglet **Aperçu** : en haut l’argent sur les comptes, le point le plus bas, ce que les clients nous doivent et ce que nous devons aux fournisseurs.
2. **À faire aujourd’hui** montre escomptes, poursuites menaçantes, validations et soldes anciens. **Ouvrir** mène au bon onglet.
3. **Factures clients par ancienneté** montre ce qui est échu. Les relances se font sous [Factures](kapitel:invoices).

### Contrôler les factures fournisseurs

1. Onglet **Paiements**, filtre **À valider**.
2. Cliquer sur le nom : le dossier montre montant, escompte, IBAN et la comparaison avec la commande.
3. **Valider**, **À clarifier** ou **Retenir** (les deux derniers avec motif). Les factures visées dans les factures entrantes sont déjà **Prêt à payer**.

## Statuts {#staende}

- Facture fournisseur : **À valider**, **Prêt à payer**, **À clarifier**, **Retenu**, payé.

## Automatique {#automatisch}

- Les nouvelles factures fournisseurs d’AbaNinja arrivent avec la société (du projet) et la commande correspondante.
- Dès qu’une facture entrante est visée, le paiement devient prêt ici.
- La marge par produit et les travaux en cours sont calculés sur tous les projets.

## Règles {#regeln}

- L’application ne déclenche aucun paiement ; on paie dans AbaNinja ou l’e-banking.
- Comptabilité, salaires et décompte TVA restent dans AbaNinja. Rien n’est supprimé.
- Chaque frais fixe a un **Compte (AbaNinja)** du plan comptable d’AbaNinja (p. ex. 4692 Frais leasing véhicules), pour que plan et comptabilité utilisent les mêmes numéros.
- Seuls Chris, Erich, Andy et Loris voient les finances.

## Questions fréquentes {#fragen}

### Le cockpit montre un solde bien trop bas.

Souvent un solde est ancien. Onglet **Banque**, saisir le solde sur le compte.

### Je ne veux pas montrer les salaires à l’écran.

En haut **Masquer les salaires**. La somme reste dans le calcul, seules les lignes sont masquées.

## Nouveautés {#neu}

- 02.01.2027 : **Nous devons aux fournisseurs** compte aussi les factures entrantes validées qui ne sont pas encore saisies comme paiement.
- 01.01.2027 : **Entrées** : les tranches avec un brouillon de facture comptent désormais sous « Plan de paiement, pas encore facturé ». Ainsi, chaque franc figure dans une seule liste.
- 03.12.2026: De nouveau une entrée propre avec les onglets de l’ancien CRM : **Aperçu**, **Paiements**, **Matériel**, **Frais fixes**, **Entrées**, **Banque**, puis **Projets & marge**.
- 01.12.2026 : Frais fixes repris du plan financier (état au 19.11.2026), chacun avec son **Compte (AbaNinja)**. Les catégories de frais utilisent les comptes d’AbaNinja.
- 27.11.2026: Les finances n’ont plus d’entrée propre : ouvrir **Factures**, puis **Finances** en haut.
- 27.11.2026 : Ordre de paiement, import du relevé, estimation TVA et clôture mensuelle masqués (jamais convenus ; la TVA se fait dans AbaNinja). Les soldes des comptes sont maintenant sous **Liquidités**.
- 20.11.2026 : Liquidités : graphique avec axe, ligne zéro nette et solde le plus bas ; la société est à côté des onglets.
- 19.11.2026 : Projets & marge affiche « – » au lieu de 100 % tant qu’aucun coût n’est saisi pour un projet.
- 03.11.2026 : Nouvelle construction : cockpit, factures fournisseurs avec validation, ordre de paiement à deux personnes, comptes avec relevé, estimation TVA, projets & marge, clôture mensuelle, choix de la société.
- 03.11.2026: Paiements : cliquer plusieurs catégories à la fois ; **D’Excel, non vérifiés** filtre en plus.
- 26.10.2026: Colonnes regroupées sur le portable, noms sur deux lignes.
- 22.10.2026: Finances avec liquidité semaine par semaine, planification des paiements et post-calcul.
