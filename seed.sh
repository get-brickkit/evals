#!/usr/bin/env bash
# Seeds the basic-memory arm: one session explores the repo and writes notes.
# The prompt never names the eval questions. env: SEED_MODEL SEED_EFFORT
set -euo pipefail
cd "$(dirname "$0")"
./run.sh prepare
work="$PWD/work/$(basename "$(jq -r .repo tasks.json)" .git)-$(jq -r .commit tasks.json | cut -c1-12)"
memory="$PWD/work/memory"
mkdir -p "$memory/notes" "$memory/config"
cat >"$memory/mcp.json" <<JSON
{"mcpServers":{"memory":{"command":"uvx","args":["--from","basic-memory==1.1.0","basic-memory","mcp"],"env":{"BASIC_MEMORY_HOME":"$memory/notes","BASIC_MEMORY_CONFIG_DIR":"$memory/config","BASIC_MEMORY_NO_PROMOS":"1","BASIC_MEMORY_FORCE_LOCAL":"1"}}}}
JSON
prompt="You are new to this repository and will work on it again in later sessions, without remembering this one. Explore it and save what a future you needs to find code fast: what each package and example app does, where each kind of code lives (folders, file naming), and the key files and functions behind the main features. Write the notes with the memory tools, as many as you need. Do not edit any repository files."
(cd "$work" && claude -p "$prompt" --model "${SEED_MODEL:-sonnet}" --effort "${SEED_EFFORT:-medium}" \
  --tools "Read,Grep,Glob" --mcp-config "$memory/mcp.json" --strict-mcp-config --allowedTools "mcp__memory" \
  --setting-sources "" --settings '{"disableAllHooks":true,"autoMemoryEnabled":false}' --disable-slash-commands \
  --no-session-persistence --output-format stream-json --verbose) >"$memory/seed.jsonl" 2>"$memory/seed.err" </dev/null
jq -r 'select(.type=="result") | "seed: \(.num_turns) turns, \(.duration_ms/1000)s, $\(.total_cost_usd)"' "$memory/seed.jsonl"
echo "notes: $(find "$memory/notes" -name '*.md' | wc -l | tr -d ' ')"
