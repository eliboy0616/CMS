# Project Template Guide

This repository serves as a reusable template for building modern web applications using Laravel, React (InertiaJS), and MS SQL.

## Stack Overview
- **Backend**: Laravel 13
- **Frontend**: React 19 + TypeScript
- **Styling**: Tailwind CSS 4 + Shadcn UI
- **Database**: MS SQL (configured for read-only HRIS access)
- **Routing**: Laravel Wayfinder (Type-safe JS routes)

## Getting Started

1. **Clone & Install**:
   ```bash
   git clone <repo-url>
   composer install
   npm install
   ```

2. **Environment Setup**:
   Copy `.env.example` to `.env` and configure your MS SQL credentials.
   ```bash
   php artisan key:generate
   ```

3. **Development**:
   Start the development server (runs both PHP and Vite):
   ```bash
   composer dev
   ```

## Key Features

### Shadcn UI
Components are located in `resources/js/components/ui`. You can add more using:
```bash
npx shadcn@latest add [component-name]
```

### Type-Safe Routing (Wayfinder)
Routes are automatically synced to the frontend. Use them in React like this:
```typescript
import { dashboard } from '@/components/app-sidebar';

// Get URL
const url = dashboard.url();

// Get Route Definition for Inertia Link
<Link href={dashboard.url()}>Dashboard</Link>
```

### MS SQL Integration
The project is pre-configured to handle MS SQL connections. Ensure the `sqlsrv` extension is enabled in your PHP environment.

### Custom Stubs
New controllers and models generated via `php artisan make:*` are pre-configured to follow the template's style:
- **Controllers**: Automatically include `Inertia` imports and `Response` type hints.
- **Models**: Standardized with `$fillable` and `HasFactory`.

## Cleanup for New Projects
If you want to remove the existing demo logic:
1. Update `routes/web.php` and `routes/settings.php`.
2. Modify `resources/js/pages/dashboard.tsx` to match your application's needs.
3. Run `php artisan wayfinder:sync` (if applicable) to update JS route helpers.
