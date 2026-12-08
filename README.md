# Nightshift Studio

Nightshift Studio is a monorepo containing a FastAPI backend and the Figma Make
React frontend.

## Prerequisites

- Python 3.10 or newer
- Node.js and npm
- GNU Make

## Set up the backend

From the repository root, create and activate a virtual environment, then install
the backend dependencies:

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
```

On macOS or Linux, activate it with:

```sh
source backend/.venv/bin/activate
```

## Run and test

Run the backend tests:

```sh
make backend-test
```

Start the backend API at `http://localhost:8000`:

```sh
make backend-run
```

Install frontend dependencies, then start the Vite development server:

```sh
make frontend-install
make frontend-run
```

Create a production frontend build:

```sh
make frontend-build
```

## Configure the frontend API

Copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_API_URL` and,
if the backend requires authentication, `VITE_API_KEY`. Restart the Vite server
after changing these values. `VITE_API_KEY` is included in browser code, so use
only a public client key; never put a secret server credential there.

The backend uses simulated video production and publishing by default. Optional
backend settings are documented in [backend/README.md](backend/README.md); keep
local environment files and credentials out of version control.
