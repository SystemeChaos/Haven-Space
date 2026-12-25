# Haven Space 🌿

> Outil de gestion de système TDI/DID — projet personnel

**Haven Space** est une application web progressive (PWA), également disponible en application native Android, conçue pour les personnes vivant avec un Trouble Dissociatif de l'Identité (TDI/DID). Elle centralise la gestion du système en un seul endroit : fiches d'alters, registre des switchs, journal, chat interne, et plus encore.

---

## ✨ Fonctionnalités principales

### 👥 Gestion du système
- **Fiches d'alters** complètes : rôles, genre, sexualité, traits de personnalité, troubles & neurodivergences, description, notes internes, couleur, image de profil
- **Systèmes parallèles** et **sous-systèmes** avec navigation dédiée
- **Filtres par rôle** dans Mon Système pour retrouver rapidement les alters
- **Créateur de fiche** avec prévisualisation en temps réel et sélection du système/sous-système
- **Mapping** du système (visualisation graphique des alters et de leurs relations), avec des **types de relation personnalisés** : un nom, un ton (positive, neutre ou difficile) et une couleur, classés dans la légende selon leur ton
- **Organigramme** généré automatiquement à partir des rôles : hôte en haut, co-hôtes en dessous, puis les alters rangés par catégorie (protecteurs, persécuteurs, soignants, gardiens et gestion, ancres et médiateurs, social, alters sexuels). Un panneau « Ordre de priorité » dans la fiche décide de la catégorie d'un alter (le premier rôle de fonction compte), les rôles personnalisés peuvent avoir leur propre catégorie, un mode « Toutes » place chaque alter dans toutes ses catégories, les sous-systèmes apparaissent en blocs imbriqués, et l'ensemble s'exporte en PNG

- **Qui suis-je ?** (« Identité inconnue ») : pour les alters qui arrivent au front sans savoir qui ils sont. Un court parcours de 7 questions, toutes facultatives (curseurs, pastilles, « je ne sais pas / passer »), crée une **fiche en attente** (Fiche 1, Fiche 2…) qui reste **à part de Mon Système** tant qu'on ne l'a pas rattachée au système principal, à un sous-système ou à un système parallèle. Au rattachement, les réponses sont copiées dans les notes de la nouvelle fiche, sans rien déduire (ni genre, ni rôle). Inclus dans la sauvegarde, l'import et le point de restauration

### 🔄 Registre des switchs
- Déclaration de fronts avec statut (co-front, fronteur principal, dormant…)
- **Entrée et sortie** de chaque switch en date et heure, **rétrodatage** possible, **modification** d'un switch existant, et « Flou / Blend » réglable comme un switch normal. Un switch rétrodaté ne change pas qui est au front maintenant
- **Théorie des cuillères** (Spoon Theory) — suivi de l'énergie disponible
- **Roue des émotions** interactive (28 émotions sur axes énergie/valence) avec historique par alter
- Tags d'états du moment (lucide, dissocié·e, anxieux·se…)
- **Analytics** : chronologie ribbon, fréquence des switchs sur 7 jours, parts de front, analyse des émotions par alter, et **calendrier de front** (une colonne par alter, plage de dates, zoom, clic sur une barre pour modifier le switch)

### 📓 Journal de bord
- Entrées en markdown avec support des images (syntaxe `![alt](url)`)
- Lightbox intégrée pour visualiser les images
- **Notes par alter** : une note peut être liée à un ou plusieurs alters (auto-suggestion sous le titre) ; le journal est classé en dossiers — un par alter, plus « Commun » pour les notes générales. La recherche trouve aussi une note par le nom de son alter

### 🎭 Humeurs
- Chaque alter note son humeur du jour ou du moment, **sans avoir à déclarer un switch**, avec une note facultative « Pourquoi ? »
- **60 émotions illustrées** en cinq familles : ☀️ Vitalité & Joie, ⚡ Tension & Colère, 🌧️ Tristesse & Fatigue, 🌱 Calme & Sérénité, ☁️ Flou & Incertain, avec une recherche
- « Qui parle ? » avec recherche et auto-suggestion : un alter, plusieurs à la fois, ou le **système entier**. Les émotions de la famille Flou peuvent s'enregistrer sans préciser qui
- **Vue par mois** : un pixel par jour, en dégradé quand plusieurs émotions se croisent, filtrable par alter ; un clic sur un jour affiche son détail
- L'historique est conservé (rien ne s'efface tout seul), chiffré avec le coffre et inclus dans la sauvegarde JSON. Un alter verrouillé n'y apparaît pas

