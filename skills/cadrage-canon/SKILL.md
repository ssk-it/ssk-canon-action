---
name: cadrage-canon
description: >-
  Rédige un cadrage dans le référentiel SSK Canon du projet courant — l'unité de changement datée qui décrit ce qu'on veut faire, pourquoi, et quelles règles de gestion en découlent —, puis propose d'ouvrir le chantier sur les dépôts de code : une issue portant le besoin par dépôt impacté, et le lien retour dans le cadrage. Le référentiel vit dans un dépôt à part, que ce skill trouve seul. À utiliser quand l'utilisateur dit "cadre cette évolution", "rédige le cadrage", "consigne cette décision", ou avant d'ouvrir un chantier dont les règles métier ne sont pas encore posées.
---

# Rédiger un cadrage

Un projet cadré tient son référentiel dans un **dépôt à part** de son code. C'est
là qu'un cadrage s'écrit — jamais dans le dépôt de code. Le référentiel comble le
vide entre l'expression succincte d'un besoin et sa réalisation : ce que le
produit fait, et les décisions qui l'ont amené là.

## 0. Se situer

**Toujours commencer par là.** Le dépôt de cadrage n'est pas celui d'où ce skill
est invoqué, et un projet peut être composé de plusieurs dépôts de code.

Exécuter, et lire la sortie :

```bash
node ${CLAUDE_SKILL_DIR}/scripts/situer.mjs
```

Ce que sa sortie signifie :

| Ligne | Ce qu'elle dit |
|---|---|
| `DEPOT_COURANT <repo>` | le dépôt de code d'où l'on part, par son `origin` — ou celui que désigne `--depot` |
| `DEPOT_COURANT (inconnu) — <cause>` | voir « Quand la situation échoue » |
| `CADRAGE_RETENU <chemin>` | le dépôt de cadrage à employer — **tous les chemins de ce skill s'y rapportent** |
| `PROJET <nom> \| <chemin>` | un projet déclaré, avec ses dépôts de code |
| `DEPOT_CODE <repo>` | un dépôt que ce projet réalise — utile pour explorer le code au-delà du dépôt courant |
| `ARRET <niveau>` | **jusqu'où aller à l'étape 7** — voir « Jusqu'où livrer » |
| `PLUSIEURS_PROJETS_DECLARENT_CE_DEPOT <n>` | **demander lequel** — voir « Quand la situation échoue » |
| `CANDIDAT <nom> \| <chemin>` | l'un des référentiels possibles, à soumettre au choix |
| `AUCUN_PROJET_NE_DECLARE_CE_DEPOT` | voir « Quand la situation échoue » |
| `CONFIG_ABSENTE <chemin>` | voir « Quand la situation échoue » |

Le dépôt courant se reconnaît à son `origin` : **rien n'est à configurer dans un
dépôt de code.** C'est le `ssk-canon.yml` du référentiel qui déclare les dépôts
de code du projet, et `~/.claude/cadrage-canon.json` qui dit où les référentiels
sont clonés sur cette machine. Une session ouverte ailleurs que dans le dépôt de
code le désigne : `situer.mjs --depot <organisation/depot>`.

### Explorer l'ensemble du projet

Les `DEPOT_CODE` listés sont les dépôts qui composent le projet. Un cadrage porte
sur le produit, non sur un dépôt : pour comprendre ce qui existe déjà, chercher
dans **tous** ceux qui sont clonés à côté, pas seulement celui d'où l'on part.
Une règle de gestion se réalise souvent dans plusieurs à la fois — une saisie
côté application web, sa validation côté API.

### Consulter le référentiel avant d'écrire

Le code dit ce que le produit fait ; le référentiel dit pourquoi, et ce qui est en
train de changer. **Appliquer le skill `consulter-referentiel`** avant l'étape 1,
en lui passant en argument le texte de la demande et son issue ou sa carte — il
s'exécute dans un sous-agent qui ne voit pas la conversation, et ne rend que sa
synthèse. Une règle active peut déjà y
répondre, une décision peut avoir écarté l'option qu'on s'apprête à proposer, un
cadrage en cours sur sa branche peut couvrir le même besoin.

Sa section « Ce que le référentiel dit » entre dans l'objectif ou les décisions
du cadrage : une règle existante qu'on fait évoluer y est un impact `modifie`,
non une règle `cree` qui la doublerait. Un recouvrement avec un cadrage en cours
se signale à l'utilisateur **avant** d'en écrire un second.

### Quand la situation échoue

