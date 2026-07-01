// ---------------------------------------------
// STORAGE HELPERS
// ---------------------------------------------
async function storageGet(key){
  try{
    const res = await window.storage.get(key, false);
    return res ? JSON.parse(res.value) : null;
  }catch(err){
    return null;
  }
}

async function storageSet(key, value){
  try{
    await window.storage.set(key, JSON.stringify(value), false);
  }catch(err){
    console.error("Gagal menyimpan data:", err);
  }
}

async function storageDelete(key){
  try{
    await window.storage.delete(key, false);
  }catch(err){
    // key may not exist, ignore
  }
}

function fileToDataUrl(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ---------------------------------------------
// PROFILE PHOTO
// ---------------------------------------------
const photoDrop = document.getElementById("photoDrop");
const photoInput = document.getElementById("photoInput");
const profileImg = document.getElementById("profileImg");
const photoPlaceholder = document.getElementById("photoPlaceholder");
const photoRemove = document.getElementById("photoRemove");

photoDrop.addEventListener("click", () => photoInput.click());
photoDrop.setAttribute("tabindex", "0");
photoDrop.setAttribute("role", "button");
photoDrop.addEventListener("keydown", (e) => {
  if(e.key === "Enter" || e.key === " "){
    e.preventDefault();
    photoInput.click();
  }
});

photoInput.addEventListener("change", async () => {
  const file = photoInput.files[0];
  if(!file) return;
  const dataUrl = await fileToDataUrl(file);
  setProfilePhoto(dataUrl);
  await storageSet("profile-photo", dataUrl);
});

photoRemove.addEventListener("click", async (e) => {
  e.stopPropagation();
  setProfilePhoto(null);
  await storageDelete("profile-photo");
});

function setProfilePhoto(dataUrl){
  if(dataUrl){
    profileImg.src = dataUrl;
    profileImg.hidden = false;
    photoPlaceholder.hidden = true;
    photoRemove.hidden = false;
  }else{
    profileImg.src = "";
    profileImg.hidden = true;
    photoPlaceholder.hidden = false;
    photoRemove.hidden = true;
  }
}

// ---------------------------------------------
// GALLERY
// ---------------------------------------------
const galleryInput = document.getElementById("galleryInput");
const galleryGrid = document.getElementById("galleryGrid");
const galleryEmpty = document.getElementById("galleryEmpty");

let galleryPhotos = [];

function renderGallery(){
  galleryGrid.innerHTML = "";
  if(galleryPhotos.length === 0){
    galleryEmpty.style.display = "block";
    return;
  }
  galleryEmpty.style.display = "none";

  galleryPhotos.forEach((photo) => {
    const item = document.createElement("div");
    item.className = "gallery-item";
    item.dataset.id = photo.id;

    const img = document.createElement("img");
    img.src = photo.dataUrl;
    img.alt = "Foto kenangan";
    img.loading = "lazy";

    const del = document.createElement("button");
    del.className = "item-delete";
    del.setAttribute("aria-label", "Hapus foto");
    del.innerHTML = "&times;";
    del.addEventListener("click", (e) => {
      e.stopPropagation();
      deletePhoto(photo.id);
    });

    item.appendChild(img);
    item.appendChild(del);
    item.addEventListener("click", () => openLightbox(photo.id));

    galleryGrid.appendChild(item);
  });
}

galleryInput.addEventListener("change", async () => {
  const files = Array.from(galleryInput.files || []);
  if(files.length === 0) return;

  for(const file of files){
    const dataUrl = await fileToDataUrl(file);
    galleryPhotos.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      dataUrl,
    });
  }
  galleryInput.value = "";
  renderGallery();
  await storageSet("gallery-photos", galleryPhotos);
});

async function deletePhoto(id){
  galleryPhotos = galleryPhotos.filter((p) => p.id !== id);
  renderGallery();
  await storageSet("gallery-photos", galleryPhotos);
}

// ---------------------------------------------
// LIGHTBOX
// ---------------------------------------------
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxClose = document.getElementById("lightboxClose");
const lightboxDelete = document.getElementById("lightboxDelete");

let activePhotoId = null;

function openLightbox(id){
  const photo = galleryPhotos.find((p) => p.id === id);
  if(!photo) return;
  activePhotoId = id;
  lightboxImg.src = photo.dataUrl;
  lightbox.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeLightbox(){
  lightbox.hidden = true;
  lightboxImg.src = "";
  activePhotoId = null;
  document.body.style.overflow = "";
}

lightboxClose.addEventListener("click", closeLightbox);
lightbox.addEventListener("click", (e) => {
  if(e.target === lightbox) closeLightbox();
});
lightboxDelete.addEventListener("click", async () => {
  if(activePhotoId){
    await deletePhoto(activePhotoId);
    closeLightbox();
  }
});
document.addEventListener("keydown", (e) => {
  if(e.key === "Escape" && !lightbox.hidden) closeLightbox();
});

// ---------------------------------------------
// SCROLL REVEAL
// ---------------------------------------------
function initReveal(){
  const targets = document.querySelectorAll(".identity, .gallery, .hero-photo");
  targets.forEach((el) => el.classList.add("reveal"));

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if(entry.isIntersecting){
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  targets.forEach((el) => observer.observe(el));
}

// ---------------------------------------------
// INIT — load saved data
// ---------------------------------------------
async function init(){
  initReveal();

  const savedProfile = await storageGet("profile-photo");
  if(savedProfile) setProfilePhoto(savedProfile);

  const savedGallery = await storageGet("gallery-photos");
  if(savedGallery) galleryPhotos = savedGallery;
  renderGallery();
}

init();