### 📅 Planning (Bullet Journal)
- Planning façon Bullet Journal : vues journalière, hebdomadaire et mensuelle
- **Matrice d'Eisenhower** pour prioriser les tâches

### 🩺 Santé
- Suivi des traitements, antécédents médicaux et informations d'urgence
- **Intervenants** : professionnels de santé et d'accompagnement (rôle, téléphone avec lien d'appel direct, note)
- **Aides et stratégies** : aides matérielles (canne, casque anti-bruit…) et stratégies d'adaptation
- Heures de prise de chaque traitement (régulières ou ponctuelles), pour garder sous les yeux son rythme de prise

### 🧘 Détente
Boîte à outils anti-dissociation, accessible en un clic depuis n'importe où :
- **Box Breathing** — respiration guidée
- **Fidgets** — Bac à Sable, Bulles (bubble-wrap), Coloriage (mandalas et fleurs dessinés à la main, tracés fermés pour un remplissage sans débordement)
- **Kalimba** — instrument virtuel jouable
- **Affirmations**, **Boîte à Souvenirs**, **Boîte à Choix**
- **Éphémère** — bulles de tailles variées qui montent à l'écran, à éclater avant qu'elles n'atteignent le haut ; chaque taille correspond à une note d'un handpan (gamme D Kurd) pour un son doux et onirique
- **Éco-Système** — 4 paysages (Aquarium, Serre, Ciel nocturne, Jardin) avec présences et décors illustrés en aquarelle, cycle lumineux à 4 phases (aube/jour/crépuscule/nuit) suivant l'heure réelle. Dans le Jardin, toucher une graine l'arrose : elle pousse par paliers et chaque arrosage compte comme un verre d'eau du jour (compteur remis à zéro d'un bouton). Aucun rappel : c'est toi qui viens arroser

### 🔔 Notifications
- Notifications pour les **messages privés**, les **messages du chat** et le **rappel de sauvegarde JSON** (si aucun export depuis plus de 7 jours). Elles s'activent depuis les réglages, avec le bouton « Tester les notifications », qui demande l'autorisation puis envoie une notification de test
- Elles arrivent quand l'app est ouverte ou récemment active : l'app ne programme plus aucun rappel à l'avance (ni planning, ni traitements, ni hydratation)
- Sur le web, elles passent par le service worker, seule méthode acceptée par Chrome sur Android
- Cliquer sur une notification ouvre l'app directement sur la section concernée

### 🔐 Sécurité locale
- Verrouillage par code PIN (optionnel), avec verrouillage automatique quand l'app repasse en arrière-plan
- **Chiffrement local** des données (coffre, optionnel) : une fois activé, les données sont stockées chiffrées sur l'appareil
- Question de sécurité personnalisée pour la récupération du PIN
- **Confidentialité par fiche** : chaque alter peut protéger sa propre fiche avec un code facultatif et indépendant du PIN principal ; déverrouillage valable pour la session en cours

### 💬 Communication interne
- **Chat interne** entre alters du système
- **Messagerie directe** entre alters (conversations privées)
- Support du markdown dans les messages (gras, italique, images…)

