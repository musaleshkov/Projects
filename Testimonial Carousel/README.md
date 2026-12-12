# Testimonial Carousel

## Overview

This project contains a custom WordPress plugin and a Next.js frontend for rendering a testimonials section.

The WordPress plugin allows editors to manage testimonials from the WordPress admin. The Next.js app consumes the testimonials through a custom WordPress REST API endpoint and renders them in a responsive, accessible carousel.

## Tech Stack

* WordPress
* PHP
* WordPress REST API
* Docker Compose
* Next.js App Router
* React
* TypeScript
* Tailwind CSS
* Embla Carousel

## Project Structure

```txt
testimonial-carousel/
  docker-compose.yml
  README.md

  wordpress/
    wp-content/
      plugins/
        testimonial-carousel/
          testimonial-carousel.php
          assets/
            seed/
              avatar-1.jpg
              avatar-2.jpg
              avatar-3.jpg
              avatar-4.jpg
              avatar-5.jpg
              avatar-6.jpg

  frontend/
    app/
    components/
    lib/
    types/
```

## Local Setup

### Requirements

* Docker
* Node.js
* npm
* Git

### Start WordPress

From the project root:

```bash
docker compose up -d
```

Open WordPress:

```txt
http://localhost:8080
```

Complete the WordPress installation and log in to the admin dashboard.

### Activate Plugin

Go to:

```txt
Plugins → Testimonial Carousel → Activate
```

On activation, the plugin seeds demo testimonials automatically.

### WordPress Admin

Testimonials can be managed from:

```txt
Testimonials
```

Each testimonial uses:

* Title as author name
* Content as quote body
* Featured image as author photo
* `tc_headline` for short headline
* `tc_rating` for star rating
* `tc_source` for source/platform

## REST API

The plugin exposes testimonials through a custom REST API endpoint.

Local working endpoint:

```txt
http://localhost:8080/index.php?rest_route=/tc/v1/testimonials
```

Expected response shape:

```json
{
  "items": [
    {
      "id": 1,
      "authorName": "Emma Richardson",
      "headline": "Gives me peace of mind",
      "quote": "The platform is easy to use...",
      "rating": 5,
      "source": "Trustpilot",
      "image": {
        "url": "http://localhost:8080/wp-content/uploads/...",
        "width": 768,
        "height": 768,
        "alt": "Emma Richardson"
      }
    }
  ]
}
```

The custom endpoint is used instead of raw WordPress post responses to keep the frontend contract clean and stable.

## Start Frontend

Go to the frontend folder:

```bash
cd frontend
npm install
npm run dev
```

Open:

```txt
http://localhost:3000
```

## Environment Variables

Create:

```txt
frontend/.env.local
```

Add:

```env
WORDPRESS_API_URL=http://localhost:8080
```

An example file is included:

```txt
frontend/.env.local.example
```

## Frontend Architecture

The frontend uses Next.js App Router with a clear server/client boundary.

Data fetching is handled in a Server Component through a typed and validated API layer:

```txt
frontend/lib/testimonials.ts
```

The testimonials response is validated with Zod before being rendered. This protects the UI from unexpected WordPress REST API response changes.

The carousel is isolated as a Client Component because it requires browser-side interaction through Embla Carousel.

Component structure:

```txt
frontend/components/testimonials/
  TestimonialsSection.tsx
  TestimonialsCarousel.tsx
  TestimonialCard.tsx
```

Responsibilities:

* `TestimonialsSection` handles section layout and heading.
* `TestimonialsCarousel` handles carousel behavior, keyboard interaction, active slide state, and dot pagination.
* `TestimonialCard` handles the testimonial visual presentation and fallbacks.

## REST API Design

The plugin exposes a custom endpoint:

```txt
/wp-json/tc/v1/testimonials
```

For local Docker development, the frontend uses the stable WordPress REST fallback format:

```txt
/index.php?rest_route=/tc/v1/testimonials
```

This avoids local Apache permalink/rewrite issues while keeping the same custom REST route.

The endpoint returns a frontend-friendly response shape instead of raw WordPress post objects. This keeps the frontend decoupled from WordPress internals.

## Performance Decisions

* Data is fetched on the server through Next.js App Router.
* The fetch request uses `next.revalidate` for simple ISR-style caching.
* The carousel is the only interactive Client Component.
* The API response is validated once at the data boundary.
* WordPress image data is normalized in the REST response.
* The testimonial image has a fallback UI if WordPress returns missing media.
* `next/image` is used with `unoptimized` locally because WordPress media is served from a Docker-local origin. In production, this would be configured with proper remote image optimization or a CDN.

## Accessibility

Implemented accessibility features:

* Carousel region label
* Slide labels
* Keyboard arrow navigation
* Focus states
* Accessible pagination buttons
* `aria-current` for active dot
* Decorative quote mark marked with `aria-hidden`
* Star rating exposed through `aria-label`
* `prefers-reduced-motion` support

## Known Limitations

* The local environment uses the `?rest_route=` format because clean `/wp-json/...` routes can depend on Apache permalink configuration.
* No PHPUnit tests are included for the WordPress plugin.
* No Playwright or visual regression tests are included.
* Seed data is intended for demo/local use.
* Local image optimization is disabled for Docker compatibility.
* The Figma implementation is closely matched visually, but exact pixel-perfect parity would require access to all design tokens and assets.

## Improvements With More Time

* Add PHPUnit tests for plugin activation, seeding, and REST output.
* Add Playwright tests for carousel keyboard navigation and responsive behavior.
* Add visual regression tests against the Figma target.
* Add Storybook for testimonial components.
* Add a Gutenberg sidebar panel for a more polished editor experience.
* Add production CDN/image optimization configuration.
* Split the plugin into namespaced classes for larger-scale maintainability.

## AI Usage

AI tools were used to support planning, implementation guidance, debugging, and README preparation.

Manually reviewed and controlled decisions:

* WordPress content model
* Custom REST API response contract
* Plugin activation and seed behavior
* Sanitization and fallback handling
* Server/client component boundary
* Zod validation boundary
* Carousel accessibility
* Figma visual alignment
* Performance decisions
* Final implementation review
