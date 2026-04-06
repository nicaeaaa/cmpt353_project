# CMPT 353 Project - OnlyStacks

A channel-based programming Q&A platform with threaded discussions, voting, file uploads, search, and admin moderation.

---

## Quick Start (Docker)

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running

### Steps

```bash
# 1. Creating project
# After unzipping the file 
cd cmpt353_project

# 2. Start all services
docker-compose up --build
# (or alternatively) 
docker-compose -d

# 3. Open in browser
http://localhost:80 or just http://localhost
```

That's it. The database schema and seed data are applied automatically on first boot.

---

## Ports

| Service               | Host Port |
|-----------------------|-----------|
| Next.js (UI)          | 80        |
| Node/Express (API)    | 8080      |
| MySQL                 | internal  |

---

## Seed Accounts

| Username | Password   | Role          |
|----------|------------|---------------|
| Admin    | Password1  | Administrator |
| alice    | Password1  | User          |
| bob      | Password1  | User          |

> Admin account has full moderation powers (remove users, channels, posts, replies).

---

## Seed Data

- 3 channels: `general`, `javascript`, `databases`
- 4 sample posts with replies and votes spread across channels

---

## Environment Variables

See `.env.example` for all variables. In Docker Compose they are set inline - no `.env` file needed for local development.

---

## Stopping the App

```bash
docker-compose down
```

To also remove the database volume (reset all data):

```bash
docker-compose down -v
```

---

## Architecture Overview

```
browser
  └── Next.js (port 80)
        └── UI pages (React, App Router) → Node/Express API (port 8080)
                          └── MySQL 8.0 (internal)
```

### Frontend - Next.js 14 (App Router)
- All pages are React client components (`'use client'`)
- Routing via Next.js file-based App Router (`app/` directory)
- Global auth state shared via `UserContext` + `useUser()` hook
- Styling via CSS Modules (`.module.css` per component)
- `lib/api.js` exports a single `/api` base path used by all fetch calls

### Backend - Node.js + Express
- REST API on port 8080
- Session auth via `express-session` with `httpOnly` cookies
- Passwords hashed with `bcryptjs` (10 salt rounds)
- File uploads handled by `multer`, stored to `node/public/images/`
- Rate limiting on login (30 req/15 min) and post creation (30 req/min)

### Database - MySQL 8.0
- Schema and seed data in `db/init.sql`
- Auto-applied on first boot via Docker entrypoint mount
- 6 tables: `users`, `channels`, `posts`, `replies`, `votes`, `attachments`

---

## API Endpoints

### Auth
| Method | Endpoint          | Auth | Description      |
|--------|-------------------|------|------------------|
| POST   | /register         | -    | Create account   |
| POST   | /login            | -    | Sign in          |
| POST   | /logout           | -    | Sign out         |
| GET    | /session          | -    | Get current user |

### Channels
| Method | Endpoint        | Auth  | Description       |
|--------|-----------------|-------|-------------------|
| GET    | /channels       | -     | List all channels |
| POST   | /channels       | ✓     | Create channel    |
| DELETE | /channels/:id   | Admin | Delete channel    |

### Posts
| Method | Endpoint                 | Auth  | Description            |
|--------|--------------------------|-------|------------------------|
| GET    | /channels/:id/posts      | -     | List posts (paginated) |
| POST   | /channels/:id/posts      | ✓     | Create post + image    |
| DELETE | /posts/:id               | Admin | Delete post            |

### Replies
| Method | Endpoint             | Auth  | Description              |
|--------|----------------------|-------|--------------------------|
| GET    | /posts/:id/replies   | -     | Get all replies (nested) |
| POST   | /posts/:id/replies   | ✓     | Create reply + image     |
| DELETE | /replies/:id         | Admin | Delete reply             |

### Votes
| Method | Endpoint | Auth | Description             |
|--------|----------|------|-------------------------|
| POST   | /vote    | ✓    | Cast/update/remove vote |

### Search
| Method | Endpoint               | Description                      |
|--------|------------------------|----------------------------------|
| GET    | /search/content        | Substring across posts + replies |
| GET    | /search/by-user        | Content by username              |
| GET    | /search/most-posts     | Users with most posts            |
| GET    | /search/least-posts    | Users with least posts           |
| GET    | /search/top-rated      | Highest net score posts          |
| GET    | /search/lowest-rated   | Lowest net score posts           |

