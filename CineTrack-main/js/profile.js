// ─── Profil, giriş ekranı, avatar & hareketli banner ───
import { saveBlob, loadBlob, deleteBlob, squareAvatar, BANNER_TYPES, BANNER_MAX, AVATAR_MAX } from './media.js';
import { toast } from './ui.js';

const KEY = 'ct_profile';
const $   = id => document.getElementById(id);

let urls = { avatar: null, banner: null };   // objectURL'ler (bellek sızıntısı olmasın diye revoke edilir)

export const getProfile  = () => JSON.parse(localStorage.getItem(KEY) || 'null');
const saveProfile        = p  => localStorage.setItem(KEY, JSON.stringify(p));

// ── Başlat: kayıtlıysa giriş ekranını hiç gösterme ──
export async function initProfile() {
  setupGate();
  setupProfileModal();
  const p = getProfile();
  if (!p) { $('gate').classList.remove('hidden'); return; }
  await applyProfile();
}

// ── Profili arayüze uygula ──
async function applyProfile() {
  const p = getProfile();
  if (!p) return;
  $('user-name').textContent = p.name;

  setUrl('avatar', p.hasAvatar ? await loadBlob('avatar') : null);
  setUrl('banner', p.hasBanner ? await loadBlob('banner') : null);

  const initial = (p.name || '?').trim().charAt(0).toUpperCase();
  const img = $('user-avatar');
  img.classList.toggle('hidden', !urls.avatar);
  $('user-initial').classList.toggle('hidden', !!urls.avatar);
  $('user-initial').textContent = initial;
  if (urls.avatar) img.src = urls.avatar;

  renderBanner(urls.banner, p.bannerKind);
}

function setUrl(slot, blob) {
  if (urls[slot]) URL.revokeObjectURL(urls[slot]);
  urls[slot] = blob ? URL.createObjectURL(blob) : null;
}

// ── Hareketli banner (video / GIF / resim) ──
function renderBanner(url, kind) {
  const box = $('hero-media');
  box.innerHTML = '';
  box.classList.toggle('has-media', !!url);
  if (!url) return;
  if (kind === 'video') {
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
    v.setAttribute('playsinline', ''); v.src = url;
    v.play().catch(() => {});
    box.appendChild(v);
  } else {
    const i = document.createElement('img');
    i.src = url; i.alt = '';
    box.appendChild(i);
  }
}

// ── Giriş / ilk kayıt ekranı ──
function setupGate() {
  let avatarBlob = null;

  $('gate-avatar-btn').addEventListener('click', () => $('gate-avatar-file').click());
  $('gate-avatar-file').addEventListener('change', async e => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith('image/') || f.size > AVATAR_MAX) { toast('Geçerli bir resim seçin (en fazla 8 MB)', 'warn'); return; }
    avatarBlob = await squareAvatar(f);
    const prev = $('gate-avatar-prev');
    prev.src = URL.createObjectURL(avatarBlob);
    prev.classList.remove('hidden');
  });

  const submit = async () => {
    const name = $('gate-name').value.trim();
    if (name.length < 2) { toast('Kullanıcı adı en az 2 karakter olmalı', 'warn'); return; }
    const p = { name: name.slice(0, 24), bio: '', createdAt: Date.now(), hasAvatar: !!avatarBlob, hasBanner: false, bannerKind: null };
    if (avatarBlob) await saveBlob('avatar', avatarBlob);
    saveProfile(p);
    $('gate').classList.add('hidden');
    await applyProfile();
    toast(`Hoş geldin, ${p.name} 🎬`, 'success');
  };
  $('gate-submit').addEventListener('click', submit);
  $('gate-name').addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
}

// ── Profil düzenleme penceresi ──
function setupProfileModal() {
  const overlay = $('profile-overlay');
  const open  = () => {
    const p = getProfile(); if (!p) return;
    $('pf-name').value = p.name;
    $('pf-bio').value  = p.bio || '';
    $('pf-avatar-prev').src = urls.avatar || '';
    $('pf-avatar-prev').classList.toggle('hidden', !urls.avatar);
    overlay.classList.add('open');
  };
  const close = () => overlay.classList.remove('open');

  $('user-chip').addEventListener('click', open);
  $('profile-close').addEventListener('click', close);
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  $('pf-avatar-btn').addEventListener('click', () => $('pf-avatar-file').click());
  $('pf-avatar-file').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/') || f.size > AVATAR_MAX) { toast('Geçerli bir resim seçin (en fazla 8 MB)', 'warn'); return; }
    await saveBlob('avatar', await squareAvatar(f));
    saveProfile({ ...getProfile(), hasAvatar: true });
    await applyProfile(); open();
    toast('Profil fotoğrafı güncellendi', 'success');
  });

  $('pf-banner-btn').addEventListener('click', () => $('pf-banner-file').click());
  $('pf-banner-file').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (!BANNER_TYPES.includes(f.type)) { toast('Desteklenen: PNG, JPG, WEBP, GIF, MP4, WEBM', 'warn'); return; }
    if (f.size > BANNER_MAX) { toast('Banner en fazla 30 MB olabilir', 'warn'); return; }
    await saveBlob('banner', f);
    saveProfile({ ...getProfile(), hasBanner: true, bannerKind: f.type.startsWith('video/') ? 'video' : 'image' });
    await applyProfile();
    toast('Banner güncellendi ✓', 'success');
  });

  $('pf-banner-remove').addEventListener('click', async () => {
    await deleteBlob('banner');
    saveProfile({ ...getProfile(), hasBanner: false, bannerKind: null });
    await applyProfile();
    toast('Banner kaldırıldı', 'info');
  });

  $('pf-save').addEventListener('click', async () => {
    const name = $('pf-name').value.trim();
    if (name.length < 2) { toast('Kullanıcı adı en az 2 karakter olmalı', 'warn'); return; }
    saveProfile({ ...getProfile(), name: name.slice(0, 24), bio: $('pf-bio').value.trim().slice(0, 160) });
    await applyProfile();
    close();
    toast('Profil kaydedildi ✓', 'success');
  });
}
