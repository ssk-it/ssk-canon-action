#!/bin/bash
#
# Runs outillage/preparer-depot-cadre.sh on each specification declared by
# ~/.claude/cadrage-canon.json — README, « Installation dans un dépôt cadré ».
#
# A setting added to preparer-depot-cadre.sh only applies to the repos it is run
# again on: deleting branches on merge entered it after most specifications were
# installed, and seventeen of them still had it disabled on 6 November 2026 — 244
# merged branches had piled up there, which the specification consultation took
# for in-progress changes.
#
# Usage: outillage/preparer-depots-cadres.sh [--dry-run] [--noconfirm] [<configuration>]
#        (by default ~/.claude/cadrage-canon.json, of which only the « projets » list is read)
#
#   --dry-run    reads everything, announces each write, makes none;
#   --noconfirm  does not even ask the global question;
#   --aide       the options and their defaults.
#
# One acceptance for the whole run: the banner announces the specifications it will go
# through and the settings it can post, asks « Commencer ? » once, then each repo goes
# through preparer-depot-cadre.sh with --noconfirm. Four questions per repo over
# forty-odd specifications made more than a hundred answers to type for one upgrade,
# all the same (ssk-it, 13 December 2026).
#
# No credential is asked for: each repo goes through the gh session, as with
# preparer-depot-cadre.sh. A repo already set is left as is; the script can therefore be
# run again. A missing clone, or one without a GitHub origin, is reported and skipped.
#
# Requirements: gh, jq, and admin rights on each repo.

set -euo pipefail

ok()  { echo "  ✓ $*"; }
ko()  { echo "  ✗ $*" >&2; exit 1; }
say() { echo "  · $*"; }

NOCONFIRM=0
A_BLANC=0
CONFIGURATION=""

aide() {
    cat <<'FIN'
Usage : outillage/preparer-depots-cadres.sh [options] [<configuration>]

  --dry-run    lit tout, annonce chaque écriture, n'en fait aucune (défaut : non)
  --noconfirm  ne pose pas même la question globale (défaut : non)
  --aide       ce message

  <configuration>  défaut : ~/.claude/cadrage-canon.json (liste « projets »)
FIN
}

while [ $# -gt 0 ]; do
    case "$1" in
        --noconfirm) NOCONFIRM=1 ;;
        --dry-run)   A_BLANC=1 ;;
        --aide|-h|--help) aide; exit 0 ;;
        -*) ko "option inconnue : $1 — outillage/preparer-depots-cadres.sh --aide" ;;
        *)  [ -z "${CONFIGURATION}" ] || ko "une seule configuration à la fois : $1 en trop"
            CONFIGURATION="$1" ;;
    esac
    shift
done

for tool in gh jq git; do
    command -v "${tool}" >/dev/null || ko "${tool} introuvable"
done

PREPARE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/preparer-depot-cadre.sh"
[ -x "${PREPARE}" ] || ko "étape introuvable : ${PREPARE}"
CONFIGURATION="${CONFIGURATION:-${HOME}/.claude/cadrage-canon.json}"
[ -r "${CONFIGURATION}" ] || ko "configuration illisible : ${CONFIGURATION}"

# Read before the loop, so the banner can name what the run will go through.
PROJECTS=()
while IFS= read -r project; do
    PROJECTS+=("${project}")
done < <(jq -r '.projets // [] | .[]' "${CONFIGURATION}")
[ "${#PROJECTS[@]}" -gt 0 ] || ko "aucun référentiel dans ${CONFIGURATION} (liste « projets »)"

repo_of() {
    local url
    url="$(git -C "$1" remote get-url origin 2>/dev/null)" || return 1
    url="${url%.git}"
    [[ "${url}" =~ github\.com[:/]([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+)$ ]] || return 1
    echo "${BASH_REMATCH[1]}"
}

REPOS=()
SKIPPED=()
for project in "${PROJECTS[@]}"; do
    clone="${project/#\~/${HOME}}"
    if repo="$(repo_of "${clone}")"; then
        REPOS+=("${repo}")
    else
        SKIPPED+=("${project}")
    fi
done
[ "${#REPOS[@]}" -gt 0 ] || ko "aucun clone avec une origine GitHub parmi les ${#PROJECTS[@]} référentiels de ${CONFIGURATION}"

# --- The banner, then one global confirmation -------------------------------------------

if [ "${A_BLANC}" = 1 ]; then
    MODE="à blanc, aucune écriture"
else
    MODE="une acceptation pour tout le lancement"
fi
echo "Prépare les dépôts cadrés"
say "configuration : ${CONFIGURATION}"
say "mode : ${MODE}"
say "${#REPOS[@]} référentiel(s) : ${REPOS[*]}"
[ "${#SKIPPED[@]}" = 0 ] || say "${#SKIPPED[@]} passé(s), pas de clone avec une origine GitHub — nommés dans le bilan"
say "écrira sur chacun, si besoin : créer des demandes de fusion, supprimer les branches à la fusion,"
say "   autoriser la fusion automatique, et une demande de fusion qui transmet l'identité de l'application"
say "ce qui est déjà en place est laissé tel quel ; aucune question ne sera posée ensuite"
if [ "${A_BLANC}" = 0 ] && [ "${NOCONFIRM}" = 0 ]; then
    # `-r /dev/tty` is not enough: the file exists and passes the test even where there is
    # no terminal behind it, and the read then fails on « Device not configured ».
    (: < /dev/tty) 2>/dev/null \
        || ko "pas de terminal pour confirmer — relancer avec --noconfirm, ou --dry-run"
    read -r -p "  → commencer ? [o/N] " answer < /dev/tty
    case "${answer}" in
        o|O) ;;
        *) say "rien fait"; exit 0 ;;
    esac
fi
echo

# --- Each specification, without a further question -------------------------------------

# --noconfirm, since the question has just been asked for all of them at once; EC_ORCHESTRE
# brings each step's banner down to its title.
MODES=(--noconfirm)
[ "${A_BLANC}" = 0 ] || MODES=(--dry-run)

FAILURES=()
SET_UP=0
for repo in "${REPOS[@]}"; do
    echo "━━ ${repo}"
    if EC_ORCHESTRE=1 "${PREPARE}" "${MODES[@]}" "${repo}"; then
        SET_UP=$((SET_UP + 1))
    else
        FAILURES+=("${repo}")
    fi
done

echo "━━ Bilan"
ok "${SET_UP} référentiel(s) en place"
for project in ${SKIPPED[@]+"${SKIPPED[@]}"}; do
    say "passé, pas de clone avec une origine GitHub : ${project}"
done
for repo in ${FAILURES[@]+"${FAILURES[@]}"}; do
    echo "  ✗ réglage absent ou illisible : ${repo}" >&2
done
[ "${#FAILURES[@]}" = 0 ] || exit 1
