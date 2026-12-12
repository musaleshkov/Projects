# Vending Machine

A responsive React and TypeScript vending machine backed by an Express API. Products, the machine cashbox, and the
product image catalog are stored on the server and persist across restarts.

![Preview_1](./Preview/Home_page.png)
![Preview_2](./Preview/completed_transaction.png)
![Preview_3](Preview/Manage_Inventory.png)

## Technology

- React and TypeScript
- Vite
- Express
- Vitest and React Testing Library
- ESLint and Prettier

## Requirements

- Node.js 22 or newer
- npm

## Quick start

From the project root, install the dependencies and start development mode:

```bash
npm install
npm run dev
```

The development command starts both services:

- Application: `http://localhost:5173`
- Products API: `http://localhost:3001/api/products`
- Health check: `http://localhost:3001/api/health`

The Vite development server forwards `/api` requests to the Express server. Keep the terminal running while using the
application. Stop both services with `Ctrl+C`.

## Production build and start

Build the client and server, then start the compiled application:

```bash
npm run build
npm start
```

Open `http://localhost:3001`. In production mode, the Express process serves both the compiled React application and the
API.

## Commands

```bash
npm run dev           # Start the client and API
npm run build         # Create client and server production builds
npm start             # Start the compiled application and API
npm test              # Run the test suite once
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Generate domain and state coverage
npm run lint          # Run ESLint
npm run format        # Format project files
npm run format:check  # Verify formatting without changing files
```

## Currency and accepted coins

The application uses EUR. It accepts only:

- €0.10
- €0.20
- €0.50
- €1.00
- €2.00

Money is stored as integer cents to avoid floating-point errors.

The machine starts with a finite reserve of each accepted denomination. Inserted coins join that reserve after a
successful purchase, and returned change is removed from it.

## API

The Express server owns the machine state and persists it to `server/data`:

- `GET    /api/products` — list products
- `GET    /api/products/:id` — fetch one product
- `POST   /api/products` — create a product (server generates the id) → 201
- `PUT    /api/products/:id` — update a product → 200
- `DELETE /api/products/:id` — delete a product → 204
- `GET    /api/product-images` — list the image catalog
- `POST   /api/product-images` — add an image entry → 201
- `PUT    /api/product-images/:id` — update an image entry → 200
- `DELETE /api/product-images/:id` — remove an image entry → 204
- `GET    /api/cashbox` — machine coin reserve
- `POST   /api/purchase` — `{ productId, insertedCoins }` → success with change, or a 4xx failure
- `GET    /api/health` — health check

Validation mirrors the client rules (name required, prices in 10-cent increments, quantity 0–15) and failures return a
JSON error body with field-level `errors` where relevant.

## Business rules

- Each product has its own price and a quantity from 0 through 15.
- Prices are positive and use 10-cent increments.
- Initial products are fetched from `GET /api/products`.
- Product CRUD operations are persisted by the server and survive reloads and restarts.
- Unsupported coins are rejected by the domain logic.
- A product cannot be purchased when it is out of stock or credit is insufficient.
- A successful purchase decreases stock by exactly one.
- Remaining credit is returned as change using accepted denominations.
- Inserted coins enter a finite cashbox after a successful purchase.
- A purchase is rejected without changing stock or credit when exact change is unavailable.
- Returning coins cancels the transaction without changing inventory.

## Project structure

```text
client/src/api         HTTP clients and a shared fetchJson/requestJson helper
client/src/components  React interface, including a reusable accessible Modal
client/src/hooks       React hooks (product and cashbox loading)
client/src/state       Reducer, actions, and notification builders
client/src/styles      Split stylesheets (tokens, base, layout, components, responsive)
shared/domain          Money, coins, validation, change, and purchase rules (shared)
server                 Express API, JSON store, and validation routes
server/data            Persisted product, image, and cashbox data
```

## Verification

Before submitting changes, run:

```bash
npm run lint
npm test
npm run build
npm run format:check
```

The test suite covers product validation, coin validation, bounded change calculation, cashbox updates, transaction
atomicity, reducer behavior, API error handling, and the main customer and inventory flows.

## Build output

`npm run build` writes the client to `dist/client` and the API to `dist/server`.
After building, `npm start` serves both the application and API from `http://localhost:3001`.

## Deliberate scope

Authentication and a database are outside this project's requirements. Persistence is provided by JSON files in
`server/data` (updated atomically) rather than a database. The cashbox starts with a small reserve of every accepted
denomination and changes only for successful purchases.
