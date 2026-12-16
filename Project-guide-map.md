# Project Guide Map — House For Rent API

Quick navigation guide for this Laravel 10 REST API (house rental mobile backend).

## 1) Project Snapshot
- **Type:** Laravel API (JSON, Sanctum token auth)
- **Domain:** Users post houses for rent; admins review/publish posts; users save posts and receive notifications.
- **Base API URL:** `http://localhost/api`
- **Key docs:** `api-endpoint.md` (endpoint contract), `database-design.md` (schema/DBML), `README.md` (Laravel default)

## 2) Tech Stack
- PHP `^8.1`, Laravel `^10`
- Auth: `laravel/sanctum`
- DB: MySQL/MariaDB (Laragon typical)
- Build tooling: Vite (minimal frontend assets; API-focused project)
- Testing: PHPUnit (`phpunit.xml`)

## 3) Folder Map (where to look)
```text
app/
  Http/
    Controllers/Api/   # API controllers (main business entry points)
    Middleware/         # Auth/active/admin guards (EnsureUserIsActive, EnsureUserIsAdmin)
  Models/               # Eloquent models: User, Category, Location, House, HousePost, Image, Save, Notification
routes/
  api.php               # API route definitions (source of truth for endpoints)
database/
  migrations/           # Schema (users, categories, locations, houses, house_posts, images, notifications, saves, sanctum tokens)
config/                 # Laravel/Sanctum/filesystems config
storage/                # Uploaded files (profile/house images via public disk symlink)
tests/                  # Feature/Unit tests
```

## 4) Core Domain Model
- **User** (`role`: user/admin, `status`: active/inactive/blocked) owns house posts, images, saves, notifications.
- **Category** classifies a house.
- **Location** stores address/geo for a house.
- **House** holds property details (category, location, title/description/area).
- **HousePost** is the listing posted by a user for a house (`pending` → `published`/`rejected`/`rented`, price, rental_period).
- **Image** belongs to a house (and user/uploader).
- **Save** bookmarks a post for a user.
- **Notification** notifies users about post events.

Relationship summary: `Category/Location -> House -> HousePost <- User`; `House -> Images`; `User/HousePost -> Saves`; `User/HousePost -> Notifications`.

## 5) Request / Feature Flow
1. **Auth:** register/login returns Sanctum token; protected routes use `auth:sanctum` + `active` middleware (`routes/api.php`).
2. **Profile:** user views/updates profile, changes password, uploads profile image (`UserApiController`).
3. **Post a house:** user creates a house post (`POST /house-posts`) with house/location/image data; post starts as `pending`.
4. **Manage posts:** owner lists/views/edits/deletes own posts and manages post images.
5. **Admin review:** admin lists pending posts and publishes/rejects (`AdminApiController`, `admin` middleware). Publishing triggers notifications (see controller/service logic).
6. **Discovery:** public reads categories/locations/houses/posts (`apiResource` index/show). 
7. **Saves & notifications:** authenticated user saves posts and reads/manages notifications.

## 6) API Map (high level)
See full details in `api-endpoint.md`.

| Area | Auth | Main endpoints |
|---|---|---|
| Auth | Public/User | `POST /register`, `POST /login`, `POST /logout`, `GET /user` |
| Profile | User | `GET/PUT /profile`, `POST /profile/password`, `POST /profile/image` |
| My House Posts | User | `GET/POST /house-posts`, `GET/PUT/DELETE /house-posts/{id}`, `POST /house-posts/{id}/images`, `DELETE /house-posts/images/{imageId}` |
| Notifications | User | `GET /notifications`, `GET /notifications/unread-count`, `GET /notifications/{id}`, `POST /notifications/{id}/read`, `POST /notifications/read-all`, `DELETE /notifications/{id}` |
| Saves | User | `GET/POST /saves`, `GET/DELETE /saves/{id}` |
| Admin | Admin | `GET /admin/house-posts/pending`, `POST /admin/house-posts/{post}/publish`, `POST /admin/house-posts/{post}/reject`, `DELETE /admin/users/{user}` |
| Public catalog | Public | `GET /category`, `GET /category/{id}`, `GET /location`, `GET /house`, `GET /posts` (+ show) |
| Admin catalog mgmt | Admin | `POST/PUT/DELETE` for `/category`, `/location`, `/house` |

## 7) Key Files to Start With
- `routes/api.php` — endpoint map and middleware.
- `app/Http/Controllers/Api/AuthController.php` — register/login/logout/token.
- `app/Http/Controllers/Api/UserApiController.php` — profile + own house post management.
- `app/Http/Controllers/Api/AdminApiController.php` — moderation/admin actions.
- `app/Http/Controllers/Api/HousePostApiController.php` — public post listing/show.
- `app/Http/Controllers/Api/SaveApiController.php` / `NotificationApiController.php` — user interactions.
- `app/Models/HousePost.php` & `app/Models/House.php` — core listing relationships.
- `app/Http/Middleware/EnsureUserIsActive.php` / `EnsureUserIsAdmin.php` — access control.
- `database/migrations/*create_*_table.php` — schema source.

## 8) Local Setup (Laragon/Windows)
```powershell
composer install
Copy-Item .env.example .env   # if .env not present
php artisan key:generate
# configure DB_* in .env, then:
php artisan migrate
php artisan storage:link      # for profile/house images
php artisan serve             # http://localhost:8000 (or use Laragon host)
```

## 9) Testing / Checks
```powershell
php artisan test
# or: .\vendor\bin\phpunit
```
When changing code, also run the project’s lint/format command if configured (ask/confirm if unsure).

## 10) Conventions & Notes
- JSON responses generally use `{ "status", "message", "data" }` (see `api-endpoint.md`).
- Protected endpoints require `Authorization: Bearer {token}` and `Accept: application/json`.
- `active` middleware blocks inactive/blocked users; `admin` middleware restricts admin routes.
- Uploaded images are stored on the public disk; ensure `storage:link` exists.
- For schema/endpoint truth, prefer `routes/api.php`, migrations, and the two MD docs over assumptions.
