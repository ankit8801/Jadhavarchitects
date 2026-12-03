<div align="center">

# Parallel Paths

### A full-stack architectural portfolio with a headless CMS — built for the modern web.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?style=for-the-badge&logo=vercel)](https://paragjadhavarchitect-portfolio.vercel.app)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)](https://react.dev)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?style=for-the-badge&logo=firebase)](https://firebase.google.com)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite)](https://vite.dev)

</div>

---

## Overview

**Parallel Paths** is a production-deployed portfolio platform for architect **Parag Jadhav**. It combines a visually immersive public-facing site with a fully functional, auth-protected Content Management System — enabling real-time project publishing, page asset management, and client inquiry tracking, all without touching the codebase after deployment.

> **Live Site →** [paragjadhavarchitect-portfolio.vercel.app](https://paragjadhavarchitect-portfolio.vercel.app)

---

## The Problem

Static portfolio sites break when they need to change. Every project update, image swap, or new inquiry meant either digging into code or paying for a heavyweight CMS. Architects need a system that feels premium to clients and effortless to manage — simultaneously.

## The Solution

A JAMstack architecture where the public site is a fast, animated React SPA backed by Firebase Firestore as a real-time database. A  `/admin` route serves as the full CMS — no third-party dashboard, no plugins, no vendor lock-in.

---

## Features

### Public Site
- **Animated Hero** — Full-viewport entry with Framer Motion stagger animations and a dynamically fetched hero image from Firestore
- **Interactive Gallery** — `CardStack` component with drag-to-navigate, auto-advance, depth/tilt effects, and dot-navigation
- **Project Detail Pages** — Dynamic routes (`/gallery/:id`) rendering per-project: featured image, philosophy, spec sheet, multi-image Bento grid, and optional embeddable Spline 3D model
- **About Page** — Dual-theme (dark + light) editorial layout with Firestore-managed portrait and philosophy images
- **Services Page** — Animated stats counter and a live-updatable floating architectural model image
- **Contact Form** — Submissions written directly to Firestore `contacts` collection; custom animated dropdown for project type selection
- **SEO** — Per-route `<title>` and `<meta description>` managed via `react-helmet-async`; admin panel excluded via `noindex`
- **Performance** — All pages lazy-loaded via `React.lazy` + `Suspense`; images use `loading="lazy"` and `decoding="async"`

### Admin CMS (`/admin`)
- **Firebase Auth** — Email/password authentication; session persists via `onAuthStateChanged`; back-button access blocked on logout
- **Project Management** — Full CRUD: create, update, delete projects with multi-image upload, category, subtitle, materials, location, scale, completion date, and Spline 3D URL
- **In-Browser Image Cropping** — `react-easy-crop` integration with canvas blob generation before upload
- **External Image Hosting** — Crops uploaded to ImgBB API; CDN URLs stored in Firestore (keeps Firebase Storage quota free)
- **Page Content Control** — Live update of Home hero, Services model, and three About page images — all without redeployment
- **Inquiry Inbox** — View all contact form submissions with sender, email, message preview, and timestamp

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | React 19 + TanStack Start (Vite 8, Nitro) |
| **Routing** | TanStack Router (file-based, `src/routes/`) |
| **Animation** | Framer Motion |
| **Styling** | Tailwind CSS v4 |
| **Backend** | Brick (`@brickkit/effect`), mounted in-process in the Start server |
| **Database** | PostgreSQL (Neon) via Drizzle |
| **Auth** | Better Auth (email/password) |
| **Object Storage** | S3-compatible (Backblaze B2) |
| **SEO** | react-helmet-async |
| **Icons** | Material Symbols (Google), Lucide React |
| **Image Cropping** | react-easy-crop |
| **Deployment** | Docker (Bun) or Vercel (Nitro preset) |

---

## Architecture

```
Browser (React SPA)
    │
    ├── Public Routes           → Reads from Firestore (projects, settings)
    │       ├── /               → Home (hero image from settings)
    │       ├── /gallery        → CardStack (live Firestore data)
    │       ├── /gallery/:id    → ProjectDetails (single doc fetch)
    │       ├── /services       → Services (model image from settings)
    │       ├── /about          → About (portrait + philosophy from settings)
    │       └── /contact        → Contact (writes to contacts collection)
    │
    └── Protected Route
            └── /admin          → Admin CMS (Firebase Auth gate)
                    ├── Project CRUD  → Firestore + ImgBB API
                    ├── Image Upload  → react-easy-crop → ImgBB → Firestore
                    └── Inbox View    → Reads contacts collection

Firebase Firestore Collections:
    ├── projects/   { title, subtitle, category, philosophy, images[], mainImage,
    │                 location, scale, completion, materials, splineUrl, createdAt }
    ├── settings/   { homeHero, servicesModel, aboutPortrait, aboutPhilosophy,
    │                 aboutResilience }
    └── contacts/   { name, email, message, createdAt }
```

**Key design decisions:**
- All-client-side rendering keeps the infrastructure cost at $0 — no backend server required
- ImgBB for image storage eliminates Firebase Storage egress costs while maintaining a CDN
- Firestore Security Rules enforce auth on all writes; public reads only where necessary (`projects`, `settings`, `contacts.create`)

---

## Folder Structure

```
/
├── public/                    # Static assets
├── src/
│   ├── components/
│   │   ├── blocks/
│   │   │   └── interactive-bento-gallery.jsx   # Lightbox Bento grid
│   │   ├── ui/
│   │   │   ├── CardStack.jsx                   # 3D stacked card gallery
│   │   │   └── dropdown-01.jsx                 # Animated custom dropdown
│   │   ├── Footer.jsx
│   │   ├── ImageCropModal.jsx                  # In-browser crop UI
│   │   ├── Navbar.jsx
│   │   └── ProjectModal.jsx                    # Create/Edit project form
│   ├── routes/                                # File-based routes (+ generated routeTree.gen.ts)
│   ├── server.ts                              # Start server entry: Brick + Better Auth in-process
│   ├── layout/
│   │   └── MainLayout.jsx                     # Navbar + Outlet wrapper
│   ├── pages/
│   │   ├── About.jsx
│   │   ├── Admin.jsx                          # CMS dashboard
│   │   ├── Contact.jsx
│   │   ├── Gallery.jsx
│   │   ├── Home.jsx
│   │   ├── ProjectDetails.jsx
│   │   └── Services.jsx
│   ├── utils/
│   │   └── cropImage.js                       # Canvas crop utility
│   ├── index.css                              # Design tokens + global styles
│   └── router.tsx                            # Router factory
├── server/                                    # Brick app (@brickkit/effect), auth, uploads, schema
├── drizzle/                                   # SQL migrations (drizzle-kit 1.0)
├── vercel.json                                # Vercel (Nitro) config
├── .env.example                              # Environment variable template
└── vite.config.ts
```

---

## Local Setup

### Prerequisites
- [Bun](https://bun.sh) ≥ 1.4 (Node.js ≥ 20 also runs `vite dev`)
- A PostgreSQL database (Neon in production)
- An S3-compatible bucket (Backblaze B2) for uploads

### 1. Install dependencies
```bash
bun install
```

### 2. Configure environment variables
```bash
cp .env.example .env
```
Fill in the values (see `.env.example`).

### 3. Create the tables and the admin account
```bash
bun run db:migrate
bun scripts/create-admin.ts
```

### 4. Start the dev server
```bash
bun run dev
```
The site and the API run in one process: TanStack Start serves the pages, and `src/server.ts` hands `/api/*`, `/_health`, `/docs` and `/openapi.json` to the Brick app and `/api/auth/*` to Better Auth.

### Scripts
- `bun run build` — typecheck, then build the Start/Nitro output into `.output/`
- `bun run start` — run the built server (`PORT` defaults to 3000)
- `bun run api:client` — regenerate `src/lib/contract.ts` (the build and `vite dev` also do it)
- `bun run db:generate` / `db:migrate` — drizzle-kit migrations (`DATABASE_URL_DIRECT` is preferred when set)

---

## Environment Variables

See `.env.example`. The server reads `DATABASE_URL`, `AUTH_SECRET`, `BETTER_AUTH_URL`, `ADMIN_EMAIL`, `ALLOWED_ORIGINS` and the `S3_*` variables at run time; nothing is exposed to the browser.

---

## Key Highlights

- **No CMS vendor dependency.** The entire content management layer is custom-built on Firebase — no Contentful, Strapi, or Sanity subscription required.
- **Zero-server-cost architecture.** The app runs entirely on Vercel's free tier + Firebase's Spark plan. Monthly infra cost: $0.
- **In-browser image processing.** Files are cropped, converted to a Canvas blob, and uploaded to a CDN — all inside the browser, with zero backend compute.
- **Firestore Security Rules as the auth layer.** Public reads are explicitly scoped per collection; all write mutations require a valid Firebase Auth session — enforced at the database level, not just the UI.
- **SEO-aware SPA.** Every route defines its own `<title>` and `<meta description>`. The admin panel is explicitly `noindex`ed.
- **Spline 3D embed with validation.** The project detail page validates Spline URLs at render time and shows a graceful fallback UI for invalid or private model links.
- **Performance-first code splitting.** Every page is a lazy-loaded chunk via `React.lazy`. The initial bundle delivers only what's needed for the entry route.

---

## Screenshots

| Page | Description |
|---|---|
| **Home** | Full-viewport animated hero with dynamic Firestore image |
| **Gallery** | Interactive 3D CardStack with auto-advance and drag support |
| **Project Detail** | Bento image grid + philosophy spec sheet + optional Spline 3D embed |
| **About** | Dual-theme editorial layout with signature animation |
| **Admin — Projects** | CRUD table with inline edit/delete actions |
| **Admin — Page Content** | Live image management for all site sections |
| **Admin — Inquiries** | Contact form submission inbox |

> _To add screenshots: drop images into `/public/screenshots/` and replace this table with `![caption](./public/screenshots/filename.png)` links._

---

## Future Improvements

- **Framer Motion page transitions** — Animate route changes with `AnimatePresence` exit variants (scaffold already in place in `App.jsx`)
- **Firestore real-time listeners** — Replace one-time `getDocs` fetches with `onSnapshot` to push project updates to the gallery without a page refresh
- **Image optimization pipeline** — Compress and convert uploads to WebP before sending to ImgBB to reduce CDN payload
- **TypeScript migration** — Incrementally add type safety to the service layer and component props (dev dependency already installed)
- **Project visibility toggle** — Add a `published: boolean` field to Firestore and filter the public gallery accordingly, enabling draft projects in the admin
- **Inquiry status management** — Mark inquiries as read/replied directly in the admin inbox

---

## Author

**Parag Jadhav**  
Architect & Digital Creator — building spaces and experiences that are timeless, intentional, and deeply human.

[![Portfolio](https://img.shields.io/badge/Portfolio-Live-black?style=flat-square)](https://paragjadhavarchitect-portfolio.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-ankit8801-181717?style=flat-square&logo=github)](https://github.com/ankit8801)

---

<div align="center">
<sub>Built with React, Firebase, and deliberate design decisions.</sub>
</div>
