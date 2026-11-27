// Blogspot Ethereal Engine - Front-end Client Script

const BlogApp = {
  settings: {},
  currentFilters: {
    page: 1,
    limit: 6,
    label: null,
    search: null,
    year: null,
    month: null
  },

  async init() {
    this.parseURLParams();
    await this.loadSidebar();
    await this.loadPosts();
  },

  parseURLParams() {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('page')) this.currentFilters.page = parseInt(urlParams.get('page'), 10);
    if (urlParams.get('label')) this.currentFilters.label = urlParams.get('label');
    if (urlParams.get('search')) this.currentFilters.search = urlParams.get('search');
    if (urlParams.get('year')) this.currentFilters.year = urlParams.get('year');
    if (urlParams.get('month')) this.currentFilters.month = urlParams.get('month');
  },

  formatDateHeader(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr.replace(' ', 'T'));
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return d.toLocaleDateString('es-ES', options);
  },

  formatPostTime(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr.replace(' ', 'T'));
    return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  },

  async loadSidebar() {
    try {
      const res = await fetch('/api/sidebar');
      const data = await res.json();
      this.settings = data.settings || {};

      // Apply settings to Header
      const blogTitleEls = document.querySelectorAll('.site-blog-title');
      blogTitleEls.forEach(el => el.textContent = this.settings.blog_title || 'Health and efficiency');

      const blogDescEl = document.querySelector('.site-blog-desc');
      if (blogDescEl) blogDescEl.textContent = this.settings.blog_description || '';

      const authorNameEl = document.querySelector('.profile-name');
      if (authorNameEl) authorNameEl.textContent = this.settings.author_name || 'Huremics';

      const authorBioEl = document.querySelector('.profile-bio');
      if (authorBioEl) authorBioEl.textContent = this.settings.author_bio || '';

      const disclaimerEl = document.querySelector('.disclaimer-content');
      if (disclaimerEl) disclaimerEl.textContent = this.settings.disclaimer || '';

      // Render Archive Tree
      this.renderArchive(data.archive);

      // Render Labels
      this.renderLabels(data.labels);

    } catch (err) {
      console.error('Error loading sidebar:', err);
    }
  },

  renderArchive(archive) {
    const container = document.getElementById('archive-container');
    if (!container) return;
    if (!archive || Object.keys(archive).length === 0) {
      container.innerHTML = '<p style="color:#888; font-size:12px;">No hay entradas aún.</p>';
      return;
    }

    let html = '<ul class="archive-list">';
    const years = Object.keys(archive).sort((a, b) => b - a);

    years.forEach((year, yIdx) => {
      const yData = archive[year];
      const isFirstYear = yIdx === 0;
      html += `
        <li class="archive-year-item">
          <span class="zippy" onclick="BlogApp.toggleArchiveItem(this)">${isFirstYear ? '▼' : '►'}</span>
          <a class="archive-link" href="/?year=${year}"><strong>${year}</strong></a>
          <span class="archive-count">(${yData.count})</span>
          <ul class="archive-sublist" style="${isFirstYear ? 'display:block;' : 'display:none;'}">
      `;

      const months = Object.keys(yData.months).sort((a, b) => b - a);
      months.forEach((mNum, mIdx) => {
        const mData = yData.months[mNum];
        const isFirstMonth = isFirstYear && mIdx === 0;
        html += `
          <li class="archive-month-item">
            <span class="zippy" onclick="BlogApp.toggleArchiveItem(this)">${isFirstMonth ? '▼' : '►'}</span>
            <a class="archive-link" href="/?year=${year}&month=${mNum}">${mData.name}</a>
            <span class="archive-count">(${mData.count})</span>
            <ul class="archive-sublist" style="${isFirstMonth ? 'display:block;' : 'display:none;'}">
        `;

        mData.posts.forEach(p => {
          html += `
            <li class="archive-post-item" style="margin-bottom:3px;">
              <a href="/post/${p.slug}" style="font-size:11.5px;">${p.title}</a>
            </li>
          `;
        });

        html += `</ul></li>`;
      });

      html += `</ul></li>`;
    });

    html += '</ul>';
    container.innerHTML = html;
  },

  toggleArchiveItem(el) {
    const sublist = el.parentElement.querySelector('.archive-sublist');
    if (sublist) {
      if (sublist.style.display === 'none') {
        sublist.style.display = 'block';
        el.textContent = '▼';
      } else {
        sublist.style.display = 'none';
        el.textContent = '►';
      }
    }
  },

  renderLabels(labels) {
    const container = document.getElementById('labels-container');
    if (!container) return;
    if (!labels || labels.length === 0) {
      container.innerHTML = '<p style="color:#888; font-size:12px;">Sin etiquetas.</p>';
      return;
    }

    let html = '<ul>';
    labels.forEach(lbl => {
      html += `
        <li>
          <a href="/?label=${encodeURIComponent(lbl.name)}">
            ${lbl.name} <span class="count">(${lbl.count})</span>
          </a>
        </li>
      `;
    });
    html += '</ul>';
    container.innerHTML = html;
  },

  async loadPosts() {
    const listEl = document.getElementById('posts-list');
    const pagerEl = document.getElementById('blog-pager');
    const bannerEl = document.getElementById('filter-banner');
    if (!listEl) return;

    // Show filter banner if searching or filtering
    if (bannerEl) {
      if (this.currentFilters.label) {
        bannerEl.style.display = 'flex';
        bannerEl.innerHTML = `<span>Entradas con la etiqueta: <strong>${this.currentFilters.label}</strong></span> <a href="/" style="font-weight:bold;">Mostrar todas</a>`;
      } else if (this.currentFilters.search) {
        bannerEl.style.display = 'flex';
        bannerEl.innerHTML = `<span>Resultados de búsqueda para: <strong>${this.currentFilters.search}</strong></span> <a href="/" style="font-weight:bold;">Limpiar</a>`;
      } else if (this.currentFilters.year) {
        bannerEl.style.display = 'flex';
        const mText = this.currentFilters.month ? ` - Mes ${this.currentFilters.month}` : '';
        bannerEl.innerHTML = `<span>Archivo de: <strong>${this.currentFilters.year}${mText}</strong></span> <a href="/" style="font-weight:bold;">Mostrar todas</a>`;
      } else {
        bannerEl.style.display = 'none';
      }
    }

    listEl.innerHTML = '<div style="padding: 30px; text-align: center; color: #888;">Cargando entradas...</div>';

    try {
      const qParams = new URLSearchParams();
      qParams.set('page', this.currentFilters.page);
      qParams.set('limit', this.currentFilters.limit);
      if (this.currentFilters.label) qParams.set('label', this.currentFilters.label);
      if (this.currentFilters.search) qParams.set('search', this.currentFilters.search);
      if (this.currentFilters.year) qParams.set('year', this.currentFilters.year);
      if (this.currentFilters.month) qParams.set('month', this.currentFilters.month);

      const res = await fetch(`/api/posts?${qParams.toString()}`);
      const data = await res.json();

      if (!data.posts || data.posts.length === 0) {
        listEl.innerHTML = `
          <div style="padding: 40px 20px; text-align: center; color: #777;">
            <h3>No se encontraron entradas</h3>
            <p style="margin-top: 10px;">No hay publicaciones que coincidan con este criterio.</p>
            <p style="margin-top: 15px;"><a href="/editor" style="background:#aa7c5e; color:#fff; padding:6px 14px; border-radius:3px; display:inline-block;">Crear una entrada nueva</a></p>
          </div>
        `;
        if (pagerEl) pagerEl.style.display = 'none';
        return;
      }

      let lastDateHeader = '';
      let html = '';

      data.posts.forEach(post => {
        const currentDateHeader = this.formatDateHeader(post.published_at);
        if (currentDateHeader !== lastDateHeader) {
          html += `<h2 class="date-header"><span>${currentDateHeader}</span></h2>`;
          lastDateHeader = currentDateHeader;
        }

        const labelsHtml = post.labels_list.map(lbl =>
          `<a href="/?label=${encodeURIComponent(lbl)}">${lbl}</a>`
        ).join('');

        const postBodyContent = post.excerpt || post.content;
        const readMoreHtml = post.has_more
          ? `<div class="jump-link"><a href="/post/${post.slug}">Más información »</a></div>`
          : '';

        html += `
          <div class="post-outer">
            <h3 class="post-title">
              <a href="/post/${post.slug}">${post.title}</a>
            </h3>
            <div class="post-body">
              ${postBodyContent}
              ${readMoreHtml}
            </div>
            <div class="post-footer">
              <span class="post-author">Publicado por ${post.author || 'Huremics'} a la(s) ${this.formatPostTime(post.published_at)}</span>
              ${labelsHtml ? `<span class="post-labels">Etiquetas: ${labelsHtml}</span>` : ''}
              <a class="comment-link" href="/post/${post.slug}#comments">
                ${post.comment_count === 1 ? '1 comentario' : `${post.comment_count} comentarios`}
              </a>
              <a class="quick-edit" href="/editor?id=${post.id}" title="Editar entrada">✏️</a>
            </div>
          </div>
        `;
      });

      listEl.innerHTML = html;

      // Setup Blog Pager
      if (pagerEl) {
        pagerEl.style.display = 'flex';
        let pagerHtml = '';

        if (data.hasPrev) {
          const prevPage = this.currentFilters.page - 1;
          pagerHtml += `<a href="${this.buildPageURL(prevPage)}">« Entradas más recientes</a>`;
        } else {
          pagerHtml += `<span></span>`;
        }

        pagerHtml += `<a class="pager-home" href="/">Página principal</a>`;

        if (data.hasNext) {
          const nextPage = this.currentFilters.page + 1;
          pagerHtml += `<a href="${this.buildPageURL(nextPage)}">Entradas antiguas »</a>`;
        } else {
          pagerHtml += `<span></span>`;
        }

        pagerEl.innerHTML = pagerHtml;
      }

    } catch (err) {
      console.error('Error fetching posts:', err);
      listEl.innerHTML = '<div style="color:red; padding:20px;">Error al cargar las entradas del blog.</div>';
    }
  },

  buildPageURL(page) {
    const params = new URLSearchParams(window.location.search);
    params.set('page', page);
    return `/?${params.toString()}`;
  }
};

