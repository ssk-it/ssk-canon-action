voir aussi: [Skanon UI](https://ssk-canon.s3-website.fr-par.scw.cloud/) · [English](README.en.md)
# SSK Canon — action de propagation

Vérifie l'intégrité d'un référentiel [SSK Canon](https://github.com/ssk-it/ssk-canon)
et applique aux règles de gestion les impacts des cadrages livrés.

Le **référentiel** — domaines, fonctionnalités, règles de gestion — décrit l'état
courant d'un produit. Les **cadrages** sont les unités de changement, datées, qui
le transforment. Cette action maintient le premier comme projection des seconds.

## Ce qu'elle fait

Elle compare l'état déclaré par les cadrages livrés à l'état réel du
référentiel, et n'écrit que l'écart. Deux propriétés en découlent :

- **idempotente** : sur un référentiel conforme, elle n'écrit rien. Elle peut
  donc se déclencher à chaque arrivée sur la branche principale, et être rejouée
  après un échec — ou à heure fixe : GitHub ne transmet pas toujours la poussée
  d'un merge, et le modèle de workflow rattrape ainsi seul une propagation
  perdue ;
- **tout ou rien** : une incohérence l'arrête avant la première écriture, ce qui
  laisse le référentiel dans son état précédent, cohérent.

Le commit de propagation est distinct de celui de la livraison : le premier
porte l'intention rédigée par un humain, le second l'écriture faite par la
machine.

## Installation dans un dépôt cadré

Trois workflows à copier depuis [`modeles/`](modeles/) :

```bash
# depuis la racine du dépôt cadré
mkdir -p .github/workflows
curl -o .github/workflows/verification.yml \
  https://raw.githubusercontent.com/ssk-it/ssk-canon-action/main/modeles/verification-depot-cadre.yml
curl -o .github/workflows/propagation.yml \
  https://raw.githubusercontent.com/ssk-it/ssk-canon-action/main/modeles/propagation-depot-cadre.yml
curl -o .github/workflows/pistes.yml \
  https://raw.githubusercontent.com/ssk-it/ssk-canon-action/main/modeles/pistes-depot-cadre.yml
```

Le troisième vérifie les pistes : voir [Rattachement des pistes](docs/pistes.md). Il ne demande
aucun réglage du dépôt — ses permissions, `contents: read` et `issues: write`, se
déclarent dans le workflow.

Puis, dans les réglages du dépôt :

1. **Actions → General → Workflow permissions** : *Allow GitHub Actions to
   create and approve pull requests*. Sans elle, la propagation ne peut pas
   ouvrir sa demande de fusion sur une branche protégée — elle pousse sa
   branche `propagation/<sha>` puis échoue, et le cadrage fusionné reste sans
   ses index. Les *Read and write permissions* du dépôt, elles, ne servent
   pas : les trois modèles déclarent leurs propres `permissions:`, et une
   organisation qui a choisi *Read repository contents* interdit de toute
   façon à un dépôt de choisir l'écriture. Un script règle ce réglage et le
   vérifie, avec la session de `gh` et les droits d'administration du dépôt :

   ```bash
   outillage/preparer-depot-cadre.sh <organisation>/<depot>
   ```

   Le même script règle **General → Pull Requests → Automatically delete head
   branches** : chaque cadrage et chaque propagation laissent sinon leur branche
   derrière eux, et un commit poussé après la fusion — jamais livré — s'y perd
   parmi des dizaines d'autres. Surtout, la consultation du référentiel les
   parcourt comme des travaux en cours : voir [Consulter
   le référentiel avant de cadrer ou de développer](docs/skills.md#consulter-le-référentiel-avant-de-cadrer-ou-de-développer).

   Un réglage ajouté au script n'atteint que les dépôts sur lesquels on le relance. Un second script le passe sur chaque référentiel que déclare `~/.claude/cadrage-canon.json`, et nomme à la fin ceux qui restent à régler :

   ```bash
   outillage/preparer-depots-cadres.sh
   ```

   **Une seule acceptation pour tout le lancement** : son bandeau annonce les référentiels qu'il va parcourir et les réglages qu'il peut poser, demande une fois « commencer ? », puis traverse la quarantaine de dépôts sans plus rien demander — chaque étape recevant `--noconfirm`. Quatre questions par dépôt faisaient plus de cent réponses identiques à taper pour une seule mise à niveau (ssk-it, le 13 décembre 2026). `--dry-run` lit tout, annonce chaque écriture et n'en fait aucune : c'est la façon de savoir ce qu'il reste à régler sans rien toucher. `--aide` liste les options ; `preparer-depot-cadre.sh` porte les mêmes.

2. **Les runners, pour un dépôt privé.** Les modèles tirent leur runner de la variable d'organisation `SSK_RUNNER_PRIVE`, visible des seuls dépôts privés : sans elle, chaque exécution — une vérification par demande de fusion, une propagation par livraison et sa reprise toutes les heures — tourne sur les runners de GitHub et se décompte du forfait de l'organisation. Un dépôt public, et une organisation sans la variable, restent sur `ubuntu-latest`. Un script la pose, une fois par organisation, et vérifie qu'un runner en ligne porte ses labels :

   ```bash
   outillage/runner-prive-organisation.sh <organisation>
   ```

3. **Branches → règle de protection sur la branche principale** : ajouter la
   vérification comme contrôle requis. Sans cela, elle signale sans bloquer, et
   un cadrage incohérent peut être livré.

4. **L'application de l'automatisation.** Une branche principale qui refuse la poussée directe reçoit les écritures de la propagation par une demande de fusion. Ouverte avec le jeton du workflow, cette demande voit ses contrôles mis en attente d'une approbation humaine, et le run en attente bloque la fusion même une fois `verifier` vert : sur ssk-terrarium-cadrage, #24 et #25 l'ont attendue. La propagation ouvre donc sa demande sous l'identité d'une application GitHub dédiée, `ssk-canon-propagation`, dont le jeton d'installation déclenche les contrôles sans approbation, et en demande la fusion automatique : la demande se fusionne d'elle-même une fois `verifier` vert, et jamais avant ([RG-propagation-identite-dediee](https://ssk-canon.s3-website.fr-par.scw.cloud/ssk-it/ssk-canon/referentiel/regle/RG-propagation-identite-dediee)). Un script crée l'application, une fois, pose son identifiant client (variable `SSK_CANON_APP_ID`) et sa clé privée (secret `SSK_CANON_APP_CLE`) sur les organisations — visibles de leurs seuls référentiels — ou sur chaque référentiel d'un compte personnel, puis guide son installation :

   ```bash
   outillage/application-propagation.sh
   ```

   `preparer-depot-cadre.sh` autorise ensuite la fusion automatique sur le dépôt, et fait transmettre l'identité au workflow de propagation par une demande de fusion.

   **Sans l'application**, la propagation se replie sur le jeton du workflow et le dit. Sa demande ne déclenche alors aucun contrôle d'elle-même : GitHub ne crée aucun workflow pour un événement de ce jeton (sauf `workflow_dispatch`), ou en crée un qui attend une approbation manuelle (`action_required`). Elle publie donc elle-même, en statut de commit, le contrôle que la branche principale exige (`verifier` par défaut, entrée `statut-verification`), sur la tête de la branche qu'elle vient de créer et seulement là, après avoir vérifié dans le même lancement ce qu'elle a écrit — une propagation en échec n'en publie jamais ; et elle lance la vérification sur cette branche par `workflow_dispatch`, seul événement de ce jeton qui crée un run d'emblée — d'où `workflow_dispatch` dans le modèle de vérification, `actions: write` et `statuses: write` dans celui de la propagation. Ce lancement seul ne suffirait pas : plus récent sur le même commit, le run `pull_request` en attente d'approbation masque à la demande le `verifier` du `workflow_dispatch` (images-build-cadrage#6, le 11 novembre 2026) — c'est pourquoi le statut est publié. Sans `statuses: write`, la propagation le dit en avertissement et la demande reste bloquée. L'entrée `verification` de l'action désigne ce workflow, par son nom — « Vérification du référentiel » par défaut — ou par son fichier.

   Sous l'identité de l'application, rien de cela n'est fait : les contrôles du dépôt tournent d'eux-mêmes, et un statut publié d'avance sous le même nom satisferait la règle de la branche principale avant que la vérification n'ait tourné — la fusion automatique partirait dessus.

   Une demande de propagation en attente que la branche principale a dépassée — un cadrage fusionné entre-temps — est mise à jour par l'exécution suivante : une branche principale qui exige une branche à jour la bloquerait sinon.

### Branche protégée : la clé de déploiement

Sur une branche principale protégée, la propagation ouvre une demande de fusion qu'il reste à fusionner à la main : jusque-là, le référentiel lu sur `origin/main` est en retard sur ses cadrages. Une organisation qui veut garder le push direct exempte de sa règle une clé de déploiement en écriture, range sa clé privée dans le secret `MAIN_DEPLOY_KEY` d'un environnement limité à la branche principale — un workflow poussé sur une autre branche ne la lit pas —, et nomme cet environnement dans la variable d'organisation `SSK_CANON_ENVIRONNEMENT`. Le modèle de propagation tourne alors dans cet environnement et pousse par la clé, en SSH. Sans la variable, il tourne sans environnement et pousse avec le jeton de l'automatisation. Un script pose la variable, visible des seuls dépôts privés :

```bash
outillage/environnement-propagation-organisation.sh <organisation> <environnement>
```

L'environnement, la clé et l'exemption restent à l'organisation (pour Vanex-Proprete, `scripts/proteger-branches-principales.sh` de prime-infra). Un push par la clé déclenche les workflows, contrairement au jeton : chaque propagation qui écrit en relance une, qui n'a plus rien à écrire.

### Remettre un dépôt cadré à niveau

L'installation est une copie : un modèle qui change n'atteint que les dépôts qui le recopient. Un script ouvre, sur chaque référentiel nommé — par défaut, ceux que déclare `~/.claude/cadrage-canon.json` —, une demande de fusion qui remplace ses trois workflows par les modèles de ce clone, sous leurs noms actuels, et laisse tel quel un dépôt déjà conforme. `A_BLANC=1` montre les différences sans rien pousser :

```bash
A_BLANC=1 outillage/mettre-a-niveau-modeles.sh <organisation>/<depot>
outillage/mettre-a-niveau-modeles.sh <organisation>/<depot>
```

Le lancer depuis une branche principale à jour. Un dépôt qui s'écarte d'un modèle perd son écart à la remise à niveau : un besoin qui le justifie se porte dans le modèle, comme la clé de déploiement ci-dessus, plutôt que dans une copie.

### Pourquoi `@main` et non un tag de version

Les workflows référencent `ssk-it/ssk-canon-action@main`. Un tag mobile `v1` a
existé, et il a fait la démonstration de ce qu'on lui reproche : il est resté sur
la version 1.4.0 pendant que la branche principale prenait vingt-six commits
d'avance, si bien que les dépôts cadrés consommaient un vérificateur qui ignorait
le statut déduit. Rien ne signalait ce retard, puisqu'un tag qu'on oublie de
déplacer ne se plaint pas.

La contrepartie est réelle : ce qui arrive sur la branche principale part aussitôt
chez tous les dépôts cadrés, sans palier. Elle est assumée tant que l'outil sert
à une seule main. Le jour où d'autres équipes en dépendront, il faudra revenir à
un tag déplacé par le workflow de release, plutôt que par la mémoire de qui
publie.

Le paquet npm, lui, reste versionné : c'est une dépendance qu'on résout, non une
action qu'on exécute.

Une branche protégée refuse le push direct de la propagation, puisque ce push ne
porte aucun des contrôles qu'elle exige. La propagation ouvre alors une demande
de fusion, que les contrôles vérifient comme n'importe quelle autre — il reste à
la merger pour que le référentiel soit à jour. Le workflow doit pour cela
déclarer `pull-requests: write` à côté de `contents: write`.
Tant que cette demande attend, aucune exécution n'en ouvre une seconde.

Ce dépôt étant public, aucun réglage d'accès n'est nécessaire, y compris depuis
un dépôt cadré privé ou appartenant à une autre organisation.

## Documentation

- [Entrées et sorties de l'action](docs/action.md)
- [Vérification seule](docs/verification.md) — ce que la vérification attrape, l'identité visuelle, le contrôle de l'état post-fusion
- [Citer un autre référentiel](docs/citations.md) — `referentiels_cites`, `applique`, et l'accès en lecture aux référentiels cités privés
- [Rattachement des pistes](docs/pistes.md) — l'action `pistes/`, les étiquettes et les jalons
- [Comme bibliothèque](docs/bibliotheque.md) — le paquet `@ssk-it/canon-check`, ses sous-modules et `ssk-canon.yml`
- Référence API de `@ssk-it/canon-check` — à venir
- [En ligne de commande](docs/ligne-de-commande.md)
- [Développement](docs/developpement.md)
- [Publier une version](docs/publication.md)
- [Les skills](docs/skills.md) — [cadrage](docs/skills.md#le-skill-de-cadrage), [sa mise à jour](docs/skills.md#le-mettre-à-jour), [cadrer depuis une carte Trello](docs/skills.md#cadrer-depuis-une-carte-trello), [consulter le référentiel](docs/skills.md#consulter-le-référentiel-avant-de-cadrer-ou-de-développer)

## Le skill de cadrage

`skills/cadrage-canon/` porte un skill Claude Code qui rédige un cadrage dans le
format que vérifie cette action. Son installation et ses réglages sont décrits
dans [Les skills](docs/skills.md#le-skill-de-cadrage).

## Licence

Apache-2.0 — voir [LICENSE](LICENSE) et [NOTICE](NOTICE).
