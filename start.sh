#!/bin/bash
echo "Starting Chain-IQ backend (PHP + SQLite)..."
php -S 127.0.0.1:8000 -t backend backend/api.php &
PHP_PID=$!
echo "PHP backend started (PID: $PHP_PID)"

echo "Starting Chain-IQ frontend (React)..."
cd chain-iq-frontend && npm start
