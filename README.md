# TripMate

**Plan. Organize. Remember.**

TripMate is a travel planner that brings your itinerary, trip countdown, travel documents and memories together in one place.

> **Status:** the frontend is working. The backend, login and AI features are in progress. See the [roadmap](#roadmap).

![TripMate home page with trip countdown](docs/screenshots/home.jpg)

## Features

- **Trip planner:** choose a destination, dates and travel type, build each day by hand, and see a live preview as you go.
- **Trip countdown:** the home page shows your next trip and how many days are left.
- **Trip checklist:** track your passport, visa, flights, packing and anything else you add.
- **Itinerary view:** see one day at a time, sorted by time, and jump to today during a trip.
- **Explore:** browse 21 destinations by style, region or season, and start planning from any of them.
- **Profile and settings:** saved places, trip totals, 12 or 24-hour time, and a download of your trips.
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
| Backend (in progress) | Node.js, Express, Prisma, Supabase |
| AI (planned) | Gemini API |
| Maps (planned) | Leaflet, OpenStreetMap |

## Getting started

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/GokulReddy05/TripMate.git
cd TripMate/frontend
npm install
npm run dev
```

Then open the address shown in the terminal, usually http://localhost:5173.

For now, trips are saved only in your browser, so no account or API key is needed.

### Other commands

Run these inside `frontend`:

| Command | What it does |
| --- | --- |
| `npm run build` | Creates a production build |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Checks the code for problems |

## Project structure

```
TripMate/
├── frontend/          React app
│   └── src/
│       ├── components/   Reusable UI, grouped by feature
│       ├── data/         Destinations and categories
│       ├── pages/        One file per page
│       └── utils/        Dates, storage and trip logic
├── backend/           Server setup (in progress)
└── docs/              Screenshots
```

## Roadmap

- [x] Trip planner, trips and itinerary
- [x] Home page with countdown and checklist
- [x] Explore, profile and settings
- [ ] Backend API, database and secure login
- [ ] AI-generated itineraries and travel assistant
- [ ] Hotel suggestions based on live availability
- [ ] Private storage for travel documents
- [ ] Memories page with photos pinned on a map

## Author

Built by [Gokul Reddy](https://github.com/GokulReddy05).

## Credits

Destination photos are from [Unsplash](https://unsplash.com). Icons are from [Lucide](https://lucide.dev).
