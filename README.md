# Auth Fullstack Application

A full-stack authentication and real-time chat application built with React, Node.js, Express, MongoDB, and Socket.IO.

The project includes user authentication, real-time messaging, conversation management, and automated testing.

## Tech Stack

### Frontend
- React 19
- Vite
- React Router
- Axios
- Socket.IO Client

### Backend
- Node.js
- Express 5
- MongoDB
- Mongoose
- JWT authentication
- bcrypt
- Socket.IO

### Testing
- Jest
- Supertest
- Socket.IO Client
- Playwright
- k6
- GitHub Actions

## Project Structure

```text
auth-fullstack/
├── auth-backend/
│   ├── Dockerfile
│   ├── package.json
│   └── ...
├── auth-frontend/
│   ├── package.json
│   └── ...
├── load-tests/
│   └── auth-load.js
├── package.json
└── README.md
```

## Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/) (Node.js 24 recommended)
- npm
- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

## 1. Clone the repository

```bash
git clone https://github.com/armineisrayelyan/auth-fullstack.git
cd auth-fullstack
```

## 2. Start MongoDB

This project uses MongoDB.

Start a MongoDB 6 container:

```bash
docker run -d \
  --name mongo \
  -p 27017:27017 \
  mongo:6
```

If you already have a container named `mongo`, start it instead:

```bash
docker start mongo
```

Check that it is running:

```bash
docker ps
```

## 3. Set up the backend

Open a terminal in the backend directory:

```bash
cd auth-backend
npm install
```

Create a `.env` file inside `auth-backend`:

```env
MONGO_URI=mongodb://localhost:27017/auth_demo
ACCESS_TOKEN_SECRET=your_access_token_secret
REFRESH_TOKEN_SECRET=your_refresh_token_secret
ACCESS_TOKEN_EXPIRES=15m
REFRESH_TOKEN_EXPIRES=7d
```

Replace the example secrets with your own values.

Start the backend:

```bash
npm run dev
```

The backend should be available at:

```text
http://localhost:3000
```

Keep this terminal running.

## 4. Set up the frontend

Open another terminal and navigate to the frontend directory:

```bash
cd auth-frontend
npm install
```

Start the frontend:

```bash
npm run dev
```

Open the application in your browser:

```text
http://localhost:5173
```

The frontend communicates with the backend running on port `3000`.

## 5. Running backend tests

The backend tests use a separate test environment.

Inside `auth-backend`, create a `.env.test` file:

```env
PORT=3001
MONGO_URI=mongodb://localhost:27017/auth_demo_test
ACCESS_TOKEN_SECRET=testsecret
REFRESH_TOKEN_SECRET=testrefreshsecret
ACCESS_TOKEN_EXPIRES=15m
REFRESH_TOKEN_EXPIRES=7d
```

Run the backend tests:

```bash
npm test
```

The tests are executed using Jest and Supertest, with Socket.IO Client used for WebSocket integration tests.

**Important:** Keep the test database separate from your development database.

## 6. Running frontend tests

Playwright is included as a frontend development dependency.

If the Playwright test configuration and test files are present, install the required browsers:

```bash
npx playwright install
```

Run the tests:

```bash
npx playwright test
```

## 7. Running load tests

The project includes k6 load tests for authentication endpoints.

Make sure [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) is installed.

From the project root, run:

```bash
npm install
npm run test:load
```

## 8. Additional commands

### Backend

| Command | Description |
|---|---|
| `npm run dev` | Start backend in development mode |
| `npm start` | Start backend |
| `npm test` | Run backend tests |
| `npm run lint` | Run ESLint |

### Frontend

| Command | Description |
|---|---|
| `npm run dev` | Start frontend development server |
| `npm run build` | Build frontend for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |

## Notes

- MongoDB must be running before starting the backend.
- The backend and frontend run as separate applications during local development.
- Development and test databases should remain separate.
- Never commit `.env` or other files containing private credentials.
