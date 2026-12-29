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

## Stack prévue
- React + TypeScript + Vite
- CSS responsive (design system Liquid Glass)
- Supabase pour l'authentification, la base de données, le stockage et la messagerie temps réel
- PWA

## Authentification
Inscription avec nom, téléphone, e-mail et PIN numérique choisi par l'utilisateur (6 chiffres). Aucun code OTP n'est envoyé. Le PIN doit être vérifié côté serveur et stocké uniquement sous forme de hash sécurisé. La vérification de propriété du téléphone/e-mail n'est donc pas garantie.

## Développement
Ce dépôt contient le socle frontend. Les clés Supabase ne doivent jamais être commitées. Les politiques RLS et la validation serveur sont obligatoires avant la mise en production.

Projet de Dalzon Entreprise.