- **`CONFIG_ABSENTE`** — créer `~/.claude/cadrage-canon.json` :
  ```json
  { "projets": ["~/chemin/vers/le-depot-de-cadrage"] }
  ```
  Un chemin par projet cadré. Ce fichier ne décrit que cette machine ; il ne se
  commite nulle part.

- **`AUCUN_PROJET_NE_DECLARE_CE_DEPOT`** — le référentiel ne déclare pas encore
  ce dépôt de code. L'ajouter à son `ssk-canon.yml` :
  ```yaml
  depots_code:
    - { repo: organisation/depot-front, role: Application web }
    - { repo: organisation/depot-back, role: API }
  ```
  Le déclarer là plutôt que dans chaque dépôt de code évite d'écrire *n* fois ce
  qui est un fait unique, et que les copies divergent.

  Si aucun `PROJET` listé n'est le référentiel du projet, c'est ce poste qui ne
  le connaît pas : le cloner, et ajouter son chemin à `~/.claude/cadrage-canon.json`.

- **`DEPOT_COURANT (inconnu)`** — git n'a pas dit quel est le dépôt courant, et
  sa réponse suit. Hors dépôt git, ou dans un dépôt sans `origin` : désigner le
  dépôt de code par `--depot <organisation/depot>`. « dubious ownership », sous
  Windows : un dépôt cloné sous WSL, que Git pour Windows ne tient pas pour sien.
  Le remède relâche une protection de git, une fois par poste, et revient à
  l'utilisateur :
  ```bash
  git config --global --add safe.directory '%(prefix)///wsl.localhost/<distribution>/home/<utilisateur>/<dossier>/*'
  ```

- **`PLUSIEURS_PROJETS_DECLARENT_CE_DEPOT`** — plusieurs référentiels déclarent
  le dépôt courant, et il n'y a pas de `CADRAGE_RETENU`. C'est le cas normal
  quand deux produits partagent un dépôt de code : un back qui porte deux
  applications, un front qui en assemble deux.

  **Demander lequel, en listant les `CANDIDAT`. Ne jamais en choisir un.** Le
  dépôt courant ne porte pas l'information — s'il la portait, il n'y aurait pas
  d'ambiguïté — et deviner écrirait le cadrage dans un référentiel que personne
  n'a désigné. Une erreur pareille ne se voit qu'une fois le cadrage relu par
  quelqu'un d'autre, dans le mauvais produit.

  Le rédacteur, lui, sait de quel produit relève ce qu'il cadre. La réponse
  vaut pour ce cadrage seulement : ne l'inscrire nulle part, et redemander la
  fois suivante — un même dépôt sert les deux tour à tour.

- **`PROJET_INTROUVABLE`** — le chemin de la config ne mène à aucun
  `ssk-canon.yml`. Le dépôt n'est peut-être pas cloné :
  ```bash
  git clone git@github.com:<organisation>/<depot-de-cadrage>.git <chemin>
  ```

Ce skill **rédige un cadrage**. Il n'écrit aucun code applicatif. Une fois le
cadrage en relecture, il propose d'ouvrir le chantier sur les dépôts de code —
une issue par dépôt impacté, à l'étape 8 — sans jamais rien y créer sans
validation explicite.

## Le principe, en trois phrases

Le **référentiel** — domaines, fonctionnalités, règles de gestion — décrit l'état
courant du produit. Les **cadrages** sont les unités de changement, datées, qui le
transforment. Le référentiel est la projection des cadrages livrés.

Un cadrage ne se réécrit donc pas après coup : il porte ce qui a été décidé au
moment où on l'a décidé. C'est ce qui rend l'histoire du produit lisible.

**Livré veut dire réalisé.** La demande de fusion d'un cadrage s'ouvre dès qu'il
est prêt à relire, mais ne se fusionne qu'une fois son chantier réalisé dans les
dépôts de code : la fusion projette ses énoncés dans le référentiel, qui ne doit
décrire que ce que le produit fait déjà (étape 7, « Quand fusionner »).

## 1. Vérifier qu'il y a matière

Un cadrage se justifie quand une **décision** est en jeu — un choix entre options,
avec un motif. Pas pour une correction sans conséquence sur le comportement
attendu, ni pour du travail de pure forme.

S'il n'y a rien à décider, le dire plutôt que d'inventer un cadrage creux.

Si la demande n'est pas encore instruite — on sait qu'on veut quelque chose, on
ne sait pas encore quoi — un cadrage réduit à son objectif et à ses questions
ouvertes convient : tant qu'il vit sur sa branche, il est en brouillon, et ne
prétend pas être fini.

