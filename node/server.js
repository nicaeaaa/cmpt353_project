'use strict';

const express = require('express');
const app = express();
const bodyParser = require('body-parser');
const cors = require('cors');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');

// ─── Middleware ───────────────────────────────────────────────────────────────

app.use(cors({ origin: ['http://localhost', 'http://localhost:80', 'http://fe1:3000'], credentials: true }));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static('public'));

app.use(session({
  secret: 'cmpt353-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 }
}));

// Rate limiting for auth routes
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });
const postLimiter = rateLimit({ windowMs: 1 * 60 * 1000, max: 30 });

// ─── File Upload Setup ────────────────────────────────────────────────────────

const ALLOWED_MIME = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'public/images'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, file.fieldname + '-' + Date.now() + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPEG, and WebP images are allowed'));
    }
  }
});

// ─── Database Connection ──────────────────────────────────────────────────────

let db;

function dbConnect() {
  db = mysql.createConnection({
    host: 'mysql1',
    user: 'root',
    password: 'admin',
    database: 'projectDB',
    multipleStatements: true
  });

  db.connect((err) => {
    if (err) {
      console.log('DB connection failed, retrying in 2s...', err.code);
      setTimeout(dbConnect, 2000);
      return;
    }
    console.log('Connected to MySQL');
  });

  db.on('error', (err) => {
    if (err.code === 'PROTOCOL_CONNECTION_LOST') {
      dbConnect();
    } else {
      throw err;
    }
  });
}

dbConnect();

// ─── Auth Helpers ─────────────────────────────────────────────────────────────

function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ result: 'Failure', message: 'You must be logged in' });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session || !req.session.user || req.session.user.type !== 'Administrator') {
    return res.status(403).json({ result: 'Failure', message: 'Admin access required' });
  }
  next();
}

// ─── Auth Routes ──────────────────────────────────────────────────────────────

// Register
app.post('/register', authLimiter, (req, res) => {
  const { firstName, lastName, userName, email, password } = req.body;
  if (!firstName || !lastName || !userName || !email || !password)
    return res.status(400).json({ result: 'Failure', message: 'All fields are required' });
  if (password.length < 6)
    return res.status(400).json({ result: 'Failure', message: 'Password must be at least 6 characters' });
  if (userName.length > 50 || firstName.length > 50 || lastName.length > 50)
    return res.status(400).json({ result: 'Failure', message: 'Input too long' });

  db.query('SELECT id FROM users WHERE userName = ? OR email = ?', [userName, email], (err, rows) => {
    if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
    if (rows.length > 0) return res.status(409).json({ result: 'Failure', message: 'Username or email already taken' });

    const hash = bcrypt.hashSync(password, 10);
    db.query(
      'INSERT INTO users (firstName, lastName, userName, email, passwordHash, type) VALUES (?, ?, ?, ?, ?, ?)',
      [firstName, lastName, userName, email, hash, 'User'],
      (err) => {
        if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
        res.status(201).json({ result: 'Success', message: 'Account created' });
      }
    );
  });
});

// Login
app.post('/login', authLimiter, (req, res) => {
  const { userName, password } = req.body;
  if (!userName || !password)
    return res.status(400).json({ result: 'Failure', message: 'Username and password required' });

  db.query('SELECT * FROM users WHERE userName = ?', [userName], (err, rows) => {
    if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
    if (rows.length === 0) return res.status(401).json({ result: 'Failure', message: 'Invalid credentials' });

    const user = rows[0];
    const match = bcrypt.compareSync(password, user.passwordHash);
    if (!match) return res.status(401).json({ result: 'Failure', message: 'Invalid credentials' });

    req.session.user = { id: user.id, userName: user.userName, displayName: user.firstName + ' ' + user.lastName, type: user.type };
    res.json({ result: 'Success', user: req.session.user });
  });
});

// Logout
app.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ result: 'Success' }));
});

// Get current session
app.get('/session', (req, res) => {
  if (req.session.user) {
    res.json({ result: 'Success', user: req.session.user });
  } else {
    res.json({ result: 'None' });
  }
});

// ─── Channel Routes ───────────────────────────────────────────────────────────

// Get all channels
app.get('/channels', (req, res) => {
  db.query(
    `SELECT c.*, u.userName as creatorName FROM channels c 
     JOIN users u ON c.createdBy = u.id 
     ORDER BY c.createdAt DESC`,
    (err, rows) => {
      if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
      res.json({ result: 'Success', channels: rows });
    }
  );
});

