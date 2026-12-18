#!/usr/bin/env bash
# Sync the impeccable skill from the canonical .agents copy into the .claude
# copy (Claude Code reads .claude/skills, other agents read .agents/skills).
# The two copies must differ ONLY in the self-referential path token — this
# script rewrites it after copying, so content can never drift again.
# Run after updating either copy:  bash scripts/sync-skills.sh [--check]
set -euo pipefail
cd "$(dirname "$0")/.."

SRC=.agents/skills/impeccable
DST=.claude/skills/impeccable

if [ "${1:-}" = "--check" ]; then
  rm -rf /tmp/impeccable-check
  cp -R "$SRC" /tmp/impeccable-check
  grep -rl '\.agents/skills/impeccable' /tmp/impeccable-check | while read -r f; do
    sed -i '' 's|\.agents/skills/impeccable|.claude/skills/impeccable|g' "$f" 2>/dev/null ||
      sed -i 's|\.agents/skills/impeccable|.claude/skills/impeccable|g' "$f"
  done
  if diff -rq /tmp/impeccable-check "$DST" >/dev/null 2>&1; then
    echo "✓ .claude/skills/impeccable matches the canonical .agents copy"
  else
    echo "✗ .claude/skills/impeccable has drifted — run: bash scripts/sync-skills.sh"
    exit 1
  fi
  exit 0
fi

rm -rf "$DST"
cp -R "$SRC" "$DST"
# rewrite the self-path token: the .claude copy points at its own scripts
grep -rl '\.agents/skills/impeccable' "$DST" | while read -r f; do
  sed -i '' 's|\.agents/skills/impeccable|.claude/skills/impeccable|g' "$f" 2>/dev/null ||
    sed -i 's|\.agents/skills/impeccable|.claude/skills/impeccable|g' "$f"
done
echo "✓ synced $SRC → $DST ($(find "$DST" -type f | wc -l | tr -d ' ') files)"