## 2. Préparer un espace de travail

**Ne jamais rédiger dans le clone lui-même.** Plusieurs cadrages se préparent
souvent en même temps — deux sessions ouvertes sur le même projet, ou deux
demandes traitées en parallèle. Changer de branche dans le clone la change pour
tout le monde, et un `git add` y ramasse ce qu'une autre session écrivait.

```bash
node ${CLAUDE_SKILL_DIR}/scripts/preparer.mjs <CADRAGE_RETENU>
```

Ce que la sortie donne :

| Ligne | Ce qu'elle dit |
|---|---|
| `CADRAGE <id>` | l'identifiant retenu, libre au moment de la préparation |
| `ESPACE <chemin>` | **le répertoire où travailler** — tout ce qui suit s'y passe |
| `BRANCHE <nom>` | la branche déjà créée, propre à ce cadrage |
| `FICHIER <chemin>` | où écrire le cadrage |
| `NOMS <bloc.clé=nom> …` | les dossiers et fichiers que le référentiel nomme autrement — absente s'il garde ceux du format |

**Les noms de ce skill sont ceux du format** : `domains/`, `features/`, `rules/`,
`cadrages/`, `decisions/`, `architecture/`, et, dans un cadrage, `cadrage.md`,
`decisions/` et `attachments.md`. Un référentiel peut en déclarer d'autres dans
les blocs `dossiers` et `fichiers` de son `ssk-canon.yml` (RG-noms-declares) :
la ligne `NOMS` les dit — `dossiers.regles=exigences` veut dire que ce que ce
skill écrit dans `rules/` va dans `exigences/`. Les employer partout, chemins de
`git add` compris : la vérification ne lit que les dossiers déclarés. Ne jamais
changer un nom déclaré — il se choisit à la création, et la vérification refuse
qu'il change.

Le script crée une **copie liée** du dépôt : un répertoire et une branche à soi,
sur le même dépôt Git. Deux sessions n'entrent donc jamais en conflit, et le
clone d'origine reste sur sa branche principale. La copie se range dans
`copies/<dépôt>/<id>`, à côté du dépôt, et non plus en `<dépôt>-<id>` : posées
une par une à côté de chaque dépôt, les copies rendaient le répertoire de
travail illisible. Un espace préparé à l'ancienne place se reprend encore.

Pour reprendre un cadrage commencé, ou en imposer l'identifiant :

```bash
node ${CLAUDE_SKILL_DIR}/scripts/preparer.mjs <CADRAGE_RETENU> 2026-014
```

Un espace déjà préparé est rendu tel quel — c'est le cas normal d'une session
qu'on reprend.

### Ce que le script garantit, et ce qu'il ne garantit pas

L'identifiant est choisi en regardant **la branche principale distante, juste
après un fetch, les branches distantes et locales, et les espaces préparés
localement** : un cadrage en cours ailleurs est donc vu, ce que la seule lecture
du dépôt ne montrerait pas. Un clone en retard ne fait pas proposer le numéro
d'un cadrage livré depuis, et une branche locale restée après la fusion garde le
sien.

La séquence ne comble jamais un trou : un identifiant abandonné reste brûlé. Le
réutiliser ferait pointer d'anciennes références vers un cadrage sans rapport.

**Il reste une course possible** : deux préparations lancées à la même seconde,
avant que l'une n'ait poussé sa branche, peuvent choisir le même numéro. La
plateforme refusera la seconde poussée — renommer la branche et le répertoire du
cadrage suffit alors, le contenu n'ayant pas à changer.

## 3. Écrire le cadrage

Un répertoire `cadrages/<id>/`, portant l'identifiant **seul** — jamais un slug
de titre, qu'une réécriture déplacerait, ce qui perdrait tout l'historique du
fichier.

`cadrages/<id>/cadrage.md` :

```markdown
---
id: 2026-001
titre: Ce que ce cadrage change, en une ligne
domaines: [contrats, salaries]
liens:
  - { tag: issue_github, url: 'https://github.com/<organisation>/<depot-de-code>/issues/131' }
impacts:
  - { regle: RG-avenant-motif-obligatoire, operation: cree }
  - { regle: RG-duree-periode-essai, operation: modifie }
  - { adr: ADR-stockage-pieces-jointes, operation: cree }
---

## Objectif

Le problème à résoudre, et pourquoi il mérite d'être traité maintenant.

Ce qu'on cherche à obtenir, non comment on va s'y prendre. Un objectif qui
décrit une solution a sauté l'étape où l'on pouvait encore en choisir une autre.

## Parcours utilisateur

1. Ce que fait l'utilisateur, étape par étape.
2. Ce que le produit répond.
3. Ce qui se passe quand ça se passe mal — c'est souvent là que le cadrage
   apprend quelque chose.

## Énoncés

### RG-avenant-motif-obligatoire

Le texte de la règle **après** ce cadrage, tel qu'il fera référence.

Un énoncé dit ce qui est vrai du produit, et pourquoi. Le « pourquoi » est ce
qu'on relira dans six mois quand quelqu'un voudra changer la règle.
```

