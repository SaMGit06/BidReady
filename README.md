# BidReady

**Understand. Prepare. BidReady.**

An AI-powered tender intelligence platform for Indian MSMEs and first-time government tender bidders. Upload a government tender PDF, extract requirements with page citations using Live AI, compare them against your MSME Business Profile, and prepare with an interactive readiness checklist.

## Features

- **PDF Upload & Text Extraction**: Client-side PDF validation (`%PDF-` header, 50 MB limit) and page-by-page text extraction using `pdfjs-dist`, plus a built-in GeM tender sample PDF (`public/Sample_GeM_LED_StreetLights_Tender.pdf`).
- **Live AI Tender Analysis**: Server-side chunked extraction (`/api/analyze`) and readiness assessment (`/api/readiness`) supporting Google Gemini (`GEMINI_API_KEY`) and OpenAI-compatible APIs (`OPENAI_API_KEY`). API keys are kept strictly on the Node backend.
- **Readiness Assessment**: Separates Document Facts (with source PDF page citations), User-Provided Business Profile data, and AI/Profile assessments across `GREEN — Evidence Found`, `RED — Evidence Missing`, and `AMBER — Needs Verification`.
- **Preparation Checklist & Documents Vault**: Locally persisted (`localStorage`) bid checklists, MSME Business Profile, and missing document tracking.
- **Light & Dark Themes**: Complete Light and Dark modes with system preference detection and `localStorage` persistence.

## Setup & Run

1. Install dependencies:

```bash
npm install
```

2. Configure server-side environment variables by copying `.env.example` to `.env`:

```env
GEMINI_API_KEY=your_server_key_here
GEMINI_MODEL=gemini-3.5-flash-lite

# Or OpenAI-compatible:
OPENAI_API_KEY=your_server_key_here
OPENAI_MODEL=gpt-4o-mini
```

3. Start development server (Vite + `/api/*` backend middleware):

```bash
npm run dev
```

4. Build and serve for production:

```bash
npm run build
npm start
```
