# House For Rent — API Endpoints

**Base URL:** `http://localhost/api`

**Headers**

```
Accept: application/json
Content-Type: application/json
Authorization: Bearer {token}      # protected endpoints only
```

All responses follow this shape:

```json
{
  "status": true,
  "message": "Message here",
  "data": {}
}
```

Access levels:

- **User**: authenticated active user (`status: active`)
- **Admin**: authenticated active user with `role: admin`

Missing/invalid token returns `401`. Inactive/blocked accounts and non-admin access return `403`.

---

## 1. Authentication

### Register Account — `POST /register` (public)

Body (`application/json`):

| Field | Type | Rules |
|---|---|---|
| name | string | required, max:150 |
| phone | string | nullable, max:20, unique |
| email | string | required, email, max:255, unique |
| password | string | required, min:8, confirmed |
| password_confirmation | string | required with password |

```json
{
  "name": "John Doe",
  "phone": "012345678",
  "email": "john@example.com",
  "password": "password123",
  "password_confirmation": "password123"
}
```

Returns `201` with `data.user` and `data.token`.

### Login — `POST /login` (public)

```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

Returns `200` with `data.user`, `data.token`, `data.token_type`.

### Logout — `POST /logout` (user)

Deletes the current Sanctum token.

### Current User — `GET /user` (user)

Returns the authenticated user.

---

## 2. Manage Profile (user)

### View Profile — `GET /profile`

Returns the authenticated user (includes `profile_image_url`).

### Edit Profile — `PUT /profile`

```json
{
  "name": "John Updated",
  "phone": "098765432"
}
```

Both fields optional (`sometimes`). `phone` must be unique.

### Change Password — `POST /profile/password`

```json
{
  "current_password": "password123",
  "password": "newpassword123",
  "password_confirmation": "newpassword123"
}
```

### Upload / Change Profile Image — `POST /profile/image`

`multipart/form-data`:

| Field | Type | Rules |
|---|---|---|
| profile_image | file | required, image, max:5120 KB |

---

## 3. Post a House (user)

### Create House Post — `POST /house-posts`

`multipart/form-data`:

| Field | Type | Rules |
|---|---|---|
| category_id | integer | required, exists:categories,id |
| title | string | required, max:200 |
| description | string | nullable |
| length | numeric | nullable, min:0 |
| width | numeric | nullable, min:0 |
| location[province] | string | required, max:100 |
| location[district] | string | nullable, max:100 |
| location[commune] | string | nullable, max:100 |
| location[village] | string | nullable, max:100 |
| location[address] | string | nullable, max:255 |
| location[latitude] | numeric | nullable, between:-90,90 |
| location[longitude] | numeric | nullable, between:-180,180 |
| price | numeric | required, min:0 |
| rental_period | string | required: daily, weekly, monthly, yearly |
| images[] | file(s) | nullable, image, max:5120 KB each |

New posts are created with status `pending`. Returns `201`.

### Upload Additional House Images — `POST /house-posts/{id}/images` (user)

`multipart/form-data`:

| Field | Type | Rules |
|---|---|---|
| images[] | file(s) | required, image, max:5120 KB each |

### Delete a House Image — `DELETE /house-posts/images/{imageId}` (user)

Deletes the image file and record (owner only).

---

## 4. Manage Their House Posts (user)

### List My Posts — `GET /house-posts`

Paginated (10 per page). Includes `status` (`pending`, `published`, `rejected`, `rented`).

### View One Post — `GET /house-posts/{id}`

Returns the post with `house`, `house.category`, `house.location`, and `house.images` (owner only).

### Edit Post — `PUT /house-posts/{id}`

All fields optional, same rules as create. Users cannot change `status`.

```json
{
  "category_id": 1,
  "title": "Updated title",
  "description": "Updated description",
  "length": 10,
  "width": 8,
  "location": {
    "province": "Phnom Penh",
    "district": "Chamkarmon",
    "commune": "Tonle Bassac",
    "village": "Village 1",
    "address": "Street 123",
    "latitude": 11.55,
    "longitude": 104.92
  },
  "price": 250,
  "rental_period": "monthly",
  "images": []
}
```

### Delete Post — `DELETE /house-posts/{id}` (user)

Deletes the post. Related house, location, and image files are removed when no other post uses the house.

---

## 5. Notifications (user)

### List Notifications — `GET /notifications`

Query params: `?is_read=0|1`, `?page=1`. Paginated (10 per page).

### Unread Count — `GET /notifications/unread-count`

```json
{
  "status": true,
  "message": "Unread notifications count retrieved successfully",
  "data": { "unread_count": 3 }
}
```

### View Notification — `GET /notifications/{id}`

### Mark Notification as Read — `POST /notifications/{id}/read`

### Mark All as Read — `POST /notifications/read-all`

### Delete Notification — `DELETE /notifications/{id}`

> Notifications are generated with `\App\Models\Notification::notifyPostPublished($post);` when a post is published. The publisher is excluded and active users only are notified.

---

## 6. Saved House Posts (user)

### List Saved Posts — `GET /saves`

Paginated (10 per page). Each item includes `house_post` with `house`, `house.category`, `house.location`, and `house.images`.

### Save a House Post — `POST /saves`

```json
{
  "house_post_id": 1
}
```

| Field | Type | Rules |
|---|---|---|
| house_post_id | integer | required, exists:house_posts,id |

Returns `201`. A user cannot save the same post twice (`422` if already saved).

### View One Saved Post — `GET /saves/{id}`

### Unsave a House Post — `DELETE /saves/{id}`

Deletes the save record (owner only).

---

## 7. Categories (GET public, writes admin)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/category` | List all categories | Public |
| POST | `/category` | Create category | Admin |
| GET | `/category/{id}` | Show category | Public |
| PUT/PATCH | `/category/{id}` | Update category | Admin |
| DELETE | `/category/{id}` | Delete category | Admin |