### Les champs du frontmatter

| Champ | Ce qu'il porte |
|---|---|
| `id` | l'identifiant, identique au nom du répertoire |
| `titre` | ce que le cadrage change, en une ligne |
| `domaines` | les domaines touchés, par leur identifiant |
| `liens` | l'issue, la carte, la maquette — tags dans `ssk-canon.yml` |
| `impacts` | les cibles touchées, et comment |

**Un titre contenant `:` doit être entre apostrophes.** YAML lit sinon les
deux-points comme un séparateur, et le fichier devient illisible — la faute la
plus fréquente du format.

### Un cadrage qui réalise une piste

Une **piste** est une issue du dépôt de référentiel étiquetée `piste` : ce qu'on
envisage, rattaché par des étiquettes `domaine/<id>` et `fonctionnalite/<id>`,
rangé par jalon. Elle n'entre jamais dans le référentiel, et son état se déduit
— RG-piste-etat-deduit.

**Le cadrage qui la réalise la cite**, par un lien de nature `piste` vers l'issue :

```yaml
liens:
  - { tag: piste, nom: '#12', url: 'https://github.com/<organisation>/<referentiel>/issues/12' }
```

**Et sa demande de fusion porte « Ferme #12 »** dans sa description, une ligne par
piste qu'il réalise : c'est la livraison qui ferme l'issue, et la piste quitte la
roadmap d'elle-même. Tant que le cadrage n'est pas livré, la piste se lit « en
cours ».

C'est le cadrage qui cite la piste, jamais l'inverse : ne rien écrire sur l'issue,
ni le numéro du cadrage, ni une étiquette d'état. Un geste différé serait oublié,
et la piste mentirait. Le tag `piste` se déclare dans les `tags_liens` du
`ssk-canon.yml`, comme les autres (voir « Reposer le lien dans le cadrage »).

Une piste abandonnée ne passe par aucun cadrage : son issue se ferme comme « non
planifiée », en disant pourquoi.

**Le statut ne se déclare pas.** Il se déduit de l'état du dépôt — une branche
ouverte dit un brouillon, une demande de fusion prête à relire dit une relecture,
la fusion dit la livraison. L'écrire dans le fichier en ferait une seconde source
pour un fait que le dépôt porte déjà, et les deux finiraient par se contredire :
un cadrage fusionné mais resté `brouillon` dans son texte ne dit plus lequel des
deux croire. La vérification refuse donc un cadrage qui déclare son statut.

Les **règles** et les **décisions**, elles, portent bien un statut : il ne se
déduit d'aucun état du dépôt.

### Ce qu'un impact peut viser

Un impact désigne ce qu'il change, par le champ qui en dit la nature :

| Champ | Ce qu'il vise | Où la cible vit |
|---|---|---|
| `regle` | une règle de gestion — ce que le produit fait | `rules/<id>.md` |
| `adr` | une décision d'architecture — pourquoi il est construit ainsi | `decisions/<id>.md` |
| `architecture` | un document d'architecture — composant, flux, contexte | `architecture/<id>.md` |

**Un cadrage peut viser plusieurs natures à la fois.** C'est le cas courant
d'une évolution qui change ce que l'utilisateur peut faire *et* la manière dont
le système le réalise : les deux sont alors livrés d'un seul mouvement, ce qui
est précisément ce qu'un référentiel séparé aurait empêché.

Un document d'architecture déclare sa `nature` — `composant`, `flux` ou
`contexte` — et, pour un flux, les `composants` qu'il relie. La relation inverse
se calcule de ces références : rien n'est à tenir sur le composant.

### Les opérations d'impact

Les quatre opérations valent pour les trois natures, sans différence :

| Opération | Quand | Énoncé |
|---|---|---|
| `cree` | la cible naît de ce cadrage | **obligatoire** |
| `modifie` | son texte change | **obligatoire** |
| `abroge` | elle ne s'applique plus | facultatif, mais dire pourquoi aide |
| `touche` | le cadrage la concerne sans la changer | aucun |

