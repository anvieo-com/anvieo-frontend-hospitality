#!/usr/bin/env bash
set -euo pipefail

APP_NAME="anvieo-subscriber-portal"
APP_DIR="/www/ANVIEO/anvieo-subscriber-portal"

export PATH="${NODE_BIN_DIR:-}:$PATH"
for d in "$HOME"/.nvm/versions/node/v20*/bin /www/server/nvm/versions/node/v20*/bin /www/server/nodejs/v20*/bin /usr/local/bin; do
  [ -d "$d" ] && export PATH="$d:$PATH"
done

for bin in node npm pm2 git; do
  command -v "$bin" > /dev/null 2>&1 || { echo "ERROR: '$bin' tidak ditemukan di PATH"; exit 1; }
done

cd "$APP_DIR"

if [ ! -f .env ]; then
  echo "WARNING: .env tidak ditemukan di $APP_DIR - build memakai default"
fi

export NEXT_TELEMETRY_DISABLED=1

echo "==> Install dependencies"
npm ci

echo "==> Build production"
npm run build

echo "==> Restart PM2"
if pm2 describe "$APP_NAME" > /dev/null 2>&1; then
  pm2 reload "$APP_NAME" --update-env
else
  pm2 start npm --name "$APP_NAME" -- start
fi

pm2 save
echo "==> Deployment selesai"
pm2 status "$APP_NAME" --no-color
