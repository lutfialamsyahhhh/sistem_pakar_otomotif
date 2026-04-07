# Sistem Pakar Otomotif

Proyek ini menggunakan arsitektur terpisah:

- `client/`: React + Vite untuk antarmuka konsultasi
- `server/`: Node.js + Express untuk API, sesi konsultasi, basis pengetahuan, dan inference engine

## Menjalankan

1. Install dependency pada masing-masing folder:
   - `cd server && npm install`
   - `cd client && npm install`
2. Jalankan backend:
   - `npm run dev`
3. Jalankan frontend:
   - `npm run dev`

## Variabel lingkungan

- `server/.env`
  - `PORT=4000`
  - `CLIENT_ORIGIN=http://localhost:5173`
  - `SESSION_TTL_MINUTES=30`
- `client/.env`
  - `VITE_API_BASE_URL=http://localhost:4000/api`

## Struktur

```text
client/
  index.html
  package.json
  vite.config.js
  src/
    main.jsx
    App.jsx
    api/
      consultationApi.js
    components/
      ConsultationContainer.jsx
      GoalSelector.jsx
      QuestionCard.jsx
      ReasoningTrace.jsx
      ResultPanel.jsx
    styles/
      app.css
server/
  package.json
  src/
    app.js
    index.js
    config/
      knowledgeBase.js
    data/
      rules.json
      rules.schema.json
    routes/
      consultationRoutes.js
    services/
      inferenceEngine.js
      sessionStore.js
```