Un impact `cree` ou `modifie` sans énoncé fait échouer la vérification. C'est
l'erreur la plus courante.

## 4. Écrire les décisions

Une décision par fichier, dans `cadrages/<id>/decisions/`, numérotée :
`01-support-de-stockage.md`.

```markdown
---
id: 01-support-de-stockage
titre: Où stocker les pièces jointes d'un contrat ?
statut: retenue
option_retenue: stockage-objet
---

## Description

Ce qui rendait la question ouverte, et ce qui la rendait difficile.

## Options

### dans-la-base

Ce que l'option propose.

**Pour** — ce qu'elle apporte.
**Contre** — ce qu'elle coûte.

### stockage-objet

**Retenue.** Ce que l'option propose.

**Pour** — ce qu'elle apporte.
**Contre** — ce qu'elle coûte.

## Décision

Ce qui a été retenu, et **le critère qui a tranché** — non la liste des avantages,
mais ce qui a fait pencher.
```

**Les options écartées valent plus que celle qui est retenue.** Dans six mois,
quelqu'un proposera l'option écartée : le motif lui évitera de refaire le
raisonnement, ou lui donnera de quoi le contester si les conditions ont changé.

Une décision qui devient sans objet garde son fichier, avec `statut: annulee` et
son motif d'annulation. L'effacer ferait reposer la question.

## 5. Vérifier avant de conclure

La vérification contrôle ce que le format seul ne garantit pas : un impact vers
une règle inexistante, un énoncé manquant, un rattachement inconnu.

**Lancer la même vérification que la demande de fusion subira**, sur l'espace de
l'étape 2 — non sur le clone, qui ne contient pas le cadrage en cours.

Si `ssk-canon-action` est cloné localement, avec ses dépendances installées
(`npm ci` dans le clone) :

```bash
git -C <ESPACE> fetch -q origin
node <chemin>/ssk-canon-action/src/check.mjs <ESPACE> --base origin/main --livraison
```

Sinon, en clonant le temps de la vérification :

```bash
rm -rf /tmp/ssk-canon-action
git clone -q --depth 1 https://github.com/ssk-it/ssk-canon-action /tmp/ssk-canon-action
npm ci --omit=dev --silent --prefix /tmp/ssk-canon-action
git -C <ESPACE> fetch -q origin
node /tmp/ssk-canon-action/src/check.mjs <ESPACE> --base origin/main --livraison
```

Le `npm ci` n'est pas un détail : la vérification lit le YAML avec `js-yaml`, et
un clone sans ses dépendances échoue sur `ERR_MODULE_NOT_FOUND` avant d'avoir
rien vérifié.

**Les deux options ne sont pas facultatives.** Sans elles, la vérification juge
le cadrage tel qu'il est — en cours —, et admet qu'une cible `cree` n'ait pas
encore son fichier. La demande de fusion, elle, est vérifiée telle qu'elle sera
une fois fusionnée, donc livrée, et chaque cible absente y est refusée :
« ✗ à la livraison : cadrage … → décision d'architecture inconnue ». Sans
`--livraison`, le rapport local dit « Intégrité vérifiée », et la demande de
fusion échoue juste après son ouverture.

Une erreur « à la livraison » se corrige en créant le fichier de la cible, avec
`À propager.` pour tout corps — voir l'étape 6. Les avertissements « aucun
cadrage livré ne la crée » qui l'accompagnent alors sont attendus jusqu'à la
fusion.

L'avertissement **« branche déjà fusionnée »** dit que le `fetch` a ramené la
fusion de la demande : le cadrage est livré, et la vérification ne réclame plus
ses index dérivés, que la propagation écrira. Rien ne se pousse plus sur cette
branche. Une erreur « livré, donc figé » qui l'accompagne vise un commit fait
après la fusion : il ne sera jamais livré, et ce qu'il porte relève d'un nouveau
cadrage — le signaler à l'utilisateur plutôt que de le pousser.

**Si le dépôt n'a pas son automatisation**, rien ne bloque une livraison
incohérente. L'application de cadrage sait l'installer : ses réglages proposent
« Installer l'automatisation » tant qu'elle manque. Cela vaut mieux que de
relire à la main.

À défaut, contrôler soi-même :

- chaque cible en `cree` ou `modifie` a-t-elle son énoncé sous un titre de
  niveau 3 dans `## Énoncés` ?
