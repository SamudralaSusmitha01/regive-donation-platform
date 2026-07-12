# NGO Portal (Module 2/3 — closes the "portal" gap)

This is the NGO-facing side of the platform: register/select your
organization, manage your demand registry, and view incoming matched
donations.

There's no login system yet (out of scope for this timeline) — you pick
your NGO from a list, or register a new one, each time you open the app.
Real authentication would be a Module 4 addition.

## Prerequisites

- `donation-db` running (Neon, from earlier)
- `donation-api` running (`npm run dev`, listening on port 4000)

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

This runs on **http://localhost:5174** (a different port from the donor
app, so you can run both at once — donor app is 5173, this is 5174, API
is 4000).

## What you can do here

**Demand registry tab**
- Add a new item your NGO needs (category, quantity, priority, optional expiry)
- Change an item's priority inline
- Remove a demand once it's fulfilled

**Incoming donations tab**
- See every donor matched and scheduled with your NGO: their contact
  info, what they're donating, and their pickup date/slot
- Update the donation's status as it moves through collection
  (Pickup scheduled → Collected → Delivered → Acknowledged)

## Try it end to end

1. Open the donor app (`donation-camera-module`, port 5173) in one tab
2. Open this NGO portal in another tab, select "Hope Foundation" (from
   the seed data)
3. In the donor app: capture a photo, confirm the cart, get matched to
   Hope Foundation, schedule a pickup
4. Switch to the NGO portal tab, click "Incoming donations" (or refresh)
   — your test donation should appear there with full details
