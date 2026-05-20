#!/usr/bin/env bash
# updates the "_Last updated" line in CLAUDE.md and stages the change.
# Invoked by .git/hooks/pre-commit — do not run manually.

set -euo pipefail

CLAUDE_MD="$(git rev-parse --show-toplevel)/CLAUDE.md"

if [ ! -f "$CLAUDE_MD" ]; then
  echo "⚠️  CLAUDE.md not found — skipping timestamp update"
  exit 0
fi

TODAY=$(date +%Y-%m-%d)

# Replace the last-updated line (handles both dated and placeholder values)
sed -i.bak "s/^_Last updated:.*$/_Last updated: $TODAY/" "$CLAUDE_MD" && rm -f "${CLAUDE_MD}.bak"

git add "$CLAUDE_MD"
echo "✅ CLAUDE.md timestamp updated to $TODAY"
