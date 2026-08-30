# Suivi — examens, devoirs, projets

App perso mono-utilisateur : Next.js 15 (App Router) + TypeScript + Supabase, déployable sur Vercel par `git push`.
Pas de login : la base n'est jamais jointe depuis le navigateur, tout passe par le serveur Next.js.

## 1. Base de données

Dans Supabase → **SQL Editor**, exécute les migrations dans l'ordre :

1. `supabase/migrations/0001_init.sql` — tables `items` et `subtasks`, types énumérés, index, trigger `updated_at`, RLS.
2. `supabase/migrations/0002_subtask_due_date.sql` — uniquement si ta base a été créée avant l'ajout de la date de sous-étape. Sans effet sinon.

Les deux scripts sont ré-exécutables sans erreur.

RLS est activé **sans aucune policy** : la clé publique `anon` ne peut donc rien lire ni écrire, seule la clé `service_role` utilisée côté serveur passe.

Récupère dans **Project Settings → API** : `Project URL` → `SUPABASE_URL`, et le secret `service_role` → `SUPABASE_SERVICE_ROLE_KEY`.

## 2. En local

```bash
npm install
cp .env.example .env.local   # puis remplis les clés
npm run dev                  # http://localhost:3000
```

| Variable | Rôle |
|---|---|
| `SUPABASE_URL` | URL du projet Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé serveur, **jamais** préfixée `NEXT_PUBLIC_` |
| `AI_PROVIDER` | `openai` (passerelle compatible OpenAI) ou `anthropic` |
| `AI_BASE_URL` | URL de base de l'API, sans `/chat/completions` |
| `AI_API_KEY` | Clé du fournisseur, lue seulement dans `/api/advise` |
| `AI_MODEL` | Nom exact du modèle chez le fournisseur |

Avec `AI_PROVIDER=anthropic`, l'analyse utilise l'outil de recherche web natif. Avec une passerelle compatible OpenAI, cet outil n'existe pas : le modèle s'appuie sur ses seules connaissances et la consigne lui interdit d'inventer des URL, donc la liste des sources peut rester vide.

Aucune clé n'est exposée au navigateur : elles ne sont lues que dans des fichiers serveur (`src/lib/supabase.ts`, `src/app/actions.ts`, `src/app/api/advise/route.ts`).

## 3. Déploiement Vercel

```bash
git init && git add . && git commit -m "Suivi v1"
git remote add origin git@github.com:<compte>/suivi-academique.git
git push -u origin main
```

Sur Vercel : **Add New → Project → Import** le dépôt, puis **Settings → Environment Variables** pour les variables ci-dessus (Production + Preview). Les `git push` suivants redéploient automatiquement.

`/api/advise` déclare `maxDuration = 60` : si ton plan limite les fonctions à 10 s, relève la limite dans **Settings → Functions**, sinon une analyse longue sera coupée.

Le build télécharge Caladea et Carlito depuis Google Fonts via `next/font/google`, qui les auto-héberge ensuite : aucune requête vers Google au moment de l'exécution.

## 4. Ce que fait le code, ce que fait l'IA

Calculé par du code déterministe, jamais par l'IA :

- **Urgence** (`src/lib/dates.ts`) : rouge ≤ 3 jours (retards inclus), orange ≤ 7 jours, gris ensuite. Un élément fait ou abandonné repasse en gris.
- **Échéance effective** (`src/lib/urgency.ts`) : la date retenue pour le classement et la couleur est la plus proche entre la date limite de l'élément et celle de ses sous-étapes non cochées. Une étape urgente fait donc remonter son élément en tête de l'accueil, et la carte indique laquelle.
- **Tri et filtres** (`src/lib/query.ts`) : tri par date, priorité, type, statut ou titre ; filtres combinables type / statut / priorité. Sans aucune date, l'élément finit la liste.
- **Progression** : sous-étapes cochées ÷ total (`progress()` dans `src/lib/types.ts`).

L'IA n'intervient qu'au clic sur **Analyser mon projet**, sur un projet perso, jamais automatiquement. Le serveur (`/api/advise`) envoie titre et description au modèle — avec l'outil de recherche web si le fournisseur est Anthropic — et reçoit un JSON strict :

- `faisabilite` : niveau `rapide` / `ambitieux` / `a_recadrer` et sa justification, affiché en badge coloré en tête de l'analyse ;
- `resume` ;
- `mvp` : titre, description et 2 à 4 étapes — la version minimale, présentée dans un bloc mis en avant **avant** le plan complet ;
- `etapes` : le plan complet, 5 à 10 étapes (titre, description, outils, durée estimée) ;
- `outils`, `pieges`, `sources`.

Le résultat est stocké dans `items.analysis` / `items.analyzed_at` et réaffiché aux visites suivantes. Deux boutons permettent d'importer soit les étapes du MVP, soit celles du plan complet, comme sous-étapes cochables. Les analyses enregistrées avant l'ajout de `faisabilite` et `mvp` restent affichables : ces champs sont nullables.

Fuseau de référence : `Europe/Moscow`, constante `TIMEZONE` dans `src/lib/dates.ts`.

## 5. Design et accessibilité

Violet `#4b2882` pour l'accent, les boutons principaux et le focus ; or `#b8912f` pour la priorité haute ; rouge et orange réservés à l'urgence. Titres en Caladea, texte en Carlito (sous-ensemble cyrillique inclus pour « Курсовая »), chargées par `next/font/google`.

Côté accessibilité : lien d'évitement vers le contenu, `aria-current` sur l'onglet actif, annonce vocale du changement de vue (`RouteAnnouncer`), `aria-live` sur les erreurs de formulaire et l'état de l'analyse, cases à cocher reliées à un `<label>`, `aria-label` sur les actions de suppression, contour de focus visible partout, animations coupées si `prefers-reduced-motion`. Tous les éléments cliquables sont de vrais `<button>` ou `<a href>`.

## 6. Structure

```
supabase/migrations/         scripts SQL à exécuter dans l'ordre
src/app/page.tsx             accueil : urgent d'abord
src/app/items/page.tsx       liste + filtres + tri
src/app/items/new            ajout
src/app/items/[id]           détail, sous-étapes, analyse
src/app/items/[id]/edit      modification
src/app/actions.ts           écritures serveur (CRUD, sous-étapes)
src/app/api/advise/route.ts  analyse IA, prompt et validation du JSON
src/lib/ai.ts                appel au modèle, clé API côté serveur
src/app/fonts.ts             Caladea + Carlito
src/lib/dates.ts             urgence, compte à rebours, formats
src/lib/urgency.ts           échéance effective (sous-étapes comprises)
src/lib/query.ts             filtres et tris
src/lib/supabase.ts          client service_role + lectures
src/components/              cartes, formulaire, sous-étapes, analyse, nav
```

## 7. Plus tard

La colonne `items.user_id` existe déjà (nullable). Pour passer en multi-utilisateur : brancher Supabase Auth, remplir `user_id`, remplacer la clé `service_role` par la clé `anon` et ajouter des policies RLS du type `user_id = auth.uid()`.
