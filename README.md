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

## Comptes LOKA DZ indépendants de TESTE
- LOKA DZ et TESTE utilisent le même projet Supabase, mais leurs comptes applicatifs sont séparés.
- LOKA conserve son PIN numérique à 6 chiffres ; les identifiants et codes de TESTE ne sont pas réutilisés.
- LOKA utilise une adresse technique interne pour Supabase Auth : l'e-mail réel reste dans `public.profiles`. Cela permet à une même personne d'utiliser le même e-mail dans les deux applications sans partager son identité de connexion.
- Les utilisateurs LOKA sont marqués côté serveur avec `app_metadata.app = loka` et ne doivent pas recevoir de portefeuille, carte ou profil TESTE.

## Authentification préparée
- Inscription : nom, téléphone, e-mail, PIN numérique de 6 chiffres et confirmation du PIN.
- Connexion : téléphone ou e-mail + PIN.
- Aucun OTP, SMS ou e-mail de confirmation n'est envoyé.
- Le PIN n'est jamais stocké dans la table des profils : Supabase Auth conserve son hash.
- La fonction serveur applique une limitation des tentatives.
- Les coordonnées ne sont pas vérifiées : un utilisateur peut saisir un e-mail ou un téléphone qui ne lui appartient pas.

**Important :** un PIN à 6 chiffres reste moins robuste qu'un mot de passe long. Ne réutilise pas un PIN utilisé ailleurs. La limitation des tentatives est une protection supplémentaire, pas une garantie absolue.

## Configuration nécessaire avant utilisation

1. Utiliser le projet Supabase déjà utilisé par TESTE.
2. Dans le SQL Editor de ce projet, exécuter une seule fois `DALZONMBAL/teste/supabase/loka_auth_isolation.sql` pour empêcher la création automatique de comptes TESTE pour les inscriptions LOKA.
3. Exécuter `supabase/migrations/0001_profiles_and_auth_limits.sql` dans le dépôt LOKA DZ.
4. Déployer ou redéployer l'Edge Function `loka-auth` depuis `supabase/functions/loka-auth/index.ts`. Les variables serveur Supabase `SUPABASE_URL`, `SUPABASE_ANON_KEY` et `SUPABASE_SERVICE_ROLE_KEY` doivent rester côté serveur.
5. Ajouter les variables frontend de `.env.example` dans la configuration de l'hébergeur :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Relancer le build et tester inscription, connexion par téléphone, connexion par e-mail et déconnexion.

Ne jamais publier la clé `service_role`, ni la mettre dans le code frontend ou dans GitHub.

## Développement
`npm install` puis `npm run dev`. Pour vérifier le build : `npm run build`.

Projet de Dalzon Entreprise.
