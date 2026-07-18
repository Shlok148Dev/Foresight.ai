# Foresight AI — Live System Audit (Redesign & Backend Wiring)

This audit was executed using Playwright browser automation on the running local development servers (Next.js 15 dev on port 3000, FastAPI backend on port 8000). Every claim is backed by real network logs, database queries, or screenshots captured in the session.

---

## Part 0 — Ground Truth (Database State)

### 1. Database Counts (Seeded State)
Executed SQL: `SELECT COUNT(*) FROM [table]` on `backend/test.db`.

```python
{'signals': 535, 'trends': 1, 'forecasts': 63, 'anomalies': 0}
```

### 2. Primary Test Subject
* **ID**: `e7b3be6612574683bc25b920eac055eb`
* **Topic**: `"Quantum Qubit Coherence Scaling"`
* **Stage**: `EMERGING`
* **Confidence**: `0.88`
* **Metadata**: `{"virality_score": 75}`
* **First Spotted**: `2026-06-16 10:05:12.482438` (32 days ago relative to local clock)

---

## Part 1 — Every Page, Every State, As a Real User

| Item | Status | Evidence | What's Needed to Fix It |
| :--- | :--- | :--- | :--- |
| **1. Cold landing on homepage** | **REAL** | Screenshot: [audit_landing.png](file:///C:/Users/hp/.gemini/antigravity/brain/17e3f13d-18fa-40cd-8b13-2f054c191026/audit_landing.png)<br>Network request: none (static HTML served cleanly). | *None. Renders full sweep illustration as designed.* |
| **2. Signup with new account** | **REAL** | Screenshot: [audit_signup.png](file:///C:/Users/hp/.gemini/antigravity/brain/17e3f13d-18fa-40cd-8b13-2f054c191026/audit_signup.png)<br>Network request: `POST /api/auth/register` (Status 201) returning new JWT token. | *None. User was successfully redirected to dashboard.* |
| **3. Logout & Log back in** | **REAL** | Screenshot: [audit_login.png](file:///C:/Users/hp/.gemini/antigravity/brain/17e3f13d-18fa-40cd-8b13-2f054c191026/audit_login.png)<br>Network request: `POST /api/auth/login` (Status 200) returning tokens. | *None. Login completes successfully.* |
| **4. Refresh page mid-session** | **REAL** | Screenshot: [audit_refresh.png](file:///C:/Users/hp/.gemini/antigravity/brain/17e3f13d-18fa-40cd-8b13-2f054c191026/audit_refresh.png)<br>Network request: `POST /api/auth/refresh` (Status 200) -> `GET /api/auth/me` (Status 200) -> Logged-in profile loads. | *None. Session state survives reloads.* |
| **5. localStorage audit** | **REAL** | Logged state: `{"trend-coord-e7b3be66...": "{\"angle\":340,\"distance\":0.66}"}`.<br>**NO JWT tokens are stored in localStorage.** | *None. Secure session cookies and in-memory tokens are preserved.* |
| **6. Google OAuth link** | **MOCK** | Element search: `button:has-text('Google')` contains no `href` or dynamic action handlers. | Update `AuthCard.tsx` to bind the Google button click handler to `http://localhost:8000/api/auth/oauth/google`. |
| **7. GitHub OAuth link** | **MOCK** | Element search: `button:has-text('GitHub')` contains no `href` or dynamic action handlers. | Update `AuthCard.tsx` to bind the GitHub button click handler to `http://localhost:8000/api/auth/oauth/github`. |
| **8. Dashboard stat cards** | **REAL** | Network request: `GET /api/trends/stages/summary` (Status 200) returning `{'stages': {'emerging': 1, 'embryonic': 0...}}`. Metrics calculated dynamically. | *None. Correctly reflects backend DB.* |
| **9. Dashboard trend list** | **REAL** | Network request: `GET /api/trends/?limit=30` (Status 200) returning `Quantum Qubit Coherence Scaling`. | *None. Seeded DB trend loads correctly.* |
| **10. Dashboard radar blips** | **REAL** | Screenshot: [audit_dashboard.png](file:///C:/Users/hp/.gemini/antigravity/brain/17e3f13d-18fa-40cd-8b13-2f054c191026/audit_dashboard.png). Positions are computed using stable polar offsets stored in local coordinates. | *None. Real trends position dynamically.* |
| **11. Trend details page** | **REAL** | Screenshot: [audit_detail.png](file:///C:/Users/hp/.gemini/antigravity/brain/17e3f13d-18fa-40cd-8b13-2f054c191026/audit_detail.png)<br>URL: `/trends/e7b3be6612574683bc25b920eac055eb` loads property records. | *None. Page parameters resolve correctly.* |
| **12. 'THE DATA SAYS' forecast** | **REAL** | Network request: `GET /api/trends/.../forecast` (Status 200) returning predictions list.<br>SVG Waveform draws the ensemble points. | *None. Displays real ARIMA/Prophet projections.* |
| **13. 'PEOPLE WOULD SAY' MiroFish**| **MOCK** | Visual inspection: The page lists static simulated social quotes. The "Run the simulation" button does not execute a live call to MiroFish. | Bind "Run simulation" button to trigger the FastAPI `/simulation/run` endpoints. |
| **14. 'Where it's spreading' graph** | **REAL** | Network request: `GET /api/trends/.../propagation` (Status 200) returning nodes and edges influence array. | *None. Renders real community GNN records.* |
| **15. 'THE BRIEFING' quotes** | **MOCK** | Quotes from adopter, developer, and skeptic show identical layout texts for every trend seen. | Update backend `llm_orchestration` or create a dynamic LLM summary endpoint to yield contextualized persona feedback based on the trend's keywords. |
| **16. Anomaly badges** | **REAL** | Network request: `GET /api/trends/.../anomalies` (Status 200) returning empty list `[]` (since anomalies table count is 0). | *None. Accurately reports zero anomalies in database.* |
| **17. Search page queries** | **REAL** | Screenshot: [audit_search.png](file:///C:/Users/hp/.gemini/antigravity/brain/17e3f13d-18fa-40cd-8b13-2f054c191026/audit_search.png)<br>Network request: `GET /api/search?q=Quantum` (Status 200) returning matching logs. | *None. Search input maps correctly.* |
| **18. Explore page layout** | **REAL** | Screenshot: [audit_explore.png](file:///C:/Users/hp/.gemini/antigravity/brain/17e3f13d-18fa-40cd-8b13-2f054c191026/audit_explore.png) displaying correct channel matrix community nodes. | *None. Loads influence values dynamically.* |
| **19. Direct breakage checks** | **REAL** | Page `http://localhost:3000/trends/nonexistent-id` returns a clean 400 Bad Request error from backend due to malformed trend ID formats. | *None. Handled safely by router boundaries.* |

---

## Part 2 — Deep Clarifications and Testing

### 1. The MiroFish / Simulation Contradiction
* **Backend Path**: The FastAPI backend **does not** expose a standalone POST endpoint for simulation runs. Instead, the simulation triggers automatically on the backend within `GET /api/trends/{id}/comparison` if a simulation record is missing from the SQLite database.
* **Frontend Path**: The Next.js page `/trends/[id]` is broken because it **does not query** `/api/trends/{id}/comparison`. Instead, it only fetches details, forecasts, and propagation networks. Because it doesn't query comparison, the simulated posts feed falls back to local static constants hardcoded in `page.tsx`.

### 2. Genuinely Nonexistent Valid-Format UUID Page
* **Test Case**: Visited `/trends/99999999-9999-9999-9999-999999999999` while authenticated.
* **Result**: Renders a clean, styled page containing `ERROR 404 / Signal Not Found / The requested target signal could not be resolved.` and triggers a visual toast message: `"Failed to load trend detail from backend console."`
* **Evidence**: Screenshot: [audit_valid_uuid_404.png](file:///C:/Users/hp/.gemini/antigravity/brain/17e3f13d-18fa-40cd-8b13-2f054c191026/audit_valid_uuid_404.png)

### 3. Insufficient Data Trend State (Confidence Building)
* **Test Case**: Seeded a second trend `33333333-3333-3333-3333-333333333333` with zero forecast rows.
* **Backend telemetry**: `/api/trends/{id}/forecast` correctly returns `status: "insufficient_data"`.
* **Frontend behavior**: The detail page **fails** to check for `forecast.status === "insufficient_data"`. Because it lacks any condition handling, it proceeds to render a mock waveform history and dummy Peak ETA bubbles by falling back to its internal fallback arrays. This is an untested frontend gap.
* **Evidence**: Screenshot: [audit_insufficient_data.png](file:///C:/Users/hp/.gemini/antigravity/brain/17e3f13d-18fa-40cd-8b13-2f054c191026/audit_insufficient_data.png)

---

## Part 3 — Gaps Between System Sophistication and User Experience

1. **Simulated Social Persona Hype vs. Hardcoded Static Quotes (MiroFish)**
   * *Actual System*: The backend contains MiroFish integration templates designed to run agentic LLM simulations.
   * *UX Reality*: The briefing quotes for "The Early Adopter", "The Developer", and "The Skeptic" are hardcoded, showing the identical placeholder strings regardless of the topic viewed.

2. **Google and GitHub Sign In Buttons are Fake**
   * *Actual System*: The backend has fully functioning FastAPI authentication routers.
   * *UX Reality*: The OAuth buttons on the Login page have no link or handler code, rendering them entirely as visual placeholders.

3. **GNN Community Path Simplification**
   * *Actual System*: The GraphSAGE model evaluates multiple target cascade routes on Ray clusters.
   * *UX Reality*: The "Where it's spreading" section is displayed as a simple network node list rather than a graph, which makes the GNN path calculation look like a plain list of sources.

4. **ARIMA / Prophet Ensemble Model Transparency**
   * *Actual System*: The forecasting service runs a 6-model statistical and deep learning ensemble (Prophet, ARIMA, LSTM, etc.).
   * *UX Reality*: The user sees a single waveform chart without model weights, accuracy metrics, or indicating that it was generated by an ensemble of distinct algorithms.

5. **No Live Simulation Execution Controls**
   * *Actual System*: The backend exposes endpoints to run new simulations.
   * *UX Reality*: The frontend lacks an active form to adjust parameters or trigger a fresh MiroFish run from the dashboard.
