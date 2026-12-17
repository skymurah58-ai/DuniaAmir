import { appwriteConfig, fileViewUrl, listAllRows } from '../../src/lib/appwrite.js';
import { parseSkillSet } from '../../src/lib/skills.js';

const $ = (id) => document.getElementById(id);
const experienceCategories = new Set(['INTERNSHIP', 'PROFESSIONAL', 'EMPLOYMENT', 'WORK']);

function reportLoadError(message) {
  let status = $('siteStatus');
  if (!status) {
    status = document.createElement('div');
    status.id = 'siteStatus';
    status.className = 'site-status';
    status.setAttribute('role', 'status');
    const nav = document.querySelector('.nav');
    nav.insertAdjacentElement('afterend', status);
  }
  status.hidden = false;
  status.textContent = message;
}

async function load(label, callback, fallback) {
  try {
    return await callback();
  } catch (error) {
    console.error(`Gagal memuat ${label} dari Appwrite.`, error);
    reportLoadError(`Sebagian konten (${label}) belum dapat dimuat. Coba muat ulang halaman.`);
    return fallback;
  }
}

function rowsFor(tableId) {
  return listAllRows(tableId);
}

function safeWebUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function renderProfile(profile) {
  if (!profile) {
    reportLoadError('Profil Appwrite belum diisi. Lengkapi melalui dashboard /admin.');
    return;
  }

  $('capName').textContent = String(profile.full_name || '').toUpperCase();
  $('mIdentity').textContent = profile.identity || '';
  $('mInst').textContent = [profile.institution, profile.period].filter(Boolean).join(' • ');
  $('mTagline').textContent = profile.headline || '';
  $('bio').textContent = profile.bio || '';

  if (profile.profile_image_id) {
    const image = document.createElement('img');
    image.src = fileViewUrl(profile.profile_image_id);
    image.alt = profile.full_name || 'Foto profil';
    $('photoFrame').replaceChildren(image);
  }

  const email = profile.email || '';
  $('cEmail').textContent = email;
  $('bEmail').href = email ? `mailto:${encodeURIComponent(email).replace(/%40/gi, '@')}` : '#';

  const instagramValue = (profile.instagram_url || '').trim();
  const instagramUrl = instagramValue.startsWith('@')
    ? `https://instagram.com/${encodeURIComponent(instagramValue.slice(1))}`
    : safeWebUrl(instagramValue);
  $('bIg').href = instagramUrl || '#';
  $('bIg').textContent = instagramValue.startsWith('@') ? instagramValue : 'Instagram ↗';

  const linkedinUrl = safeWebUrl((profile.linkedin_url || '').trim());
  $('bLi').href = linkedinUrl || '#';
}

function renderEducation(rows) {
  $('eduList').replaceChildren();
  if (!rows.length) {
    $('eduList').textContent = '—';
    return;
  }
  rows.forEach((row, index) => {
    const item = document.createElement('div');
    item.className = `t-item${index === rows.length - 1 ? ' hot' : ''}`;
    const period = document.createElement('div');
    period.className = 'period';
    period.textContent = row.period || '';
    const heading = document.createElement('h3');
    heading.style.margin = '4px 0';
    heading.textContent = [row.institution, row.qualification].filter(Boolean).join(' — ');
    item.append(period, heading);
    if (row.description) {
      const description = document.createElement('p');
      description.style.margin = '0';
      description.textContent = row.description;
      item.append(description);
    }
    $('eduList').append(item);
  });
}

function renderExperience(rows) {
  $('orgList').replaceChildren();
  $('profList').replaceChildren();
  const organizationRows = rows.filter((row) => {
    const category = String(row.category || '').toUpperCase();
    return !experienceCategories.has(category);
  });
  const professionalRows = rows.filter((row) => experienceCategories.has(String(row.category || '').toUpperCase()));

  if (!organizationRows.length) $('orgList').textContent = '—';
  organizationRows.forEach((row) => {
    const item = document.createElement('div');
    item.className = 't-item';
    const period = document.createElement('div');
    period.className = 'period';
    period.textContent = row.period || '';
    const heading = document.createElement('h3');
    heading.style.margin = '4px 0';
    heading.textContent = [row.position, row.organization].filter(Boolean).join(' — ');
    item.append(period, heading);
    if (row.description) {
      const description = document.createElement('p');
      description.style.margin = '0';
      description.style.color = '#555';
      description.textContent = row.description;
      item.append(description);
    }
    $('orgList').append(item);
  });

  if (!professionalRows.length) $('profList').textContent = '—';
  professionalRows.forEach((row) => {
    const card = document.createElement('div');
    card.className = 'card';
    const heading = document.createElement('h3');
    heading.textContent = row.organization || row.position || '';
    card.append(heading);
    [row.position, row.period].filter(Boolean).forEach((value) => {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = value;
      card.append(tag);
    });
    $('profList').append(card);
  });
}

function renderProjects(rows) {
  const container = $('projectCard');
  container.replaceChildren();
  if (!rows.length) {
    container.textContent = '—';
    return;
  }
  rows.forEach((row) => {
    const card = document.createElement('article');
    card.className = 'card project-item';
    if (row.status) {
      const status = document.createElement('span');
      status.className = 'tag';
      status.textContent = row.status;
      card.append(status);
    }
    const heading = document.createElement('h3');
    heading.style.fontFamily = 'var(--font-d)';
    heading.style.fontSize = '30px';
    heading.style.margin = '10px 0';
    heading.textContent = row.title || '';
    card.append(heading);

    const summary = document.createElement('p');
    const details = [];
    if (row.role) details.push(`Peran: ${row.role}`);
    if (row.field) details.push(`Bidang: ${row.field}`);
    if (row.output) details.push(`Hasil pekerjaan: ${row.output}`);
    if (row.tagline) details.push(row.tagline);
    summary.textContent = details.join(' • ');
    card.append(summary);

    if (row.description) {
      const description = document.createElement('p');
      description.textContent = row.description;
      card.append(description);
    }
    container.append(card);
  });
}

