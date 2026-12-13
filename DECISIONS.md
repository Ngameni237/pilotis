# Décisions techniques

Chaque décision indique le choix, la raison et ce qu'il coûte.

## D1 — Un noyau générique plutôt que des applications séparées
**Choix** : utilisateurs, rôles, validation, numérotation, journal et transactions sont dans un seul noyau ; chaque module le décrit.
**Raison** : la cohérence entre modules (stock, trésorerie, journal) est la valeur principale d'une suite de gestion. Des applications séparées obligeraient à synchroniser les données.
**Coût** : la logique de chaque module doit passer par le noyau ; les requêtes complexes sont écrites à la main.

## D2 — Node.js sans framework ni dépendance npm
**Choix** : `node:http`, `node:sqlite`, `node:crypto` intégrés à Node.js 22.
**Raison** : aucune dépendance à maintenir, aucune faille transitive à surveiller, déploiement d'une seule image. Node 22.13+ fournit SQLite sans module natif à compiler.
**Coût** : le routage et la validation sont écrits sur mesure (courts et testés).

## D3 — SQLite plutôt que PostgreSQL
**Choix** : un fichier SQLite, sauvegardé par copie cohérente.
**Raison** : une PME n'a pas besoin d'un serveur de base de données ; la sauvegarde et la restauration sont simples ; les transactions sont fiables.
**Coût** : une seule instance d'écriture. Au-delà de plusieurs postes très actifs, migrer vers PostgreSQL (le dépôt `server/repo.js` est le seul point à adapter).

## D4 — Enregistrements en JSON dans une table commune
**Choix** : `records(collection, id, data)`.
**Raison** : ajouter un module ne demande aucune migration de schéma ; les champs évoluent sans casser les données.
**Coût** : pas de contrainte d'intégrité au niveau de la base ; elle est assurée par le noyau et les tests. Les index sur les champs fréquents viendront avec la phase « performance » de la feuille de route.

## D5 — Interface générée à partir des modules
**Choix** : `/api/me` décrit les collections (champs, colonnes, actions) ; le navigateur construit listes et formulaires.
**Raison** : un nouveau module apparaît dans l'interface sans écrire de page. Les règles restent côté serveur.
**Coût** : les écrans très spécifiques (plan de tournée, tableau croisé) demandent un rendu dédié.

## D6 — Écritures de trésorerie et mouvements de stock immuables
**Choix** : pas de modification ni de suppression ; une correction passe par une écriture inverse ou un ajustement.
**Raison** : c'est la règle de base de la comptabilité et de la traçabilité des stocks.
**Coût** : une erreur de saisie se corrige en deux écritures. C'est voulu.

## D7 — Stock calculé à partir des mouvements
**Choix** : le stock n'est jamais saisi ; il est la somme des mouvements signés.
**Raison** : le stock reste cohérent avec l'historique ; aucune dérive entre le chiffre affiché et les opérations.
**Coût** : le calcul parcourt les mouvements. Acceptable à l'échelle d'une PME ; une table de stock agrégé sera ajoutée si nécessaire.

## D8 — Transactions par requête
**Choix** : chaque requête d'écriture s'exécute dans une transaction ; toute erreur annule tout.
**Raison** : une facture ne doit jamais être confirmée sans ses sorties de stock, ni l'inverse.
**Coût** : les écritures sont sérialisées (SQLite n'accepte qu'un écrivain à la fois). Sans effet perceptible pour une PME.

## D9 — Sessions par jeton stocké en base
**Choix** : jeton aléatoire, durée de 12 heures, révocable (déconnexion réelle).
**Raison** : plus sûr qu'un jeton signé sans état, car on peut le révoquer ; simple à auditer.
**Coût** : une lecture en base par requête. Négligeable.

## D10 — Pas de solution existante (Odoo, ERPNext, Dolibarr)
**Raison** : ces logiciels couvrent plus de fonctions, mais imposent leur modèle, leur mise à jour et leur complexité d'exploitation. Un outil sur mesure, petit et documenté, est plus facile à faire évoluer pour une entreprise donnée.
**Ce qu'ils offrent et qui manque ici** : comptabilité générale complète, multi-sociétés, workflow d'approbation, bibliothèque d'applications. À considérer si ces besoins deviennent centraux.
