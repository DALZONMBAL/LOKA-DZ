# LOKA DZ

**ACHÈTE. VENDS. TROUVE.**

LOKA DZ est une marketplace de proximité dédiée à l'achat et à la vente d'articles d'occasion à Goma, avec une ambition d'expansion progressive en République démocratique du Congo.

## Vision produit
- Annonces gratuites pour tous.
- Recherche par catégorie, quartier, état et prix.
- Profils vendeurs, favoris et messagerie privée.
- Contact direct via WhatsApp.
- Signalement et modération des annonces.
- Interface mobile-first en Liquid Glass bleu et blanc.
- Français au lancement, architecture prête pour le swahili.

## Stack
- React + TypeScript + Vite
- Supabase Auth, PostgreSQL et Edge Functions
- CSS responsive (design system Liquid Glass)

## Authentification préparée
- Inscription : nom, téléphone, e-mail, PIN numérique de 6 chiffres et confirmation du PIN.
- Connexion : téléphone ou e-mail + PIN.
- Aucun OTP, SMS ou e-mail de confirmation n'est envoyé.
- Le PIN n'est jamais stocké dans la table des profils : Supabase Auth conserve son hash.
- La fonction serveur applique une limitation des tentatives.
- Les coordonnées ne sont pas vérifiées : un utilisateur peut saisir un e-mail ou un téléphone qui ne lui appartient pas.

**Important :** un PIN à 6 chiffres reste moins robuste qu'un mot de passe long. Ne réutilise pas un PIN utilisé ailleurs. La limitation des tentatives est une protection supplémentaire, pas une garantie absolue.

## Configuration nécessaire avant utilisation

1. Créer un projet Supabase.
2. Ouvrir le SQL Editor du projet et exécuter le fichier `supabase/migrations/0001_profiles_and_auth_limits.sql`.
3. Déployer l'Edge Function `loka-auth` depuis `supabase/functions/loka-auth/index.ts`. Les variables serveur Supabase `SUPABASE_URL`, `SUPABASE_ANON_KEY` et `SUPABASE_SERVICE_ROLE_KEY` doivent rester côté serveur.
4. Ajouter les variables frontend de `.env.example` dans la configuration de l'hébergeur :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Relancer le build et tester inscription, connexion par téléphone, connexion par e-mail et déconnexion.

Ne jamais publier la clé `service_role`, ni la mettre dans le code frontend ou dans GitHub.

## Développement
`npm install` puis `npm run dev`. Pour vérifier le build : `npm run build`.

Projet de Dalzon Entreprise.
