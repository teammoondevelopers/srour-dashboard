// headers.js

// بناء صفحة الصور المتغيرة عند تشغيل التطبيق
document.addEventListener("DOMContentLoaded", () => {
  const headersPage = document.getElementById("headersPage");
  headersPage.innerHTML = `
    <h2>🖼️ إضافة صورة متغيرة</h2>
    <div class="file-upload">
      <label class="file-upload-label">📁 اختر صورة
        <input type="file" id="headerImageInput" onchange="showFileName(this, 'fileName2')" />
      </label>
      <span id="fileName2" class="file-name"></span>
    </div>
    <img id="headerPreview" src="" alt="Preview" style="display:none;" height="140" />
    <button onclick="uploadHeaderImage()">✅ أضف الصورة</button>
    <hr />
    <h3>📸 الصور الحالية:</h3>
    <div id="headerImagesList"></div>
  `;

  setupImagePreview("headerImageInput", "headerPreview");
  loadHeaderImages();
});

// رفع صورة متغيرة (الهيدر)
async function uploadHeaderImage() {
  const input = document.getElementById("headerImageInput");
  const file = input.files[0];
  if (!file) {
    alert("🛑 يرجى اختيار صورة");
    return;
  }

  const imageUrl = await uploadImageToCloudinary(file);
  if (!imageUrl) return;

  await db.collection("header_images").add({
    imageUrl: imageUrl,
    createdAt: new Date().toISOString()
  });

  alert("✅ تم رفع الصورة");
  input.value = "";
  document.getElementById("headerPreview").style.display = "none";

  await loadHeaderImages();
}

// تحميل صور الهيدر
async function loadHeaderImages() {
  const container = document.getElementById("headerImagesList");
  container.innerHTML = "";
  const snapshot = await db.collection("header_images").get();
  snapshot.forEach(doc => {
    const data = doc.data();
    const card = `
      <div style="border:1px solid #ccc; padding:10px; margin-bottom:10px; width:300px">
        <img src="${data.imageUrl}" height="100"><br><br>
        <button onclick="deleteHeaderImage('${doc.id}')">🗑️ حذف</button>
      </div>
    `;
    container.innerHTML += card;
  });
}

// حذف صورة متغيرة
async function deleteHeaderImage(id) {
  if (confirm("هل أنت متأكد أنك تريد حذف هذه الصورة؟")) {
    await db.collection("header_images").doc(id).delete();
    await loadHeaderImages();
  }
}
