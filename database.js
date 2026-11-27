const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'blog.db');
const db = new DatabaseSync(DB_PATH);

// Initialize schema
function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      content TEXT NOT NULL,
      excerpt TEXT,
      author TEXT DEFAULT 'Huremics',
      status TEXT DEFAULT 'published', -- 'published' or 'draft'
      labels TEXT DEFAULT '',          -- comma separated
      location TEXT DEFAULT '',
      allow_comments INTEGER DEFAULT 1,
      published_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      author_email TEXT DEFAULT '',
      author_website TEXT DEFAULT '',
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Seed default settings if empty
  const getSetting = db.prepare('SELECT value FROM settings WHERE key = ?');
  const setSetting = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');

  if (!getSetting.get('blog_title')) {
    setSetting.run('blog_title', 'Health and efficiency');
    setSetting.run('blog_description', 'Un blog personal de música, hallazgos sonoros y reflexiones.');
    setSetting.run('author_name', 'Huremics');
    setSetting.run('author_bio', 'Aficionado a la música, coleccionista y archivista.');
    setSetting.run('disclaimer', 'None of the download links on this blog are hosted on my own servers. All files are for promotional and educational purposes only.');
  }

  // Seed initial posts if no posts exist
  const countStmt = db.prepare('SELECT COUNT(*) as count FROM posts');
  const count = countStmt.get().count;

  if (count === 0) {
    seedInitialPosts();
  }
}

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // remove accents
    .replace(/[^a-z0-9 -]/g, '') // remove invalid chars
    .replace(/\s+/g, '-') // collapse whitespace and replace by -
    .replace(/-+/g, '-'); // collapse dashes
}

function extractExcerpt(html, maxLen = 300) {
  // Check for Blogger jump-break <!--more-->
  if (html.includes('<!--more-->')) {
    const parts = html.split('<!--more-->');
    return parts[0];
  }
  // Strip tags for automatic summary
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length <= maxLen) return text;
  return text.substring(0, maxLen) + '...';
}

function seedInitialPosts() {
  const insert = db.prepare(`
    INSERT INTO posts (title, slug, content, excerpt, author, status, labels, published_at)
    VALUES (?, ?, ?, ?, ?, 'published', ?, ?)
  `);

  const p1Content = `<p>I promised to promote this band a really long time ago (sorry Jean!), but i suck at keeping promises and i suck at promoting, so check them out, specially if you are a fan of C86, Twee or Speed Metal</p>
<div style="text-align: center; margin: 20px 0;">
  <div style="background: #f7f5ea; padding: 20px; border: 1px dashed #aa7c5e; display: inline-block; max-width: 90%;">
    <p><strong>[Player / Streaming audio embed]</strong></p>
    <p><em>Bandcamp / Album stream preview</em></p>
    <a href="https://bandcamp.com" target="_blank" rel="noopener">Escuchar álbum completo en Bandcamp &rarr;</a>
  </div>
</div>
<p>Their melodic sensibility captures the golden era of jangle guitar and energetic drums. Definitely worth giving a spin.</p>`;

  const p2Content = `<p>A warm welcome to this personal space. This blog was created to share discoveries, record memories, and document notes with the simplicity and charm of the classic web.</p>
<!--more-->
<p>In this space you will find music recommendations, articles, and reviews. Everything formatted cleanly with a nod to the timeless aesthetic of Blogger's Ethereal theme.</p>
<blockquote>"A little order, a little grace... something to do with the human heart."</blockquote>
<p>Feel free to explore the archives and leave comments!</p>`;

  const p3Content = `<p>A quick retrospective on Close Lobsters and the timeless singles from the 80s indie explosion.</p>
<p>The punchy basslines, crisp 12-string guitars, and unmistakable vocal delivery made this era truly special. What are your favorite tracks?</p>`;

  insert.run(
    'A little order, little grace... something to do with the human heart',
    'a-little-order-little-grace-something-to-do-with-the-human-heart',
    p1Content,
    extractExcerpt(p1Content),
    'Huremics',
    'c86, twee, indie pop, review',
    '2014-08-07 16:32:00'
  );

  insert.run(
    'Back in the game, last entry.',
    'back-in-the-game-last-entry',
    p2Content,
    extractExcerpt(p2Content),
    'Huremics',
    'general, updates, indie',
    '2015-04-12 20:15:00'
  );

  insert.run(
    'Close Lobsters - Forever until victory',
    'close-lobsters-forever-until-victory',
    p3Content,
    extractExcerpt(p3Content),
    'Huremics',
    'c86, retro, guitar pop',
    '2013-12-05 14:10:00'
  );
}

