# Modules et règles métier

Les rôles et leurs droits sont définis dans `modules/administration.js`.

## Ressources humaines (`rh`)

**Employés** : nom, poste, taux horaire, date d'embauche, statut (actif / parti).
- Un employé qui a des présences ne peut pas être supprimé : on le passe au statut « parti ».

**Présences** : une feuille par employé et par jour (statut présent / absent / congé, heures, heures supplémentaires).
- Enregistrer à nouveau la même journée **met à jour** la feuille existante (pas de doublon).
- Absent ou congé : 0 heure travaillée.
- Présent sans heures saisies : 8 heures par défaut.

**Paie du mois** (rapport, voir `docs/CAMEROUN.md`) :
- Brut = heures × taux + heures supplémentaires majorées.
- CNPS salariale = brut plafonné × taux salarial.
- IRPP = barème progressif par tranches (configurable ; vide = 0 avec avertissement).
- Net à payer = brut − CNPS salariale − IRPP.
- Charges patronales = brut plafonné × (vieillesse + allocations familiales + risques professionnels).
- Le rapport affiche un avertissement tant que les taux ne sont pas vérifiés ou que le barème est absent.

## Stock (`stock`)

**Articles** : désignation, référence, unité, prix d'achat et de vente, seuil d'alerte.

**Mouvements** : entrée (réception), sortie (vente, consommation), ajustement (correction d'inventaire, valeur signée).
- Le stock est **toujours** la somme des mouvements. Il n'est jamais saisi directement.
- Une sortie ne peut pas rendre le stock négatif : le mouvement est refusé et rien n'est enregistré.
- Un article ayant des mouvements ne peut pas être supprimé.
- Les mouvements ne se modifient ni ne se suppriment : une erreur se corrige par un ajustement.

**États** : OK, Seuil (stock ≤ seuil), Rupture (stock ≤ 0).

## Ventes (`ventes`)

**Clients** : coordonnées et délai de paiement. Un client ayant des factures ne peut pas être supprimé.

**Factures** :
- Numérotation automatique `FAC-AAAA-NNNN`.
- Lignes : article (la désignation est reprise automatiquement) ou libellé libre, quantité strictement positive, prix unitaire.
- Totaux : sous-total, TVA (19,25 % par défaut, arrondie au FCFA), total.
- **Brouillon** : entièrement modifiable, supprimable.
- **Confirmation** : passe la facture au statut confirmé et crée une **sortie de stock** pour chaque ligne article. Refusée si le stock est insuffisant.
- **Confirmée** : montants figés. Seuls les notes et l'échéance restent modifiables.
- États affichés : Brouillon, Envoyée, Partielle, Payée, En retard (échéance dépassée et solde dû).

**Encaissements** (modes : espèces, Orange Money, MTN MoMo, virement, chèque) :
- Possibles uniquement sur une facture confirmée.
- Le montant ne peut pas dépasser le solde dû.
- Chaque encaissement crée une **entrée de trésorerie** (caisse si espèces, banque sinon).
- Non modifiables ni supprimables.

## Achats (`achats`)

**Fournisseurs** : coordonnées. Un fournisseur ayant des commandes ne peut pas être supprimé.

**Commandes** : cycle brouillon → commandée → reçue.
- Le total se calcule à partir des lignes ; une commande passée n'accepte plus que des notes.
- **Réception** : crée une **entrée de stock** pour chaque ligne article. Ne peut être faite qu'une fois la commande passée, et une seule fois.
- **Règlement** : uniquement après réception, une seule fois. Crée une **sortie de trésorerie** (catégorie achats).

## Trésorerie (`tresorerie`)

**Écritures** : sens (entrée / sortie), montant, libellé, catégorie (ventes, achats, salaires, charges, autre), compte (caisse ou banque).
- Les écritures issues des encaissements et des règlements sont créées automatiquement.
- Les écritures manuelles servent aux dépenses courantes (loyer, électricité…).
- **Immuables** : pas de modification ni de suppression. Une erreur se corrige par une écriture inverse, comme en comptabilité.

**Rapports** :
- Soldes de caisse et de banque.
- Compte de résultat simplifié du mois : produits (entrées), charges (sorties) par catégorie, résultat.

## Tableau de bord (`dashboard`)

Indicateurs : chiffre d'affaires du mois, encours clients, factures en retard, valeur du stock, trésorerie, effectif, présents du jour, masse salariale du mois. Graphique des ventes et des dépenses sur 6 mois. Alertes : factures en retard, articles sous seuil, commandes en attente de réception, présences non saisies, trésorerie négative.

## Administration (`administration`)

**Utilisateurs** : identifiant unique (insensible à la casse), nom, rôle, mot de passe.
- Un utilisateur ne peut pas supprimer son propre compte.
- Il doit toujours rester au moins un administrateur.

**Paramètres** (administrateur) : nom commercial, raison sociale, devise, TVA, majoration des heures supplémentaires.

**Journal** : historique de toutes les opérations, avec l'utilisateur, la date et le détail.
