#!/bin/bash
# Bundles the core context and creates a Gemini Cache ID
# This saves money and latency on every CLI call.
CONTEXT=$(cat AGENTS.md docs/ai/*.md)
CACHE_ID=$(gemini-cli cache create --name "invcrate-context" --system "$(cat .geminisystem)" "$CONTEXT")
echo "export GEMINI_CACHE_ID=$CACHE_ID" > .gemini_cache_env