function galleryAlbums(rows) {
  const albums = new Map();
  for (const row of rows) {
    const title = row.title || 'Galeri';
    if (!albums.has(title)) albums.set(title, { title, description: row.album_description || '', photos: [] });
    const album = albums.get(title);
    if (!album.description && row.album_description) album.description = row.album_description;
    if (row.image) album.photos.push(row);
  }
  return [...albums.values()];
}

function renderGallery(rows) {
  const container = $('albums');
  container.classList.add('album-strip');
  container.setAttribute('role', 'region');
  container.setAttribute('aria-label', 'Album galeri, geser ke samping untuk melihat album lainnya');
  container.replaceChildren();
  const albums = galleryAlbums(rows);
  const previous = $('galleryPrev');
  const next = $('galleryNext');
  previous.hidden = !albums.length;
  next.hidden = !albums.length;
  if (!albums.length) {
    container.textContent = 'Belum ada album. Tambahkan melalui dashboard /admin.';
    return;
  }

  const updateGalleryNavigation = () => {
    previous.disabled = container.scrollLeft <= 0;
    next.disabled = container.scrollLeft + container.clientWidth >= container.scrollWidth - 1;
  };
  previous.onclick = () => container.scrollBy({ left: -container.clientWidth, behavior: 'smooth' });
  next.onclick = () => container.scrollBy({ left: container.clientWidth, behavior: 'smooth' });
  container.addEventListener('scroll', updateGalleryNavigation, { passive: true });
  window.addEventListener('resize', updateGalleryNavigation);

  const lightbox = $('lightbox');
  const lightboxImage = $('lbImg');
  for (const album of albums) {
    const section = document.createElement('section');
    section.className = 'album';
    const header = document.createElement('div');
    header.className = 'album-head';
    const heading = document.createElement('h3');
    heading.textContent = album.title;
    const count = document.createElement('span');
    count.textContent = `${album.photos.length} foto`;
    header.append(heading, count);
    section.append(header);
    if (album.description) {
      const description = document.createElement('p');
      description.style.padding = '0 18px';
      description.style.color = '#555';
      description.textContent = album.description;
      section.append(description);
    }

    const grid = document.createElement('div');
    grid.className = 'thumbs';
    if (!album.photos.length) {
      const empty = document.createElement('p');
      empty.style.padding = '0 18px';
      empty.textContent = 'Album kosong.';
      grid.append(empty);
    }
    album.photos.forEach((photo) => {
      const image = document.createElement('img');
      image.loading = 'lazy';
      image.src = fileViewUrl(photo.image);
      image.alt = photo.caption || album.title;
      image.title = photo.caption || '';
      image.addEventListener('click', () => {
        lightboxImage.src = image.src;
        lightbox.classList.add('open');
      });
      grid.append(image);
    });
    section.append(grid);
    container.append(section);
  }
  requestAnimationFrame(updateGalleryNavigation);
}

function renderSkills(skillSet) {
  const skills = parseSkillSet(skillSet).filter((skill) => skill.published);
  if (!skills.length && !String(skillSet || '').trim()) {
    skills.push(
      { name: 'Microsoft Word' },
      { name: 'Microsoft Excel' },
      { name: 'Microsoft Access' },
      { name: 'Microsoft PowerPoint' }
    );
  }
  $('skillList').replaceChildren();
  skills.forEach((skill) => {
    const item = document.createElement('span');
    item.className = 'skill';
    item.textContent = skill.name;
    $('skillList').append(item);
  });
}

async function loadProfile() {
  const rows = await rowsFor(appwriteConfig.profileTableId);
  if (rows.length > 1) throw new Error('Tabel profile memiliki lebih dari satu baris.');
  return rows[0] || null;
}

async function initializePublicSite() {
  $('yr').textContent = new Date().getFullYear();
  const [profile, education, experience, projects, gallery] = await Promise.all([
    load('profil', loadProfile, null),
    load('pendidikan', () => rowsFor(appwriteConfig.educationTableId), []),
    load('pengalaman', () => rowsFor(appwriteConfig.experienceTableId), []),
    load('proyek', () => rowsFor(appwriteConfig.projectsTableId), []),
    load('galeri', () => rowsFor(appwriteConfig.galleryTableId), [])
  ]);
  renderProfile(profile);
  renderEducation(education);
  renderExperience(experience);
  renderProjects(projects);
  renderGallery(gallery);
  renderSkills(profile?.skill_set);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add('in');
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));

  $('lightbox').addEventListener('click', (event) => {
    if (event.target.id === 'lightbox') event.target.classList.remove('open');
  });
  $('lbClose').addEventListener('click', () => $('lightbox').classList.remove('open'));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') $('lightbox').classList.remove('open');
  });
}

initializePublicSite().catch((error) => {
  console.error('Situs publik gagal diinisialisasi.', error);
  reportLoadError('Situs gagal memuat sebagian data. Periksa koneksi lalu muat ulang halaman.');
});
