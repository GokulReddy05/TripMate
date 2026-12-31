# TripMate

**Plan. Organize. Remember.**

TripMate is a travel planner that brings your itinerary, trip countdown, travel documents and memories together in one place.

**Try it:** https://tripmate-es1b.onrender.com (free hosting, so the first visit can take a minute)

> Plan by hand or with AI, search real hotels and flights, keep your documents with each trip, and see finished trips on a map. See the [system architecture](#system-architecture) and [database design](#database-design).

![TripMate home page with trip countdown](docs/screenshots/home.jpg)

## Features

- **Trip planner:** choose a destination, dates and travel type, build each day by hand, and see a live preview as you go.
- **AI itinerary:** AI fills your empty days with ideas that fit your destination, dates and interests. Your own plans stay as they are, you can undo the ideas, and your trip changes only when you save it. Earlier ideas can be brought back, and activities from AI are labelled.
- **AI assistant:** a chat that knows your trips and checklists, and answers questions about packing, food and places. It can also do things for you: create a trip, plan it, change its dates, activities and checklist, and move plans to the days with better weather. Every change is checked by the backend, listed in the chat and can be undone. Deleting a trip always needs your own click. The chat is kept in your account until you delete it.
- **Hotel search:** ask the assistant for a hotel and it searches trivago for your trip's place and dates. You get real hotels with photo, rating, price and a link to the booking site. The AI only chooses from what was found, so it can't invent a hotel or a price.
- **Flight search:** ask for flights and the assistant searches Kiwi.com from your home city for your trip's dates. You see airlines, times, stops, the price and a booking link, plus a link to compare on Google Flights. TripMate never takes payments.
- **Flights and hotels in your plan:** add a search result to your trip with one button, or add something you booked elsewhere. Upload the ticket or booking right there. It opens from your day plan and is kept in Essentials.
- **Plans that fit your flights:** anything planned before you land, or after you have to leave for the airport, is found and gets a new time. You see every change first and choose which ones to make.
- **Trip countdown:** the home page shows your next trip and how many days are left.
- **Trip checklist:** track your passport, visa, flights, packing and anything else you add.
- **Itinerary view:** see one day at a time, sorted by time, and jump to today during a trip.
- **Weather:** each day shows the forecast for the next two weeks. Later days show what is usual for that date, from the past five years, and are labelled that way.
- **Free time:** the itinerary shows when you are probably free, and AI can suggest three nearby things to fill it.
- **Trip notes:** write down what to do before a trip and what to take, and tick it off. AI can suggest what matters for that place, season and plan, and you choose what to keep. Notes you write yourself are never sent to the AI.
- **Essentials:** a tab on the itinerary for that trip's passport, visa, tickets, hotel bookings and insurance. Files are in a private storage bucket, open only for their owner through a link that lasts one minute, and are never sent to the AI. You are warned when a passport or visa runs out too early.
- **Memories:** every completed trip is pinned on a world map by itself, with its photos, notes, dates and highlights. Zoom in to see where each photo was taken. The date and place come from the photo itself when it has them, and you can change both. The browser makes a smaller copy without hidden camera details before uploading. Photos are in a private bucket and are never sent to the AI.
- **Explore:** browse 21 destinations by style, region or season, and start planning from any of them.
- **Profile and settings:** saved places, trip totals, 12 or 24-hour time, and a download of your trips.
- **Accounts:** sign up with an email and password, or continue with Google (OAuth 2.0) once its keys are set up. Your trips, checklists and saved places are kept in your account, so you see them on any device. Passwords are hashed with bcrypt, and login tokens are kept in HttpOnly cookies that page scripts can't read.
- **Security:** change your password, log out other devices, and turn on two-factor authentication with any authenticator app, with recovery codes for a lost phone.
- **Profile and settings:** nationality, gender and an encrypted passport number that is never sent to the AI. Choose your currency, time zone, and what the notification bell reminds you of.
- **Responsive:** works on phones, tablets and desktops.

## Screenshots

The traveller and trips in these pictures are made up.

| AI assistant with live hotel prices | Memories on a map |
| --- | --- |
| ![AI assistant recommending hotels with photos and prices](docs/screenshots/assistant.jpg) | ![World map with completed trips](docs/screenshots/memories.jpg) |

| Itinerary with weather and notes | Trip planner |
| --- | --- |
| ![Itinerary page showing one day of a trip](docs/screenshots/itinerary.jpg) | ![Trip planner with cover photos and live preview](docs/screenshots/trip-planner.jpg) |

| Explore | Settings and security |
| --- | --- |
| ![Explore page with destination cards](docs/screenshots/explore.jpg) | ![Settings page with security and preferences](docs/screenshots/settings.jpg) |

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router 7 |
| Destination search | Photon (OpenStreetMap data), with Open-Meteo as a backup |
| Trip covers | Wikipedia and Wikivoyage photos from Wikimedia Commons |
| Hotels | [trivago MCP](https://mcp.trivago.com/docs) (public, for personal and non-commercial use) |
| Flights | [Kiwi.com MCP](https://mcp.kiwi.com) (public, no key) |
| Weather | [Open-Meteo](https://open-meteo.com) (free for non-commercial use) |
| Backend | Node.js, Express, Prisma, Zod |
| Database | PostgreSQL on Supabase |
| Files | Supabase Storage (private buckets) |
| Login | JWT cookies, bcrypt, Google OAuth 2.0 with PKCE |
| AI | [LangGraph](https://docs.langchain.com/oss/javascript/langgraph/overview) for the assistant, with Gemini and Groq (free models) and structured output checked with Zod |
| Hosting | [Render](https://render.com), pages and API together |
| Maps | Leaflet, OpenFreeMap (Natural Earth), OpenStreetMap |

## Getting started

You need [Node.js](https://nodejs.org) 22.12 or newer, and a free [Supabase](https://supabase.com) project.

**1. Get the code**

```bash
git clone https://github.com/GokulReddy05/TripMate.git
cd TripMate
```

**2. Start the backend**

Copy `backend/.env.example` to `backend/.env` and fill it in. The comments in the file say where to find each value. The `SUPABASE_` keys are for uploading documents and photos. Then:

```bash
cd backend
npm install
npm run data-key
npm run check-env
npm run db:generate
npm run db:deploy
npm run storage:setup
npm run dev
```

**Google login (optional).** In the [Google Cloud Console](https://console.cloud.google.com), create an OAuth client of type *Web application*, and add this authorized redirect URI:

```
http://localhost:5173/api/auth/google/callback
```

Then put its ID and secret in `backend/.env`.

**AI itineraries (optional).** Create a free key in [Google AI Studio](https://aistudio.google.com/apikey) (`GEMINI_API_KEY`), in [Groq](https://console.groq.com/keys) (`GROQ_API_KEY`), or best in both, and put them in `backend/.env`. When a model is busy, the next one answers. The AI buttons stay hidden without a key. On the free tier, Google may use what is sent to improve its products, so TripMate never sends activity notes or documents.

**3. Start the frontend** in a second terminal

```bash
cd frontend
npm install
npm run dev
```

Then open the address shown in the terminal, usually http://localhost:5173. The frontend passes `/api` requests to the backend on port 4000.

### Putting it online

[render.yaml](render.yaml) runs the whole app as one free service on [Render](https://render.com): the backend sends the built pages and answers `/api` from the same address, so login cookies stay same-site.

1. In Render, choose **New > Blueprint** and connect the repository.
2. Fill in the settings it asks for, with the values from `backend/.env`. `DATA_KEY` must be the same one, or saved passport numbers can't be read.
3. Run `npm run db:deploy` in `backend` before pushing code that changes the database. Every push to `main` then updates the app.

A free service sleeps after 15 minutes without visitors, and the next visit takes about a minute.

### Moving old trips

Trips made in the browser before accounts existed can be moved to an account from the Trips page.

### Other commands

| Folder | Command | What it does |
| --- | --- | --- |
| `frontend` | `npm run build` | Creates a production build |
| `frontend` | `npm run lint` | Checks the code for problems |
| `backend` | `npm run storage:setup` | Creates the private buckets for documents and photos |
| `backend` | `npm run dev:test` | Runs the backend on the test database, for trying things out |
| `backend` | `npm test` | Runs the tests in a separate `tripmate_test` database, which it creates for you |

## Project structure

```
TripMate/
├── frontend/          React app
│   └── src/
│       ├── api/          Calls to the backend
│       ├── components/   Reusable UI, grouped by feature
│       ├── context/      The logged-in user and their data
│       ├── data/         Destinations and categories
│       ├── pages/        One file per page
│       └── utils/        Dates and trip logic
├── render.yaml        Settings for putting it online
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

## System architecture

TripMate is a client-server app. The React frontend gets all account data through the backend's REST API, and the backend is split into layers that each have one job. Only public things go straight to the browser: the place search, map images, airline logos and destination photos.

```mermaid
flowchart TB
  browser["React app in the browser"]

  subgraph backend["Backend: Node.js and Express"]
    direction TB
    guard["Global middleware<br/>security headers, rate limit, origin check"]
    routes["Routes<br/>one file per area"]
    checks["Route middleware<br/>login, validation, uploads"]
    controllers["Controllers<br/>request in, response out"]
    services["Services<br/>app logic and transactions"]
    clients["Clients in lib<br/>database, storage, AI, travel data"]
    guard --> routes --> checks --> controllers --> services --> clients
  end

  subgraph supabase["Supabase"]
    db[("PostgreSQL")]
    files[("Private file storage")]
  end

  ai["AI models<br/>Gemini, Groq"]
  travel["Travel data<br/>trivago, Kiwi.com, Open-Meteo, Photon"]

  browser -->|"JSON, HttpOnly cookies"| guard
  clients -->|Prisma| db
  clients --> files
  clients --> ai
  clients --> travel
  files -.->|"links that expire"| browser
```

**What happens when a trip is saved**

```mermaid
sequenceDiagram
  participant B as Browser
  participant M as Middleware
  participant C as Controller
  participant S as Service
  participant D as PostgreSQL
  B->>M: PUT /api/trips/:tripId with a login cookie
  M->>M: Rate limit, origin, login, Zod validation
  M->>C: Checked data and the user's id
  C->>S: Save this trip for this user
  S->>D: One transaction: trip, days, activities
  D-->>S: Saved, or everything undone
  S-->>C: The saved trip
  C-->>B: 200 with the trip, or a clear error
```

- **Errors** from any layer end in one error handler, so every error has the same shape.
- **Login** uses a short-lived JWT and a refresh token, both in HttpOnly, SameSite cookies.
- **Files** go through the backend, which checks their size and type. The browser then opens them with a private link that expires.
- **AI** never writes to the database. Its answers are checked against a schema first, and when one model is busy the next one answers.

## Database design

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "is logged in with"
    USERS ||--o{ TRIPS : plans
    USERS ||--o{ SAVED_PLACES : saves
    USERS ||--o{ AI_ITINERARIES : "asks AI for"
    AI_ITINERARIES |o--o{ ACTIVITIES : suggested
    USERS ||--o{ CHAT_MESSAGES : "chats with AI"
    USERS ||--o| TWO_FACTOR : "logs in with"
    TWO_FACTOR ||--o{ RECOVERY_CODES : has
    TRIPS ||--o{ DAYS : has
    TRIPS ||--o{ CHECKLIST_ITEMS : has
    TRIPS ||--o{ TRIP_NOTES : has
    USERS ||--o{ DOCUMENTS : keeps
    TRIPS ||--o{ DOCUMENTS : needs
    USERS ||--o{ MEMORIES : keeps
    TRIPS ||--o{ MEMORIES : has
    DAYS ||--o{ ACTIVITIES : has

    USERS {
        uuid id PK
        text name
        text email UK
        text password "bcrypt hash"
        text google_id UK
        timestamptz email_verified_at
        text avatar_url
        text home_city
        text about
        text travel_type
        text time_format
        text nationality
        text gender
        text passport_number "encrypted"
        text currency
        text time_zone
        boolean notify_trips
        boolean notify_documents
        boolean notify_to_dos
        timestamptz last_login_at
        timestamptz created_at
        timestamptz updated_at
    }
    TWO_FACTOR {
        uuid user_id PK, FK
        text secret "encrypted"
        timestamptz confirmed_at
        int last_step
    }
    RECOVERY_CODES {
        uuid user_id PK, FK
        text code_hash PK
    }
    SESSIONS {
        uuid id PK
        uuid user_id FK
        text token_hash UK
        timestamptz expires_at
        timestamptz created_at
    }
    SAVED_PLACES {
        uuid user_id PK, FK
        text place_id PK
        timestamptz created_at
    }
    AI_ITINERARIES {
        uuid id PK
        uuid user_id FK
        text place_name
        text country
        text travel_type
        text wishes
        date start_date
        date end_date
        jsonb days
        text model
        timestamptz created_at
    }
    CHAT_MESSAGES {
        uuid id PK
        uuid user_id FK
        text role
        text text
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
    CHECKLIST_ITEMS {
        uuid id PK
        uuid trip_id FK
        text label
        boolean is_done
        int position
    }
    DOCUMENTS {
        uuid id PK
        uuid user_id FK
        uuid trip_id FK
        text type
        text name
        text file_path UK
        text mime_type
        int size_bytes
        date expires_on
        timestamptz created_at
    }
    MEMORIES {
        uuid id PK
        uuid user_id FK
        uuid trip_id FK
        text file_path UK
        int size_bytes
        int width
        int height
        text caption
        date taken_on
        float latitude
        float longitude
        boolean is_favorite
        timestamptz created_at
    }
    TRIP_NOTES {
        uuid id PK
        uuid trip_id FK
        text kind
        text text
        boolean is_done
        boolean is_from_ai
        timestamptz created_at
    }
    ACTIVITIES {
        uuid id PK
        uuid day_id FK
        text category
        text title
        text time
        text notes
        int position
        uuid ai_itinerary_id FK
    }
```

- **Passwords** are stored only as bcrypt hashes, and the database refuses anything else. Session tokens are stored as hashes too.
- **Passport numbers and two-factor secrets** are encrypted with AES-256-GCM, using a key that only the backend has. The database refuses a passport number that is not encrypted. Recovery codes are stored as hashes, and each works once.
- **Foreign keys** use `ON DELETE CASCADE`, so deleting an account removes everything it owns. The link from an activity to its AI answer uses `ON DELETE SET NULL`, so the activity itself stays.
- **A composite foreign key** makes sure a document or photo always has the same owner as its trip.
- **Transactions** save a trip with its days and activities all together or not at all, and row locks keep two saves at once from mixing.
- **Check and unique constraints** protect the data even if the app has a bug.
- **Row level security** is on for every table, and only the backend can reach the app's data.

### Normalization

The tables follow third normal form (3NF), except where breaking it is worth it.

| Form | Rule | In TripMate |
| --- | --- | --- |
| 1NF | One value per column, no repeating groups | A trip's days and a day's activities are rows in `days` and `activities`, not lists inside `trips`. Saved places are rows in `saved_places`, not a list in `users`. |
| 2NF | Every column depends on the whole key | `saved_places` has a key of two columns, and `created_at` depends on both: this user saved this place. `recovery_codes` has nothing but its key. |
| 3NF | Columns depend on the key and nothing else | An activity stores only its `day_id`. Its date is in `days` and its owner in `trips`, so each fact has one place to change. |

Values that can be worked out are not stored: a trip's status, its number of days and the countdown come from its dates.

**Where it is denormalized on purpose**

- `ai_itineraries.days` is JSONB. It is a copy of what the AI answered, which is always read whole and never edited. Ideas the user keeps become normal rows in `activities`.
- `documents` and `memories` store `user_id`, although `trip_id` already leads to the owner. This checks the owner and lists all of a user's photos without a join. A composite foreign key, `(trip_id, user_id)` to `trips (id, user_id)`, makes the database refuse an owner that doesn't match the trip.
- `trips` keeps its own copy of the place name, country and coordinates. They come from an outside search, so a later change there can't alter a saved trip.

## How the assistant works

The assistant is a small LangGraph graph. The AI never touches the database: it says what should change, and the backend checks and saves it in one transaction.

```mermaid
flowchart LR
  question([Question]) --> think[Think]
  think -->|needs the weather| weather[Check weather] --> think
  think -->|needs hotels| hotels[Search trivago] --> think
  think -->|needs flights| flights[Search Kiwi.com] --> think
  think --> save[Check and save]
  save -->|refused, once| think
  save --> answer([Answer])
```

One question uses five AI calls at most, and usually one or two.

## Author

Built by [Gokul Reddy](https://github.com/GokulReddy05).

## Credits

Destination photos are from [Unsplash](https://unsplash.com), and the cover photos to choose from are by the contributors of [Wikimedia Commons](https://commons.wikimedia.org). Icons are from [Lucide](https://lucide.dev). Weather data is from [Open-Meteo](https://open-meteo.com).
