# cohort-10-mern-18826-alvina

Cohort 10 — MERN (NodeJS + ReactJS) assignment for Alvina Rahim Jiwani.

# Notes App

A full-stack notes application built for the 10Pearls assignment. Users can sign up, log in, and manage their personal notes with rich text formatting.

**Stack:** Node.js, Express, PostgreSQL, React (Vite), Tailwind CSS

## Features

- **Authentication:** Register, log in, log out, and access a profile endpoint using JWT.
- Passwords are hashed using bcrypt.
- Logging out revokes the token on the server, so it cannot be used again.
- **Notes:** Create, read, update, and delete notes. Every note belongs to the logged-in user.
- **Rich text editor (Tiptap):** Bold, italic, underline, strikethrough, headings, lists, quotes, code, and links.
- **Safe HTML:** Note content is sanitized on the server using `sanitize-html` and again in the browser using `DOMPurify`.
- **Validation:** Request validation using `zod` on the server, with matching checks in the forms.
- **Logging:** Structured logs using Pino for requests, errors, and user activity.
- **Global error handling:** A single middleware handles errors, returns clear JSON responses, and logs them.
- **Tests:** Backend unit tests using Mocha, Chai, and Sinon (the database is mocked).
- **Code quality:** SonarQube analysis.

## Project Structure

```text
.
├── backend/
│   ├── schema.sql              # Database tables
│   ├── src/
│   │   ├── config/             # Database pool and logger
│   │   ├── controllers/        # Request handling and validation
│   │   ├── middlewares/        # JWT check and global error handler
│   │   ├── repositories/       # SQL queries only
│   │   ├── routes/
│   │   ├── services/           # Business logic
│   │   ├── app.js
│   │   └── server.js
│   └── test/                   # Mocha tests
│
├── frontend/
│   └── src/
│       ├── api/                # Calls to the backend
│       ├── components/
│       ├── context/             # Logged-in user state
│       ├── hooks/
│       ├── pages/
│       └── utils/
```

The backend is split into layers:

**routes → controller → service → repository → database**

Each layer has one job, which keeps the code easy to test and maintain.

## Getting Started

### Requirements

- Node.js 22.18 or newer (22.x), or 24.11 or newer
- PostgreSQL (a recent version)

## Running the tests

### Frontend (Jest + React Testing Library)

```bash
cd frontend
npm install
npm test                 # run all tests
npm test -- --coverage   # run with coverage (report in frontend/coverage)
npm test -- NotesSection # run one test file
cd ..
```

Tests live in `frontend/test/`, grouped by `api`, `components`, `context`, `hooks` and `utils`. They use a mocked `fetch`, so the backend does not need to be running.

### Backend (Mocha + Chai)

```bash
cd backend
npm install
npm test
cd ..
```

### 1. Database

Create an empty database, then run the SQL file:

```bash
psql -U <your_user> -d <your_database> -f backend/schema.sql
```

This creates the `users`, `revoked_tokens`, and `notes` tables.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
cd ..
```

Fill in the required values in `backend/.env`.

| Variable | Description |
|---|---|
| `PORT` | Port of the API (default: `5000`) |
| `NODE_ENV` | `development` or `production` |
| `LOG_LEVEL` | Pino log level, for example `info` |
| `DB_HOST`, `DB_PORT` | PostgreSQL host and port |
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | PostgreSQL login and database name |
| `JWT_SECRET` | Long random secret used to sign tokens. The server will not start without it. |

Create a secret using:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Start the backend:

```bash
cd backend
npm run dev
```

Backend URL: [http://localhost:5000](http://localhost:5000)

### 3. Frontend

Open another terminal:

```bash
cd frontend
npm install
cp .env.example .env
```

Configure the following variable in `frontend/.env`:

| Variable | Description |
|---|---|
| `VITE_API_URL` | Address of the backend, for example `http://localhost:5000` |

Start the frontend:

```bash
npm run dev
```

Frontend URL: [http://localhost:5173](http://localhost:5173)

## API

All note routes require the following header:

```http
Authorization: Bearer <token>
```

| Method | Route | Description |
|---|---|---|
| POST | `/auth/register` | Create an account and get a token |
| POST | `/auth/login` | Log in and get a token |
| POST | `/auth/logout` | Revoke the current token |
| GET | `/auth/me` | Profile of the logged-in user |
| GET | `/notes?limit=20&offset=0` | List your notes (newest first) |
| POST | `/notes` | Create a note (`title`, `content`) |
| GET | `/notes/:id` | Get one note |
| PUT | `/notes/:id` | Update a note |
| DELETE | `/notes/:id` | Delete a note |

Errors are returned as JSON, for example:

```json
{
  "message": "Validation failed",
  "errors": ["title is required"]
}
```

## Tests

**Backend** (Mocha, Chai, Sinon, c8):

```bash
cd backend
npm test
npm run test:coverage
cd ..
```

### Frontend Tests (Jest + React Testing Library)

```bash
cd frontend
npm test
npm test -- --coverage
cd ..
```

The tests do not need a database or an `.env` file because the database layer is mocked.

## Code Quality (SonarQube)

1. Run the backend tests with coverage:

   ```bash
   cd backend
   npm run test:coverage
   cd ..
   ```

   This creates `backend/coverage/lcov.info`.

2. Run the scanner using the settings in `sonar-project.properties`.

3. Pass the token through an environment variable (`SONAR_TOKEN`).

4. Never commit your SonarQube token to the repository.

![alt text](<Screenshot 2026-12-21 174655.png>)

## Security Notes

- SQL uses placeholders (`$1`, `$2`), so user input is never directly added to a query.
- Every note query includes the user ID, so users cannot read or change each other's notes.
- Login returns the same message for an incorrect email and an incorrect password.
- The user ID comes from the verified token, never from the request body.
- Server errors (500) never show their actual message to the user; they are only written to the log.