// Create channel
app.post('/channels', requireAuth, postLimiter, (req, res) => {
  const { name, description } = req.body;
  if (!name || name.trim() === '')
    return res.status(400).json({ result: 'Failure', message: 'Channel name is required' });
  if (name.length > 100)
    return res.status(400).json({ result: 'Failure', message: 'Channel name too long' });

  const userId = req.session.user.id;
  db.query('INSERT INTO channels (name, description, createdBy) VALUES (?, ?, ?)',
    [name.trim(), description || null, userId],
    (err, result) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ result: 'Failure', message: 'Channel name already exists' });
        return res.status(500).json({ result: 'Failure', message: 'DB error' });
      }
      res.status(201).json({ result: 'Success', id: result.insertId });
    }
  );
});

// Delete channel (admin)
app.delete('/channels/:id', requireAdmin, (req, res) => {
  db.query('DELETE FROM channels WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
    res.json({ result: 'Success' });
  });
});

// ─── Post Routes ──────────────────────────────────────────────────────────────

// Get posts in a channel
app.get('/channels/:channelId/posts', (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = 10;
  const offset = (page - 1) * limit;
  const userId = req.session.user ? req.session.user.id : null;

  db.query(
    `SELECT p.*, u.userName, u.firstName, u.lastName,
      (SELECT COUNT(*) FROM votes WHERE targetType='post' AND targetId=p.id AND value=1) as upVotes,
      (SELECT COUNT(*) FROM votes WHERE targetType='post' AND targetId=p.id AND value=-1) as downVotes,
      (SELECT value FROM votes WHERE targetType='post' AND targetId=p.id AND userId=?) as myVote,
      (SELECT COUNT(*) FROM replies WHERE postId=p.id) as replyCount,
      (SELECT a.filename FROM attachments a WHERE a.targetType='post' AND a.targetId=p.id LIMIT 1) as image
     FROM posts p
     JOIN users u ON p.authorId = u.id
     WHERE p.channelId = ?
     ORDER BY p.createdAt DESC
     LIMIT ? OFFSET ?`,
    [userId, req.params.channelId, limit, offset],
    (err, rows) => {
      if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
      db.query('SELECT COUNT(*) as total FROM posts WHERE channelId = ?', [req.params.channelId], (err2, countRows) => {
        const total = countRows ? countRows[0].total : 0;
        res.json({ result: 'Success', posts: rows, total, page, pages: Math.ceil(total / limit) });
      });
    }
  );
});

// Create post (with optional image)
app.post('/channels/:channelId/posts', requireAuth, postLimiter, upload.single('image'), (req, res) => {
  const { title, body } = req.body;
  if (!title || title.trim() === '')
    return res.status(400).json({ result: 'Failure', message: 'Title is required' });
  if (!body || body.trim() === '')
    return res.status(400).json({ result: 'Failure', message: 'Body is required' });
  if (title.length > 255)
    return res.status(400).json({ result: 'Failure', message: 'Title too long (max 255)' });

  const userId = req.session.user.id;
  db.query(
    'INSERT INTO posts (channelId, authorId, title, body) VALUES (?, ?, ?, ?)',
    [req.params.channelId, userId, title.trim(), body.trim()],
    (err, result) => {
      if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
      const postId = result.insertId;
      if (req.file) {
        db.query(
          'INSERT INTO attachments (targetType, targetId, mimeType, sizeBytes, filename) VALUES (?, ?, ?, ?, ?)',
          ['post', postId, req.file.mimetype, req.file.size, req.file.filename],
          () => res.status(201).json({ result: 'Success', id: postId })
        );
      } else {
        res.status(201).json({ result: 'Success', id: postId });
      }
    }
  );
});

// Delete post (admin)
app.delete('/posts/:id', requireAdmin, (req, res) => {
  db.query('DELETE FROM posts WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
    res.json({ result: 'Success' });
  });
});

// ─── Reply Routes ─────────────────────────────────────────────────────────────

// Get replies for a post (nested)
app.get('/posts/:postId/replies', (req, res) => {
  const userId = req.session.user ? req.session.user.id : null;
  db.query(
    `SELECT r.*, u.userName, u.firstName, u.lastName,
      (SELECT COUNT(*) FROM votes WHERE targetType='reply' AND targetId=r.id AND value=1) as upVotes,
      (SELECT COUNT(*) FROM votes WHERE targetType='reply' AND targetId=r.id AND value=-1) as downVotes,
      (SELECT value FROM votes WHERE targetType='reply' AND targetId=r.id AND userId=?) as myVote,
      (SELECT a.filename FROM attachments a WHERE a.targetType='reply' AND a.targetId=r.id LIMIT 1) as image
     FROM replies r
     JOIN users u ON r.authorId = u.id
     WHERE r.postId = ?
     ORDER BY r.createdAt ASC`,
    [userId, req.params.postId],
    (err, rows) => {
      if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
      res.json({ result: 'Success', replies: rows });
    }
  );
});

