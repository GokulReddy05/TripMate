# TripMate

**Plan. Organize. Remember.**

TripMate is a travel planner that brings your itinerary, trip countdown, travel documents and memories together in one place.

> **Status:** the frontend is working. Accounts and login work too. Saving trips to accounts and the AI features are in progress. See the [roadmap](#roadmap).

![TripMate home page with trip countdown](docs/screenshots/home.jpg)

## Features

- **Trip planner:** choose a destination, dates and travel type, build each day by hand, and see a live preview as you go.
- **Trip countdown:** the home page shows your next trip and how many days are left.
- **Trip checklist:** track your passport, visa, flights, packing and anything else you add.
- **Itinerary view:** see one day at a time, sorted by time, and jump to today during a trip.
- **Explore:** browse 21 destinations by style, region or season, and start planning from any of them.
- **Profile and settings:** saved places, trip totals, 12 or 24-hour time, and a download of your trips.
- **Accounts:** sign up with an email and password, or continue with Google (OAuth 2.0). Login tokens are kept in HttpOnly cookies that page scripts can't read.
- **Responsive:** works on phones, tablets and desktops.

## Screenshots

| Explore | Trip planner |
| --- | --- |
| ![Explore page with destination cards](docs/screenshots/explore.jpg) | ![Trip planner with live preview](docs/screenshots/trip-planner.jpg) |

![Itinerary page showing one day of a trip](docs/screenshots/itinerary.jpg)

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router 7 |
| Destination search | Photon (OpenStreetMap data) |
| Backend | Node.js, Express, Prisma, Zod |
| Database | PostgreSQL on Supabase |
| Login | Supabase Auth, JWT cookies, Google OAuth 2.0 with PKCE |
| AI (planned) | Gemini API |
| Maps (planned) | Leaflet, OpenStreetMap |

## Getting started

You need [Node.js](https://nodejs.org) 22.12 or newer, and a free [Supabase](https://supabase.com) project.

**1. Get the code**

```bash
git clone https://github.com/GokulReddy05/TripMate.git
cd TripMate
```

**2. Start the backend**

Copy `backend/.env.example` to `backend/.env` and fill it in. The comments in the file say where to find each value. Then:

```bash
cd backend
npm install
npm run check-env
npm run db:generate
npm run db:deploy
npm run dev
```

**Login settings** in the Supabase dashboard:

- Under **Authentication → URL Configuration**, add `http://localhost:5173/login` and `http://localhost:5173/api/auth/google/callback` to the redirect URLs.
- For Google login (optional), create a *Web application* OAuth client in the [Google Cloud Console](https://console.cloud.google.com) with the redirect URI `https://YOUR-PROJECT.supabase.co/auth/v1/callback`. Then turn on Google under **Authentication → Sign In / Providers** and enter the client's ID and secret there.

**3. Start the frontend** in a second terminal

```bash
cd frontend
npm install
npm run dev
```

Then open the address shown in the terminal, usually http://localhost:5173. The frontend passes `/api` requests to the backend on port 4000.

For now, trips are saved only in your browser, even when you are logged in.

### Other commands

| Folder | Command | What it does |
| --- | --- | --- |
| `frontend` | `npm run build` | Creates a production build |
| `frontend` | `npm run lint` | Checks the code for problems |
| `backend` | `npm test` | Runs the tests, using temporary accounts in your database |

## Project structure

```
TripMate/
├── frontend/          React app
│   └── src/
│       ├── components/   Reusable UI, grouped by feature
│       ├── data/         Destinations and categories
│       ├── pages/        One file per page
│       └── utils/        Dates, storage and trip logic
├── backend/           Express API
│   ├── prisma/           Database schema and migrations
│   ├── tests/
│   └── src/
│       ├── server.js     Starts the app and connects the routes
│       ├── routes/       URLs
│       ├── middleware/   Login check, rate limits, validation, errors
│       ├── controllers/  Requests and responses
│       ├── services/     Logic and database calls
│       └── schemas/      Data rules
└── docs/              Screenshots
```

## Database design

```mermaid
erDiagram
    AUTH_USERS ||--|| USERS : "same id, synced by trigger"
    USERS ||--o{ TRIPS : plans
    USERS ||--o{ SAVED_PLACES : saves
    TRIPS ||--o{ DAYS : has
    DAYS ||--o{ ACTIVITIES : has

    AUTH_USERS {
        uuid id PK
        text email
        text encrypted_password "hashed"
    }
    USERS {
        uuid id PK
        text name
        text email UK
        timestamptz email_verified_at
        text avatar_url
        text home_city
        text about
        text travel_type
        text time_format
        timestamptz last_login_at
        timestamptz created_at
        timestamptz updated_at
    }
    SAVED_PLACES {
        uuid user_id PK, FK
        text place_id PK
        timestamptz created_at
    }
    TRIPS {
        uuid id PK
        uuid user_id FK
        text journey_name
        text travel_type
        text place_name
        text country
        float longitude
        float latitude
        date start_date
        date end_date
        text cover
        timestamptz created_at
        timestamptz updated_at
    }
    DAYS {
        uuid id PK
        uuid trip_id FK
        date date
    }
    ACTIVITIES {
        uuid id PK
        uuid day_id FK
        text category
        text title
        text time
        text notes
        int position
    }
```

- **Passwords** are never stored in the app's own tables. Supabase Auth keeps them hashed in `auth.users`, and a trigger keeps `users` in step.
- **Foreign keys** use `ON DELETE CASCADE`, so deleting an account removes everything it owns.
- **Check and unique constraints** protect the data even if the app has a bug.
- **Row level security** is on for every table, and only the backend can reach the app's data.

## Roadmap

- [x] Trip planner, trips and itinerary
- [x] Home page with countdown and checklist
- [x] Explore, profile and settings
- [x] Backend API, database and secure login
- [ ] Trips saved to your account
- [ ] AI-generated itineraries and travel assistant
- [ ] Hotel suggestions based on live availability
- [ ] Private storage for travel documents
- [ ] Memories page with photos pinned on a map

## Author

Built by [Gokul Reddy](https://github.com/GokulReddy05).

## Credits

Destination photos are from [Unsplash](https://unsplash.com). Icons are from [Lucide](https://lucide.dev).
