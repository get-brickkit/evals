#!/usr/bin/env bash
# Runs every task × model × effort × rep as a cold Claude Code session in one arm:
#   ARM=none          no memory: --safe-mode (no CLAUDE.md, memory, MCP, hooks, plugins)
#   ARM=basic-memory  the same, plus a read-only basic-memory MCP server seeded by ./seed.sh
#   ARM=injected      no-memory flags, with those seeded notes pasted into the system prompt
# env: ARM TASKS MODELS EFFORTS REPS PARALLEL OUT
set -euo pipefail
cd "$(dirname "$0")"

ARM=${ARM:-none}
TASKS=${TASKS:-tasks.json}
MODELS=${MODELS:-"opus sonnet haiku"}
EFFORTS=${EFFORTS:-"medium high"}
REPS=${REPS:-3}
PARALLEL=${PARALLEL:-6}
OUT=${OUT:-runs/$(date +%Y-%m-%d)-$ARM}
export ARM TASKS OUT

repo=$(jq -r .repo "$TASKS")
commit=$(jq -r .commit "$TASKS")
work="$PWD/work/$(basename "$repo" .git)-${commit:0:12}"
memory="$PWD/work/memory"

# The repo at the pinned commit, with the files written for agents removed.
if [ ! -d "$work" ]; then
  tmp=$(mktemp -d)
  git clone --quiet "$repo" "$tmp"
  mkdir -p "$work"
  git -C "$tmp" archive "$commit" | tar -x -C "$work"
  rm -rf "$tmp"
  jq -r '.strip[]' "$TASKS" | while read -r p; do rm -rf "${work:?}/$p"; done
fi
[ "${1:-}" = prepare ] && exit 0

if [ "${1:-}" = one ]; then
  m=$2 e=$3 t=$4 r=$5
  out="$OUT/$m-$e-$t-r$r.jsonl"
  grep -qs '"type":"result"' "$out" && exit 0 # done already: reruns resume
  prompt=$(jq -r --arg t "$t" '.tasks[] | select(.id == $t) | .prompt' "$TASKS")
  case $ARM in
    # No Bash in either arm, so nothing can be read from outside the repo.
    none) flags=(--safe-mode --tools "Read,Grep,Glob") ;;
    # --safe-mode would drop the MCP server too, so this arm turns each source off by hand.
    basic-memory) flags=(--tools "Read,Grep,Glob"
      --mcp-config "$memory/mcp.json" --strict-mcp-config --allowedTools "mcp__memory"
      --disallowedTools "mcp__memory__bm_write,mcp__memory__bm_edit,mcp__memory__bm_delete,mcp__memory__bm_move,mcp__memory__bm_project_create"
      --setting-sources "" --settings '{"disableAllHooks":true,"autoMemoryEnabled":false}' --disable-slash-commands
      --append-system-prompt "A memory server holds notes about this repository from earlier sessions. Check it when it helps.") ;;
    # The same notes pasted into the system prompt, the way memory hooks inject recalled context.
    injected) flags=(--safe-mode --tools "Read,Grep,Glob" --append-system-prompt "Notes about this repository from earlier sessions:

$(for f in "$memory"/notes/*/*.md; do cat "$f"; echo; done)") ;;
    *) echo "unknown ARM $ARM" >&2; exit 1 ;;
  esac
  limit=$(command -v timeout >/dev/null && echo "timeout 600" || true)
  (cd "$work" && $limit claude -p "$prompt Do not edit anything." --model "$m" --effort "$e" "${flags[@]}" \
    --no-session-persistence --output-format stream-json --verbose) >"$out" 2>"$out.err" </dev/null || true
  echo "$ARM $m $e $t r$r"
  exit 0
fi

claude --help | grep -q -- --safe-mode || { echo "claude CLI too old: needs --safe-mode" >&2; exit 1; }
[ "$ARM" = none ] || [ -f "$memory/mcp.json" ] || { echo "no memory yet: run ./seed.sh first" >&2; exit 1; }

mkdir -p "$OUT"
for r in $(seq 1 "$REPS"); do
  for t in $(jq -r '.tasks[].id' "$TASKS"); do
    for m in $MODELS; do for e in $EFFORTS; do echo "$m $e $t $r"; done; done
  done
done | xargs -P "$PARALLEL" -L 1 "$0" one

echo "done: bun grade.ts $OUT"