### Admin
| Method | Endpoint            | Auth  | Description          |
|--------|---------------------|-------|----------------------|
| GET    | /admin/users        | Admin | List all users       |
| DELETE | /admin/users/:id    | Admin | Remove user          |
| GET    | /admin/posts        | Admin | List all posts       |
| GET    | /admin/replies      | Admin | List all replies     |

---

## Features

### Channels
- Browse all channels on the Channels page
- Create a new channel (requires login)
- Each channel has a name and optional description

### Posts
- View all posts in a channel, paginated (10 per page)
- Create a post with a title, body, and optional screenshot
- Click a post title to expand it and view replies

### Threaded Replies
- Reply to any post (top-level) or to any existing reply (nested)
- Replies render as an indented tree - no limit on nesting depth
- Each reply can include an optional screenshot

### Voting
- Upvote (+1) or downvote (-1) any post or reply
- One vote per user per item - clicking the same direction again removes the vote
- Net score displayed next to each item

### Search
Six search modes accessible from the Search page:

| Mode              | Description                                  |
|-------------------|----------------------------------------------|
| Keyword Search    | Substring match across post titles and bodies, and reply bodies |
| By Author         | All posts and replies by a specific username |
| Most Active Users | Users ranked by post count (descending)      |
| Least Active Users| Users ranked by post count (ascending)       |
| Top Rated Posts   | Posts ranked by net vote score (descending)  |
| Lowest Rated Posts| Posts ranked by net vote score (ascending)   |

Clicking **View post →** or **View post containing this reply →** on any result navigates directly to the channel and automatically opens and scrolls to that post.

### Admin Panel
Accessible to Administrator accounts only. Four tabs:

| Tab      | Actions                        |
|----------|--------------------------------|
| Users    | View all users, remove any user (except yourself) |
| Channels | View all channels, remove any channel |
| Posts    | View all posts across all channels, remove any post |
| Replies  | View all replies across all channels, remove any reply |

All destructive actions require confirmation via a dialog.


## Screenshot Upload Rules

- Allowed types: PNG, JPEG/JPG, WebP
- Max size: 5 MB per image
- MIME type + extension validated server-side
- Stored in `node/public/images/` (Docker volume)
- Served via controlled route `/images/:filename` (path traversal protected)

---

## Security

- Passwords hashed with `bcryptjs` (10 salt rounds) - never stored in plaintext
- Session auth via `express-session` - `httpOnly`, `sameSite: lax` cookie
- All write actions (channel, post, reply, vote, upload) require a valid session
- Admin-only routes verified server-side via `requireAdmin` middleware
- Input length limits enforced on all fields
- File type and size validated server-side on every upload
- Rate limiting: login 30 req/15 min, posting 30 req/min
- Images served via controlled route - no raw filesystem exposure


---

## Database Schema

6 tables: `users`, `channels`, `posts`, `replies`, `votes`, `attachments`


| Table         | Key columns                                                                     |
|---------------|---------------------------------------------------------------------------------|
| `users`       | id, firstName, lastName, userName, email, passwordHash, type                    |
| `channels`    | id, name (unique), description, createdBy, createdAt                            |
| `posts`       | id, channelId, authorId, title, body, createdAt                                 |
| `replies`     | id, postId, parentReplyId (nullable), authorId, body, createdAt                 |
| `votes`       | id, userId, targetType, targetId, value - unique(userId, targetType, targetId)  |
| `attachments` | id, targetType, targetId, mimeType, sizeBytes, filename                         |

Notable design decisions:
- `replies.parentReplyId` is self-referencing - enables unlimited nesting depth rendered recursively
- `votes` uses a polymorphic `targetType ENUM('post','reply')` pattern with a unique constraint enforcing one vote per user per item
- `attachments` uses the same polymorphic pattern for both post and reply images
- FULLTEXT index on `posts(title, body)` for efficient keyword search
- Cascading deletes on all foreign keys - removing a channel removes its posts, replies, votes, and attachments automatically
---

## Test Report

See `TEST_REPORT.md` for 10+ manual test cases with expected and actual results.