- chaque domaine cité existe-t-il dans `domains/` ?
- chaque cible citée existe-t-elle dans le répertoire de sa nature — `rules/`,
  `decisions/` ou `architecture/` —, sauf en `cree` ?
- le titre contient-il un `:` non échappé ?

## 6. Les règles de gestion

Une règle vit dans `rules/<id>.md`, **à plat** — jamais sous sa fonctionnalité,
un chemin renommé perdant tout son historique.

```markdown
---
id: RG-avenant-motif-obligatoire
fonctionnalites: [avenants]
statut: actif
cree_par: null
modifie_par: []
---

À propager.
```

**Quand créer le fichier.** Tant que le cadrage s'écrit sur sa branche, une
règle qu'il crée n'a pas à exister : la vérification ordinaire l'admet, et c'est
le cas normal d'un travail en cours. **Au plus tard avant d'ouvrir la demande de
fusion**, en revanche, elle doit être là : la demande est vérifiée telle qu'elle
sera une fois fusionnée, et refuse alors chaque cible absente, avec « règle
inconnue ». C'est ce que l'étape 5 fait voir en local, par `--livraison`.

C'est l'erreur la plus fréquente au moment de livrer, et elle est délibérée : le
rattachement d'une règle à ses fonctionnalités est une donnée du référentiel, non
du cadrage. La propagation le préserve, elle ne le décide pas.

`cree_par` et `modifie_par` sont des **index dérivés**, écrits par
l'automatisation à la livraison. Ne jamais les renseigner à la main : la
vérification les recalcule, et une divergence signale soit une édition manuelle,
soit une propagation manquée.

Le corps n'est pas non plus à écrire : l'énoncé vient du cadrage qui la crée, et
la propagation l'y recopie. `À propager.` suffit jusqu'à la livraison.

**Une règle doit être rattachée à au moins une fonctionnalité**, sinon la
livraison est refusée : le référentiel se parcourt par domaines puis
fonctionnalités, et une règle rattachée à rien serait introuvable.

### Les cibles d'architecture

Même régime, mêmes fichiers à créer avant de livrer — dans `decisions/<id>.md`
ou `architecture/<id>.md`, à plat comme les règles :

```markdown
---
id: FLX-export-nocturne
nature: flux
composants: [CMP-api, CMP-stockage]
statut: actif
cree_par: null
modifie_par: []
---

À propager.
```

Une seule différence, et elle tient à la navigation : **aucun rattachement à une
fonctionnalité n'est exigé**. Le référentiel fonctionnel se parcourt par domaines
et fonctionnalités ; l'architecture se parcourt par son propre répertoire, et une
cible y est atteignable sans rattachement.

`nature` vaut `composant`, `flux` ou `contexte`. `composants` n'a de sens que
pour un flux : il nomme ce que le flux relie, et c'est de là que se calcule la
liste des flux touchant un composant donné.

## 7. Livrer

Le dépôt de cadrage suit le même chemin que le code : une branche, une demande de
fusion, une relecture.

Depuis l'espace préparé à l'étape 2 — non depuis le clone, et non depuis le
dépôt du code. La branche existe déjà : il n'y a pas à en créer une.

### Jusqu'où livrer

**L'étape 0 a rendu une ligne `ARRET <niveau>`. Ne rien faire au-delà.** Chacun
de ces gestes porte plus loin que le précédent : enregistrer touche le dépôt,
pousser rend le travail visible à d'autres, ouvrir une demande sollicite une
relecture. Aucun ne doit se produire sans qu'on l'ait voulu.

| `ARRET` | Ce qu'on fait | Ce qu'on dit ensuite |
|---|---|---|
| `ecriture` | rien de plus — **le défaut** | les fichiers écrits, et les commandes à lancer |
| `commit` | `git add` + `git commit` | la branche où c'est enregistré, et comment pousser |
| `push` | et `git push` | la branche poussée, et comment ouvrir la demande |
| `pr` | et `gh pr create` | le numéro de la demande |

**Ne rien enregistrer tant que l'étape 5 signale une erreur.** Au niveau `pr`,
la demande de fusion s'ouvre dans la foulée : une erreur que l'étape 5 aurait
montrée n'apparaît qu'ensuite, en rouge, sous les yeux des relecteurs.

```bash
cd <ESPACE>
git add cadrages/<id> rules/ decisions/ architecture/   # à partir de « commit »
git commit -m "Cadrage <id> : <titre>"                  # à partir de « commit »
git push -u origin <BRANCHE>                            # à partir de « push »
gh pr create --fill                                     # seulement pour « pr »
```