// Create reply
app.post('/posts/:postId/replies', requireAuth, postLimiter, upload.single('image'), (req, res) => {
  const { body, parentReplyId } = req.body;
  if (!body || body.trim() === '')
    return res.status(400).json({ result: 'Failure', message: 'Reply body is required' });
  if (body.length > 5000)
    return res.status(400).json({ result: 'Failure', message: 'Reply too long' });

  const userId = req.session.user.id;
  db.query(
    'INSERT INTO replies (postId, parentReplyId, authorId, body) VALUES (?, ?, ?, ?)',
    [req.params.postId, parentReplyId || null, userId, body.trim()],
    (err, result) => {
      if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
      const replyId = result.insertId;
      if (req.file) {
        db.query(
          'INSERT INTO attachments (targetType, targetId, mimeType, sizeBytes, filename) VALUES (?, ?, ?, ?, ?)',
          ['reply', replyId, req.file.mimetype, req.file.size, req.file.filename],
          () => res.status(201).json({ result: 'Success', id: replyId })
        );
      } else {
        res.status(201).json({ result: 'Success', id: replyId });
      }
    }
  );
});

// Delete reply (admin)
app.delete('/replies/:id', requireAdmin, (req, res) => {
  db.query('DELETE FROM replies WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
    res.json({ result: 'Success' });
  });
});

// ─── Vote Routes ──────────────────────────────────────────────────────────────

// Cast or update vote
app.post('/vote', requireAuth, (req, res) => {
  const { targetType, targetId, value } = req.body;
  if (!['post', 'reply'].includes(targetType))
    return res.status(400).json({ result: 'Failure', message: 'Invalid target type' });
  if (![1, -1, 0].includes(Number(value)))
    return res.status(400).json({ result: 'Failure', message: 'Invalid vote value' });

  const userId = req.session.user.id;
  const val = Number(value);

  if (val === 0) {
    db.query('DELETE FROM votes WHERE userId=? AND targetType=? AND targetId=?',
      [userId, targetType, targetId],
      (err) => {
        if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
        res.json({ result: 'Success' });
      }
    );
  } else {
    db.query(
      'INSERT INTO votes (userId, targetType, targetId, value) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE value=?',
      [userId, targetType, targetId, val, val],
      (err) => {
        if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
        res.json({ result: 'Success' });
      }
    );
  }
});

// ─── Search Routes ────────────────────────────────────────────────────────────

// 1. Substring search across posts + replies
app.get('/search/content', (req, res) => {
  const { q, page } = req.query;
  if (!q) return res.status(400).json({ result: 'Failure', message: 'Query required' });
  const pg = parseInt(page) || 1;
  const limit = 10;
  const offset = (pg - 1) * limit;
  const term = `%${q}%`;

  db.query(
    `(SELECT 'post' as type, p.id, p.id as postId, p.channelId, p.title, p.body, u.userName, c.name as channelName, p.createdAt
      FROM posts p JOIN users u ON p.authorId=u.id JOIN channels c ON p.channelId=c.id
      WHERE p.title LIKE ? OR p.body LIKE ?)
     UNION
     (SELECT 'reply' as type, r.id, p.id as postId, p.channelId, '' as title, r.body, u.userName, c.name as channelName, r.createdAt
      FROM replies r JOIN users u ON r.authorId=u.id JOIN posts p ON r.postId=p.id JOIN channels c ON p.channelId=c.id
      WHERE r.body LIKE ?)
     ORDER BY createdAt DESC LIMIT ? OFFSET ?`,
    [term, term, term, limit, offset],
    (err, rows) => {
      if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
      res.json({ result: 'Success', results: rows });
    }
  );
});

// 2. Content by specific author
app.get('/search/by-user', (req, res) => {
  const { userName, page } = req.query;
  if (!userName) return res.status(400).json({ result: 'Failure', message: 'Username required' });
  const pg = parseInt(page) || 1;
  const limit = 10;
  const offset = (pg - 1) * limit;

  db.query(
    `(SELECT 'post' as type, p.id, p.id as postId, p.channelId, p.title, p.body, u.userName, c.name as channelName, p.createdAt
      FROM posts p JOIN users u ON p.authorId=u.id JOIN channels c ON p.channelId=c.id
      WHERE u.userName LIKE ?)
     UNION
     (SELECT 'reply' as type, r.id, p.id as postId, p.channelId, '' as title, r.body, u.userName, c.name as channelName, r.createdAt
      FROM replies r JOIN users u ON r.authorId=u.id JOIN posts p ON r.postId=p.id JOIN channels c ON p.channelId=c.id
      WHERE u.userName LIKE ?)
     ORDER BY createdAt DESC LIMIT ? OFFSET ?`,
    [`%${userName}%`, `%${userName}%`, limit, offset],
    (err, rows) => {
      if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
      res.json({ result: 'Success', results: rows });
    }
  );
});

