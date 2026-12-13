# Feuille de route

Les phases sont séquentielles : chacune s'appuie sur la précédente. Les durées sont indicatives pour une équipe de deux personnes.

## Phase 1 — Socle opérationnel (livré)
- Noyau : collections, permissions, validation, hooks, numérotation, journal, transactions.
- Modules : RH (employés, présences, paie), stock, ventes, achats, trésorerie, administration, tableau de bord.
- Démonstration, tests (règles métier, parcours HTTP), déploiement Docker avec HTTPS.

## Phase 2 — Fiabilisation (2 à 4 semaines)
- Tests automatisés de l'interface (navigateur sans affichage).
- Export PDF des factures et des fiches de paie (aujourd'hui : impression navigateur).
- Envoi des factures par e-mail (SMTP), relances automatiques des factures en retard.
- Trésorerie négative bloquée ou signalée à la saisie d'une sortie.
- Gestion des erreurs réseau côté interface (reprise après coupure).

## Phase 3 — Comptabilité et fiscalité (4 à 8 semaines, à valider par un expert-comptable)
- Plan comptable SYSCOA (OHADA, Cameroun) : journaux, grand livre, balance, états financiers.
- Écritures générées automatiquement par les modules (ventes, achats, paie, trésorerie).
- Taxes : TVA déclarable, retenues CNPS et IRPP, déclarations mensuelles (à valider par l’expert-comptable).
- Clôture de période et verrouillage des périodes closes.
- **À faire valider** : les règles fiscales et sociales dépendent du pays et évoluent ; elles ne doivent pas être implémentées sans relecture professionnelle.

## Phase 4 — Gestion avancée des stocks et des achats (4 à 6 semaines)
- Entrepôts multiples, transferts entre entrepôts.
- Lots et dates de péremption (alimentaire), sorties en FIFO.
- Inventaire physique assisté (comptage, écarts valorisés).
- Demandes d'achat avec validation par la direction.
- Calcul de réapprovisionnement à partir des ventes.

## Phase 5 — Utilisateurs et collaboration (2 à 3 semaines)
- Réinitialisation de mot de passe par e-mail, double authentification.
- Notifications dans l'application (validations en attente, alertes).
- Pièces jointes (contrats, justificatifs).

## Phase 6 — Performance et exploitation (continu)
- Index sur les champs fréquents ; tables colonnes pour les gros volumes.
- Sauvegarde hors site automatisée ; tests de restauration planifiés.
- Supervision (disponibilité, temps de réponse) et alertes.
- Migration PostgreSQL si le nombre d'utilisateurs simultanés l'exige.

## Phase 7 — Ouverture (selon les besoins)
- Multi-sociétés (groupes), devises multiples.
- Application mobile pour les présences sur chantier ou en usine.
- Connecteurs : banque, mobile money, point de vente, outils de paie.
- Module CRM (prospects, opportunités, relances commerciales).

## Points de vigilance
- **Données personnelles** (salariés, clients) : information des personnes, durée de conservation, droits d'accès et de rectification. À encadrer selon la loi applicable (RGPD ou équivalent local).
- **Chiffrement au repos** : non implémenté. Pour des données sensibles, prévoir le chiffrement du disque du serveur et des sauvegardes.
- **Responsabilité fiscale** : l'outil aide à tenir les comptes ; il ne remplace pas l'expert-comptable ni les obligations déclaratives.