Un cadrage qui réalise une piste ajoute « Ferme #<n> » à la description de sa
demande — `gh pr edit <numero> --body-file <fichier>` après le `--fill` : sans
elle, la livraison laisse la piste ouverte.

Les trois répertoires de cibles sont à ajouter, et non `rules/` seul : un
cadrage qui crée une décision ou un document d'architecture en dépose le fichier
dans `decisions/` ou `architecture/`, et l'oublier fait échouer la demande de
fusion comme si le fichier n'avait jamais été écrit.

`git add` ne ramasse ici que ce qui a été écrit dans cet espace : le travail
d'une autre session, même sur le même dépôt, lui est invisible.

**S'arrêter n'est pas abandonner** : dire ce qui a été écrit, où, et la commande
exacte pour aller plus loin. Un arrêt silencieux laisse croire à un échec.

Le niveau se règle dans `~/.claude/cadrage-canon.json`, globalement ou par
projet — celui du projet primant :

```json
{
  "arret": "commit",
  "projets": [
    "~/chemin/vers/un-referentiel",
    { "chemin": "~/chemin/vers/un-autre", "arret": "pr" }
  ]
}
```

Le nom de la branche est libre : l'application retrouve un cadrage par sa
demande de fusion, jamais par le nom de sa branche. `cadrage-<id>` se lit bien,
sans que rien n'en dépende.

### Quand fusionner

**Ouvrir la demande n'est pas livrer.** Aucun niveau d'`ARRET` ne va jusqu'à la
fusion, et ce skill ne la fait jamais : elle attend que le chantier de l'étape 8
soit réalisé — les demandes de fusion des dépôts de code fusionnées, et, pour
une infrastructure, le changement en place.

La raison tient au référentiel : il décrit l'état courant du produit, et la
fusion d'un cadrage y projette ses énoncés. Fusionner avant la réalisation lui
ferait décrire ce que le produit ne fait pas encore — une règle « en vigueur »
que le code ignore, et qu'un lecteur prendra pour acquise. Si le chantier est
abandonné, le référentiel aurait en outre à défaire ce qu'il n'aurait jamais dû
porter.

Entre l'ouverture et la fusion, la demande reste ouverte, relue et approuvée le
cas échéant. Le dire dans sa description, pour qu'un relecteur ne la fusionne
pas en la voyant approuvée :

> Ne pas fusionner avant la réalisation du chantier.

**Ce que la réalisation apprend se corrige sur la branche**, avant la fusion :
un énoncé que le code a dû faire évoluer, une décision révisée, un fait mesuré
en éprouvant. Le cadrage fusionné décrit ainsi ce qui a été livré, non ce qu'on
croyait livrer en l'ouvrant ; et c'est encore la seule fenêtre où il peut
changer, puisqu'il ne se réécrit plus une fois livré.

Une fois la demande fusionnée, l'espace ne sert plus :

```bash
git -C <CADRAGE_RETENU> worktree remove <ESPACE>
```

Le cadrage devient `livree` **par la fusion elle-même**, sans que rien n'ait à
être écrit : c'est elle qui l'établit, et l'automatisation qui projette alors les
énoncés dans `rules/`.

## 8. Ouvrir le chantier sur les dépôts de code

Un cadrage instruit un besoin ; il ne le réalise pas. Le travail se fait dans les
dépôts de code, et c'est là qu'il doit devenir visible — sans quoi il se
développe sur une branche que rien ne relie au cadrage, avec des commits que rien
ne rattache à une demande, et une demande de fusion qui ne ferme rien.

**Une issue par dépôt de code impacté**, ouverte au moment où la demande de fusion
du cadrage l'est.

- **Pas plus tôt** : l'issue cite le cadrage, et une URL qui ne mène nulle part
  vaut moins qu'un lien absent.
- **Pas plus tard** : c'est le numéro de l'issue qui nomme la branche et préfixe
  les commits. Une branche déjà commencée ne se renomme plus sans casser ce qui la
  référence — et personne ne rouvre le sujet une fois le code écrit.

Les dépôts impactés se prennent parmi les `DEPOT_CODE` de l'étape 0 : ceux qui
portent réellement du travail, non ceux qu'on a seulement lus pour comprendre.

### Ce qu'une issue porte

**Le besoin. Ni la solution, ni les règles.** Une issue qui recopie le cadrage
crée un second texte sur le même sujet : il divergera, et rien ne dira lequel fait
foi. C'est précisément ce que le référentiel existe pour éviter.

