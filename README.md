# AmarMart

![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase&logoColor=white)

**AmarMart** is a modern, multi-category Bangladeshi e-commerce web application. It brings a locally relevant shopping experience—fashion, gadgets, home and kitchen, beauty, groceries, and more—together with a customizable storefront and a standalone administration dashboard.

## Project Overview & Live Features

### Customer storefront

- Browse a multi-category catalog, including fashion, smartphones and gadgets, home and kitchen, beauty, kids, grocery, and more.
- A polished, Sephora-inspired luxury visual direction, with responsive layouts and persistent light/dark theme selection.
- Homepage merchandising sections include hero banners, featured categories, flash sales, product rows, and configurable content sections.
- Product detail pages at **`/product/:slug`**, with gallery images, variants, stock and product details.
- Wishlist, side-by-side product comparison, quick view, and a slide-out cart drawer.
- Order tracking by order information, plus customer sign-in, registration, profile, order-history, and wishlist views.

### Checkout and payment methods

- Checkout is available to guests; registered customers can also sign in and use their customer account.
- An accordion-style payment selector supports locally configured methods such as cash on delivery, bKash, and Nagad, as well as admin-configured gateways.
- Local transfer methods can request sender details and a transaction ID.
- International gateways use a two-step flow: the customer opens the configured payment URL in a separate tab, then returns to confirm the order. This is a redirect workflow, not an automatic payment-provider callback or settlement integration.
- Delivery fees can be configured separately for inside and outside Dhaka.

### Standalone admin dashboard

Open **`/admin`** to access store administration:

- **Appearance customizer:** logo, favicon, theme colors, hero banner slider, typography, announcement bar, homepage sections, and navigation links.
- **Store pages:** build and publish legal and informational pages from typed content blocks (for example, Privacy, Returns, and Terms).
- **Payment gateway manager:** configure, enable, disable, and reorder checkout methods.
- **Catalog management:** create, edit, feature, and remove products.
- **Order management:** view orders and update their status.
- **Customer management:** view registered customers, block or unblock accounts, and delete accounts while retaining order history.

## Tech Stack

| Area | Technology |
| --- | --- |
| UI | React 19 |
| Language | TypeScript |
| Build and development server | Vite 8 |
| Styling | Tailwind CSS v4 |
| Persistence and database | Supabase client and PostgreSQL |
| Database access | Supabase RPC functions and PostgreSQL Row-Level Security |
| Icons | Font Awesome 6.5.1, loaded from cdnjs in `index.html` |
| Motion | Motion |

The application can use browser-local storage for catalog, cart, appearance, and order data when Supabase is not configured. Configure Supabase for shared, persistent store data.

## Security Architecture

The SQL schema establishes the following protections:

- **Row-Level Security (RLS):** RLS is enabled on the main store tables. Browser roles receive read-only table grants for products, orders, and store settings; direct browser writes are intended to go through RPC functions. Customer and customer-session tables have RLS enabled and no direct grants to `anon` or `authenticated`.
- **`SECURITY DEFINER` RPC functions:** Customer and administrative operations are exposed through database functions. Administrative mutation functions check the configured admin secret before changing products, orders, customers, or store settings. Customer functions return public account data without exposing password hashes and use opaque, expiring session tokens.
- **Checkout validation in PostgreSQL:** `rpc_create_order_guest` is designed to load current product prices from the database, validate requested quantities and stock, calculate totals, create the order, and decrement stock within the database operation.
- **Image URL sanitization:** The application utility and SQL helper allow HTTPS URLs and selected base64 raster image formats, while rejecting unsafe schemes and unsupported data URLs. This is URL/data-URL validation; it does not indicate that the project has a dedicated file-upload storage service.
- **Environment-based admin configuration:** The frontend reads `VITE_ADMIN_SECRET`, and administrative RPCs validate the submitted value against `store_settings.admin_secret`. Keep the frontend value aligned with the database value.

> **Important production warning:** Any `VITE_*` value is compiled into frontend assets and can be inspected by users. `VITE_ADMIN_SECRET` is therefore not a private server-side secret or a strong production authentication boundary. The current frontend also falls back to `admin123` when this variable is unset. Do not deploy with that fallback; use a unique value at minimum, and replace this browser-held admin-secret design with server-side authentication before using the dashboard for sensitive production administration. Never put a Supabase service-role key in the frontend.

Database-backed writes use the schema's RPC functions; apply the current `supabase/schema.sql` to your project before using the latest application build. RLS and RPC protections are not a substitute for validating the complete deployed flow.

## Folder Structure

