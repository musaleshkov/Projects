# 🚀 Projects

A collection of projects spanning various technologies — React, TypeScript, Next.js, blockchain, and more.

---

## 📂 Projects

### 🏥 [Health Landing Page](./Landing%20Page/)
A modern, animated health assessment landing page with an interactive multi-step quiz, glassmorphism design, and internationalization (EN/FR).

**Stack:** Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · Redux Toolkit · i18next

### 🧮 [React Calculator](./React%20Calculator/)
A dark-themed, glassmorphism calculator with keyboard support and safe expression evaluation via mathjs.

**Stack:** React 19 · JavaScript · mathjs · CSS Custom Properties

### 💰 [Crypto Wallet App](./Crypto%20Wallets/crypto-wallet-app/)
A crypto wallet dashboard with MetaMask integration, multi-chain token balances, and live CoinGecko market data.

**Stack:** React 19 · TypeScript · ethers.js v6 · CoinGecko API

### 🔨 [Auction Scout](./Auction%20Search%20Scout/)
Search auction lots by title or description, filter by category and country, and sort by estimated price.

**Stack:** Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · Express · Zod

### 💬 [Testimonial Carousel](./Testimonial%20Carousel/)
Editors manage testimonials in WordPress. A Next.js frontend fetches them through a custom REST endpoint and displays them in a responsive carousel.

**Stack:** WordPress · PHP · Next.js 16 · TypeScript · Tailwind CSS · Embla Carousel

### 🥤 [Vending Machine](./Vending%20Machine/)
Simulate purchases and manage inventory in a vending machine that saves stock and cash balances across server restarts.

**Stack:** React 19 · TypeScript · Vite · Express · Vitest

---

## 🛠 Tech Overview

| Project | Framework | Language | Styling | Key Libraries |
|---------|-----------|----------|---------|---------------|
| Health Landing Page | Next.js 16 | TypeScript | Tailwind CSS v4 | Redux Toolkit, React Query, i18next |
| React Calculator | React 19 (CRA) | JavaScript | CSS Custom Props | mathjs |
| Crypto Wallet App | React 19 (CRA) | TypeScript | CSS Custom Props | ethers.js v6, @iconify/react |
| Auction Scout | Next.js 16 + Express | TypeScript | Tailwind CSS v4 | Zod, express-rate-limit |
| Testimonial Carousel | Next.js 16 + WordPress | TypeScript, PHP | Tailwind CSS | Embla Carousel |
| Vending Machine | React 19 (Vite) + Express | TypeScript | CSS | Vitest, Testing Library |

---

## 🚦 Running a Project

Run `npm install` in each Node.js app directory before starting it. The project links above include detailed setup instructions.

| Project | Local development |
|---------|-------------------|
| Health Landing Page | Run `npm run dev` in `Landing Page`. |
| React Calculator | Run `npm start` in `React Calculator`. |
| Crypto Wallet App | Run `npm start` in `Crypto Wallets/crypto-wallet-app`. |
| Auction Scout | From `Auction Search Scout`, run `npm run dev` in both `apps/api` and `apps/web` using separate terminals. |
| Testimonial Carousel | Run `docker compose up -d` in `Testimonial Carousel`, finish WordPress setup, activate the plugin, then run `npm run dev` in `frontend`. |
| Vending Machine | With Node.js 22 or newer, run `npm run dev` in `Vending Machine` to start both the client and API. |

---

## 🧪 Quality & Tooling

Tooling varies by project. The collection includes:

- **ESLint** + **Prettier** for code quality
- **SonarQube** + **Qodana** for static analysis
- **EditorConfig** for consistent coding styles
- **Cursor AI** (`.cursorrules`) and **Claude/Cline** (`CLAUDE.md`) for AI-assisted development

---

## 📄 License

All six projects are licensed under the [MIT License](./LICENSE). Third-party components retain their own licenses.
