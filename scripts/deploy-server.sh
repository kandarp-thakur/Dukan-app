#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/dukan-app}"
BRANCH="${BRANCH:-master}"
PM2_APP_NAME="${PM2_APP_NAME:-dukan-app}"

echo "==> Deploying $BRANCH in $APP_DIR"
cd "$APP_DIR"

git fetch origin "$BRANCH"
git reset --hard "origin/$BRANCH"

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
