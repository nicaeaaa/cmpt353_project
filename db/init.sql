-- ─── Schema ───────────────────────────────────────────────────────────────────

CREATE DATABASE IF NOT EXISTS projectDB;
USE projectDB;

CREATE TABLE IF NOT EXISTS users (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  firstName    VARCHAR(100) NOT NULL,
  lastName     VARCHAR(100) NOT NULL,
  userName     VARCHAR(100) NOT NULL UNIQUE,
  email        VARCHAR(100) NOT NULL UNIQUE,
  passwordHash VARCHAR(255) NOT NULL,
  type         ENUM('User','Administrator') NOT NULL DEFAULT 'User',
  createdAt    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_userName (userName)
);

CREATE TABLE IF NOT EXISTS channels (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  createdBy   INT UNSIGNED NOT NULL,
  createdAt   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (createdBy) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_name (name)
);

CREATE TABLE IF NOT EXISTS posts (
  id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  channelId INT UNSIGNED NOT NULL,
  authorId  INT UNSIGNED NOT NULL,
  title     VARCHAR(255) NOT NULL,
  body      TEXT NOT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (channelId) REFERENCES channels(id) ON DELETE CASCADE,
  FOREIGN KEY (authorId)  REFERENCES users(id) ON DELETE CASCADE,
  FULLTEXT INDEX ft_posts (title, body),
  INDEX idx_channelId (channelId)
);

CREATE TABLE IF NOT EXISTS replies (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  postId        INT UNSIGNED NOT NULL,
  parentReplyId INT UNSIGNED,
  authorId      INT UNSIGNED NOT NULL,
  body          TEXT NOT NULL,
  createdAt     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (postId)        REFERENCES posts(id)   ON DELETE CASCADE,
  FOREIGN KEY (parentReplyId) REFERENCES replies(id) ON DELETE CASCADE,
  FOREIGN KEY (authorId)      REFERENCES users(id)   ON DELETE CASCADE,
  INDEX idx_postId (postId)
);

CREATE TABLE IF NOT EXISTS votes (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  userId     INT UNSIGNED NOT NULL,
  targetType ENUM('post','reply') NOT NULL,
  targetId   INT UNSIGNED NOT NULL,
  value      TINYINT NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_vote (userId, targetType, targetId),
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_target (targetType, targetId)
);

CREATE TABLE IF NOT EXISTS attachments (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  targetType ENUM('post','reply') NOT NULL,
  targetId   INT UNSIGNED NOT NULL,
  mimeType   VARCHAR(50) NOT NULL,
  sizeBytes  INT UNSIGNED NOT NULL,
  filename   VARCHAR(255) NOT NULL,
  createdAt  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_target (targetType, targetId)
);

-- ─── Seed Data ────────────────────────────────────────────────────────────────
-- Admin password: Admin123
-- Alice password: Password1
-- Bob password:   Password1

INSERT INTO users (firstName, lastName, userName, email, passwordHash, type) VALUES
  ('Admin', 'User',  'Admin', 'admin@admin.com',   '$2b$10$FEvG5cj3gUo7qH8q7K8GRevXHEMNlgfwhDXoGgGJ9eZfjIBGaLmd6', 'Administrator'),
  ('Alice', 'Smith', 'alice', 'alice@example.com', '$2b$10$ZuSS605CpmnCz3e04PGruOYA8YTcscymJ238Tr7ZOCJciNv4U2deG', 'User'),
  ('Bob',   'Jones', 'bob',   'bob@example.com',   '$2b$10$2RUCdvUlOUd2myWuQy7FaO47tXgdJKGwowVrF/QQli0Ryild6Sity',   'User');

INSERT INTO channels (name, description, createdBy) VALUES
  ('general',    'General programming discussion', 1),
  ('javascript', 'JavaScript questions and tips',  2),
  ('databases',  'SQL, NoSQL, and everything DB',  1);

INSERT INTO posts (channelId, authorId, title, body) VALUES
  (1, 2, 'Welcome to the forum!',              'This is a place for programming questions. Feel free to ask anything!'),
  (2, 3, 'How do async/await work?',           'I keep getting confused between promises and async/await. Can someone explain?'),
  (2, 2, 'Best way to center a div in CSS?',   'I have tried margin auto but it does not always work. What is the correct approach?'),
  (3, 1, 'SQL vs NoSQL: when to use each?',    'Working on a new project and unsure which database type to choose. Thoughts?');

INSERT INTO replies (postId, parentReplyId, authorId, body) VALUES
  (1, NULL, 1, 'Thanks for joining! Let us know if you have any questions.'),
  (2, NULL, 2, 'Async/await is syntactic sugar over promises. It makes async code look synchronous.'),
  (2, 2,    3, 'Great explanation! Does that mean I can still use .then() with async functions?'),
  (3, NULL, 3, 'For structured data with complex queries, use SQL. For flexible schemas at scale, NoSQL.');

INSERT INTO votes (userId, targetType, targetId, value) VALUES
  (1, 'post',  2, 1),
  (2, 'post',  2, 1),
  (3, 'reply', 2, 1);
