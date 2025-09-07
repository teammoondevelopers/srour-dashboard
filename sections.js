// Cloudinary config (مشترك مع باقي الملفات)
const CLOUD_NAME = "bidaeatuk";
const UPLOAD_PRESET = "bidaeatuk";

// رفع صورة إلى Cloudinary
async function uploadImageToCloudinary(file) {
  const url = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);

  const res = await fetch(url, {
    method: "POST",
    body: formData
  });

  if (!res.ok) {
    alert("❌ فشل رفع الصورة");
    return null;
  }

  const data = await res.json();
  return data.secure_url;
}

// إضافة قسم جديد
async function uploadAndSaveSection() {
  const name = document.getElementById("name").value.trim();
  const fileInput = document.getElementById("imageInput");
  const file = fileInput.files[0];

  if (!name || !file) {
    alert("🛑 يرجى تعبئة الاسم واختيار صورة");
    return;
  }

  const image = await uploadImageToCloudinary(file);
  if (!image) return;

  await db.collection("sections").add({
    name: name,
    image: image,
    createdAt: new Date().toISOString()
  });

  alert("✅ تم حفظ القسم");
  fileInput.value = "";
  document.getElementById("name").value = "";
  document.getElementById("preview").style.display = "none";

  await loadSections();
}

// تحميل وعرض الأقسام
async function loadSections() {
  const container = document.getElementById("sectionsList");
  container.innerHTML = "";
  const snapshot = await db.collection("sections").get();

  snapshot.forEach(doc => {
    const data = doc.data();
    const card = document.createElement("div");
    card.className = "section-card";
    card.innerHTML = `
      <img src="${data.image}" alt="${data.name}" height="100">
      <h4>${data.name}</h4>
      <button onclick="deleteSection('${doc.id}')">🗑️ حذف</button>
    `;
    container.appendChild(card);
  });
}

// حذف قسم
async function deleteSection(id) {
  if (confirm("هل أنت متأكد أنك تريد حذف هذا القسم؟")) {
    await db.collection("sections").doc(id).delete();
    await loadSections();
  }
}

// تحميل الأقسام لقائمة اختيار القسم (في صفحة إضافة منتج)
async function loadSectionsForSelect() {
  const select = document.getElementById("productSectionSelect");
  if (!select) return;

  select.innerHTML = '<option value="">اختر القسم</option>';

  const snapshot = await db.collection("sections").get();
  snapshot.forEach(doc => {
    const data = doc.data();
    const option = document.createElement("option");
    option.value = doc.id;
    option.textContent = data.name;
    select.appendChild(option);
  });

  select.onchange = () => {
    if (typeof loadProductsInSelectedSection === "function") {
      loadProductsInSelectedSection();
    }
  };
}

// تحميل الأقسام تلقائي عند بداية الصفحة
document.addEventListener("DOMContentLoaded", () => {
  loadSections();
  loadSectionsForSelect();

  // عرض معاينة الصورة المختارة
  const imageInput = document.getElementById("imageInput");
  if (imageInput) {
    imageInput.addEventListener("change", function () {
      const preview = document.getElementById("preview");
      const file = this.files[0];

      if (file) {
        const reader = new FileReader();
        reader.onload = function (e) {
          preview.src = e.target.result;
          preview.style.display = "block";
        };
        reader.readAsDataURL(file);
      } else {
        preview.src = "";
        preview.style.display = "none";
      }
    });
  }
});