| Élément | Contenu |
|---|---|
| titre | ce que ce dépôt doit permettre, en une ligne |
| rattachements | le lien de la carte, et celui de la demande de fusion du cadrage |
| le besoin | ce qui n'est pas possible aujourd'hui, ce qu'on veut, **restreint au périmètre de ce dépôt** |
| ce qu'il doit fournir | le contrat que les autres dépôts attendent de lui — le quoi, jamais le comment |
| hors périmètre | ce qui se traite ailleurs, avec le renvoi vers le dépôt ou l'issue qui s'en charge |

Un chantier découpé en lots le dit, avec l'ordre de dépendance : qui prend le
lot 2 doit savoir qu'il attend le lot 1.

### Laisser le dépôt de code décider de ses conventions

Un dépôt a ses usages — nommage de branche, gabarit d'issue, étiquettes, façon de
préparer le répertoire de travail. **S'il porte un skill d'ouverture de chantier**
— typiquement `.claude/skills/issue/` —, l'invoquer et le suivre : il les connaît,
ce skill-ci ne les connaît pas.

À défaut, créer l'issue directement, puis la branche selon la convention que les
branches existantes du dépôt donnent à lire :

```bash
gh issue create --repo <organisation>/<depot> --title "<titre>" --body-file <fichier>
```

Passer le corps par `--body-file` : un `--body` en ligne casse sur les accents
graves et les caractères accentués.

### Reposer le lien dans le cadrage

Les issues créées, le cadrage doit les porter — sans quoi le rattachement n'existe
que du côté qu'on ne consulte pas :

```yaml
liens:
  - { tag: carte_trello, url: 'https://trello.com/c/xY2kAbCd' }
  - { tag: issue_github, nom: depot-back#131, url: 'https://github.com/<organisation>/depot-back/issues/131' }
```

Cela s'écrit dans l'espace de l'étape 2, sur la branche du cadrage, et se pousse
sur la demande de fusion déjà ouverte. Elle devrait l'être encore, puisqu'elle ne
se fusionne qu'une fois le chantier réalisé (étape 7, « Quand fusionner ») ; le
vérifier avant d'écrire, une fusion faite à la main ne prévenant personne :

```bash
gh pr view <numero> --repo <organisation>/<referentiel> --json state -q .state
```

Tout autre état qu'`OPEN` ramène au paragraphe suivant.

Un cadrage déjà livré ne se réécrit pas. S'il l'a été avant que son chantier ne
s'ouvre, c'est un écart à la règle, non un cas normal : le lien n'existe alors
que du côté des issues, et le référentiel décrit, le temps du chantier, un
produit qui n'existe pas encore. Le signaler à l'utilisateur plutôt que de le
corriger dans le cadrage.

Le tag doit être déclaré dans les `tags_liens` du `ssk-canon.yml`. S'il ne l'est
pas, le proposer plutôt que d'en inventer un autre : la vérification refuse un tag
inconnu, et ce refus n'apparaît qu'au moment de livrer.

### Rien sans validation

Ce geste porte plus loin que tous ceux de l'étape 7 : il écrit dans un dépôt qui
n'est pas celui du cadrage, et une issue est visible par toute l'équipe. **Il ne
se fait jamais d'office**, quel que soit le niveau d'`ARRET` — qui ne règle que le
dépôt de cadrage. Proposer, en nommant les dépôts retenus et les titres exacts, et
attendre.

Si la demande de fusion du cadrage n'a pas été ouverte — `ARRET` inférieur à `pr`,
ou arrêt voulu —, il n'y a rien à citer : le dire, et donner la commande qui
l'ouvrirait.

## Ce qu'un bon cadrage a, et qu'un mauvais n'a pas

**Un objectif qui dit le problème, pas la solution.** « Permettre de saisir un
motif d'avenant » décrit un champ de formulaire ; « savoir pourquoi un contrat a
été modifié, six mois après » décrit ce qu'on cherche.

**Ce que le référentiel disait déjà.** Les règles qu'il fait évoluer, les
décisions qu'il ne rouvre pas, les cadrages en cours qu'il côtoie — ou la mention
qu'il n'y en avait aucun, et où l'on a cherché.

**Des options écartées avec leur motif.** Un cadrage qui ne présente qu'une
option ne cadre rien — il enregistre.

**Un critère de décision explicite.** Ce qui a tranché, en une phrase, distinct
de la liste des avantages.

**Ce qui a été appris en faisant.** Un fait mesuré, une hypothèse infirmée, un
défaut trouvé en éprouvant : c'est ce qui a le plus de valeur, et ce qu'on oublie
le plus vite.
