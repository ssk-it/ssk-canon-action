#!/usr/bin/env node
/**
 * Prépare un espace de travail isolé pour rédiger un cadrage.
 *
 * Deux sessions ouvertes sur le même projet se disputeraient sinon la même copie
 * de travail : celle qui change de branche la change pour l'autre, et un `git
 * add` ramasse ce que la voisine était en train d'écrire. Une copie liée — un
 * « worktree » — donne à chacune son répertoire et sa branche, sur le même dépôt.
 *
 * Usage : preparer.mjs <racine-du-depot-de-cadrage> [identifiant]
 * Sans identifiant, le prochain libre est calculé.
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve, basename, dirname } from 'node:path';
import { lireNoms, nomsDeclares } from './config-noms.mjs';

const racine = resolve(process.argv[2] ?? '.');
const demande = process.argv[3];

function git(args, cwd = racine) {
  return execSync(`git ${args}`, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

if (!existsSync(join(racine, 'ssk-canon.yml'))) {
  console.log(`PAS_UN_DEPOT_CADRE ${racine}`);
  process.exit(1);
}

// Avant de compter quoi que ce soit : un clone en retard ignore les cadrages
// livrés depuis son dernier fetch, et proposerait l'un de leurs numéros.
try {
  git('fetch --quiet origin');
} catch {
  /* distant injoignable : signalé plus bas, et la préparation échouera */
}

let principale = 'main';
try {
  principale = git('symbolic-ref --short refs/remotes/origin/HEAD').replace(/^origin\//, '');
} catch {
  /* origin/HEAD absent : la branche principale par défaut */
}

/**
 * Les noms que le référentiel déclare — RG-noms-declares —, lus sur la branche
 * principale distante, comme ce qui est livré : la copie locale peut être en
 * retard d'une déclaration. Le fichier local sert à défaut.
 */
function lireConfiguration() {
  try {
    return git(`show origin/${principale}:ssk-canon.yml`);
  } catch {
    return readFileSync(join(racine, 'ssk-canon.yml'), 'utf8');
  }
}
const noms = lireNoms(lireConfiguration());
const dossierCadrages = noms.dossiers.cadrages;
const fichierDe = (espace, id) => resolve(join(espace, dossierCadrages, id, noms.fichiers.cadrage));
const declares = nomsDeclares(noms);

/**
 * Les identifiants déjà pris, de toutes provenances.
 *
 * Le dépôt seul ne suffit pas : un cadrage préparé ailleurs n'y est pas encore,
 * et deux sessions choisiraient le même numéro. Les branches distantes et les
 * copies liées locales disent ce qui est en cours.
 */
function identifiantsPris() {
  const pris = new Set();
  const ajouter = (texte) => {
    for (const m of texte.matchAll(/(\d{4})-(\d{3})/g)) pris.add(m[0]);
  };
  const essayer = (args) => {
    try {
      ajouter(git(args));
      return true;
    } catch {
      return false;
    }
  };

  // La branche principale distante dit ce qui est livré ; la copie locale peut
  // être en retard, ou sur une autre branche. Les deux sont lues.
  essayer(`ls-tree --name-only origin/${principale} ${dossierCadrages}/`);
  essayer(`ls-tree --name-only HEAD ${dossierCadrages}/`);
  // Le distant fait autorité sur ce que les autres préparent.
  if (!essayer('ls-remote --heads origin')) {
    console.log('AVERTISSEMENT distant injoignable — les cadrages en cours ailleurs sont ignorés');
  }
  // Une branche locale survit à la fusion qui a supprimé sa distante : son
  // numéro est brûlé, et `worktree add -b` refuserait de la recréer.
  essayer('for-each-ref "--format=%(refname:short)" "refs/heads/cadrage-*"');
  essayer('worktree list --porcelain');
  return pris;
}

/**
 * L'espace d'un cadrage : copies/<dépôt>/<identifiant>, à côté du dépôt. Posées
 * une par une à côté de chaque dépôt, les copies rendaient le répertoire de
 * travail illisible — 194 parmi 99 dépôts, le 29 novembre 2026.
 */
const espaceDe = (id) => join(dirname(racine), 'copies', basename(racine), id);
/** L'espace qu'une version précédente posait à côté du dépôt : il se reprend encore. */
const espaceDAvant = (id) => join(dirname(racine), `${basename(racine)}-${id}`);

const pris = identifiantsPris();
const annee = new Date().getFullYear();

// Un espace déjà préparé pour cet identifiant est le cas normal d'une session
// qu'on reprend : le rendre plutôt que de refuser, avant même de vérifier si
// l'identifiant est pris — il l'est forcément, par cet espace-là.
if (demande) {
  const dejaLa = [espaceDe(demande), espaceDAvant(demande)].find((espace) => existsSync(espace));
  if (dejaLa) {
    console.log(`CADRAGE ${demande}`);
    console.log(`ESPACE ${resolve(dejaLa)}`);
    console.log(`BRANCHE cadrage-${demande}`);
    console.log(`FICHIER ${fichierDe(dejaLa, demande)}`);
    if (declares) console.log(`NOMS ${declares}`);
    console.log('REPRIS un espace existant');
    process.exit(0);
  }
}

let id = demande;
if (!id) {
  // La séquence ne comble jamais un trou : un identifiant abandonné reste brûlé,
  // et le réutiliser ferait pointer d'anciennes références vers un autre cadrage.
  const max = [...pris]
    .filter((p) => p.startsWith(`${annee}-`))
    .map((p) => Number(p.slice(5)))
    .reduce((a, b) => Math.max(a, b), 0);
  id = `${annee}-${String(max + 1).padStart(3, '0')}`;
} else if (pris.has(id)) {
  console.log(`IDENTIFIANT_PRIS ${id}`);
  process.exit(1);
}

const branche = `cadrage-${id}`;
const chemin = espaceDe(id);

try {
  // Depuis la branche principale distante : partir de la copie locale ferait
  // hériter de ce qu'elle a de retard, ou pire, du travail d'une autre session.
  git('fetch --quiet origin');
  git(`worktree add --quiet -b ${branche} "${chemin}" origin/${principale}`);
} catch (e) {
  console.log(`ECHEC ${String(e.stderr ?? e.message).split('\n')[0]}`);
  process.exit(1);
}

mkdirSync(join(chemin, dossierCadrages, id, noms.dossiers.decisions_cadrage), { recursive: true });

console.log(`CADRAGE ${id}`);
console.log(`ESPACE ${resolve(chemin)}`);
console.log(`BRANCHE ${branche}`);
console.log(`FICHIER ${fichierDe(chemin, id)}`);
// Les noms à employer au lieu de ceux du format, que le skill cite.
if (declares) console.log(`NOMS ${declares}`);
