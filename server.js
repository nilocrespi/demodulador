const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { queries } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static directories
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, 'public')));

// Configure Multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'img-' + uniqueSuffix + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB limit
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp|svg/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext && mime) {
      return cb(null, true);
    }
    cb(new Error('Solo se permiten archivos de imagen (JPG, PNG, GIF, WebP, SVG).'));
  }
});

// ======================== API ROUTES ======================== //

// Upload image
app.post('/api/upload', upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se subió ningún archivo' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({
      url: fileUrl,
      filename: req.file.filename,
      size: req.file.size
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List posts with pagination, filters
app.get('/api/posts', (req, res) => {
  try {
    const { status, label, search, year, month, page = 1, limit = 7 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, parseInt(limit, 10));
    const offset = (pageNum - 1) * limitNum;

    const result = queries.getPosts({
      status: status !== undefined ? status : 'published',
      label,
      search,
      year: year ? parseInt(year, 10) : null,
      month: month ? parseInt(month, 10) : null,
      limit: limitNum,
      offset
    });

    const totalPages = Math.ceil(result.total / limitNum);

    res.json({
      posts: result.posts,
      total: result.total,
      page: pageNum,
      limit: limitNum,
      totalPages,
      hasNext: pageNum < totalPages,
      hasPrev: pageNum > 1
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single post by slug or ID
app.get('/api/posts/:identifier', (req, res) => {
  try {
    const { identifier } = req.params;
    let post = null;

    if (/^\d+$/.test(identifier)) {
      post = queries.getPostById(parseInt(identifier, 10));
    } else {
      post = queries.getPostBySlug(identifier);
    }

    if (!post) {
      return res.status(404).json({ error: 'Entrada no encontrada' });
    }

    const adjacent = queries.getAdjacentPosts(post.published_at, post.id);
    const comments = queries.getComments(post.id);

    res.json({
      post,
      adjacent,
      comments
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create new post
app.post('/api/posts', (req, res) => {
  try {
    const { title, slug, content, author, status, labels, location, allow_comments, published_at } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'El título de la entrada es requerido' });
    }

    const newPost = queries.createPost({
      title: title.trim(),
      slug,
      content: content || '',
      author: author || 'Huremics',
      status: status || 'published',
      labels: labels || '',
      location: location || '',
      allow_comments: allow_comments !== undefined ? allow_comments : 1,
      published_at: published_at || null
    });

    res.status(201).json(newPost);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update post
app.put('/api/posts/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const updated = queries.updatePost(id, req.body);
    if (!updated) {
      return res.status(404).json({ error: 'Entrada no encontrada' });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete post
app.delete('/api/posts/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const success = queries.deletePost(id);
    if (!success) {
      return res.status(404).json({ error: 'Entrada no encontrada' });
    }
    res.json({ success: true, message: 'Entrada eliminada correctamente' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Comments for a post
app.get('/api/posts/:id/comments', (req, res) => {
  try {
    const postId = parseInt(req.params.id, 10);
    const comments = queries.getComments(postId);
    res.json(comments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/posts/:id/comments', (req, res) => {
  try {
    const postId = parseInt(req.params.id, 10);
    const { author_name, author_email, author_website, content } = req.body;

    if (!author_name || !author_name.trim()) {
      return res.status(400).json({ error: 'El nombre es obligatorio' });
    }
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'El comentario no puede estar vacío' });
    }

    const comment = queries.addComment(postId, {
      author_name: author_name.trim(),
      author_email: author_email ? author_email.trim() : '',
      author_website: author_website ? author_website.trim() : '',
      content: content.trim()
    });

    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/comments/:id', (req, res) => {
  try {
    const commentId = parseInt(req.params.id, 10);
    const success = queries.deleteComment(commentId);
    if (!success) {
      return res.status(404).json({ error: 'Comentario no encontrado' });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Sidebar data (Archive tree, labels, settings)
app.get('/api/sidebar', (req, res) => {
  try {
    const archive = queries.getArchiveTree();
    const labels = queries.getAllLabels();
    const settings = queries.getSettings();
    res.json({
      archive,
      labels,
      settings
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Settings
app.get('/api/settings', (req, res) => {
  try {
    res.json(queries.getSettings());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/settings', (req, res) => {
  try {
    const updated = queries.updateSettings(req.body);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================== HTML PAGES ======================== //

// Editor page
app.get('/editor', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'editor.html'));
});

// Admin management dashboard
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Single post view (supports /post/:slug, /p/:slug, or blogspot style /:year/:month/:slug)
app.get(['/post/:slug', '/p/:slug', '/:year/:month/:slug.html', '/:year/:month/:slug'], (req, res, next) => {
  // If it's a static file request that fell through, pass to next
  if (req.path.includes('.') && !req.path.endsWith('.html')) {
    return next();
  }
  res.sendFile(path.join(__dirname, 'public', 'post.html'));
});

// Home / Main blog view
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Catch-all 404
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server if run directly
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`===============================================`);
    console.log(`Blog server running on: http://localhost:${PORT}`);
    console.log(`Main view:   http://localhost:${PORT}/`);
    console.log(`Post editor: http://localhost:${PORT}/editor`);
    console.log(`Admin posts: http://localhost:${PORT}/admin`);
    console.log(`===============================================`);
  });
}

module.exports = app;

