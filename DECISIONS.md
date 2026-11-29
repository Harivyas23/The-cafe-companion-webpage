# Architecture & Product Decisions (`DECISIONS.md`)

## 1. Google Cloud Run (Scale-to-Zero) for Unified Full-Stack Hosting
- **Decision**: Deploy both the React/Vite SPA and Express API backend (`server.ts`) inside a single Cloud Run service (`asia-south1`, `min-instances = 0`) on port 3000.
- **Why**: Keeps idle hosting cost at **$0.00**, ensures clean SPA fallback for deep Table QR routes (`/table/4`, `/barista`, `/manager`), and keeps `GEMINI_API_KEY` strictly isolated on the server.

## 2. Cloud Firestore Native over Cloud SQL
- **Decision**: Use **Cloud Firestore Native** (provisioned in `the-cafe-companion-516205`) instead of Cloud SQL.
- **Why**: Cloud SQL incurs continuous hourly instance/storage charges that can exceed the **$5 USD/month hard budget cap**, whereas Firestore Native offers a generous free tier (50k reads / 20k writes daily), `$0` idle cost, and built-in real-time `onSnapshot` listeners required for instant Patron `/table/4` ↔ Barista `/barista` KDS synchronization.

## 3. Server-Side Gemini 2.5 Flash (`@google/genai`) with Rate Limiting
- **Decision**: Run all AI calls exclusively inside Express routes (`/api/sommelier` and `/api/reviews/analyze`) using `gemini-2.5-flash`, `maxOutputTokens: 500`, `thinkingConfig: { thinkingBudget: 0 }`, and strict JSON `responseSchema`.
- **Why**: Prevents API key leakage in client bundles, guarantees structured UI rendering without brittle markdown parsing, protects credits via an in-memory **15 requests/hour/IP** sliding-window rate limiter, and neutralizes prompt-injection payloads via input sanitization and `<untrusted_*>` XML delimiters.

## 4. Zero-Login Public Patron Access + Open Role Switcher
- **Decision**: Keep `/` and `/table/:id` publicly accessible with zero login wall and provide a top-bar segmented role switcher (`Table 4` | `Barista KDS` | `Manager`).
- **Why**: Patrons scanning a physical table QR in a cafe drop off immediately if forced to register; meanwhile, an open role switcher lets stakeholders test the entire end-to-end Patron → Barista → Manager loop from one public Cloud Run URL.

## 5. Simulated UPI Checkout & Mandatory Confirmation Modals
- **Decision**: Use a clearly labeled **Simulated UPI Checkout** (zero card/UPI PIN collection) plus explicit confirmation dialogs before submitting orders or publishing drafted review replies.
- **Why**: Eliminates PCI/payment compliance risk for an MVP while preventing accidental order submissions or unintended public review replies.