### 🗂️ Cartes de communication
- Des phrases prêtes à montrer ou à envoyer quand les mots manquent, rangées par catégories (Communication, Émotions, Crise, Sensoriel, Système) avec un onglet Favoris ; on touche une carte pour l'afficher en grand
- Cartes de base modifiables (avec retour possible à l'original) et **cartes personnelles** à créer
- **Cartes par alter** : un bandeau « Qui parle ? » (« Tous » + les alters choisis à la main, avec recherche et auto-suggestion) donne à chaque alter son propre coin de cartes, y compris ses favoris. Une carte peut être destinée à un ou plusieurs alters (champ « Pour qui ? », facultatif) ; sans alter, elle est commune et se trouve sous « Tous ». La croix d'une pastille retire seulement le raccourci : les cartes de l'alter ne sont jamais supprimées
- Respecte la confidentialité par fiche : un alter verrouillé n'apparaît ni en pastille, ni en suggestion. La carte d'un alter supprimé redevient commune
- Incluses dans la sauvegarde JSON, l'import et le point de restauration

### ⚓ Ancrage
- **Vérification de réalité** : heure et date en direct, champ "Où suis-je ?" (volontairement non sauvegardé), accès rapide au programme du jour
- **Landing Notes** : mot court laissé par le fronteur sortant pour la prochaine personne qui arrive, avec historique
- Techniques d'ancrage structurées en accordéon (travail du Dr Igor Thiriez, v3.1)
- **Mini annuaire** de contacts de confiance (thérapeute, proches) avec lien d'appel direct
- Bouton **SOS ⚠️** accessible depuis n'importe où dans l'app

### 🔗 Synchronisation
- Intégration **PluralKit** pour importer/synchroniser les données du système

### ⚙️ Personnalisation
- Plusieurs **thèmes visuels** (dont un thème été, sombre, clair…)
- Choix de la **police** d'affichage
- **Langues** : français et anglais, plus **espagnol, allemand et italien en cours de traduction (bêta)** — ce qui n'est pas encore traduit s'affiche en anglais. La langue se choisit sur la première diapositive de la visite guidée (ou dans les Paramètres) et reste mémorisée
- **Installation** : la page À propos explique comment installer l'app sur iPhone/iPad, Android/Samsung et ordinateur
- Export et import des données en JSON (sauvegarde locale), qui couvre l'ensemble de l'app : fiches et systèmes (planning, matrice d'Eisenhower et mapping de **chaque** système parallèle), journal, santé, portefeuille, Innerworld, cartes de communication, salons de chat, Landing Notes, souvenirs, contacts de confiance, historique de la roue des émotions, Humeurs, Boîte à Choix, séquences de kalimba, préférences d'affichage. Le code PIN, les clés du coffre et le token PluralKit ne sont jamais exportés. Le fichier n'est pas chiffré : à ranger en lieu sûr
  - Le récapitulatif d'export liste le contenu de la sauvegarde ; l'import propose « Écraser » ou « Fusionner » (ajoute ce qui manque sans toucher à l'existant)
  - **iPhone / iPad** : l'export passe par la feuille de partage (« Enregistrer dans Fichiers »), car Safari ignore les téléchargements classiques
  - À l'import, un aperçu compare le fichier à ton système actuel et avertit s'il contient moins de données (mauvais fichier, vieille sauvegarde) ; « Écraser » ne remplace que les sections présentes dans le fichier et conserve les autres
  - **Point de restauration** : juste avant un import qui remplace tes données, l'app garde une photo complète de ton système (chiffrée si le coffre est activé) ; « Restaurer » annule l'import d'un clic, et l'état d'avant la restauration devient à son tour le point de restauration. Retour arrière automatique si l'import plante en cours de route

---

## 🛠️ Stack technique

- **React** + **TypeScript**
- **Tailwind CSS**
- **Vite**
- **PWA** (installable sur mobile et desktop)
- **Capacitor** pour l'application native Android
- Données stockées localement dans le navigateur (**IndexedDB**, chiffrées si le coffre est activé ; **localStorage** pour les préférences d'affichage) : aucun serveur, aucune donnée envoyée
- Déployé sur **GitHub Pages**

---

## 🔒 Vie privée

Toutes les données restent **localement sur votre appareil**. Aucune donnée n'est transmise à un serveur externe. Haven Space ne collecte rien.

---

## 🚀 Lancer en local

**Prérequis :** Node.js

```bash
git clone https://github.com/SystemeChaos/Haven-Space.git
cd Haven-Space
npm install
npm run dev
```

L'app sera disponible sur `http://localhost:5173`.

---

## ⚠️ Projet personnel

Haven Space est un projet **personnel**, développé pour mes propres besoins. Le code source est disponible publiquement à titre de transparence, mais **je ne cherche pas de contributeurs externes** et ne garantis pas de support. N'hésitez pas à vous en inspirer pour vos propres projets !

---

## 🌐 Accès en ligne

👉 [systemechaos.github.io/Haven-Space](https://systemechaos.github.io/Haven-Space/)

---

*Haven Space n'est pas un outil médical. En cas de crise, contactez un professionnel de santé ou une ligne d'écoute.*
