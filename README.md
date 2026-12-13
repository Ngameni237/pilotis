# Pilotis — gestion d'entreprise (version web, Cameroun)

Pilotis est une application **web** de gestion d'entreprise : ressources humaines et paie, stock, ventes et factures, achats, trésorerie, tableau de bord, administration. Elle s'utilise dans un navigateur, depuis un ordinateur ou un téléphone, sur un serveur hébergé.

Les modules sont reliés : une facture confirmée sort le stock, un encaissement crée une écriture de trésorerie, une réception de commande alimente le stock, une présence alimente la paie.

## Utilisation

Adresse du site (une fois hébergé) : `https://votre-domaine`. Connexion avec l'identifiant et le mot de passe fournis par l'administrateur.

Première mise en service : l'écran d'accueil crée l'entreprise et le compte administrateur. Aucune donnée fictive n'est créée en production.

## Développement local

Prérequis : Node.js 22.13 ou plus récent.

```bash
npm start           # production (MODE=production par défaut ici : aucune donnée fictive)
npm run demo        # démonstration : données fictives, mot de passe demo1234
npm test            # 18 tests : règles métier, paie, fiscalité, parcours HTTP
```

Pour la démonstration : identifiants `admin`, `direction`, `rh`, `stock`, `ventes`, `achats`, `caissier`, `lecture`. Mot de passe `demo1234`.

## Administration (version 4.1)

L'administrateur peut tout modifier sans toucher au code :

- **Identité et marque** : nom de l'application, nom commercial, raison sociale, devise, couleurs principale et d'accent (appliquées immédiatement), pied des documents, **logo** (PNG, JPEG ou WebP, 200 Ko max ; le SVG est refusé pour raison de sécurité).
- **Modules** : activer ou désactiver chaque module. Un module désactivé disparaît du menu et de toutes les routes ; ses données sont conservées.
- **Rôles et droits** : matrice rôle × module (aucun, lecture, écriture), modifiable. L'administrateur garde toujours tous les droits.
- **Utilisateurs** : créer, changer de rôle, activer ou désactiver, réinitialiser le mot de passe, fermer les sessions, supprimer. Le dernier administrateur actif est protégé.
- **Sessions actives** : voir qui est connecté et fermer une session.
- **Numérotation et listes** : préfixes des factures et commandes, modes de paiement, unités de stock.
- **Paie et fiscalité** : TVA, majoration des heures supplémentaires, taux CNPS, plafond, barème IRPP.
- **Sécurité et maintenance** : durée des sessions, longueur minimale des mots de passe, mode maintenance (seul l'administrateur peut se connecter).
- **Sauvegardes** : créer une sauvegarde et la télécharger.
- **Système** : version, disponibilité, taille de la base, nombre d'enregistrements.
- **Journal** : filtres par utilisateur, action, collection, période, et export CSV.

Interface : design sobre, mode clair et sombre, animations fluides (entrées de page, barres et compteurs animés, indicateur de menu qui glisse). Les animations sont désactivées si le système demande de réduire les mouvements.

## Documentation

| Document | Contenu |
|---|---|
| [Cameroun](docs/CAMEROUN.md) | Paramètres fiscaux et sociaux, **points à valider**, plan comptable |
| [Architecture](docs/ARCHITECTURE.md) | Vision, noyau, données, sécurité |
| [Modules](docs/MODULES.md) | Fonctions et règles métier de chaque module |
| [API](docs/API.md) | Routes HTTP et formats |
| [Guide utilisateur](docs/GUIDE-UTILISATEUR.md) | Utilisation au quotidien, par métier |
| [Déploiement](docs/DEPLOIEMENT.md) | Mise en ligne sur un serveur, HTTPS, sauvegardes |
| [Décisions](docs/DECISIONS.md) | Choix techniques et leurs raisons |
| [Feuille de route](docs/FEUILLE-DE-ROUTE.md) | Ce qui vient ensuite |

## Structure

```
server/      noyau (kernel.js), base (db.js), validation (schema.js), sécurité,
             sauvegardes, démonstration, serveur HTTP (index.js)
modules/     rh (paie CNPS/IRPP), stock, ventes, achats, tresorerie,
             administration, dashboard
public/      interface web (index.html, app.js, app.css) et PWA (manifest, sw.js)
test/        règles métier et parcours HTTP
docs/        documentation
deploy/      Docker Compose et Caddy (HTTPS automatique)
```

## Qualité

- 28 tests automatisés (règles, paie et fiscalité, permissions, parcours HTTP, administration).
- Parcours vérifié dans un navigateur réel : connexion, facture, confirmation, encaissement, impression, paie, paramètres, installation PWA. Aucune erreur JavaScript.
- Non vérifié ici : l'image Docker et le certificat HTTPS sur votre serveur. Voir `docs/DEPLOIEMENT.md`.

## Limites

- Comptabilité générale SYSCOA (plan comptable, bilan, états financiers) : feuille de route, phase 3.
- Déclarations fiscales (TVA, DSF, déclarations CNPS et IRPP) : hors périmètre, à faire avec l'expert-comptable.
- Pas d'export PDF ni d'envoi par e-mail pour l'instant (impression du navigateur).
- Données non chiffrées sur le disque du serveur ; une instance d'écriture (SQLite).