**Create / Update Body**

```json
{
  "name": "Apartment",
  "description": "Apartment rentals",
  "status": true
}
```

`name` is required on create, unique, max:150 (max:100 on update). `status` boolean.

---

## 8. Locations (GET public, writes admin)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/location` | List all locations (paginated) | Public |
| POST | `/location` | Create location | Admin |
| GET | `/location/{id}` | Show location | Public |
| PUT/PATCH | `/location/{id}` | Update location | Admin |
| DELETE | `/location/{id}` | Delete location (blocked if used by houses) | Admin |

**Create / Update Body**

```json
{
  "province": "Phnom Penh",
  "district": "Chamkarmon",
  "commune": "Tonle Bassac",
  "village": "Village 1",
  "address": "Street 123",
  "latitude": 11.55,
  "longitude": 104.92
}
```

Only `province` is required; all other fields are nullable.

---

## 9. Houses (GET public, writes admin)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/house` | List published houses with category & location (paginated) | Public |
| POST | `/house` | Create house (with location) | Admin |
| GET | `/house/{id}` | Show published house | Public |
| PUT/PATCH | `/house/{id}` | Update house | Admin |
| DELETE | `/house/{id}` | Delete house | Admin |

Public listings only include houses with at least one post with status `published`.

**Create / Update Body**

```json
{
  "category_id": 1,
  "title": "Nice House",
  "description": "2 bedroom house",
  "length": 10,
  "width": 8,
  "location": {
    "province": "Phnom Penh",
    "district": "Chamkarmon",
    "commune": "Tonle Bassac",
    "village": "Village 1",
    "address": "Street 123",
    "latitude": 11.55,
    "longitude": 104.92
  }
}
```

---

## 10. Admin (admin)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/admin/users` | List all users (paginated, 10 per page) | Admin |
| POST | `/admin/users` | Create a user (can set role/status) | Admin |
| GET | `/admin/users/{user}` | View a user's profile/details with their house posts and saved posts | Admin |
| PUT/PATCH | `/admin/users/{user}` | Update a user (name/phone/email/password/role/status) | Admin |
| GET | `/admin/houses` | List all houses with category, location, images (all statuses, paginated) | Admin |
| GET | `/admin/house-posts` | List all house posts (all statuses, paginated). Optional `?status=pending\|published\|rejected\|rented` | Admin |
| GET | `/admin/house-posts/pending` | List pending posts (10 per page) | Admin |
| POST | `/admin/house-posts/{post}/publish` | Publish post, set `published_at`, notify active users | Admin |
| POST | `/admin/house-posts/{post}/reject` | Reject post and clear `published_at` | Admin |
| DELETE | `/admin/users/{user}` | Delete a user (cannot delete own account) | Admin |

