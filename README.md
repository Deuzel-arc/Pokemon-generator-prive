# Version web protégée

Ce dossier contient une copie autonome du générateur derrière une authentification HTTP Basic. Le serveur ne publie que le fichier HTML; les catalogues séparés, scripts d’extraction et autres fichiers du projet ne sont pas servis.

## Variables d’environnement obligatoires

- ACCESS_USERNAME : identifiant réservé à l’utilisateur.
- ACCESS_PASSWORD : mot de passe aléatoire d’au moins 20 caractères.
- PORT : fourni automatiquement par l’hébergeur.

Ne mets jamais le mot de passe dans le dépôt. Il doit être ajouté uniquement comme variable secrète dans les réglages de l’hébergement. Le serveur échoue au démarrage si les identifiants sont absents ou si le mot de passe est trop court.

## Mise en ligne

Utiliser un dépôt Git privé distinct de l’ancien générateur. Connecter ce dépôt à Render, puis créer un service Web Node avec :

- Build : npm install --omit=dev
- Start : npm start
- Région : Francfort
- Plan : gratuit pour les essais

Ajouter ACCESS_USERNAME et ACCESS_PASSWORD dans les variables d’environnement Render. Le chemin /healthz ne renvoie que « ok »; la page et toutes ses données exigent les identifiants.

Après création d’un dépôt privé et connexion de ce dépôt à Render, l’adresse de celui-ci permettra de terminer le déploiement.

## Vérification locale

~~~text
npm test
~~~
