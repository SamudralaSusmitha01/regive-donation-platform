# Donation platform — database (Module 1, Week 1-2)

This sets up the PostgreSQL database: donor profiles, NGO registrations
(tenants), item submissions, the NGO demand registry, and a `matches`
table ready for Module 2.

## What "multi-tenant" means here

Each **NGO is a tenant**. Their demand records (`ngo_demands`) and match
records are scoped by `ngo_id`, so one NGO never sees another's data.
Donors and their submissions are shared platform-wide, since a donor's
items can be matched to any NGO.

## Setup (using Docker — recommended, no local Postgres install needed)

**1. Install Docker Desktop** (skip if you already have it)
Go to https://www.docker.com/products/docker-desktop and install it for
your OS. Open it once so it's running in the background.

**2. Start the database**

In a terminal, inside this folder:
```bash
docker compose up -d
```

That's it. This does three things automatically:
- Downloads and starts PostgreSQL 16
- Runs `sql/001_schema.sql` (creates all the tables)
- Runs `sql/002_seed.sql` (adds a couple of sample donors, NGOs, and demand records)

**3. Check it worked**

Open **http://localhost:8081** in your browser — that's Adminer, a simple
web-based database viewer, also started automatically. Log in with:
- System: `PostgreSQL`
- Server: `db`
- Username: `donation_admin`
- Password: `donation_dev_pw`
- Database: `donation_platform`

Click on `ngo_demands` in the left sidebar — you should see 3 sample rows.

**4. Stop it later**
```bash
docker compose down
```
(Your data stays saved — `docker compose up -d` again picks up where you left off.
To wipe everything and start fresh: `docker compose down -v`.)

## Tables

| Table | Purpose |
|---|---|
| `donors` | Donor profiles |
| `ngos` | NGO registrations (the tenants) |
| `donation_submissions` | One "cart" from the camera capture + item cart UI, with a status (`draft` → ... → `acknowledged`) |
| `donation_items` | Individual items inside a submission (category, label, quantity, AI confidence) |
| `ngo_demands` | Each NGO's current needs (tenant-scoped by `ngo_id`) |
| `matches` | Links a submission to a matched NGO (built out in Module 2) |

## Connecting from your app later

Once you build the backend API (Node/Express, FastAPI, etc.), it connects
with a normal Postgres connection string:
```
postgresql://donation_admin:donation_dev_pw@localhost:5432/donation_platform
```
Don't use these credentials in production — they're for local development only.

## If you'd rather not use Docker

Install PostgreSQL directly (https://www.postgresql.org/download/), create
a database and user matching the compose file's values, then run:
```bash
psql -U donation_admin -d donation_platform -f sql/001_schema.sql
psql -U donation_admin -d donation_platform -f sql/002_seed.sql
```
