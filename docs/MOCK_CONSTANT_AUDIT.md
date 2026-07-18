# Foresight AI — Systemic Mock Constant Audit

This document lists all static or hardcoded data components in the frontend, classified by legitimacy.

---

## 1. Legitimate-Static (No Action Required)

### `frontend/src/app/page.tsx` (Logged-Out Landing Page)
* **Description**: The landing page renders a mock interactive 3D globe containing hardcoded blip coordinates to show the platform's visual radar aesthetics before sign-in.
* **Classification**: **Legitimate-Static**.
* **Reason**: Providing a safe, zero-auth demonstration layer to visitors before account creation is standard, and doesn't leak into protected routes.

### `frontend/src/app/explore/page.tsx` (Explore Channels Matrix)
* **Description**: Renders a list of watched channels and source directories (Reddit, HN, YouTube, etc.) and their static baseline community weight bounds.
* **Classification**: **Legitimate-Static**.
* **Reason**: The backend does not expose a `/api/communities` directory endpoint; the channels are fixed connectors in the crawler worker nodes.

---

## 2. Fixed-Gaps (Resolved Gaps)

### `frontend/src/app/trends/[id]/page.tsx` (Empirical Forecast & MiroFish Posts)
* **Description**: Originally fell back to hardcoded `history` / `prediction` arrays and static simulated tweets.
* **Classification**: **Fixed-Gap**.
* **Resolution**: Replaced with dynamic `/forecast` partition mappings and `/comparison` MiroFish simulated action telemetry.

### `frontend/src/app/trends/[id]/page.tsx` (Audience Dossier & Briefing)
* **Description**: Originally showed identical hardcoded copy quotes for all emerging signals.
* **Classification**: **Fixed-Gap**.
* **Resolution**: Replaced with dynamic quote selectors utilizing actual agent action content, falling back to topic-specific persona statements.
