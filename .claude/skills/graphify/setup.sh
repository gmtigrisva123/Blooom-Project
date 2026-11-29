#!/usr/bin/env bash
# Installs the graphify CLI and this repo's git hooks. Safe to re-run, silent on
# success (SessionStart output is injected into context, so it costs tokens).
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
if ! command -v graphify >/dev/null 2>&1; then
  pip install --break-system-packages -q graphifyy >/dev/null 2>&1 \
    || pip install --break-system-packages -q "$DIR"/vendor/graphifyy-*.whl >/dev/null 2>&1 \
    || { echo "graphify: install failed (pip install graphifyy)"; exit 0; }
fi
# Git hooks live in .git/ (not versioned): (re)install them on every fresh clone.
# They rebuild graphify-out/ via AST only after commit/checkout/merge — no LLM tokens.
ROOT="$(git -C "$DIR" rev-parse --show-toplevel 2>/dev/null || true)"
if [ -n "$ROOT" ] && ! grep -q graphify "$ROOT/.git/hooks/post-commit" 2>/dev/null; then
  (cd "$ROOT" && graphify hook install >/dev/null 2>&1) || true
fi
exit 0
