#!/usr/bin/env bash
set -euo pipefail

if [ -n "${APP_DIR:-}" ]; then
  TARGET_DIR="$APP_DIR"
elif [ -d "$HOME/Dukan-app" ]; then
  TARGET_DIR="$HOME/Dukan-app"
else
  TARGET_DIR="$HOME/dukan-app"
fi

BRANCH="${BRANCH:-master}"
PM2_APP_NAME="${PM2_APP_NAME:-dukan-app}"

echo "==> Deploying $BRANCH in $TARGET_DIR"
cd "$TARGET_DIR"

git fetch origin "$BRANCH"
git reset --hard "origin/$BRANCH"

if [ -f "docker-compose.yml" ] && command -v docker >/dev/null 2>&1; then
  echo "==> Rebuilding and restarting Docker services (api, web)"
  docker compose up -d --build api web
  echo "==> Docker deploy complete!"
  exit 0
fi

echo "==> Installing server & client dependencies"
npm install --prefix server
npm install --prefix client

echo "==> Building client for production"
npm run build --prefix client

echo "==> Restarting production server"
if command -v pm2 >/dev/null 2>&1; then
  if pm2 describe "$PM2_APP_NAME" >/dev/null 2>&1; then
    pm2 restart "$PM2_APP_NAME" --update-env
  else
    pm2 start server/src/server.js --name "$PM2_APP_NAME"
  fi
  pm2 save
elif command -v systemctl >/dev/null 2>&1 && systemctl list-unit-files | grep -q "^${PM2_APP_NAME}\.service"; then
  sudo systemctl restart "$PM2_APP_NAME"
else
  echo "WARNING: Neither pm2 nor systemd service '$PM2_APP_NAME' found."
  echo "Start manually with: npm start --prefix server"
fi

echo "==> Deploy complete!"
