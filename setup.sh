#!/bin/bash
set -e

# 1. Dependencies installieren
echo "Installing dependencies..."
npm install

# 2. Shared .env kopieren
ENV_SOURCE="/home/moritz/Projekte/Website-Agency/Skeletons/.env"
if [ -f "$ENV_SOURCE" ]; then
  cp "$ENV_SOURCE" .sandcastle/.env
  echo "Copied .env from $ENV_SOURCE"
else
  echo "Warning: $ENV_SOURCE not found. Copy .sandcastle/.env.example to .sandcastle/.env manually."
fi

# 3. Docker-Image bauen
echo "Building Docker image..."
npx sandcastle docker build-image

# 4. GitHub Labels anlegen
echo "Creating GitHub labels..."
gh label create "sandcastle"             --color "0052cc" --description "Ready for autonomous agent"    2>/dev/null || true
gh label create "sandcastle-in-progress" --color "e4e669" --description "Agent is working on this"      2>/dev/null || true
gh label create "needs-triage"           --color "d93f0b" --description "Requires human evaluation"     2>/dev/null || true

echo ""
echo "Setup complete. Run 'sandcastle-seq' to start RALPH."