// 3. User with most posts
app.get('/search/most-posts', (req, res) => {
  db.query(
    `SELECT u.userName, COUNT(p.id) as postCount 
     FROM users u LEFT JOIN posts p ON u.id = p.authorId 
     GROUP BY u.id ORDER BY postCount DESC LIMIT 10`,
    (err, rows) => {
      if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
      res.json({ result: 'Success', results: rows });
    }
  );
});

// 4. User with least posts
app.get('/search/least-posts', (req, res) => {
  db.query(
    `SELECT u.userName, COUNT(p.id) as postCount 
     FROM users u LEFT JOIN posts p ON u.id = p.authorId 
     GROUP BY u.id ORDER BY postCount ASC LIMIT 10`,
    (err, rows) => {
      if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
      res.json({ result: 'Success', results: rows });
    }
  );
});

// 5. Highest ranked content (net score)
app.get('/search/top-rated', (req, res) => {
  db.query(
    `SELECT 'post' as type, p.id, p.id as postId, p.channelId, p.title, p.body, u.userName, c.name as channelName,
       (SELECT COALESCE(SUM(value),0) FROM votes WHERE targetType='post' AND targetId=p.id) as score
     FROM posts p JOIN users u ON p.authorId=u.id JOIN channels c ON p.channelId=c.id
     ORDER BY score DESC LIMIT 10`,
    (err, rows) => {
      if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
      res.json({ result: 'Success', results: rows });
    }
  );
});

// 6. Lowest ranked content
app.get('/search/lowest-rated', (req, res) => {
  db.query(
    `SELECT 'post' as type, p.id, p.id as postId, p.channelId, p.title, p.body, u.userName, c.name as channelName,
       (SELECT COALESCE(SUM(value),0) FROM votes WHERE targetType='post' AND targetId=p.id) as score
     FROM posts p JOIN users u ON p.authorId=u.id JOIN channels c ON p.channelId=c.id
     ORDER BY score ASC LIMIT 10`,
    (err, rows) => {
      if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
      res.json({ result: 'Success', results: rows });
    }
  );
});

// ─── Admin Routes ─────────────────────────────────────────────────────────────

// Get all users
app.get('/admin/users', requireAdmin, (req, res) => {
  db.query('SELECT id, userName, firstName, lastName, email, type, createdAt FROM users', (err, rows) => {
    if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
    res.json({ result: 'Success', users: rows });
  });
});

// Delete user (admin, cannot delete self)
app.delete('/admin/users/:id', requireAdmin, (req, res) => {
  if (Number(req.params.id) === req.session.user.id)
    return res.status(400).json({ result: 'Failure', message: 'Cannot delete yourself' });
  db.query('DELETE FROM users WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
    res.json({ result: 'Success' });
  });
});

// Get all posts (admin)
app.get('/admin/posts', requireAdmin, (req, res) => {
  db.query(
    `SELECT p.id, p.title, p.body, p.createdAt,
       u.userName as authorName, c.name as channelName, c.id as channelId
     FROM posts p
     JOIN users u ON p.authorId = u.id
     JOIN channels c ON p.channelId = c.id
     ORDER BY p.createdAt DESC`,
    (err, rows) => {
      if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
      res.json({ result: 'Success', posts: rows });
    }
  );
});

// Get all replies (admin)
app.get('/admin/replies', requireAdmin, (req, res) => {
  db.query(
    `SELECT r.id, r.body, r.createdAt,
       u.userName as authorName, c.name as channelName, p.title as postTitle, p.id as postId
     FROM replies r
     JOIN users u ON r.authorId = u.id
     JOIN posts p ON r.postId = p.id
     JOIN channels c ON p.channelId = c.id
     ORDER BY r.createdAt DESC`,
    (err, rows) => {
      if (err) return res.status(500).json({ result: 'Failure', message: 'DB error' });
      res.json({ result: 'Success', replies: rows });
    }
  );
});

// ─── Image Serving ────────────────────────────────────────────────────────────

app.get('/images/:filename', (req, res) => {
  const filename = path.basename(req.params.filename); // prevent path traversal
  const filepath = path.join(__dirname, 'public/images', filename);
  if (!fs.existsSync(filepath)) return res.status(404).json({ result: 'Failure', message: 'Image not found' });
  res.sendFile(filepath);
});

// ─── Start Server ─────────────────────────────────────────────────────────────

app.listen(8080, () => console.log('Server running on port 8080'));