**Create User Body (`POST /admin/users`)**

```json
{
  "name": "New User",
  "phone": "012345678",
  "email": "newuser@example.com",
  "password": "password123",
  "password_confirmation": "password123",
  "role": "user",
  "status": "active"
}
```

**Update User Body (`PUT/PATCH /admin/users/{user}`)** — all fields optional (`sometimes`):

```json
{
  "name": "Updated Name",
  "phone": "098765432",
  "email": "updated@example.com",
  "password": "newpassword123",
  "password_confirmation": "newpassword123",
  "role": "admin",
  "status": "active"
}
```

`role`: `user` or `admin` (default `user` on create). `status`: `active`, `inactive`, or `blocked` (default `active` on create). Admin cannot change own role or deactivate own account. `{post}` and `{user}` are IDs. Publish/reject accept an empty JSON body.

---

## Quick Reference

| # | Method | Endpoint | Access |
|---|---|---|---|
| 1 | POST | `/register` | Public |
| 2 | POST | `/login` | Public |
| 3 | POST | `/logout` | User |
| 4 | GET | `/user` | User |
| 5 | GET | `/profile` | User |
| 6 | PUT | `/profile` | User |
| 7 | POST | `/profile/password` | User |
| 8 | POST | `/profile/image` | User |
| 9 | GET | `/house-posts` | User |
| 10 | POST | `/house-posts` | User |
| 11 | GET | `/house-posts/{id}` | User |
| 12 | PUT | `/house-posts/{id}` | User |
| 13 | DELETE | `/house-posts/{id}` | User |
| 14 | POST | `/house-posts/{id}/images` | User |
| 15 | DELETE | `/house-posts/images/{imageId}` | User |
| 16 | GET | `/notifications` | User |
| 17 | GET | `/notifications/unread-count` | User |
| 18 | POST | `/notifications/read-all` | User |
| 19 | GET | `/notifications/{id}` | User |
| 20 | POST | `/notifications/{id}/read` | User |
| 21 | DELETE | `/notifications/{id}` | User |
| 22 | GET | `/saves` | User |
| 23 | POST | `/saves` | User |
| 24 | GET | `/saves/{id}` | User |
| 25 | DELETE | `/saves/{id}` | User |
| 26 | GET | `/category` | Public |
| 27 | POST | `/category` | Admin |
| 28 | GET | `/category/{id}` | Public |
| 29 | PUT/PATCH | `/category/{id}` | Admin |
| 30 | DELETE | `/category/{id}` | Admin |
| 31 | GET | `/location` | Public |
| 32 | POST | `/location` | Admin |
| 33 | GET | `/location/{id}` | Public |
| 34 | PUT/PATCH | `/location/{id}` | Admin |
| 35 | DELETE | `/location/{id}` | Admin |
| 36 | GET | `/house` | Public |
| 37 | POST | `/house` | Admin |
| 38 | GET | `/house/{id}` | Public |
| 39 | PUT/PATCH | `/house/{id}` | Admin |
| 40 | DELETE | `/house/{id}` | Admin |
| 41 | GET | `/admin/users` | Admin |
| 42 | POST | `/admin/users` | Admin |
| 43 | GET | `/admin/users/{user}` | Admin |
| 44 | PUT/PATCH | `/admin/users/{user}` | Admin |
| 45 | GET | `/admin/houses` | Admin |
| 46 | GET | `/admin/house-posts` | Admin |
| 47 | GET | `/admin/house-posts/pending` | Admin |
| 48 | POST | `/admin/house-posts/{post}/publish` | Admin |
| 49 | POST | `/admin/house-posts/{post}/reject` | Admin |
| 50 | DELETE | `/admin/users/{user}` | Admin |
