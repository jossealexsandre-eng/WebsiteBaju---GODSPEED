#!/bin/sh
set -e

# Ensure writable temporary storage directories exist on stateless/read-only container filesystems
mkdir -p \
    /tmp/storage/app/public \
    /tmp/storage/framework/cache/data \
    /tmp/storage/framework/sessions \
    /tmp/storage/framework/views \
    /tmp/storage/logs

# Zero-config SQLite bootstrap when no external DATABASE_URL / MySQL / Postgres is configured
if [ -z "${DATABASE_URL:-}" ] && [ "${DB_CONNECTION:-sqlite}" = "sqlite" ]; then
    TARGET_DB="${DB_DATABASE:-/tmp/database.sqlite}"
    if [ ! -f "$TARGET_DB" ] && [ -f /app/database/seed.sqlite ]; then
        cp /app/database/seed.sqlite "$TARGET_DB"
        chmod 664 "$TARGET_DB"
    fi
fi

# Optional one-shot migration on boot when explicitly requested via env (for external DBs)
if [ "${AUTO_MIGRATE:-false}" = "true" ]; then
    php /app/artisan migrate --force --no-interaction
fi

exec frankenphp run --config /etc/caddy/Caddyfile
