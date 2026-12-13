# Déploiement et exploitation

## Option 1 : serveur avec Docker (recommandée)

Prérequis : un serveur Linux (Ubuntu 22.04 ou 24.04, 1 Go de RAM minimum), un nom de domaine, Docker et Docker Compose.

```bash
# 1. DNS : un enregistrement A pointant le domaine vers le serveur
# 2. Pare-feu : ouvrir 22, 80, 443 uniquement
sudo ufw allow 22 && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw enable

# 3. Copier le projet (sans data) dans /opt/pilotis
cd /opt/pilotis/deploy
cp .env.example .env && nano .env        # DOMAIN et ACME_EMAIL
sudo docker compose up -d --build
```

Caddy obtient le certificat HTTPS au premier accès. Ouvrez `https://votre-domaine` : l'écran de première installation s'affiche.

## Option 2 : serveur Node.js directement (sans Docker)

```bash
npm start   # avec MODE=production, HOST=127.0.0.1 et un reverse proxy HTTPS devant
```

Variables d'environnement :

| Variable | Défaut | Rôle |
|---|---|---|
| `MODE` | `demo` | `production` désactive la démonstration |
| `PORT` | `3000` | Port d'écoute |
| `HOST` | `127.0.0.1` | Adresse d'écoute (`0.0.0.0` dans un conteneur) |
| `DATA_DIR` | `./data` | Dossier des données |
| `DB_FILE` | `DATA_DIR/pilotis.db` | Fichier SQLite |
| `BACKUP_DIR` | `DATA_DIR/sauvegardes` | Dossier des sauvegardes automatiques |
| `HTTPS` | — | `1` active HSTS |
| `TRUST_PROXY` | — | `1` lit l'adresse réelle du client dans `X-Forwarded-For` (derrière un proxy) |

## Hébergement au Cameroun

- Choisissez un hébergeur VPS dont les données sont hébergées hors du pays si vous le souhaitez, ou au Cameroun si votre politique interne l'exige. Vérifiez la localisation des données et le contrat de service.
- Nom de domaine : enregistrement en `.cm` ou `.com` auprès d'un bureau d'enregistrement accrédité.
- Connexions mobiles : l'application est légère ; le journal et les sauvegardes restent sur le serveur.
- Sauvegarde hors site obligatoire (voir ci-dessous) : une sauvegarde sur le même serveur ne protège pas d'une panne du serveur.

## Sauvegardes

- **Automatiques** : une copie cohérente par jour dans `data/sauvegardes/`, 14 conservées (réglable dans le code d'initialisation).
- **Hors serveur** (indispensable) : copie quotidienne vers une autre machine.

```bash
rsync -a /opt/pilotis/deploy/data/sauvegardes/ sauvegarde@autre-serveur:/backups/pilotis/
```

- **Test de restauration** (à faire une fois par trimestre) : arrêtez le service, remplacez `data/pilotis.db` par une copie, redémarrez, vérifiez le tableau de bord.
- Une sauvegarde contient toutes les données, y compris les mots de passe hachés : traitez-la comme une donnée sensible.

## Mises à jour

```bash
# remplacer le code (server/, modules/, public/) par la nouvelle version, puis :
sudo docker compose up -d --build
```

Les données (`data/`) sont conservées. Sauvegardez avant chaque mise à jour importante.

## Exploitation

- Santé : `https://votre-domaine/api/health` doit répondre `{"ok":true,...}`.
- Journaux : `sudo docker compose logs -f pilotis` (JSON, une ligne par événement).
- Redémarrage automatique après un redémarrage du serveur (`restart: unless-stopped`).

## Sécurité en production

- Mot de passe administrateur de 12 caractères minimum ; changez-le régulièrement.
- SSH par clé uniquement ; mises à jour de sécurité automatiques (`unattended-upgrades`).
- Ne jamais démarrer en mode démonstration avec des données réelles.
- Les données ne sont pas chiffrées sur le disque : protégez le serveur, les sauvegardes et leurs accès.
- Vérifiez le journal (Administration) après chaque incident.
