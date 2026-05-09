#!/bin/bash
# Bundles the core context
CONTEXT=$(sudo cat AGENTS.md docs/ai/*.md)

# Scrutinize models.py directly using the generative-ai SDK if CLI is missing
# Or use the following if you find the specific CLI name:
# CACHE_ID=$(gemini-cli cache create --name "invcrate-context" --system "$(cat .geminisystem)" "$CONTEXT")