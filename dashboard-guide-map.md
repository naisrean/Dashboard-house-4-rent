# Admin Dashboard — API Fetch Guide

Step-by-step guide for connecting an admin dashboard to this House For Rent API.

## 1) Base Setup
- **Base URL:** `http://localhost/api` (or your Laragon/served host)
- **Default headers (all requests):**
  ```http
  Accept: application/json
  Content-Type: application/json
  ```
- **Auth header (protected routes):**
  ```http
  Authorization: Bearer <token>
  ```
- API responses use: `{ "status": true|false, "message": "...", "data": ... }`

## 2) Admin Login (get token)
**Endpoint:** `POST /api/login`

```json
{
  "email": "admin@example.com",
  "password": "your_password"
}
```

- On success (`200`), save `data.token` (and optionally `data.user`).
- Confirm the logged-in user is an admin (`data.user.role === "admin"`); admin routes also require `status: active`.

```js
const res = await fetch(`${API}/login`, {
  method: 'POST',
  headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
});
const json = await res.json();
if (!res.ok) throw new Error(json.message || 'Login failed');
localStorage.setItem('token', json.data.token);
```

## 3) Create a Reusable API Client
Attach the token to every dashboard request.

```js
const API = 'http://localhost/api';
const authHeaders = () => ({
  'Accept': 'application/json',
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${localStorage.getItem('token')}`
});

async function api(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { ...authHeaders(), ...(options.headers || {}) }
  });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401) { localStorage.removeItem('token'); /* redirect to /login */ }
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json; // { status, message, data }
}
```

## 4) Fetch Dashboard Data
Load the data you need when the dashboard mounts.

| Dashboard widget | Method & Endpoint | Notes |
|---|---|---|
| Pending posts (moderation) | `GET /admin/house-posts/pending` | Admin only; main moderation queue |
| All published posts | `GET /posts` | Public list (supports pagination) |
| Categories | `GET /category` | For filters/management |
| Locations | `GET /location` | For filters/management |
| Houses | `GET /house` | Public list |
| Current admin profile | `GET /user` | Verify session |

```js
async function loadDashboard() {
  const [pending, posts, categories] = await Promise.all([
    api('/admin/house-posts/pending'),
    api('/posts'),
    api('/category')
  ]);

  renderPending(pending.data);     // array/list of pending house posts
  renderPosts(posts.data);         // paginated or list response
  renderCategories(categories.data);
}
```

## 5) Wire Admin Actions (then refresh)
Perform the action, show feedback, then re-fetch the affected list.

```js
// Approve a post
await api(`/admin/house-posts/${postId}/publish`, { method: 'POST' });

// Reject a post
await api(`/admin/house-posts/${postId}/reject`, { method: 'POST' });

// Delete a user (admin)
await api(`/admin/users/${userId}`, { method: 'DELETE' });

// After any action:
await loadDashboard(); // or re-fetch only the pending list
```

Category/location/house admin management (optional):
- Create: `POST /category` (or `/location`, `/house`)
- Update: `PUT /category/{id}`
- Delete: `DELETE /category/{id}`

## 6) Handle Errors & Auth States
- **401 Unauthorized:** token missing/invalid/expired → clear token and redirect to login.
- **403 Forbidden:** user is not admin or account is inactive/blocked → show access denied.
- **404 Not Found:** resource missing → show not-found message.
- **422 Validation error:** show field errors from `data`/`errors` in the response.
- **500 Server error:** show generic error; check Laravel logs (`storage/logs/laravel.log`).

## 7) Logout
**Endpoint:** `POST /api/logout` (auth required)

```js
await api('/logout', { method: 'POST' }).catch(() => {});
localStorage.removeItem('token');
// redirect to /login
```

## Quick Checklist
- [ ] Admin user exists in DB with `role=admin` and `status=active`.
- [ ] `php artisan serve` (or Laragon) running and API reachable.
- [ ] CORS allows your dashboard origin (`config/cors.php` / `.env`).
- [ ] Dashboard stores token securely and sends `Authorization: Bearer <token>`.
- [ ] 401/403 handled globally (auto-logout / access denied).
- [ ] Lists refreshed after publish/reject/delete actions.
