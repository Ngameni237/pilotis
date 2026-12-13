# API HTTP

Toutes les réponses sont en JSON (sauf `GET /` et les fichiers statiques). Authentification : en-tête `Authorization: Bearer <jeton>`, obtenu à la connexion.

## Codes d'erreur

| Code | Sens |
|---|---|
| 400 | Requête mal formée (JSON invalide, corps incorrect) |
| 401 | Session absente ou expirée, identifiants incorrects |
| 403 | Droit insuffisant pour ce module |
| 404 | Élément, route ou rapport introuvable |
| 409 | Conflit métier (stock insuffisant, action déjà faite, suppression interdite…) |
| 413 | Requête trop volumineuse |
| 422 | Données invalides (champ obligatoire, valeur hors liste, montant incorrect) |
| 429 | Trop de requêtes ou de tentatives de connexion |
| 500 | Erreur interne (détail journalisé côté serveur, jamais renvoyé) |

Le corps d'erreur est toujours `{ "error": "message lisible" }`.

## Routes

### Accès

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/health` | `{ ok, configured, mode, version }` |
| POST | `/api/setup` | Première installation : `{ company: {companyName, legalName, currency}, admin: {login, name, password} }` → `{ token }` |
| POST | `/api/login` | `{ login, password }` → `{ token }` |
| POST | `/api/logout` | Ferme la session (204) |
| GET | `/api/me` | Utilisateur, modules accessibles avec leurs collections, paramètres |

### Données (collections)

Les collections sont décrites par `/api/me` (champs, colonnes, actions).

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/c/:collection` | Liste (avec champs calculés) |
| POST | `/api/c/:collection` | Création (201). Pour les présences, une feuille existante est mise à jour |
| GET | `/api/c/:collection/:id` | Détail |
| PATCH | `/api/c/:collection/:id` | Modification partielle |
| DELETE | `/api/c/:collection/:id` | Suppression (204) si autorisée |
| POST | `/api/c/:collection/:id/actions/:action` | Action métier (ex. `confirm`, `pay`, `receive`) |

Collections : `employees`, `timesheets`, `articles`, `stock_moves`, `customers`, `invoices`, `payments`, `suppliers`, `purchase_orders`, `transactions`, `users`.

Actions : `invoices` → `confirm`, `pay` (`amount`, `method`, `date`) ; `purchase_orders` → `order`, `receive`, `pay` (`account`, `date`).

### Rapports

| Méthode | Route | Paramètres |
|---|---|---|
| GET | `/api/reports/dashboard` | `date` (AAAA-MM-JJ, défaut : aujourd'hui) |
| GET | `/api/reports/payroll` | `month` (AAAA-MM) |
| GET | `/api/reports/cash` | — |
| GET | `/api/reports/pnl` | `month` (AAAA-MM) |

### Administration

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/settings` | Paramètres |
| PUT | `/api/settings` | Modification (administrateur) |
| GET | `/api/audit?limit=200` | Journal (administrateur et direction) |

## Exemples

```bash
TOKEN=$(curl -s -X POST localhost:3000/api/login -H 'Content-Type: application/json' \
  -d '{"login":"admin","password":"demo1234"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')

# Créer un client
curl -X POST localhost:3000/api/c/customers -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"name":"Épicerie Nord","city":"Kinshasa"}'

# Confirmer une facture (sortie de stock)
curl -X POST localhost:3000/api/c/invoices/FAC-2026-0001/actions/confirm \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{}'
```
