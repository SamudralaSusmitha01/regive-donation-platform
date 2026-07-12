# donation-admin-panel

A single-admin-account login gate that, once signed in, shows:

- Quick launcher links to open the **donor app** and **NGO portal** in a new tab
- A read-only **Donations** overview: every submission on the platform, across all donors and NGOs
- A read-only **NGOs** overview: every registered NGO with their demand/match counts

## Setup

```
npm install
cp .env.example .env
npm run dev
```

Runs on **http://localhost:5175**.

## Login

Requires the `006_admin.sql` migration to have been run against your database
(creates the `admins` table and seeds one account).

Default credentials:
- **username:** `admin`
- **password:** `changeme123`

There's no "change password" UI yet - to change it, generate a new bcrypt
hash and update the `admins` row directly:

```js
const bcrypt = require("bcryptjs");
console.log(bcrypt.hashSync("your-new-password", 10));
```

## Backend

Talks to `donation-api`'s `/api/admin/*` routes:
- `POST /api/admin/login` - returns a JWT
- `GET /api/admin/donations` - requires `Authorization: Bearer <token>`
- `GET /api/admin/ngos` - requires `Authorization: Bearer <token>`

Set `ADMIN_JWT_SECRET` in `donation-api/.env` to a real random string before
using this outside of local development.
