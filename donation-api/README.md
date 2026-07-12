# Donation platform — API (Step 1: NGO demand registry)

A small Express server that talks to the `donation-db` Postgres database.
This step gives NGOs a way to register and manage their demand registry,
and exposes the `/api/demands` endpoint the matching engine (Step 2) will
query.

## Prerequisites

- The database from the previous step must be running (`donation-db` folder → `docker compose up -d`)
- Node.js installed (same as the camera module - `node -v` to check)

## Setup

**1. Install dependencies**
```bash
npm install
```

**2. Create your `.env` file**
```bash
cp .env.example .env
```
(On Windows, if `cp` doesn't work: just duplicate `.env.example` and rename the copy to `.env`.)

The defaults already match `donation-db`'s `docker-compose.yml`, so you
shouldn't need to change anything unless you edited that file.

**3. Start the server**
```bash
npm run dev
```
You should see:
```
Donation API listening on http://localhost:4000
Health check: http://localhost:4000/api/health
```

**4. Confirm it's talking to the database**

Open `http://localhost:4000/api/health` in your browser. You should see:
```json
{"status":"ok","db":"connected"}
```
If you see `"db":"unreachable"`, the database isn't running — go start it
with `docker compose up -d` in the `donation-db` folder first.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Server + DB connectivity check |
| GET | `/api/ngos` | List all registered NGOs |
| GET | `/api/ngos/:id` | Get one NGO |
| POST | `/api/ngos` | Register a new NGO |
| GET | `/api/demands` | List all open demand records (all NGOs) — used by the matching engine |
| GET | `/api/demands/ngo/:ngoId` | List one NGO's demand registry |
| POST | `/api/demands` | Add a demand |
| PATCH | `/api/demands/:id` | Edit a demand |
| DELETE | `/api/demands/:id` | Remove a demand |

## Try it yourself

List NGOs (there are 2 sample ones from the seed data):
```bash
curl http://localhost:4000/api/ngos
```

Register a demand (replace `NGO_ID` with an id from the command above):
```bash
curl -X POST http://localhost:4000/api/demands \
  -H "Content-Type: application/json" \
  -d '{"ngo_id":"NGO_ID","category":"electronics","item_label":"Laptops","quantity_needed":5,"priority":"high"}'
```

## Matching engine (Step 2)

`POST /api/match` takes a donor's confirmed cart and returns NGOs ranked
by fit, with a transparent breakdown of *why* each one matched.

**Request body:**
```json
{
  "items": [
    { "category": "clothing", "label": "Winter jacket", "quantity": 3 },
    { "category": "food", "label": "Rice bag", "quantity": 8 }
  ],
  "donorLocation": { "latitude": 17.46, "longitude": 78.48 }
}
```
`donorLocation` is optional — without it, proximity is treated as neutral
rather than penalizing the match.

**Response:**
```json
{
  "matches": [
    {
      "ngoId": "...",
      "ngoName": "Hope Foundation",
      "overallScore": 44.9,
      "itemsMatched": 2,
      "itemsInCart": 2,
      "matchedItems": [
        {
          "itemLabel": "Winter jacket",
          "demandLabel": "Winter jackets",
          "category": "clothing",
          "score": 41.7,
          "reasons": ["Partially covers their need (15%)", "Marked high priority by the NGO"]
        }
      ]
    }
  ]
}
```

The scoring weighs: how much of the NGO's need the donation covers, the
NGO's stated priority for that item, how closely the item name matches
what they asked for, and (if coordinates are available) pickup distance.
Weights are adjustable in `src/lib/matchingEngine.js`.

**Try it:**
```bash
curl -X POST http://localhost:4000/api/match \
  -H "Content-Type: application/json" \
  -d '{"items":[{"category":"clothing","label":"Winter jacket","quantity":3}]}'
```

There's also a standalone test script (no server needed) to see the
engine's output directly:
```bash
node test-matching.mjs
```

## Next step

Step 3 wires this endpoint into the donor app — after the item cart is
confirmed, call `/api/match` and show the donor their matched NGO(s).
