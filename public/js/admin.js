import { account, appwriteConfig, fileViewUrl, ID, listAllRows, storage, tablesDB } from '../../src/lib/appwrite.js';
import { parseSkillSet } from '../../src/lib/skills.js';

const $ = (id) => document.getElementById(id);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp']);
const tableOptions = (tableId) => ({
  databaseId: appwriteConfig.databaseId,
  tableId
});

let profileRow = null;
let experienceRows = [];
let galleryRows = [];

const educationFields = [
  { name: 'institution', label: 'Institusi', required: true },
  { name: 'qualification', label: 'Jenjang atau kualifikasi' },
  { name: 'period', label: 'Periode' },
  { name: 'description', label: 'Keterangan', type: 'textarea' },
  { name: 'sort_order', label: 'Urutan tampil', type: 'number' }
];

const organizationFields = [
  { name: 'position', label: 'Jabatan', required: true },
  { name: 'organization', label: 'Organisasi' },
  { name: 'period', label: 'Periode' },
  { name: 'category', label: 'Kategori' },
  { name: 'description', label: 'Keterangan', type: 'textarea' },
  { name: 'sort_order', label: 'Urutan tampil', type: 'number' }
];

const professionalFields = [
  { name: 'position', label: 'Posisi atau jabatan', required: true },
  { name: 'organization', label: 'Perusahaan atau unit' },
  { name: 'period', label: 'Periode' },
  { name: 'category', label: 'Kategori' },
  { name: 'description', label: 'Keterangan', type: 'textarea' },
  { name: 'sort_order', label: 'Urutan tampil', type: 'number' }
];

const projectFields = [
  { name: 'title', label: 'Nama proyek', required: true },
  { name: 'tagline', label: 'Tagline' },
  { name: 'field', label: 'Bidang' },
  { name: 'output', label: 'Hasil pekerjaan' },
  { name: 'role', label: 'Peran' },
  { name: 'status', label: 'Status' },
  { name: 'description', label: 'Deskripsi', type: 'textarea' },
  { name: 'sort_order', label: 'Urutan tampil', type: 'number' }
];

function messageOf(error) {
  return error?.message || 'Terjadi kesalahan. Silakan coba lagi.';
}

function setStatus(id, message, isError = false) {
  const element = $(id);
  if (!element) return;
  element.textContent = message;
  element.classList.toggle('error', isError);
}

function toggleViews(isLoggedIn) {
  $('loginBox').style.display = isLoggedIn ? 'none' : 'block';
  $('dash').style.display = isLoggedIn ? 'block' : 'none';
  $('logoutBtn').style.display = isLoggedIn ? 'inline-block' : 'none';
}

function validateImage(file) {
  if (!allowedImageTypes.has(file.type)) {
    throw new Error('Gunakan file JPEG, PNG, WebP, GIF, atau BMP.');
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error('Ukuran gambar maksimal 5 MB.');
  }
}

async function getProfileRow() {
  const rows = await listAllRows(appwriteConfig.profileTableId);
  if (rows.length > 1) {
    throw new Error('Tabel profile memiliki lebih dari satu baris; data tidak diubah.');
  }
  return rows[0] || null;
}

function profileDataFromForm() {
  return {
    full_name: $('f-name').value.trim(),
    headline: $('f-tagline').value.trim(),
    identity: $('f-identity').value.trim(),
    institution: $('f-inst').value.trim(),
    period: $('f-period').value.trim(),
    bio: $('f-bio').value.trim(),
    email: $('f-email').value.trim(),
    instagram_url: $('s-ig').value.trim(),
    linkedin_url: $('s-li').value.trim(),
    profile_image_id: profileRow?.profile_image_id || ''
  };
}

async function saveProfileData(data) {
  if (!data.full_name) throw new Error('Nama lengkap wajib diisi sebelum menyimpan profil.');
  const options = tableOptions(appwriteConfig.profileTableId);
  profileRow = profileRow
    ? await tablesDB.updateRow({ ...options, rowId: profileRow.$id, data })
    : await tablesDB.createRow({ ...options, rowId: ID.unique(), data });
  return profileRow;
}

