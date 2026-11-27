// Admin Management Engine

const AdminApp = {
  currentTab: 'all',
  searchQuery: '',
  posts: [],

  async init() {
    await this.loadStats();
    await this.loadPosts();
    await this.loadSettings();
  },

  async loadStats() {
    try {
      const resAll = await fetch('/api/posts?status=&limit=1000');
      const dataAll = await resAll.json();
      const allPosts = dataAll.posts || [];

      const publishedCount = allPosts.filter(p => p.status === 'published').length;
      const draftCount = allPosts.filter(p => p.status === 'draft').length;
      const totalComments = allPosts.reduce((acc, p) => acc + (p.comment_count || 0), 0);

      document.getElementById('stat-total').textContent = allPosts.length;
      document.getElementById('stat-published').textContent = publishedCount;
      document.getElementById('stat-drafts').textContent = draftCount;
      document.getElementById('stat-comments').textContent = totalComments;

    } catch (e) {
      console.error('Error loading stats:', e);
    }
  },

  async loadPosts() {
    const tbody = document.getElementById('posts-table-body');
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:30px; color:#888;">Cargando entradas...</td></tr>';

    try {
      let statusParam = '';
      if (this.currentTab === 'published') statusParam = 'published';
      if (this.currentTab === 'draft') statusParam = 'draft';

      const qParams = new URLSearchParams();
      if (statusParam) qParams.set('status', statusParam);
      if (this.searchQuery) qParams.set('search', this.searchQuery);
      qParams.set('limit', 100);

      const res = await fetch(`/api/posts?${qParams.toString()}`);
      const data = await res.json();
      this.posts = data.posts || [];

      if (this.posts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:40px; color:#888;">No se encontraron entradas en esta sección.</td></tr>';
        return;
      }

      tbody.innerHTML = this.posts.map(p => {
        const isPub = p.status === 'published';
        const badgeClass = isPub ? 'badge-published' : 'badge-draft';
        const badgeText = isPub ? 'Publicada' : 'Borrador';
        const toggleActionText = isPub ? 'Pasar a borrador' : 'Publicar entrada';
        const newStatus = isPub ? 'draft' : 'published';

        const d = new Date(p.published_at.replace(' ', 'T'));
        const dateStr = d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });

        return `
          <tr>
            <td>
              <a href="/editor?id=${p.id}" class="post-row-title">${p.title}</a>
              <div class="post-row-labels">${p.labels ? '🏷️ ' + p.labels : '<span style="color:#aaa;">Sin etiquetas</span>'}</div>
            </td>
            <td>
              <span class="badge ${badgeClass}">${badgeText}</span>
            </td>
            <td>
              <span style="font-weight:bold; color:#555;">💬 ${p.comment_count || 0}</span>
            </td>
            <td style="color:#666; font-size:12.5px;">
              ${dateStr}
            </td>
            <td>
              <div class="row-actions">
                <a href="/editor?id=${p.id}" class="action-btn" title="Editar entrada">✏️ Editar</a>
                <a href="/post/${p.slug}" target="_blank" class="action-btn" title="Ver en el blog">👁️ Ver</a>
                <button type="button" class="action-btn" onclick="AdminApp.toggleStatus(${p.id}, '${newStatus}')">${toggleActionText}</button>
                <button type="button" class="action-btn delete-btn" onclick="AdminApp.deletePost(${p.id})">🗑️ Eliminar</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');

    } catch (e) {
      tbody.innerHTML = '<tr><td colspan="5" style="color:red; text-align:center; padding:20px;">Error al cargar las entradas.</td></tr>';
    }
  },

  switchTab(tabName) {
    this.currentTab = tabName;
    document.querySelectorAll('.status-tab').forEach(t => t.classList.remove('active'));
    document.getElementById(`tab-${tabName}`).classList.add('active');
    this.loadPosts();
  },

  handleSearch(query) {
    this.searchQuery = query.trim();
    this.loadPosts();
  },

  async toggleStatus(id, newStatus) {
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error('Error al actualizar estado');
      await this.loadStats();
      await this.loadPosts();
    } catch (e) {
      alert('Error: ' + e.message);
    }
  },

  async deletePost(id) {
    if (!confirm('¿Estás seguro de que deseas eliminar esta entrada? Esta acción no se puede deshacer.')) {
      return;
    }

    try {
      const res = await fetch(`/api/posts/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al eliminar');
      await this.loadStats();
      await this.loadPosts();
    } catch (e) {
      alert('Error: ' + e.message);
    }
  },

  // Settings
  async loadSettings() {
    try {
      const res = await fetch('/api/settings');
      const settings = await res.json();
      document.getElementById('set-blog-title').value = settings.blog_title || '';
      document.getElementById('set-blog-desc').value = settings.blog_description || '';
      document.getElementById('set-author-name').value = settings.author_name || '';
      document.getElementById('set-author-bio').value = settings.author_bio || '';
      document.getElementById('set-disclaimer').value = settings.disclaimer || '';
    } catch (e) {
      console.error('Error loading settings:', e);
    }
  },

  openSettingsModal() {
    document.getElementById('settings-modal').style.display = 'flex';
  },

  closeSettingsModal() {
    document.getElementById('settings-modal').style.display = 'none';
  },

  async saveSettings(e) {
    e.preventDefault();
    const payload = {
      blog_title: document.getElementById('set-blog-title').value.trim(),
      blog_description: document.getElementById('set-blog-desc').value.trim(),
      author_name: document.getElementById('set-author-name').value.trim(),
      author_bio: document.getElementById('set-author-bio').value.trim(),
      disclaimer: document.getElementById('set-disclaimer').value.trim()
    };

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Error al guardar configuración');
      alert('¡Configuración del blog actualizada exitosamente!');
      this.closeSettingsModal();
    } catch (e) {
      alert('Error: ' + e.message);
    }
  }
};
