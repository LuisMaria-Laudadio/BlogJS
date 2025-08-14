// ====== Tema ======
const root = document.documentElement;
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
const savedTheme = localStorage.getItem('theme');
const theme = savedTheme || (prefersDark ? 'dark' : 'light');
if (theme === 'dark') root.classList.add('dark');

const themeBtn = document.getElementById('themeBtn');
const philoIcon = themeBtn.querySelector('.philo-icon');

function renderIcon(){
  const isDark = root.classList.contains('dark');
  philoIcon.innerHTML = isDark ? socratesSVG() : nietzscheSVG();
}
themeBtn.addEventListener('click', () => {
  root.classList.toggle('dark');
  localStorage.setItem('theme', root.classList.contains('dark') ? 'dark' : 'light');
  renderIcon();
});
function socratesSVG(){
  return `<svg width="28" height="28" viewBox="0 0 64 64" aria-hidden="true" style="color:var(--brand)">
    <circle cx="32" cy="32" r="30" fill="currentColor" opacity=".08"/>
    <path d="M20 28c0-7 5-12 12-12s12 5 12 12-5 12-12 12-12-5-12-12Zm4 14c3 3 7 4 8 4s5-1 8-4m-22 6c4 4 9 6 14 6s10-2 14-6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M24 26c2-2 4-3 8-3s6 1 8 3" stroke="currentColor" stroke-width="2" fill="none"/>
    <circle cx="26" cy="30" r="1.8" fill="currentColor"/>
    <circle cx="38" cy="30" r="1.8" fill="currentColor"/>
    <path d="M26 36c2 2 10 2 12 0" stroke="currentColor" stroke-width="2" fill="none"/>
  </svg>`
}
function nietzscheSVG(){
  return `<svg width="28" height="28" viewBox="0 0 64 64" aria-hidden="true" style="color:var(--brand)">
    <circle cx="32" cy="32" r="30" fill="currentColor" opacity=".08"/>
    <circle cx="24" cy="28" r="6" fill="none" stroke="currentColor" stroke-width="2"/>
    <circle cx="40" cy="28" r="6" fill="none" stroke="currentColor" stroke-width="2"/>
    <path d="M30 28h4" stroke="currentColor" stroke-width="2"/>
    <path d="M20 36c3-2 6-2 12 1 6-3 9-3 12-1" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M18 22c3-2 6-2 12 0M34 22c6-2 9-2 12 0" stroke="currentColor" stroke-width="2" fill="none"/>
  </svg>`
}
renderIcon();

// ====== Datos / Store ======
const POSTS_LS = 'philo_posts_v1';
let posts = [];

/**
 * Carga posts:
 * 1) Si hay en localStorage, usa esos (persistencia de ediciones).
 * 2) Si no, trae posts.json y los guarda en localStorage.
 */
async function loadPosts() {
  const fromLS = localStorage.getItem(POSTS_LS);
  if (fromLS) {
    try { posts = JSON.parse(fromLS); return; } catch {}
  }
  try {
    const res = await fetch('posts.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('No se pudo cargar posts.json');
    posts = await res.json();
    localStorage.setItem(POSTS_LS, JSON.stringify(posts));
  } catch (e) {
    console.warn(e.message);
    posts = []; // fallback vacío
  }
}
function savePosts() {
  localStorage.setItem(POSTS_LS, JSON.stringify(posts));
}

// ====== UI / Render ======
const grid = document.getElementById('grid');
const empty = document.getElementById('empty');
const search = document.getElementById('search');

const REACTS_LS = 'philo_reacts_v1';
const reacts = JSON.parse(localStorage.getItem(REACTS_LS) || '{}');

function incReact(id, key){
  reacts[id] ??= { like:0, mind:0, wow:0 };
  reacts[id][key]++;
  localStorage.setItem(REACTS_LS, JSON.stringify(reacts));
  const el = document.querySelector(`[data-id="${id}"] .count-${key}`);
  if (el) el.textContent = reacts[id][key];
}
function tag(t){ return `<span class="tag">${t}</span>` }
function card(p){
  const r = reacts[p.id] || { like:0, mind:0, wow:0 };
  return `<article class="card" role="listitem" data-id="${p.id}">
    <header style="display:flex;justify-content:space-between;gap:.75rem;align-items:flex-start">
      <h3>${p.title}</h3>
      <time class="meta">${new Date(p.date).toLocaleDateString()}</time>
    </header>
    <p class="excerpt">${p.excerpt}</p>
    <div class="tags">${p.tags.map(tag).join('')}</div>
    <audio src="${p.audio || '#'}" controls preload="none"></audio>
    <div class="reacts">
      <button type="button" data-react="like" title="Me gusta">👍 <span class="count-like">${r.like}</span></button>
      <button type="button" data-react="mind" title="Me hizo pensar">🧠 <span class="count-mind">${r.mind}</span></button>
      <button type="button" data-react="wow" title="Mind blown">🤯 <span class="count-wow">${r.wow}</span></button>
    </div>
  </article>`
}
function render(list){
  grid.innerHTML = list.map(card).join('');
  empty.style.display = list.length ? 'none' : 'block';
  grid.querySelectorAll('[data-react]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-react');
      const id = btn.closest('[data-id]').getAttribute('data-id');
      incReact(id, key);
    });
  });
}
function applySearch(){
  const q = (search.value || '').trim().toLowerCase();
  const filtered = posts.filter(p =>
    p.title.toLowerCase().includes(q) ||
    (p.tags || []).join(' ').toLowerCase().includes(q)
  );
  render(filtered);
}
search.addEventListener('input', applySearch);

// ====== Nuevo Post (Modal) ======
const dialog = document.getElementById('postDialog');
const newPostBtn = document.getElementById('newPostBtn');
const postForm = document.getElementById('postForm');
const savePostBtn = document.getElementById('savePostBtn');

newPostBtn.addEventListener('click', () => {
  // default fecha hoy
  postForm.date.value = new Date().toISOString().slice(0,10);
  postForm.title.value = '';
  postForm.tags.value = '';
  postForm.audio.value = '';
  postForm.excerpt.value = '';
  dialog.showModal();
});

postForm.addEventListener('submit', (e) => {
  e.preventDefault(); // no cerrar por defecto
});
savePostBtn.addEventListener('click', () => {
  const title = postForm.title.value.trim();
  const date = postForm.date.value;
  const tags = postForm.tags.value.split(',').map(s => s.trim()).filter(Boolean);
  const audio = postForm.audio.value.trim();
  const excerpt = postForm.excerpt.value.trim();

  if (!title || !date || !excerpt) {
    alert('Completá título, fecha y extracto.');
    return;
  }

  const id = Date.now().toString();
  const newPost = { id, title, date, tags, audio, excerpt };
  posts.unshift(newPost);
  savePosts();
  applySearch(); // respeta búsqueda activa
  dialog.close();
});

// ====== Exportar JSON ======
const exportBtn = document.getElementById('exportBtn');
exportBtn.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(posts, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'posts.export.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

// ====== Init ======
document.getElementById('year').textContent = new Date().getFullYear();

(async () => {
  await loadPosts();
  render(posts);
})();