function fillProfileForm(row) {
  $('f-name').value = row?.full_name || '';
  $('f-tagline').value = row?.headline || '';
  $('f-identity').value = row?.identity || '';
  $('f-inst').value = row?.institution || '';
  $('f-period').value = row?.period || '';
  $('f-email').value = row?.email || '';
  $('s-em').value = row?.email || '';
  $('f-bio').value = row?.bio || '';
  $('s-ig').value = row?.instagram_url || '';
  $('s-li').value = row?.linkedin_url || '';
  renderSkillsManager(row?.skill_set);
  if (row?.profile_image_id) {
    $('photoPrev').src = fileViewUrl(row.profile_image_id);
  } else {
    $('photoPrev').removeAttribute('src');
  }
}

function createField(field, value = '') {
  const label = document.createElement('label');
  label.textContent = field.label;
  const control = field.type === 'textarea'
    ? document.createElement('textarea')
    : document.createElement('input');
  control.name = field.name;
  if (control instanceof HTMLInputElement) {
    control.type = field.type === 'number' ? 'number' : 'text';
  }
  control.value = value ?? '';
  control.required = Boolean(field.required);
  if (field.type === 'number') control.step = '1';
  label.append(control);
  return label;
}

function formDataFrom(form, fields) {
  const data = {};
  for (const field of fields) {
    const value = form.elements.namedItem(field.name).value;
    data[field.name] = field.type === 'number'
      ? (value === '' ? 0 : Number(value))
      : value.trim();
  }
  return data;
}

function makeButton(label, className, handler) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.addEventListener('click', handler);
  return button;
}

function renderSkillsManager(skillSet) {
  const container = $('skillRows');
  container.replaceChildren();
  for (const [index, skill] of parseSkillSet(skillSet).entries()) {
    const form = document.createElement('form');
    form.className = 'row skill-entry';
    const name = document.createElement('input');
    name.value = skill.name;
    name.required = true;
    name.maxLength = 120;
    name.setAttribute('aria-label', 'Nama skill');
    const description = document.createElement('textarea');
    description.value = skill.description;
    description.maxLength = 500;
    description.setAttribute('aria-label', 'Deskripsi skill');
    const publishLabel = document.createElement('label');
    publishLabel.className = 'skill-publish';
    const published = document.createElement('input');
    published.type = 'checkbox';
    published.checked = skill.published;
    publishLabel.append(published, document.createTextNode(' Publikasikan'));

    const saveButton = document.createElement('button');
    saveButton.className = 'b';
    saveButton.textContent = 'Simpan';
    const deleteButton = makeButton('Hapus', 'b danger', async () => {
      if (!window.confirm(`Hapus skill "${skill.name}"?`)) return;
      deleteButton.disabled = true;
      try {
        const skills = parseSkillSet(profileRow?.skill_set);
        skills.splice(index, 1);
        profileRow = await saveProfileData({
          ...profileDataFromForm(),
          skill_set: JSON.stringify(skills)
        });
        setStatus('dashboardStatus', 'Skill berhasil dihapus.');
        renderSkillsManager(profileRow.skill_set);
      } catch (error) {
        setStatus('dashboardStatus', messageOf(error), true);
      } finally {
        deleteButton.disabled = false;
      }
    });

    form.append(name, description, publishLabel, saveButton, deleteButton);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const skillName = name.value.trim();
      if (!skillName) {
        setStatus('dashboardStatus', 'Nama skill wajib diisi.', true);
        name.focus();
        return;
      }
      saveButton.disabled = true;
      try {
        const skills = parseSkillSet(profileRow?.skill_set);
        skills[index] = {
          ...skill,
          name: skillName,
          description: description.value.trim(),
          published: published.checked
        };
        profileRow = await saveProfileData({
          ...profileDataFromForm(),
          skill_set: JSON.stringify(skills)
        });
        setStatus('dashboardStatus', 'Skill berhasil diperbarui.');
        renderSkillsManager(profileRow.skill_set);
      } catch (error) {
        setStatus('dashboardStatus', messageOf(error), true);
      } finally {
        saveButton.disabled = false;
      }
    });
    container.append(form);
  }
}

