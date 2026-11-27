// Blogspot Rich Post Editor Engine

const EditorApp = {
  postId: null,
  isHtmlMode: false,
  isSidebarOpen: true,
  postData: {
    title: '',
    content: '',
    slug: '',
    labels: '',
    location: '',
    status: 'published',
    allow_comments: 1,
    published_at: null,
    isCustomSlug: false,
    isCustomDate: false
  },
  existingLabels: [],

  async init() {
    this.setupEventListeners();
    await this.fetchExistingLabels();

    // Check if editing an existing post (?id=...)
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    if (id) {
      this.postId = parseInt(id, 10);
      await this.loadPostData(this.postId);
    } else {
      this.updatePermalinkPreview();
    }
  },

  async fetchExistingLabels() {
    try {
      const res = await fetch('/api/sidebar');
      const data = await res.json();
      if (data.labels) {
        this.existingLabels = data.labels;
        this.renderLabelChips();
      }
    } catch (e) {
      console.warn('Could not fetch labels for autocomplete', e);
    }
  },

  renderLabelChips() {
    const container = document.getElementById('suggested-labels');
    if (!container) return;
    if (!this.existingLabels || this.existingLabels.length === 0) {
      container.innerHTML = '';
      return;
    }

    container.innerHTML = this.existingLabels.map(l =>
      `<span class="label-chip" onclick="EditorApp.addLabel('${l.name}')">+ ${l.name}</span>`
    ).join('');
  },

  addLabel(labelName) {
    const input = document.getElementById('post-labels-input');
    const current = input.value.split(',').map(s => s.trim()).filter(Boolean);
    if (!current.includes(labelName)) {
      current.push(labelName);
      input.value = current.join(', ');
    }
  },

  async loadPostData(id) {
    try {
      const res = await fetch(`/api/posts/${id}`);
      if (!res.ok) throw new Error('Entrada no encontrada');
      const data = await res.json();
      const p = data.post;

      document.getElementById('post-title').value = p.title || '';

      // Convert <!--more--> to visual editor break
      const visualContent = (p.content || '').replace(/<!--more-->/g, '<hr class="jump-break-marker" />');
      document.getElementById('editor-paper').innerHTML = visualContent;
      document.getElementById('html-textarea').value = p.content || '';

      document.getElementById('post-labels-input').value = p.labels || '';
      document.getElementById('post-location-input').value = p.location || '';
      document.getElementById('post-slug-input').value = p.slug || '';

      // Set status
      this.postData.status = p.status || 'published';
      if (p.status === 'draft') {
        document.getElementById('btn-publish').textContent = 'Publicar';
      } else {
        document.getElementById('btn-publish').textContent = 'Actualizar';
      }

      // Allow comments
      if (p.allow_comments !== undefined) {
        const allowRadio = document.querySelector(`input[name="allow_comments"][value="${p.allow_comments}"]`);
        if (allowRadio) allowRadio.checked = true;
      }

      // Date
      if (p.published_at) {
        document.getElementById('date-custom').checked = true;
        document.getElementById('custom-date-container').style.display = 'block';
        const dLocal = p.published_at.replace(' ', 'T').substring(0, 16);
        document.getElementById('post-date-input').value = dLocal;
      }

      // Slug
      document.getElementById('slug-custom').checked = true;
      document.getElementById('custom-slug-container').style.display = 'block';
      this.updatePermalinkPreview();

    } catch (err) {
      alert('Error al cargar la entrada: ' + err.message);
    }
  },

  setupEventListeners() {
    const paper = document.getElementById('editor-paper');
    const htmlTextarea = document.getElementById('html-textarea');
    const titleInput = document.getElementById('post-title');

    // Title input generates automatic slug preview
    titleInput.addEventListener('input', () => {
      this.updatePermalinkPreview();
    });

    // Custom slug toggle
    const autoSlugRadio = document.getElementById('slug-auto');
    const customSlugRadio = document.getElementById('slug-custom');
    const customSlugContainer = document.getElementById('custom-slug-container');
    const customSlugInput = document.getElementById('post-slug-input');

    if (autoSlugRadio && customSlugRadio) {
      autoSlugRadio.addEventListener('change', () => {
        customSlugContainer.style.display = 'none';
        this.updatePermalinkPreview();
      });
      customSlugRadio.addEventListener('change', () => {
        customSlugContainer.style.display = 'block';
        this.updatePermalinkPreview();
      });
      customSlugInput.addEventListener('input', () => {
        this.updatePermalinkPreview();
      });
    }

    // Custom Date toggle
    const autoDateRadio = document.getElementById('date-auto');
    const customDateRadio = document.getElementById('date-custom');
    const customDateContainer = document.getElementById('custom-date-container');

    if (autoDateRadio && customDateRadio) {
      autoDateRadio.addEventListener('change', () => {
        customDateContainer.style.display = 'none';
      });
      customDateRadio.addEventListener('change', () => {
        customDateContainer.style.display = 'block';
        if (!document.getElementById('post-date-input').value) {
          const now = new Date();
          now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
          document.getElementById('post-date-input').value = now.toISOString().slice(0, 16);
        }
      });
    }

    // Toggle Sidebar Drawer
    const toggleSidebarBtn = document.getElementById('btn-toggle-sidebar');
    const sidebar = document.getElementById('editor-sidebar');
    if (toggleSidebarBtn && sidebar) {
      toggleSidebarBtn.addEventListener('click', () => {
        this.isSidebarOpen = !this.isSidebarOpen;
        sidebar.style.display = this.isSidebarOpen ? 'flex' : 'none';
      });
    }

    // Click inside editor paper to format images
    paper.addEventListener('click', (e) => {
      if (e.target.tagName === 'IMG') {
        this.showImageOptions(e.target);
      }
    });

    // Color Pickers Setup
    this.setupColorPalettes();
  },

  updatePermalinkPreview() {
    const title = document.getElementById('post-title').value.trim();
    const isCustom = document.getElementById('slug-custom') ? document.getElementById('slug-custom').checked : false;
    let slug = '';

    if (isCustom) {
      slug = document.getElementById('post-slug-input').value.trim();
    }
    if (!slug) {
      slug = this.slugify(title || 'titulo-de-la-entrada');
    } else {
      slug = this.slugify(slug);
    }

    const previewEl = document.getElementById('permalink-preview');
    if (previewEl) {
      previewEl.textContent = `${window.location.origin}/post/${slug}`;
    }
  },

  slugify(text) {
    return text
      .toString()
      .toLowerCase()
      .trim()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9 -]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  },

  // Switch between WYSIWYG and HTML view modes
  toggleEditorMode() {
    const paper = document.getElementById('editor-paper');
    const textarea = document.getElementById('html-textarea');
    const modeBtn = document.getElementById('btn-editor-mode');

    if (this.isHtmlMode) {
      // Switch to Compose Mode
      let code = textarea.value;
      // Convert <!--more--> to visual element
      code = code.replace(/<!--more-->/g, '<hr class="jump-break-marker" />');
      paper.innerHTML = code;
      textarea.style.display = 'none';
      paper.style.display = 'block';
      modeBtn.innerHTML = '✏️ Redactar';
      this.isHtmlMode = false;
    } else {
      // Switch to HTML Mode
      let html = paper.innerHTML;
      // Convert visual break to <!--more-->
      html = html.replace(/<hr class=["']jump-break-marker["'][^>]*>/gi, '<!--more-->');
      textarea.value = html;
      paper.style.display = 'none';
      textarea.style.display = 'block';
      modeBtn.innerHTML = '&lt;&gt; Vista HTML';
      this.isHtmlMode = true;
    }
  },

  getContentHTML() {
    if (this.isHtmlMode) {
      return document.getElementById('html-textarea').value;
    } else {
      const paper = document.getElementById('editor-paper');
      let html = paper.innerHTML;
      return html.replace(/<hr class=["']jump-break-marker["'][^>]*>/gi, '<!--more-->');
    }
  },

  // Standard execCommand wrapper
  exec(command, value = null) {
    if (this.isHtmlMode) return;
    document.getElementById('editor-paper').focus();
    document.execCommand(command, false, value);
  },

  applyFormatBlock(tag) {
    if (this.isHtmlMode) return;
    this.exec('formatBlock', `<${tag}>`);
  },

  applyFont(font) {
    if (this.isHtmlMode) return;
    this.exec('fontName', font);
  },

  applyFontSize(size) {
    if (this.isHtmlMode) return;
    this.exec('fontSize', size);
  },

  insertJumpBreak() {
    if (this.isHtmlMode) {
      const textarea = document.getElementById('html-textarea');
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      textarea.value = textarea.value.substring(0, start) + '\n<!--more-->\n' + textarea.value.substring(end);
      return;
    }
    this.exec('insertHTML', '<hr class="jump-break-marker" /><br>');
  },

  // Link Dialog
  openLinkModal() {
    const sel = window.getSelection();
    let selectedText = '';
    if (sel && sel.rangeCount > 0) {
      selectedText = sel.toString();
    }

    document.getElementById('link-text').value = selectedText;
    document.getElementById('link-url').value = '';
    document.getElementById('link-target').checked = true;
    document.getElementById('link-modal').style.display = 'flex';
  },

  confirmInsertLink() {
    const text = document.getElementById('link-text').value.trim();
    let url = document.getElementById('link-url').value.trim();
    const targetBlank = document.getElementById('link-target').checked;
    const nofollow = document.getElementById('link-nofollow').checked;

    if (!url) {
      alert('Por favor ingrese la URL del enlace');
      return;
    }

    if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('mailto:')) {
      url = 'https://' + url;
    }

    const displayText = text || url;
    const targetAttr = targetBlank ? ' target="_blank"' : '';
    const relAttr = nofollow ? ' rel="nofollow noopener"' : (targetBlank ? ' rel="noopener"' : '');

    const linkHtml = `<a href="${url}"${targetAttr}${relAttr}>${displayText}</a>`;

    if (this.isHtmlMode) {
      const textarea = document.getElementById('html-textarea');
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      textarea.value = textarea.value.substring(0, start) + linkHtml + textarea.value.substring(end);
    } else {
      this.exec('insertHTML', linkHtml);
    }

    this.closeModal('link-modal');
  },

  // Image Dialog & Uploading
  openImageModal() {
    document.getElementById('img-file-input').value = '';
    document.getElementById('img-url-input').value = '';
    document.getElementById('upload-status').textContent = '';
    this.switchImageTab('upload');
    document.getElementById('image-modal').style.display = 'flex';
  },

  switchImageTab(tabName) {
    document.querySelectorAll('#image-modal .modal-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('#image-modal .modal-tab-content').forEach(c => c.classList.remove('active'));

    document.getElementById(`tab-${tabName}`).classList.add('active');
    document.getElementById(`content-${tabName}`).classList.add('active');
  },

  async handleFileUpload(file) {
    if (!file) return;
    const statusEl = document.getElementById('upload-status');
    statusEl.style.color = '#333';
    statusEl.textContent = 'Subiendo imagen al servidor...';

    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Error al subir imagen');
      }

      const data = await res.json();
      statusEl.style.color = 'green';
      statusEl.textContent = '¡Imagen subida con éxito!';

      this.insertImageToEditor(data.url);
      setTimeout(() => this.closeModal('image-modal'), 400);

    } catch (err) {
      statusEl.style.color = 'red';
      statusEl.textContent = err.message;
    }
  },

  confirmInsertImageUrl() {
    const url = document.getElementById('img-url-input').value.trim();
    if (!url) {
      alert('Por favor ingrese la URL de la imagen');
      return;
    }
    this.insertImageToEditor(url);
    this.closeModal('image-modal');
  },

  insertImageToEditor(src) {
    const align = document.getElementById('img-align-select').value;
    const size = document.getElementById('img-size-select').value;
    const imgHtml = `<p style="text-align:${align};"><img src="${src}" class="align-${align}" style="max-width:${size}; height:auto;" alt="Imagen" /></p><br>`;

    if (this.isHtmlMode) {
      const textarea = document.getElementById('html-textarea');
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      textarea.value = textarea.value.substring(0, start) + '\n' + imgHtml + '\n' + textarea.value.substring(end);
    } else {
      this.exec('insertHTML', imgHtml);
    }
  },

  showImageOptions(imgEl) {
    const newAlign = prompt('Alineación de imagen: escribe "left", "center" o "right":', 'center');
    if (newAlign && ['left', 'center', 'right'].includes(newAlign.toLowerCase())) {
      imgEl.className = `align-${newAlign.toLowerCase()}`;
    }

    const newWidth = prompt('Tamaño de ancho (ej: 250px, 500px, 800px, o 100%):', imgEl.style.maxWidth || '100%');
    if (newWidth) {
      imgEl.style.maxWidth = newWidth;
    }
  },

  // Video Dialog
  openVideoModal() {
    document.getElementById('video-url-input').value = '';
    document.getElementById('video-modal').style.display = 'flex';
  },

  confirmInsertVideo() {
    let input = document.getElementById('video-url-input').value.trim();
    if (!input) {
      alert('Ingrese una URL de YouTube o código de inserción');
      return;
    }

    let embedHtml = '';

    // If it's already an iframe
    if (input.includes('<iframe')) {
      embedHtml = `<div style="text-align:center; margin:20px 0;">${input}</div><br>`;
    } else {
      // Check YouTube pattern
      let videoId = '';
      const ytMatch = input.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
      if (ytMatch && ytMatch[1]) {
        videoId = ytMatch[1];
        embedHtml = `
          <div style="text-align:center; margin:20px 0;">
            <div style="position:relative; padding-bottom:56.25%; height:0; overflow:hidden; max-width:100%;">
              <iframe style="position:absolute; top:0; left:0; width:100%; height:100%;"
                src="https://www.youtube.com/embed/${videoId}"
                frameborder="0" allowfullscreen></iframe>
            </div>
          </div><br>
        `;
      } else {
        // Generic video link or player
        embedHtml = `<div style="text-align:center; margin:20px 0;"><a href="${input}" target="_blank" rel="noopener">Ver video en enlace externo &rarr;</a></div><br>`;
      }
    }

    if (this.isHtmlMode) {
      const textarea = document.getElementById('html-textarea');
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      textarea.value = textarea.value.substring(0, start) + '\n' + embedHtml + '\n' + textarea.value.substring(end);
    } else {
      this.exec('insertHTML', embedHtml);
    }

    this.closeModal('video-modal');
  },

  // Color Palettes
  setupColorPalettes() {
    const colors = [
      '#000000', '#444444', '#666666', '#999999', '#cccccc', '#ffffff',
      '#ea4335', '#e67e22', '#f1c40f', '#2ecc71', '#1abc9c', '#3498db',
      '#9b59b6', '#83543e', '#aa7c5e', '#627349', '#1f1c1c', '#ffa575'
    ];

    const textColorPalette = document.getElementById('text-color-palette');
    const bgColorPalette = document.getElementById('bg-color-palette');

    if (textColorPalette) {
      textColorPalette.innerHTML = colors.map(c =>
        `<div class="color-swatch" style="background:${c};" onclick="EditorApp.applyColor('foreColor', '${c}')"></div>`
      ).join('');
    }

    if (bgColorPalette) {
      bgColorPalette.innerHTML = colors.map(c =>
        `<div class="color-swatch" style="background:${c};" onclick="EditorApp.applyColor('hiliteColor', '${c}')"></div>`
      ).join('');
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#btn-text-color') && !e.target.closest('#text-color-palette')) {
        if (textColorPalette) textColorPalette.style.display = 'none';
      }
      if (!e.target.closest('#btn-bg-color') && !e.target.closest('#bg-color-palette')) {
        if (bgColorPalette) bgColorPalette.style.display = 'none';
      }
    });
  },

  toggleColorPalette(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = el.style.display === 'grid' ? 'none' : 'grid';
  },

  applyColor(cmd, color) {
    this.exec(cmd, color);
    const p1 = document.getElementById('text-color-palette');
    const p2 = document.getElementById('bg-color-palette');
    if (p1) p1.style.display = 'none';
    if (p2) p2.style.display = 'none';
  },

  // Modal helpers
  closeModal(modalId) {
    const m = document.getElementById(modalId);
    if (m) m.style.display = 'none';
  },

  // Toggle Sidebar Sections
  toggleSection(headerEl) {
    const body = headerEl.nextElementSibling;
    const arrow = headerEl.querySelector('.arrow');
    if (body.classList.contains('collapsed')) {
      body.classList.remove('collapsed');
      if (arrow) arrow.textContent = '▲';
    } else {
      body.classList.add('collapsed');
      if (arrow) arrow.textContent = '▼';
    }
  },

  // Live Preview Modal
  openPreview() {
    const title = document.getElementById('post-title').value.trim() || 'Entrada sin título';
    const content = this.getContentHTML();
    const labels = document.getElementById('post-labels-input').value.trim();

    const previewModal = document.getElementById('preview-modal');
    const iframe = document.getElementById('preview-iframe');

    // Build standalone HTML preview matching Ethereal blog template
    const previewDoc = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <link rel="stylesheet" href="/css/blogspot-ethereal.css">
        <style>
          body { padding-top: 20px; }
          .blogger-admin-bar { display: none; }
        </style>
      </head>
      <body>
        <div class="content-outer">
          <div class="content-fauxcolumns">
            <header class="header-inner">
              <div class="Header">
                <h1 class="title"><a href="#">Health and efficiency</a></h1>
                <p class="description">Vista previa de la publicación</p>
              </div>
            </header>
            <div class="main-inner">
              <main class="main-column">
                <div class="single-post-view">
                  <h2 class="date-header"><span>Hoy</span></h2>
                  <h3 class="post-title">${title}</h3>
                  <div class="post-body">${content.replace('<!--more-->', '')}</div>
                  <div class="post-footer">
                    <span class="post-author">Publicado por Huremics</span>
                    ${labels ? `<span class="post-labels">Etiquetas: ${labels}</span>` : ''}
                  </div>
                </div>
              </main>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    iframe.srcdoc = previewDoc;
    previewModal.style.display = 'flex';
  },

  // Save / Publish Post
  async savePost(targetStatus = 'published') {
    const title = document.getElementById('post-title').value.trim();
    if (!title) {
      alert('Por favor ingrese un título para la entrada.');
      document.getElementById('post-title').focus();
      return;
    }

    const content = this.getContentHTML();
    const labels = document.getElementById('post-labels-input').value.trim();
    const location = document.getElementById('post-location-input').value.trim();

    // Check slug
    const isCustomSlug = document.getElementById('slug-custom').checked;
    const slug = isCustomSlug ? document.getElementById('post-slug-input').value.trim() : '';

    // Check date
    const isCustomDate = document.getElementById('date-custom').checked;
    let published_at = null;
    if (isCustomDate) {
      const dateVal = document.getElementById('post-date-input').value;
      if (dateVal) {
        published_at = dateVal.replace('T', ' ') + ':00';
      }
    }

    // Allow comments
    const allowCommentsRadio = document.querySelector('input[name="allow_comments"]:checked');
    const allow_comments = allowCommentsRadio ? parseInt(allowCommentsRadio.value, 10) : 1;

    const payload = {
      title,
      content,
      labels,
      location,
      slug,
      status: targetStatus,
      allow_comments,
      published_at
    };

    const publishBtn = document.getElementById('btn-publish');
    const originalText = publishBtn.textContent;
    publishBtn.disabled = true;
    publishBtn.textContent = 'Guardando...';

    try {
      let res;
      if (this.postId) {
        // Update
        res = await fetch(`/api/posts/${this.postId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        // Create
        res = await fetch('/api/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Error al guardar la entrada');
      }

      const savedPost = await res.json();
      this.postId = savedPost.id;

      if (targetStatus === 'published') {
        alert('¡Entrada publicada con éxito!');
        window.location.href = `/post/${savedPost.slug}`;
      } else {
        alert('Borrador guardado exitosamente.');
        publishBtn.disabled = false;
        publishBtn.textContent = 'Publicar';
      }

    } catch (err) {
      alert('Error: ' + err.message);
      publishBtn.disabled = false;
      publishBtn.textContent = originalText;
    }
  }
};
