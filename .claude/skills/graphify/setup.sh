#!/usr/bin/env bash
# Installs the graphify CLI that this skill drives. Safe to re-run.
set -e
if command -v graphify >/dev/null 2>&1; then echo "graphify already installed: $(graphify --version 2>/dev/null || echo ok)"; exit 0; fi
DIR="$(cd "$(dirname "$0")" && pwd)"
pip install --break-system-packages -q graphifyy 2>/dev/null \
  || pip install --break-system-packages -q "$DIR"/vendor/graphifyy-*.whl
graphify --version 2>/dev/null || echo "installed"
