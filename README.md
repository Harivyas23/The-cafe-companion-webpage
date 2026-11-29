# The Cafe Companion — Kilpauk Roastery

A cloud-native, mobile-first specialty cafe companion and operations platform modeled for **Kilpauk Roastery (Chennai, India, ₹ INR)** and built on **Google Cloud**.

## What It Solves
1. **Skip-the-Queue Table QR (`/table/:id`, e.g. `/table/4`)**: Patrons scan a table QR to bypass counter queues, customize artisanal brews and bakes (milk, roast, sweetness, add-ons), and submit orders via a clearly labeled **Simulated UPI Checkout** directly to a live Barista KDS with real-time `Queued → Brewing → Ready` status tracking.
2. **Live Crowd, Seat & Plug-Point Radar (`/`)**: Traffic-light busyness meter (`Green / Yellow / Red`), counter wait estimate, open plug-point count, fiber Wi-Fi Mbps, ambient sound dB, and an interactive Tables 1–12 floor map.
3. **Smart 2-Hour Dwell-Time & Focus Companion**: Solves table camping politely without confrontation. Table focus sessions automatically unlock a **20% "Second Sip" refill discount voucher** at 85 minutes (with a **"Demo Fast-Forward to 85 min"** button) while dispatching a complimentary water-refill prompt to the Barista KDS.
4. **Dual Gemini 2.5 Flash AI Engine**:
   - **Patron AI Sommelier (`POST /api/sommelier`)**: Pairs Kilpauk Roastery menu items by mood, flavor profile, dietary preference, and ₹ budget.
   - **Manager Review Copilot (`/manager`, `POST /api/reviews/analyze`)**: Classifies Google Maps reviews across 5 store pillars (*Coffee, Speed, Ambience, Amenities, Staff*), flags recurring operational issues, and drafts warm on-brand replies with a publish confirmation modal.

## Google Cloud Architecture
- **Google Cloud Run (`asia-south1`, Mumbai)**: Hosts the unified React + TypeScript + Express container (`min-instances = 0`, `$0` idle cost, public unauthenticated access).
- **Cloud Firestore Native (`the-cafe-companion-516205`)**: Real-time cross-device sync for `crowd_status`, `orders`, `dwell_sessions`, and `reviews` with schema-validated `firestore.rules`.
- **Gemini 2.5 Flash API (`@google/genai`)**: Server-side only (`process.env.GEMINI_API_KEY` never shipped to browser bundles), strict JSON `responseSchema`, `maxOutputTokens: 500`, input sanitization + prompt-injection delimiters, and **15 AI requests/hour/IP** rate limiting.

## Routes
- `/` — Live Crowd, Seat & Plug-Point Radar + Table 1–12 QR Directory
- `/table/:id` — Table QR Menu, Brew Customization, Simulated UPI Checkout, AI Sommelier & 2-Hour Focus Companion
- `/barista` — Live Barista Kitchen Display System (`Queued → Brewing → Ready` + 85-min Water Refill Prompts)
- `/manager` — Live Crowd Radar Controls & Gemini 2.5 Flash 5-Pillar Review Copilot

## Monthly Budget Guardrails (< $5 USD / month)
- Cloud Run configured to scale to zero (`min-instances = 0`)
- Cloud Firestore Native free tier (50k reads, 20k writes/day)
- Gemini 2.5 Flash capped at `maxOutputTokens: 500` with 15 req/hr/IP server-side rate limiting
- Cloud SQL intentionally omitted (see `DECISIONS.md`)
