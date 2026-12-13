# Architecture

## Vue d'ensemble

```
Navigateur (interface générée)  ──HTTP/JSON──  Serveur Node.js
                                               ├─ Routes génériques (/api/c/:collection, /api/reports/:name)
                                               ├─ Noyau : permissions, validation, hooks, numérotation, journal, transactions
                                               ├─ Modules métier (hooks, actions, rapports)
                                               └─ SQLite (un fichier) + sauvegardes planifiées
```

Le serveur ne contient aucune dépendance npm : il utilise `node:http`, `node:sqlite` et `node:crypto` intégrés à Node.js 22.

## Structure du code

| Fichier | Rôle |
|---|---|
| `server/kernel.js` | Cœur : collections génériques, permissions, hooks, numérotation, journal, transactions |
| `server/db.js` | Schéma SQLite (6 tables) |
| `server/repo.js` | Accès bas niveau aux enregistrements (JSON par ligne) |
| `server/schema.js` | Validation déclarative des champs (types, obligations, lignes) |
| `server/security.js` | Mots de passe (scrypt), jetons de session |
| `server/demo.js` | Jeu de données fictives passant par les règles réelles |
| `server/backup.js` | Sauvegardes cohérentes (VACUUM INTO), rotation |
| `server/index.js` | Serveur HTTP, sessions, limitation de débit, en-têtes de sécurité, fichiers statiques |
| `modules/*.js` | Un module = des collections (champs), des hooks (règles), des actions, des rapports |
| `public/app.js` | Interface : navigation, listes, formulaires, documents, rapports |

## Le noyau

Toute écriture passe par le noyau, qui applique dans l'ordre :

1. **Permission** : le module de la collection doit être accessible en écriture (ou en lecture) pour le rôle de l'utilisateur.
2. **Validation** : chaque champ est vérifié selon son type (texte, montant, date, liste, référence, lignes).
3. **Références** : tout identifiant lié (client, article…) doit exister.
4. **Numérotation** : les factures et commandes reçoivent un numéro séquentiel par année (`FAC-2026-0001`).
5. **Règles du module** (`beforeSave`) : calculs, états, contrôles métier.
6. **Écriture** dans la base, puis **journal** (qui, quoi, quand, résumé).
7. **Effets de bord** (`afterCreate`, actions) : création d'une entrée de trésorerie, mouvement de stock…

Une requête entière est une **transaction** (`BEGIN IMMEDIATE` … `COMMIT`). Si une étape échoue, rien n'est enregistré : une facture dont le stock est insuffisant ne reste pas à moitié confirmée.

## Données

Une table `records` contient tous les enregistrements : `(collection, id, data JSON, created_at, updated_at)`. Les autres tables sont `counters` (numérotation), `kv` (paramètres), `sessions`, `audit` (journal) et `settings`.

Ce choix (un schéma flexible en JSON) permet d'ajouter des modules sans migration. En contrepartie, les requêtes complexes sont faites en mémoire par module. C'est adapté à une PME ; au-delà de quelques centaines de milliers d'enregistrements, il faudra des tables colonnes et des index dédiés (voir la feuille de route).

Les montants sont arrondis au centime. Les dates sont au format ISO (`AAAA-MM-JJ`), en UTC pour les calculs.

## Sécurité

- **Authentification** : identifiant et mot de passe ; mots de passe hachés avec scrypt, jamais renvoyés (les champs `secret` sont retirés des réponses).
- **Sessions** : jeton aléatoire de 256 bits, valable 12 heures, stocké côté base ; déconnexion effective.
- **Autorisation** : rôles et niveaux par module (voir `modules/administration.js`). Une route refuse l'accès sans droit suffisant (403).
- **Protection contre la force brute** : 10 tentatives de connexion par adresse et par 15 minutes ; 400 requêtes par minute et par adresse.
- **Entrées** : validation côté serveur uniquement fait foi ; le texte affiché est échappé ; taille des requêtes limitée.
- **Transport** : en-têtes de sécurité (CSP stricte, `nosniff`, `frame-ancestors`), HSTS derrière HTTPS.
- **Traçabilité** : chaque création, modification, suppression, action et connexion est journalisée.

## Exploitation

- Journal applicatif en JSON, une ligne par événement, sur la sortie standard.
- Sauvegarde automatique quotidienne de la base, 14 copies conservées, sans arrêt du service.
- Arrêt propre sur SIGTERM (fermeture des connexions, de la base, délai maximal de 10 secondes).
- Santé : `GET /api/health` renvoie la configuration et la version.