function renderEntityManager(containerId, rows, fields, tableId, defaults = {}) {
  const container = $(containerId);
  container.replaceChildren();

  const addForm = document.createElement('form');
  addForm.className = 'row';
  const addHeading = document.createElement('b');
  addHeading.textContent = '+ Tambah';
  addForm.append(addHeading);
  fields.forEach((field) => addForm.append(createField(field, defaults[field.name] ?? '')));
  const addButton = document.createElement('button');
  addButton.className = 'b';
  addButton.textContent = 'Tambah';
  addForm.append(addButton);
  addForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    addButton.disabled = true;
    try {
      await tablesDB.createRow({
        ...tableOptions(tableId),
        rowId: ID.unique(),
        data: formDataFrom(addForm, fields)
      });
      setStatus('dashboardStatus', 'Data berhasil ditambahkan.');
      await loadDashboard();
    } catch (error) {
      setStatus('dashboardStatus', messageOf(error), true);
    } finally {
      addButton.disabled = false;
    }
  });
  container.append(addForm);

  for (const row of rows) {
    const form = document.createElement('form');
    form.className = 'row';
    const heading = document.createElement('b');
    heading.textContent = row.title || row.institution || row.position || 'Data';
    form.append(heading);
    fields.forEach((field) => form.append(createField(field, row[field.name] ?? '')));

    const saveButton = document.createElement('button');
    saveButton.className = 'b';
    saveButton.textContent = 'Simpan';
    form.append(saveButton);
    const deleteButton = makeButton('Hapus', 'b danger', async () => {
      if (!window.confirm('Hapus data ini?')) return;
      deleteButton.disabled = true;
      try {
        await tablesDB.deleteRow({ ...tableOptions(tableId), rowId: row.$id });
        setStatus('dashboardStatus', 'Data berhasil dihapus.');
        await loadDashboard();
      } catch (error) {
        setStatus('dashboardStatus', messageOf(error), true);
      } finally {
        deleteButton.disabled = false;
      }
    });
    form.append(deleteButton);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      saveButton.disabled = true;
      try {
        await tablesDB.updateRow({
          ...tableOptions(tableId),
          rowId: row.$id,
          data: formDataFrom(form, fields)
        });
        setStatus('dashboardStatus', 'Perubahan berhasil disimpan.');
        await loadDashboard();
      } catch (error) {
        setStatus('dashboardStatus', messageOf(error), true);
      } finally {
        saveButton.disabled = false;
      }
    });
    container.append(form);
  }
}

function galleryAlbums(rows) {
  const albums = new Map();
  for (const row of rows) {
    const title = row.title || 'Galeri';
    if (!albums.has(title)) {
      albums.set(title, { title, description: row.album_description || '', rows: [] });
    }
    const album = albums.get(title);
    if (!album.description && row.album_description) album.description = row.album_description;
    album.rows.push(row);
  }
  return [...albums.values()];
}

async function uploadImage(file) {
  validateImage(file);
  const result = await storage.createFile({
    bucketId: appwriteConfig.bucketId,
    fileId: ID.unique(),
    file
  });
  return result.$id;
}

async function deleteGalleryRow(row) {
  await tablesDB.deleteRow({
    ...tableOptions(appwriteConfig.galleryTableId),
    rowId: row.$id
  });
  if (row.image) {
    try {
      await storage.deleteFile({ bucketId: appwriteConfig.bucketId, fileId: row.image });
    } catch (error) {
      throw new Error(`Baris galeri terhapus, tetapi file ${row.image} gagal dihapus: ${messageOf(error)}`);
    }
  }
}

