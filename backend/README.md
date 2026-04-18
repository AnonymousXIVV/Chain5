# PHP + SQLite Backend for ChainIQ

This backend is a lightweight PHP API layer backed by SQLite.

## Run the backend

1. Open a terminal in the `backend` folder.
2. Start the built-in PHP server:

```bash
php -S 127.0.0.1:8000
```

The API will be available at `http://127.0.0.1:8000/api.php`.

## Available endpoints

- `GET /api.php/users`
- `GET /api.php/users/{id}`
- `GET /api.php/crypto-data`
- `GET /api.php/transaction-data`
- `GET /api.php/card-data`
- `GET /api.php/notifications`
- `GET /api.php/user-settings?userId=user-1`
- `GET /api.php/platform-settings`
- `POST /api.php/auth/login`
- `POST /api.php/auth/register`
- `POST /api.php/card-request`
- `POST /api.php/deposit`
- `POST /api.php/withdraw`
- `POST /api.php/change-password`
- `POST /api.php/user-settings`
- `POST /api.php/notifications/read`

## Notes

- The SQLite database is stored in `backend/database.sqlite` and is created automatically on first access.
- This backend is currently designed for the frontend app in `chain-iq-frontend`.
- If you want the frontend to use it, start the PHP server and make sure the `API_URL` in `chain-iq-frontend/src/api.js` points to `http://127.0.0.1:8000`.