// Single Post Page Engine
const SinglePostApp = {
  post: null,

  async init() {
    await BlogApp.loadSidebar();
    await this.loadPost();
  },

  async loadPost() {
    // Extract slug from path
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    let identifier = '';

    // Handle /post/my-slug or /2014/08/my-slug.html
    if (pathParts[0] === 'post' || pathParts[0] === 'p') {
      identifier = pathParts[1];
    } else if (pathParts.length >= 3) {
      identifier = pathParts[2].replace('.html', '');
    } else if (pathParts.length === 1) {
      identifier = pathParts[0].replace('.html', '');
    }

    if (!identifier) {
      const urlParams = new URLSearchParams(window.location.search);
      identifier = urlParams.get('slug') || urlParams.get('id');
    }

    const container = document.getElementById('single-post-container');
    if (!container) return;

    try {
      const res = await fetch(`/api/posts/${identifier}`);
      if (!res.ok) {
        container.innerHTML = `
          <div style="padding: 40px 20px; text-align: center; color: #777;">
            <h2>Entrada no encontrada</h2>
            <p style="margin-top: 10px;">La entrada solicitada no existe o fue eliminada.</p>
            <p style="margin-top: 20px;"><a href="/" style="color:#aa7c5e; font-weight:bold;">« Volver a la página principal</a></p>
          </div>
        `;
        return;
      }

      const data = await res.json();
      this.post = data.post;

      document.title = `${this.post.title} - ${BlogApp.settings.blog_title || 'Health and efficiency'}`;

      const dateHeaderStr = BlogApp.formatDateHeader(this.post.published_at);
      const postTimeStr = BlogApp.formatPostTime(this.post.published_at);
      const labelsHtml = (this.post.labels_list || []).map(lbl =>
        `<a href="/?label=${encodeURIComponent(lbl)}">${lbl}</a>`
      ).join('');

      // Build Single Post HTML
      container.innerHTML = `
        <div class="single-post-view">
          <h2 class="date-header"><span>${dateHeaderStr}</span></h2>
          <h3 class="post-title">${this.post.title}</h3>
          <div class="post-body">
            ${this.post.content.replace('<!--more-->', '')}
          </div>
          <div class="post-footer">
            <span class="post-author">Publicado por ${this.post.author || 'Huremics'} a la(s) ${postTimeStr}</span>
            ${labelsHtml ? `<span class="post-labels">Etiquetas: ${labelsHtml}</span>` : ''}
            <a class="quick-edit" href="/editor?id=${this.post.id}" title="Editar esta entrada">✏️</a>
          </div>

          <!-- Blog Pager -->
          <div class="blog-pager" id="single-blog-pager">
            ${data.adjacent.newer ? `<a href="/post/${data.adjacent.newer.slug}" title="${data.adjacent.newer.title}">« Entrada más reciente</a>` : '<span></span>'}
            <a class="pager-home" href="/">Página principal</a>
            ${data.adjacent.older ? `<a href="/post/${data.adjacent.older.slug}" title="${data.adjacent.older.title}">Entrada antigua »</a>` : '<span></span>'}
          </div>

          <!-- Comments Section -->
          <div class="comments-container" id="comments">
            <h3 class="comments-title">${data.comments.length} comentarios:</h3>
            <ul class="comment-list" id="comments-list">
              ${this.renderComments(data.comments)}
            </ul>

            ${this.post.allow_comments ? this.renderCommentForm() : '<p style="color:#888; font-style:italic;">Los comentarios están desactivados para esta entrada.</p>'}
          </div>
        </div>
      `;

      // Attach comment form event listener if allowed
      if (this.post.allow_comments) {
        const form = document.getElementById('comment-form');
        if (form) {
          form.addEventListener('submit', (e) => this.submitComment(e));
        }
      }

    } catch (err) {
      console.error('Error fetching post:', err);
      container.innerHTML = '<div style="color:red; padding:20px;">Error al cargar la publicación.</div>';
    }
  },

  renderComments(comments) {
    if (!comments || comments.length === 0) {
      return '<li style="color:#888; font-size:12px; margin-bottom: 20px;">Aún no hay comentarios. ¡Sé el primero en comentar!</li>';
    }

    return comments.map(c => {
      const initial = (c.author_name || 'A')[0].toUpperCase();
      const d = new Date(c.created_at.replace(' ', 'T'));
      const dateFormatted = d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) + ' ' + d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

      let authorDisplay = c.author_name;
      if (c.author_website) {
        let webUrl = c.author_website;
        if (!webUrl.startsWith('http://') && !webUrl.startsWith('https://')) webUrl = 'http://' + webUrl;
        authorDisplay = `<a href="${webUrl}" target="_blank" rel="nofollow noopener">${c.author_name}</a>`;
      }

      return `
        <li class="comment-item">
          <div class="comment-avatar">${initial}</div>
          <div class="comment-content-wrap">
            <div class="comment-header">
              <span class="comment-author">${authorDisplay}</span>
              <span class="comment-date">${dateFormatted}</span>
            </div>
            <div class="comment-body">${c.content.replace(/\n/g, '<br>')}</div>
          </div>
        </li>
      `;
    }).join('');
  },

  renderCommentForm() {
    return `
      <div class="comment-form-box">
        <h4>Publicar un comentario</h4>
        <form id="comment-form">
          <div class="form-group">
            <label for="c-author">Nombre *</label>
            <input type="text" id="c-author" required placeholder="Tu nombre o apodo" />
          </div>
          <div class="form-group">
            <label for="c-email">Correo electrónico (opcional, no se mostrará)</label>
            <input type="email" id="c-email" placeholder="correo@ejemplo.com" />
          </div>
          <div class="form-group">
            <label for="c-website">Sitio web / Perfil (opcional)</label>
            <input type="url" id="c-website" placeholder="https://..." />
          </div>
          <div class="form-group">
            <label for="c-content">Comentario *</label>
            <textarea id="c-content" rows="4" required placeholder="Escribe tu comentario aquí..."></textarea>
          </div>
          <button type="submit" class="btn-submit-comment" id="btn-post-comment">Publicar comentario</button>
          <span id="comment-msg" style="margin-left: 15px; font-size: 12px;"></span>
        </form>
      </div>
    `;
  },

  async submitComment(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-post-comment');
    const msg = document.getElementById('comment-msg');
    const authorName = document.getElementById('c-author').value.trim();
    const email = document.getElementById('c-email').value.trim();
    const website = document.getElementById('c-website').value.trim();
    const content = document.getElementById('c-content').value.trim();

    if (!authorName || !content) return;

    btn.disabled = true;
    btn.textContent = 'Publicando...';
    msg.textContent = '';
    msg.style.color = '#333';

    try {
      const res = await fetch(`/api/posts/${this.post.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author_name: authorName,
          author_email: email,
          author_website: website,
          content
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Error al publicar comentario');
      }

      msg.style.color = 'green';
      msg.textContent = '¡Comentario publicado exitosamente!';

      // Reload post comments
      setTimeout(async () => {
        const refreshedRes = await fetch(`/api/posts/${this.post.id}/comments`);
        const freshComments = await refreshedRes.json();
        const listEl = document.getElementById('comments-list');
        if (listEl) listEl.innerHTML = this.renderComments(freshComments);
        const titleEl = document.querySelector('.comments-title');
        if (titleEl) titleEl.textContent = `${freshComments.length} comentarios:`;

        document.getElementById('c-content').value = '';
        btn.disabled = false;
        btn.textContent = 'Publicar comentario';
        msg.textContent = '';
      }, 700);

    } catch (err) {
      msg.style.color = 'red';
      msg.textContent = err.message;
      btn.disabled = false;
      btn.textContent = 'Publicar comentario';
    }
  }
};