```text
src/
├── App.tsx
├── main.tsx
├── index.css
├── components/
│   ├── Admin*.tsx             # Dashboard, appearance, pages, payments, products
│   ├── AuthModal.tsx
│   ├── CartDrawer.tsx
│   ├── CategoryCatalogView.tsx
│   ├── CheckoutPage.tsx
│   ├── CompareModal.tsx
│   ├── CustomerAccountPage.tsx
│   ├── Hero*.tsx
│   ├── Product*.tsx            # Cards, detail page, modals, visuals
│   ├── TrackOrderModal.tsx
│   └── WishlistDrawer.tsx
├── context/
│   └── StoreContext.tsx        # Shared storefront state and actions
├── data/
│   └── catalog.ts              # Featured categories and demo catalog
├── lib/
│   └── supabase.ts             # Supabase client initialization
├── services/
│   └── storeService.ts         # Persistence, Supabase RPCs, local fallback
├── types/
│   └── store.ts                # Store, product, order, and appearance types
└── utils/
    └── imageSanitizer.ts       # Client-side image URL validation

supabase/
└── schema.sql                  # PostgreSQL tables, RLS, RPCs, and grants
```

## Local Setup

### Requirements

- Node.js 20.19+ or 22.12+
- npm
- A Supabase project for shared database persistence

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create `.env.local` in the project root:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
VITE_ADMIN_SECRET=REPLACE_WITH_A_UNIQUE_VALUE
```

The Supabase URL and **anon/public** key can be obtained from your Supabase project's API settings. Never use a service-role key here. The project also accepts the `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` names, but the `VITE_*` names above are recommended for Vite.

`.env.local` is ignored by Git. Set the same admin value in the database for the current RPC checks. After running the schema, use the Supabase SQL Editor to set `store_settings.admin_secret` to the exact value configured as `VITE_ADMIN_SECRET`. Because this frontend value is public in a built app, this arrangement is for development/testing, not strong production admin security.

### 3. Initialize the Supabase database

In the Supabase Dashboard, open **SQL Editor**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and run it. The script is designed to be re-runnable and to preserve existing products and orders.

Test database-backed checkout and administration against a non-production Supabase project before launch.

### 4. Start the development server

```bash
npm run dev
```

Vite serves the app at [http://localhost:3000](http://localhost:3000).

### Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server on port 3000 |
| `npm run build` | Create the production bundle in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript checks (`tsc --noEmit`) |

## Deployment to Vercel

1. Push the repository to GitHub and import it into [Vercel](https://vercel.com/).
2. Keep the framework preset as **Vite**. Use `npm run build` as the build command and `dist` as the output directory.
3. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_ADMIN_SECRET` in the Vercel project's environment-variable settings for each deployment environment. Do not add a service-role key.
4. Run `supabase/schema.sql` in the target Supabase project's SQL Editor and configure the database admin value if using the current admin flow.
5. Deploy, then test the storefront, direct navigation to `/admin`, `/checkout` and `/product/:slug`, customer flows, and database writes.

AmarMart uses client-side routing. If direct visits to nested routes return a 404 on your hosting setup, configure an SPA rewrite to serve `/index.html` for those paths, while preserving static asset requests. Do not treat the current `VITE_ADMIN_SECRET` mechanism as production-grade access control.

## Deployment to Shared Web Hosting (cPanel / Hostinger / Nginx)

### 1. Configure production environment variables and build

On your build machine, create or update `.env.local` in the project root with the production Supabase project URL and its public anon key:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PRODUCTION_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PRODUCTION_ANON_KEY
VITE_ADMIN_SECRET=YOUR_CONFIGURED_ADMIN_VALUE
```

Vite embeds `VITE_*` values into the generated frontend at build time. Use only the Supabase anon/public key; never put a service-role key in the frontend. Keep `.env.local` private and out of version control. Install dependencies if needed, then create the static site:

```bash
npm install
npm run build
```

The production files will be generated in `dist/`. Vite also copies `public/.htaccess` into `dist/.htaccess`.

### 2. Upload the static site

1. Open your hosting account's **cPanel File Manager** (or connect using FTP/SFTP).
2. Open the document root for your domain, usually `public_html/`.
3. Upload **the contents of `dist/`**—including `index.html`, `assets/`, and `.htaccess`—directly into `public_html/`. Do not upload the `dist` directory itself as a nested folder.
4. If `.htaccess` is not visible in File Manager, enable **Show Hidden Files (dotfiles)**. Some FTP clients also hide dotfiles; enable their option to transfer hidden files or create/upload `.htaccess` manually.
5. Confirm that `public_html/index.html` and `public_html/.htaccess` exist, then open the domain and verify the site loads.

### 3. Enable Apache SPA routing

The repository includes [`public/.htaccess`](public/.htaccess), and Vite copies it into the build output. It lets real files and directories load normally, while sending application routes such as `/checkout`, `/admin`, `/product/:slug`, and `/page/:slug` to the React entry point. This prevents a `404 Not Found` when a visitor refreshes or directly opens a nested route.

The exact rule in `public/.htaccess` is:

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

For Apache or compatible LiteSpeed hosting, ensure `mod_rewrite` is enabled and `.htaccess` overrides are allowed for the site. If your host uses Nginx directly, `.htaccess` is ignored; ask the server administrator to configure the equivalent fallback in the site's Nginx server block:

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

### 4. Verify the deployment

Open the homepage, then directly visit and refresh `/checkout`, `/admin`, a valid `/product/:slug`, and a published `/page/:slug`. Also test Supabase-backed reads and writes. Apply the current [`supabase/schema.sql`](supabase/schema.sql) to the production Supabase project before relying on database features.