function renderGallery(rows) {
  const container = $('albRows');
  container.replaceChildren();
  const albums = galleryAlbums(rows);
  if (!albums.length) {
    const empty = document.createElement('p');
    empty.textContent = 'Belum ada album.';
    container.append(empty);
    return;
  }

  for (const album of albums) {
    const box = document.createElement('div');
    box.className = 'row';
    const title = document.createElement('input');
    title.value = album.title;
    title.setAttribute('aria-label', 'Judul album');
    const description = document.createElement('textarea');
    description.value = album.description;
    description.setAttribute('aria-label', 'Deskripsi album');
    box.append(title, description);
    box.append(makeButton('Simpan album', 'b', async () => {
      const newTitle = title.value.trim();
      if (!newTitle) {
        setStatus('dashboardStatus', 'Judul album wajib diisi.', true);
        return;
      }
      if (galleryAlbums(galleryRows).some((item) => item.title === newTitle && item.title !== album.title)) {
        setStatus('dashboardStatus', 'Judul album harus unik.', true);
        return;
      }
      try {
        for (const row of album.rows) {
          await tablesDB.updateRow({
            ...tableOptions(appwriteConfig.galleryTableId),
            rowId: row.$id,
            data: { title: newTitle, album_description: description.value.trim() }
          });
        }
        setStatus('dashboardStatus', 'Album berhasil disimpan.');
        await loadDashboard();
      } catch (error) {
        setStatus('dashboardStatus', messageOf(error), true);
      }
    }));
    box.append(makeButton('Hapus album', 'b danger', async () => {
      if (!window.confirm(`Hapus album “${album.title}” beserta semua fotonya?`)) return;
      try {
        for (const row of album.rows) await deleteGalleryRow(row);
        setStatus('dashboardStatus', 'Album dan fotonya berhasil dihapus.');
        await loadDashboard();
      } catch (error) {
        setStatus('dashboardStatus', messageOf(error), true);
        await loadDashboard();
      }
    }));

    const uploadInput = document.createElement('input');
    uploadInput.type = 'file';
    uploadInput.accept = 'image/jpeg,image/png,image/webp,image/gif,image/bmp';
    uploadInput.multiple = true;
    uploadInput.setAttribute('aria-label', 'Pilih foto');
    const uploadButton = makeButton('Upload foto', 'b', async () => {
      const files = Array.from(uploadInput.files || []);
      if (!files.length) {
        setStatus('dashboardStatus', 'Pilih setidaknya satu foto.', true);
        return;
      }
      uploadButton.disabled = true;
      try {
        for (const file of files) {
          const fileId = await uploadImage(file);
          try {
            await tablesDB.createRow({
              ...tableOptions(appwriteConfig.galleryTableId),
              rowId: ID.unique(),
              data: {
                title: album.title,
                album_description: album.description,
                caption: '',
                image: fileId,
                sort_order: galleryRows.length + 1
              }
            });
          } catch (error) {
            try {
              await storage.deleteFile({ bucketId: appwriteConfig.bucketId, fileId });
            } catch (cleanupError) {
              throw new Error(`${messageOf(error)} File upload sementara gagal dibersihkan: ${messageOf(cleanupError)}`);
            }
            throw error;
          }
        }
        setStatus('dashboardStatus', 'Foto berhasil diunggah.');
        await loadDashboard();
      } catch (error) {
        setStatus('dashboardStatus', messageOf(error), true);
      } finally {
        uploadButton.disabled = false;
      }
    });
    box.append(uploadInput, uploadButton);

    const photoList = document.createElement('div');
    photoList.className = 'thumbrow';
    for (const row of album.rows.filter((item) => item.image)) {
      const photo = document.createElement('div');
      const image = document.createElement('img');
      image.src = fileViewUrl(row.image);
      image.alt = row.caption || album.title;
      const caption = document.createElement('input');
      caption.value = row.caption || '';
      caption.setAttribute('aria-label', 'Keterangan foto');
      photo.append(image, caption);
      photo.append(makeButton('Simpan caption', 'b', async () => {
        try {
          await tablesDB.updateRow({
            ...tableOptions(appwriteConfig.galleryTableId),
            rowId: row.$id,
            data: { caption: caption.value.trim() }
          });
          setStatus('dashboardStatus', 'Caption berhasil disimpan.');
        } catch (error) {
          setStatus('dashboardStatus', messageOf(error), true);
        }
      }));
      photo.append(makeButton('Hapus foto', 'b danger', async () => {
        if (!window.confirm('Hapus foto ini?')) return;
        try {
          await deleteGalleryRow(row);
          setStatus('dashboardStatus', 'Foto berhasil dihapus.');
          await loadDashboard();
        } catch (error) {
          setStatus('dashboardStatus', messageOf(error), true);
        }
      }));
      photoList.append(photo);
    }
    box.append(photoList);
    container.append(box);
  }
}