// Queries
const queries = {
  getPosts({ status = 'published', label = null, search = null, year = null, month = null, limit = 10, offset = 0 } = {}) {
    let sql = 'SELECT * FROM posts WHERE 1=1';
    const params = [];

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (label) {
      sql += ' AND (labels LIKE ? OR labels LIKE ? OR labels LIKE ? OR labels = ?)';
      params.push(`%, ${label}%`, `%${label},%`, `%${label}%`, label);
    }
    if (search) {
      sql += ' AND (title LIKE ? OR content LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (year) {
      if (month) {
        const mStr = String(month).padStart(2, '0');
        sql += " AND strftime('%Y-%m', published_at) = ?";
        params.push(`${year}-${mStr}`);
      } else {
        sql += " AND strftime('%Y', published_at) = ?";
        params.push(String(year));
      }
    }

    // Count total matching
    const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total');
    const totalCount = db.prepare(countSql).get(...params).total;

    sql += ' ORDER BY published_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const posts = db.prepare(sql).all(...params);

    // Attach comments count to each post
    const commentCountStmt = db.prepare('SELECT COUNT(*) as c FROM comments WHERE post_id = ?');
    for (const post of posts) {
      post.comment_count = commentCountStmt.get(post.id).c;
      post.labels_list = post.labels ? post.labels.split(',').map(s => s.trim()).filter(Boolean) : [];
      post.has_more = post.content.includes('<!--more-->');
    }

    return { posts, total: totalCount };
  },

  getPostBySlug(slug) {
    const post = db.prepare('SELECT * FROM posts WHERE slug = ?').get(slug);
    if (!post) return null;
    post.comment_count = db.prepare('SELECT COUNT(*) as c FROM comments WHERE post_id = ?').get(post.id).c;
    post.labels_list = post.labels ? post.labels.split(',').map(s => s.trim()).filter(Boolean) : [];
    return post;
  },

  getPostById(id) {
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
    if (!post) return null;
    post.comment_count = db.prepare('SELECT COUNT(*) as c FROM comments WHERE post_id = ?').get(post.id).c;
    post.labels_list = post.labels ? post.labels.split(',').map(s => s.trim()).filter(Boolean) : [];
    return post;
  },

  getAdjacentPosts(published_at, id) {
    // Newer post: published_at > this post (or = and id > this post)
    const newer = db.prepare(`
      SELECT id, title, slug, published_at FROM posts
      WHERE status = 'published' AND (published_at > ? OR (published_at = ? AND id > ?))
      ORDER BY published_at ASC, id ASC LIMIT 1
    `).get(published_at, published_at, id);

    // Older post: published_at < this post (or = and id < this post)
    const older = db.prepare(`
      SELECT id, title, slug, published_at FROM posts
      WHERE status = 'published' AND (published_at < ? OR (published_at = ? AND id < ?))
      ORDER BY published_at DESC, id DESC LIMIT 1
    `).get(published_at, published_at, id);

    return { newer: newer || null, older: older || null };
  },

  createPost({ title, slug, content, author = 'Huremics', status = 'published', labels = '', location = '', allow_comments = 1, published_at = null }) {
    if (!slug || slug.trim() === '') {
      slug = slugify(title);
    } else {
      slug = slugify(slug);
    }

    // Ensure unique slug
    let finalSlug = slug;
    let counter = 1;
    while (db.prepare('SELECT id FROM posts WHERE slug = ?').get(finalSlug)) {
      finalSlug = `${slug}-${counter++}`;
    }

    const pubDate = published_at || new Date().toISOString().replace('T', ' ').substring(0, 19);
    const excerpt = extractExcerpt(content);

    const stmt = db.prepare(`
      INSERT INTO posts (title, slug, content, excerpt, author, status, labels, location, allow_comments, published_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);

    const result = stmt.run(title, finalSlug, content, excerpt, author, status, labels, location, allow_comments ? 1 : 0, pubDate);
    return this.getPostById(result.lastInsertRowid);
  },

  updatePost(id, { title, slug, content, author, status, labels, location, allow_comments, published_at }) {
    const current = this.getPostById(id);
    if (!current) return null;

    let finalSlug = current.slug;
    if (slug && slug !== current.slug) {
      finalSlug = slugify(slug);
      let counter = 1;
      while (true) {
        const existing = db.prepare('SELECT id FROM posts WHERE slug = ? AND id != ?').get(finalSlug, id);
        if (!existing) break;
        finalSlug = `${slugify(slug)}-${counter++}`;
      }
    }

    const newTitle = title !== undefined ? title : current.title;
    const newContent = content !== undefined ? content : current.content;
    const newExcerpt = extractExcerpt(newContent);
    const newAuthor = author !== undefined ? author : current.author;
    const newStatus = status !== undefined ? status : current.status;
    const newLabels = labels !== undefined ? labels : current.labels;
    const newLocation = location !== undefined ? location : current.location;
    const newAllowComments = allow_comments !== undefined ? (allow_comments ? 1 : 0) : current.allow_comments;
    const newPubDate = published_at !== undefined ? published_at : current.published_at;

    const stmt = db.prepare(`
      UPDATE posts
      SET title = ?, slug = ?, content = ?, excerpt = ?, author = ?, status = ?,
          labels = ?, location = ?, allow_comments = ?, published_at = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    stmt.run(newTitle, finalSlug, newContent, newExcerpt, newAuthor, newStatus, newLabels, newLocation, newAllowComments, newPubDate, id);
    return this.getPostById(id);
  },

  deletePost(id) {
    db.prepare('DELETE FROM comments WHERE post_id = ?').run(id);
    const res = db.prepare('DELETE FROM posts WHERE id = ?').run(id);
    return res.changes > 0;
  },

  getArchiveTree() {
    const rows = db.prepare(`
      SELECT id, title, slug, published_at,
             strftime('%Y', published_at) as year,
             strftime('%m', published_at) as month
      FROM posts
      WHERE status = 'published'
      ORDER BY published_at DESC
    `).all();

    const monthNames = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
    ];

    const tree = {};
    for (const row of rows) {
      const y = row.year;
      const mNum = parseInt(row.month, 10);
      const mName = monthNames[mNum - 1];

      if (!tree[y]) {
        tree[y] = { count: 0, months: {} };
      }
      tree[y].count++;

      if (!tree[y].months[mNum]) {
        tree[y].months[mNum] = { name: mName, count: 0, posts: [] };
      }
      tree[y].months[mNum].count++;
      tree[y].months[mNum].posts.push({
        id: row.id,
        title: row.title,
        slug: row.slug,
        published_at: row.published_at
      });
    }

    return tree;
  },

  getAllLabels() {
    const rows = db.prepare("SELECT labels FROM posts WHERE status = 'published'").all();
    const map = {};
    for (const r of rows) {
      if (!r.labels) continue;
      const parts = r.labels.split(',').map(s => s.trim()).filter(Boolean);
      for (const p of parts) {
        map[p] = (map[p] || 0) + 1;
      }
    }
    const result = Object.keys(map).sort().map(name => ({ name, count: map[name] }));
    return result;
  },

  getComments(post_id) {
    return db.prepare('SELECT * FROM comments WHERE post_id = ? ORDER BY created_at ASC').all(post_id);
  },

  addComment(post_id, { author_name, author_email = '', author_website = '', content }) {
    const stmt = db.prepare(`
      INSERT INTO comments (post_id, author_name, author_email, author_website, content)
      VALUES (?, ?, ?, ?, ?)
    `);
    const res = stmt.run(post_id, author_name, author_email, author_website, content);
    return db.prepare('SELECT * FROM comments WHERE id = ?').get(res.lastInsertRowid);
  },

  deleteComment(comment_id) {
    const res = db.prepare('DELETE FROM comments WHERE id = ?').run(comment_id);
    return res.changes > 0;
  },

  getSettings() {
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const settings = {};
    for (const r of rows) settings[r.key] = r.value;
    return settings;
  },

  updateSettings(data) {
    const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
    for (const [k, v] of Object.entries(data)) {
      stmt.run(k, String(v));
    }
    return this.getSettings();
  }
};

initSchema();

module.exports = {
  db,
  queries,
  slugify
};
