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

### Logout — `POST /logout` (auth)

Deletes the current Sanctum token.

### Current User — `GET /user` (auth)

Returns the authenticated user.

---

## 2. Manage Profile (auth)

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

## 3. Post a House (auth)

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

### Upload Additional House Images — `POST /house-posts/{id}/images` (auth)

`multipart/form-data`:

| Field | Type | Rules |
|---|---|---|
| images[] | file(s) | required, image, max:5120 KB each |

### Delete a House Image — `DELETE /house-posts/images/{imageId}` (auth)

Deletes the image file and record (owner only).

---

## 4. Manage Their House Posts (auth)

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

### Delete Post — `DELETE /house-posts/{id}` (auth)

Deletes the post. Related house, location, and image files are removed when no other post uses the house.

---

## 5. Notifications (auth)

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

## 6. Saved House Posts (auth)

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

## 7. Categories (public)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/category` | List all categories |
| POST | `/category` | Create category |
| GET | `/category/{id}` | Show category |
| PUT/PATCH | `/category/{id}` | Update category |
| DELETE | `/category/{id}` | Delete category |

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

## 8. Locations (public)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/location` | List all locations (paginated) |
| POST | `/location` | Create location |
| GET | `/location/{id}` | Show location |
| PUT/PATCH | `/location/{id}` | Update location |
| DELETE | `/location/{id}` | Delete location (blocked if used by houses) |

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

## 9. Houses (public)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/house` | List houses with category & location (paginated) |
| POST | `/house` | Create house (with location) |
| GET | `/house/{id}` | Show house |
| PUT/PATCH | `/house/{id}` | Update house |
| DELETE | `/house/{id}` | Delete house |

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

## Quick Reference

| # | Method | Endpoint | Auth |
|---|---|---|---|
| 1 | POST | `/register` | No |
| 2 | POST | `/login` | No |
| 3 | POST | `/logout` | Yes |
| 4 | GET | `/user` | Yes |
| 5 | GET | `/profile` | Yes |
| 6 | PUT | `/profile` | Yes |
| 7 | POST | `/profile/password` | Yes |
| 8 | POST | `/profile/image` | Yes |
| 9 | GET | `/house-posts` | Yes |
| 10 | POST | `/house-posts` | Yes |
| 11 | GET | `/house-posts/{id}` | Yes |
| 12 | PUT | `/house-posts/{id}` | Yes |
| 13 | DELETE | `/house-posts/{id}` | Yes |
| 14 | POST | `/house-posts/{id}/images` | Yes |
| 15 | DELETE | `/house-posts/images/{imageId}` | Yes |
| 16 | GET | `/notifications` | Yes |
| 17 | GET | `/notifications/unread-count` | Yes |
| 18 | POST | `/notifications/read-all` | Yes |
| 19 | GET | `/notifications/{id}` | Yes |
| 20 | POST | `/notifications/{id}/read` | Yes |
| 21 | DELETE | `/notifications/{id}` | Yes |
| 22 | GET | `/saves` | Yes |
| 23 | POST | `/saves` | Yes |
| 24 | GET | `/saves/{id}` | Yes |
| 25 | DELETE | `/saves/{id}` | Yes |
| 26 | GET | `/category` | No |
| 27 | POST | `/category` | No |
| 28 | GET | `/category/{id}` | No |
| 29 | PUT/PATCH | `/category/{id}` | No |
| 30 | DELETE | `/category/{id}` | No |
| 31 | GET | `/location` | No |
| 32 | POST | `/location` | No |
| 33 | GET | `/location/{id}` | No |
| 34 | PUT/PATCH | `/location/{id}` | No |
| 35 | DELETE | `/location/{id}` | No |
| 36 | GET | `/house` | No |
| 37 | POST | `/house` | No |
| 38 | GET | `/house/{id}` | No |
| 39 | PUT/PATCH | `/house/{id}` | No |
| 40 | DELETE | `/house/{id}` | No |