async function loadDashboard() {
  setStatus('dashboardStatus', 'Memuat data Appwrite...');
  const [nextProfile, educationRows, nextExperienceRows, projectRows, nextGalleryRows] = await Promise.all([
    getProfileRow(),
    listAllRows(appwriteConfig.educationTableId),
    listAllRows(appwriteConfig.experienceTableId),
    listAllRows(appwriteConfig.projectsTableId),
    listAllRows(appwriteConfig.galleryTableId)
  ]);
  profileRow = nextProfile;
  experienceRows = nextExperienceRows;
  galleryRows = nextGalleryRows;
  fillProfileForm(profileRow);

  renderEntityManager('eduRows', educationRows, educationFields, appwriteConfig.educationTableId, {
    sort_order: educationRows.length + 1
  });
  const organizationRows = experienceRows.filter((row) => {
    const category = String(row.category || 'ORGANIZATION').toUpperCase();
    return !['INTERNSHIP', 'PROFESSIONAL', 'EMPLOYMENT', 'WORK'].includes(category);
  });
  const professionalRows = experienceRows.filter((row) => {
    const category = String(row.category || '').toUpperCase();
    return ['INTERNSHIP', 'PROFESSIONAL', 'EMPLOYMENT', 'WORK'].includes(category);
  });
  renderEntityManager('orgRows', organizationRows, organizationFields, appwriteConfig.experienceTableId, {
    category: 'ORGANIZATION',
    sort_order: experienceRows.length + 1
  });
  renderEntityManager('profRows', professionalRows, professionalFields, appwriteConfig.experienceTableId, {
    category: 'INTERNSHIP',
    sort_order: experienceRows.length + 1
  });
  renderEntityManager('projectRows', projectRows, projectFields, appwriteConfig.projectsTableId, {
    sort_order: projectRows.length + 1
  });
  renderGallery(galleryRows);
  setStatus('dashboardStatus', 'Data Appwrite berhasil dimuat.');
}

async function refreshSession() {
  let user;
  try {
    user = await account.get();
  } catch (error) {
    toggleViews(false);
    if (error.code !== 401) setStatus('loginErr', messageOf(error), true);
    return;
  }
  if (user.$id !== appwriteConfig.adminUserId) {
    toggleViews(false);
    try {
      await account.deleteSession({ sessionId: 'current' });
      setStatus('loginErr', 'Akun ini tidak memiliki akses admin.', true);
    } catch (error) {
      setStatus('loginErr', `Akun ini tidak memiliki akses admin. Sesi gagal ditutup: ${messageOf(error)}`, true);
    }
    return;
  }
  toggleViews(true);
  try {
    await loadDashboard();
  } catch (error) {
    setStatus('dashboardStatus', messageOf(error), true);
  }
}

$('loginBtn').addEventListener('click', async () => {
  const username = $('u').value.trim();
  const password = $('pw').value;
  $('loginBtn').disabled = true;
  setStatus('loginErr', '');
  try {
    if (username.toLowerCase() !== appwriteConfig.adminUsername.toLowerCase()) {
      throw new Error('Username atau password salah.');
    }
    await account.createEmailPasswordSession({
      email: appwriteConfig.adminEmail,
      password
    });
    const user = await account.get();
    if (user.$id !== appwriteConfig.adminUserId) {
      await account.deleteSession({ sessionId: 'current' });
      throw new Error('Akun ini tidak memiliki akses admin.');
    }
    toggleViews(true);
    await loadDashboard();
  } catch (error) {
    if ($('dash').style.display === 'block') {
      setStatus('dashboardStatus', messageOf(error), true);
    } else {
      setStatus('loginErr', messageOf(error), true);
    }
  } finally {
    $('loginBtn').disabled = false;
  }
});

$('logoutBtn').addEventListener('click', async () => {
  $('logoutBtn').disabled = true;
  try {
    await account.deleteSession({ sessionId: 'current' });
    toggleViews(false);
    $('pw').value = '';
  } catch (error) {
    setStatus('dashboardStatus', messageOf(error), true);
  } finally {
    $('logoutBtn').disabled = false;
  }
});

$('saveProfile').addEventListener('click', async () => {
  $('saveProfile').disabled = true;
  try {
    await saveProfileData(profileDataFromForm());
    $('s-em').value = $('f-email').value.trim();
    setStatus('msgP', 'Profil berhasil disimpan.');
  } catch (error) {
    setStatus('msgP', messageOf(error), true);
  } finally {
    $('saveProfile').disabled = false;
  }
});

