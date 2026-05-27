# Trading Journal — Frontend

React + TypeScript frontend for the Trading Journal app.

## Stack

- React 19, TypeScript 6
- Vite 8 (dev server + build)
- ESLint (with react-hooks and react-refresh plugins)

## Getting started

```bash
cd frontend
npm install
npm run dev        # starts at http://localhost:5173
```

## Available scripts

| Script | Description |
|---|---|
| `npm run dev` | Start dev server with HMR |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

## Project structure

```
frontend/
├── public/          # Static assets (favicon, icons)
├── src/
│   ├── main.tsx     # App entry point
│   ├── App.tsx      # Root component
│   ├── App.css
│   └── index.css
├── index.html
├── vite.config.ts
└── tsconfig*.json
```

## Backend

The API runs separately. See [`../backend/`](../backend/) for setup instructions.
