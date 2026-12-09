# PINLOGIC — Discover. Create. Inspire.

A full-stack Pinterest-inspired visual discovery and board curation platform built with **HTML5, CSS3 (Glassmorphism UI), Vanilla JavaScript, Node.js, Express, and SQLite**.

---

## Features

- **Authentication & Sessions:** Signup, login, logout, validation, `bcryptjs` password hashing, and `HttpOnly` JWT session cookies.
- **Homepage Masonry Feed:** Responsive Pinterest-style staggered masonry grid, live search bar with autocomplete, Home/Trending sort, quick category filters, Like, and Save to Board.
- **Explore Categories:** Browse and filter across all 9 categories (`Fashion`, `Art`, `Food`, `Travel`, `Interior Design`, `Photography`, `Technology`, `DIY and Crafts`, `Nature`).
- **Create, Edit & Delete Pins:** Drag-and-drop image upload (`PNG`, `JPG`, `WEBP`, `GIF` up to 8 MB), title, description, category, and tags.
- **Boards Management:** Create, edit, and delete personal boards; save/remove pins; collage preview thumbnails; dedicated board view.
- **Creator Profiles:** Profile photograph upload/removal, username and bio editing, plus Created Pins, Saved Pins, and Personal Boards tabs.
- **Light & Dark Themes:** Persistent frosted-glass theme switcher.

---

## Project Structure

```text
pinlogic_project/
├── backend/
│   ├── config/env.js         # Environment config & official categories
│   ├── db/
│   │   ├── database.js       # SQLite schema & connection (node:sqlite)
│   │   ├── pinQueries.js     # Shared pin hydration & tag helpers
│   │   ├── seed.js           # Sample creator accounts, pins & boards seeder
│   │   └── seedArtworks.js   # Local editorial artwork generator
│   ├── middleware/
│   │   ├── auth.js           # JWT cookie/bearer authentication
│   │   └── upload.js         # Multer v2 image upload & safe cleanup
│   ├── routes/
│   │   ├── auth.js           # Signup, login, logout, session check
│   │   ├── pins.js           # Feed, search, suggest, CRUD, like toggle
│   │   ├── boards.js         # Board CRUD & save/remove pins
│   │   └── profile.js        # Profile read & edit + avatar upload
│   └── server.js             # Express app entry point
├── frontend/
│   ├── css/style.css         # Glassmorphism design system & responsive grid
│   ├── js/                   # Modular page controllers & API client
│   ├── index.html            # Homepage masonry feed
│   ├── explore.html          # 9-category explorer
│   ├── create.html           # Create & edit pin form
│   ├── boards.html           # Personal boards manager
│   ├── board.html            # Single board detail view
│   ├── pin.html              # Pin detail & related pins
│   ├── profile.html          # Profile, edit profile & tabs
│   ├── signup.html           # Account registration
│   └── login.html            # Account sign-in
├── tests/
│   └── api.test.js           # End-to-end REST API & upload test suite
├── uploads/                  # Uploaded pin images & avatars
├── .env.example
├── render.yaml
└── package.json
```

---

## Getting Started

### Prerequisites
- **Node.js 22+** (tested on Node.js 24 LTS with built-in `node:sqlite`)

### Setup & Run
1. Install dependencies:
   ```bash
   npm install
   ```
2. *(Optional)* Copy `.env.example` to `.env` and customize `JWT_SECRET` or `PORT`.
3. Start the server:
   ```bash
   npm start
   ```
4. Open **`http://localhost:3000`** in your browser.

### Run Automated Tests
```bash
npm test
```