$('skillForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = $('skillName').value.trim();
  if (!name) {
    setStatus('dashboardStatus', 'Nama skill wajib diisi.', true);
    $('skillName').focus();
    return;
  }
  $('addSkill').disabled = true;
  try {
    const skills = parseSkillSet(profileRow?.skill_set);
    skills.push({
      id: ID.unique(),
      name,
      description: $('skillDescription').value.trim(),
      published: $('skillPublished').checked
    });
    profileRow = await saveProfileData({
      ...profileDataFromForm(),
      skill_set: JSON.stringify(skills)
    });
    $('skillForm').reset();
    $('skillPublished').checked = true;
    setStatus('dashboardStatus', 'Skill berhasil ditambahkan.');
    renderSkillsManager(profileRow.skill_set);
  } catch (error) {
    setStatus('dashboardStatus', messageOf(error), true);
  } finally {
    $('addSkill').disabled = false;
  }
});

$('saveSoc').addEventListener('click', async () => {
  $('saveSoc').disabled = true;
  try {
    $('f-email').value = $('s-em').value.trim();
    await saveProfileData(profileDataFromForm());
    $('f-email').value = $('s-em').value.trim();
    setStatus('msgS', 'Media sosial berhasil disimpan.');
  } catch (error) {
    setStatus('msgS', messageOf(error), true);
  } finally {
    $('saveSoc').disabled = false;
  }
});

$('upPhoto').addEventListener('click', async () => {
  const file = $('photoFile').files[0];
  if (!file) {
    setStatus('msgP', 'Pilih file foto terlebih dahulu.', true);
    return;
  }
  $('upPhoto').disabled = true;
  let uploadedFileId = '';
  const oldFileId = profileRow?.profile_image_id || '';
  try {
    uploadedFileId = await uploadImage(file);
    const data = profileDataFromForm();
    data.profile_image_id = uploadedFileId;
    await saveProfileData(data);
    $('photoFile').value = '';
    fillProfileForm(profileRow);
    if (oldFileId && oldFileId !== uploadedFileId) {
      try {
        await storage.deleteFile({ bucketId: appwriteConfig.bucketId, fileId: oldFileId });
      } catch (error) {
        setStatus('msgP', `Foto baru tersimpan, tetapi foto lama gagal dihapus: ${messageOf(error)}`, true);
        return;
      }
    }
    setStatus('msgP', 'Foto profil berhasil diperbarui.');
  } catch (error) {
    if (uploadedFileId) {
      try {
        await storage.deleteFile({ bucketId: appwriteConfig.bucketId, fileId: uploadedFileId });
      } catch (cleanupError) {
        setStatus('msgP', `${messageOf(error)} File sementara juga gagal dibersihkan: ${messageOf(cleanupError)}`, true);
        return;
      }
    }
    setStatus('msgP', messageOf(error), true);
  } finally {
    $('upPhoto').disabled = false;
  }
});

$('addAlb').addEventListener('click', async () => {
  const title = $('na-t').value.trim();
  if (!title) {
    setStatus('dashboardStatus', 'Judul album wajib diisi.', true);
    return;
  }
  if (galleryAlbums(galleryRows).some((album) => album.title === title)) {
    setStatus('dashboardStatus', 'Judul album harus unik.', true);
    return;
  }
  $('addAlb').disabled = true;
  try {
    await tablesDB.createRow({
      ...tableOptions(appwriteConfig.galleryTableId),
      rowId: ID.unique(),
      data: {
        title,
        album_description: $('na-d').value.trim(),
        caption: '',
        sort_order: galleryRows.length + 1
      }
    });
    $('na-t').value = '';
    $('na-d').value = '';
    setStatus('dashboardStatus', 'Album berhasil dibuat.');
    await loadDashboard();
  } catch (error) {
    setStatus('dashboardStatus', messageOf(error), true);
  } finally {
    $('addAlb').disabled = false;
  }
});

$('chPw').addEventListener('click', async () => {
  const oldPassword = $('c-old').value;
  const newPassword = $('c-new').value;
  if (newPassword.length < 12) {
    setStatus('msgC', 'Password baru minimal 12 karakter.', true);
    return;
  }
  $('chPw').disabled = true;
  try {
    await account.updatePassword({ password: newPassword, oldPassword });
    $('c-old').value = '';
    $('c-new').value = '';
    setStatus('msgC', 'Password berhasil diganti.');
  } catch (error) {
    setStatus('msgC', messageOf(error), true);
  } finally {
    $('chPw').disabled = false;
  }
});

document.querySelectorAll('#tabs button').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('#tabs button').forEach((item) => item.classList.toggle('on', item === button));
    document.querySelectorAll('.pane').forEach((pane) => pane.classList.toggle('on', pane.id === button.dataset.p));
  });
});

refreshSession();
