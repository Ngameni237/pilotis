# Adaptation au Cameroun

Ce document dit ce que Pilotis fait pour le Cameroun, et ce qui doit être **validé par un expert-comptable** avant toute utilisation réelle. Les taux et barèmes peuvent changer chaque année (loi de finances). Pilotis ne les met jamais à jour automatiquement : ils sont dans les paramètres, modifiables par l'administrateur.

## 1. Ce qui est adapté par défaut

| Élément | Valeur par défaut | Remarque |
|---|---|---|
| Devise | FCFA | Montants arrondis à l'unité, sans centimes |
| TVA | 19,25 % | Taux global (TVA 17,5 % + centimes additionnels communaux 1,75 %). À confirmer |
| Majoration des heures supplémentaires | 1,5 | À confirmer selon le Code du travail et la convention collective applicable |
| Modes de paiement | Espèces, Orange Money, MTN MoMo, virement, chèque | Mobile money très répandu |
| Numérotation | FAC-AAAA-NNNN, CMD-AAAA-NNNN | Séquentielle par année |
| Langue | Français | |

## 2. Paie : cotisations et impôt (paramètres à valider)

Pilotis calcule la paie mensuelle ainsi :

1. **Brut** = heures travaillées × taux horaire + heures supplémentaires × taux × majoration.
2. **CNPS salarié** = base × taux salarié, la base étant le brut plafonné au plafond mensuel CNPS.
3. **IRPP** = calcul progressif par tranches, sur le brut diminué de la CNPS salariale (barème configuré).
4. **Net à payer** = brut − CNPS salariale − IRPP.
5. **Charges patronales** = base plafonnée × (vieillesse patronale + allocations familiales + risques professionnels).
6. **Coût total employeur** = brut + charges patronales.

Les valeurs ci-dessous ne sont **pas** livrées comme vérifiées :

| Paramètre | Valeur de départ | Statut |
|---|---|---|
| CNPS salarié (vieillesse) | 4,2 % | À confirmer |
| CNPS patronal (vieillesse) | 4,2 % | À confirmer |
| CNPS patronal (allocations familiales) | 7 % | À confirmer |
| CNPS patronal (risques professionnels) | 1,75 % | À confirmer : le taux dépend de la catégorie de risque de l'entreprise |
| Plafond mensuel CNPS | 750 000 FCFA | À confirmer pour l'année en cours |
| Barème IRPP | **vide** : l'impôt est compté à 0 | **À renseigner** (tranches et taux en vigueur, abattements éventuels) |

Tant que le barème est vide ou que la case « taux vérifiés » n'est pas cochée, le rapport de paie affiche un avertissement. **Ne versez aucun salaire sur la base de ces montants sans validation.**

Pilotis ne gère pas, à ce stade : les abattements professionnels spécifiques, les primes soumises à des régimes particuliers, les indemnités de licenciement, les cotisations complémentaires ni les déclarations (DSF, déclarations mensuelles CNPS et DGI). Ces éléments relèvent de l'expert-comptable.

## 3. Plan comptable (SYSCOA)

Le Cameroun applique le plan comptable de l'OHADA (SYSCOA). Pilotis enregistre déjà les opérations par catégorie, qui correspondent aux classes SYSCOA :

| Catégorie Pilotis | Classe SYSCOA indicative |
|---|---|
| Ventes (encaissements clients) | 70 (ventes) et 41 (clients) |
| Achats (règlements fournisseurs) | 60 (achats) et 40 (fournisseurs) |
| Salaires | 66 (charges de personnel) et 42 (personnel) |
| Charges diverses | 61 à 65 (services, impôts, autres charges) |
| Caisse / banque | 57 (caisse) et 52 (banque) |

La génération automatique du journal, du grand livre et de la balance SYSCOA est prévue en phase 3 de la feuille de route.

## 4. Points à faire valider avant la mise en service

- [ ] Taux de TVA appliqué à vos factures (et exonérations éventuelles).
- [ ] Taux CNPS (salarié et patronal) et plafond en vigueur.
- [ ] Barème IRPP et règles d'abattement applicables à vos salariés.
- [ ] Majoration des heures supplémentaires et règles de la convention collective.
- [ ] Mentions obligatoires sur vos factures (NIU, RCCM, coordonnées).
- [ ] Conservation des pièces et des données (durée légale, protection des données personnelles).
- [ ] Calendrier des déclarations et des paiements (TVA, CNPS, DGI).

Cochez « Ces taux de paie ont été vérifiés » dans Paramètres uniquement après validation écrite de votre expert-comptable.

## 5. Connexion et usage au Cameroun

- L'application est légère (pas de téléchargement lourd) pour fonctionner avec une connexion mobile.
- Elle s'utilise depuis un téléphone (navigateur) comme depuis un ordinateur.
- Le numéro de téléphone des clients et fournisseurs se saisit au format international (+237).
