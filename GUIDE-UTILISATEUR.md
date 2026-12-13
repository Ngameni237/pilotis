# Guide utilisateur

## Se connecter

Ouvrez l'adresse de l'application, saisissez votre identifiant et votre mot de passe. Votre administrateur vous les a communiqués. La session se ferme après 12 heures ; le bouton **Quitter** ferme la session immédiatement.

## Première installation (administrateur)

1. Renseignez le nom commercial, la raison sociale et la devise.
2. Créez le compte administrateur (identifiant, nom, mot de passe de 8 caractères minimum).
3. Dans **Administration › Utilisateurs**, créez les comptes des collaborateurs et leur rôle.
4. Dans **Paramètres**, vérifiez la TVA (19,25 % par défaut), la majoration des heures supplémentaires (1,5 par défaut), les taux CNPS et le barème IRPP. Faites-les valider par votre expert-comptable avant de cocher « vérifiés ».

## Qui voit quoi

| Rôle | Accès en écriture | Accès en lecture |
|---|---|---|
| Administrateur | Tous les modules, paramètres, utilisateurs | — |
| Direction | Tous les modules | Journal |
| Ressources humaines | Employés, présences, paie | Trésorerie |
| Magasinier | Stock | Achats |
| Ventes | Clients, factures, encaissements | Stock, trésorerie |
| Achats | Fournisseurs, commandes | Stock |
| Caisse / trésorerie | Écritures de trésorerie | Ventes, achats |
| Lecture seule | — | RH, stock, ventes, achats, trésorerie |

Le tableau de bord est accessible à tous.

## Au quotidien

### Présences et paie (RH)
1. **Ressources humaines › Présences** : ajoutez une feuille pour chaque employé et chaque jour (présent, absent ou congé, heures, heures supplémentaires).
2. Pour corriger une journée, enregistrez de nouveau : la feuille est mise à jour.
3. **Paie du mois** : pour chaque employé, vous voyez le brut, la CNPS salariale, l'IRPP, le net à payer et les charges patronales. Lisez les avertissements en haut de page. Exportez en CSV pour Excel.

### Vendre (Ventes)
1. Créez le client s'il n'existe pas encore.
2. Créez une facture : ajoutez les lignes (article ou libellé libre), quantités et prix.
3. Vérifiez le brouillon, puis **Confirmer** : le stock des articles est diminué automatiquement.
4. Quand le client paie (espèces, Orange Money, MTN MoMo, virement, chèque), **Encaisser** le solde ou un montant partiel. La trésorerie est mise à jour.
5. **Voir** ouvre la facture, prête à imprimer.

### Acheter (Achats)
1. Créez le fournisseur, puis la commande avec ses lignes.
2. **Passer la commande**, puis, à la livraison, **Réceptionner** : le stock est augmenté.
3. **Régler** une fois la marchandise reçue : une sortie de trésorerie est créée.

### Gérer le stock (Stock)
- Les entrées et sorties se font par les commandes et les factures. Un mouvement manuel sert aux corrections d'inventaire (ajustement).
- Les articles en **Seuil** ou en **Rupture** apparaissent sur le tableau de bord.

### Suivre la trésorerie (Trésorerie)
- Les encaissements et règlements créent eux-mêmes les écritures.
- Pour une dépense (loyer, électricité…), créez une écriture de sortie avec sa catégorie et son compte.
- Les écritures ne se modifient pas : pour corriger, créez une écriture inverse.
- Les rapports **Soldes** et **Compte de résultat** donnent la situation du mois.

## Comprendre les statuts

- **Factures** : Brouillon → Envoyée (confirmée) → Partielle → Payée. En retard si l'échéance est dépassée avec un solde dû.
- **Commandes** : Brouillon → Commandée → Reçue, puis réglée.
- **Articles** : OK, Seuil (à réapprovisionner), Rupture (stock nul).

## Bonnes pratiques

- Ne partagez jamais votre mot de passe. Déconnectez-vous sur un poste partagé.
- Relisez une facture avant de la confirmer : une facture confirmée ne se modifie plus (seuls les notes et l'échéance).
- Consultez le journal en cas de doute sur une modification (administration).
- Demandez à l'administrateur une sauvegarde régulière.
