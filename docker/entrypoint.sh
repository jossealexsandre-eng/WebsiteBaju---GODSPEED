#!/bin/sh
set -e

# Ensure writable temporary storage directories exist on stateless/read-only container filesystems
mkdir -p \
    /tmp/storage/app/public \
    /tmp/storage/framework/cache/data \
    /tmp/storage/framework/sessions \
    /tmp/storage/framework/views \
    /tmp/storage/logs

# Optional one-shot migration on boot when explicitly requested via env
if [ "${AUTO_MIGRATE:-false}" = "true" ]; then
    php /app/artisan migrate --force --no-interaction
fi

exec frankenphp run --config /etc/caddy/Caddyfile
