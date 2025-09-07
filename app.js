const firebaseConfig = {
  apiKey: "AIzaSyAA_3qiPqUcPR5FZWzmFtealgLjQpz2wxU",
  authDomain: "semsem-app.firebaseapp.com",
  projectId: "semsem-app",
  storageBucket: "semsem-app.appspot.com",
  messagingSenderId: "40097431499",
  appId: "1:40097431499:web:36b3309a2d3ab0b785804e",
  measurementId: "G-H99LC6E9WQ"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

function showPage(page) {
  const pages = ["sections", "headers", "areas", "suggestedProducts", "addProduct"];
  pages.forEach(p => {
    document.getElementById(p + "Page").style.display = (p === page) ? "block" : "none";
  });

  if (page === "addProduct") {
    loadSectionsForSelect();
  }
}

function setupImagePreview(inputId, previewId) {
  const input = document.getElementById(inputId);
  input.addEventListener("change", function (e) {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const img = document.getElementById(previewId);
        img.src = reader.result;
        img.style.display = "block";
      };
      reader.readAsDataURL(file);
    }
  });
}

setupImagePreview("productImageInput", "productPreview");
setupImagePreview("newProductImageInput", "newProductPreview");

async function uploadImageToCloudinary(file) {
  const CLOUD_NAME = "bidaeatuk";
  const UPLOAD_PRESET = "bidaeatuk";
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

async function addArea() {
  const cityName = document.getElementById("cityName").value.trim();
  const deliveryPrice = parseFloat(document.getElementById("deliveryPrice").value);

  if (!cityName || isNaN(deliveryPrice)) {
    alert("🛑 يرجى تعبئة اسم المدينة والسعر بشكل صحيح");
    return;
  }

  await db.collection("areas").add({
    cityName: cityName,
    deliveryPrice: deliveryPrice,
    createdAt: new Date().toISOString()
  });

  alert("✅ تم إضافة منطقة التوصيل");
  document.getElementById("cityName").value = "";
  document.getElementById("deliveryPrice").value = "";

  await loadAreas();
}

async function loadAreas() {
  const container = document.getElementById("areasList");
  container.innerHTML = "";
  const snapshot = await db.collection("areas").get();
  snapshot.forEach(doc => {
    const data = doc.data();
    const card = `
      <div style="border:1px solid #ccc; padding:10px; margin-bottom:10px; width:300px">
        <strong>المدينة:</strong> ${data.cityName} <br>
        <strong>سعر التوصيل:</strong> ${data.deliveryPrice} <br><br>
        <button onclick="deleteArea('${doc.id}')">🗑️ حذف</button>
      </div>
    `;
    container.innerHTML += card;
  });
}

async function deleteArea(id) {
  if (confirm("هل أنت متأكد أنك تريد حذف هذه المنطقة؟")) {
    await db.collection("areas").doc(id).delete();
    await loadAreas();
  }
}

async function uploadAndSaveProduct() {
  const name = document.getElementById("productName").value.trim();
  const price = parseFloat(document.getElementById("productPrice").value);
  const description = document.getElementById("productDescription").value.trim();
  const fileInput = document.getElementById("productImageInput");
  const file = fileInput.files[0];

  if (!name || isNaN(price) || !description || !file) {
    alert("🛑 يرجى تعبئة جميع الحقول واختيار صورة");
    return;
  }

  const imageUrl = await uploadImageToCloudinary(file);
  if (!imageUrl) return;

  await db.collection("mostcommonsection").add({
    text: name,
    price: price,
    description: description,
    image: imageUrl,
    createdAt: new Date().toISOString()
  });

  alert("✅ تم حفظ المنتج المقترح");

  document.getElementById("productName").value = "";
  document.getElementById("productPrice").value = "";
  document.getElementById("productDescription").value = "";
  fileInput.value = "";
  document.getElementById("productPreview").style.display = "none";

  await loadSuggestedProducts();
}

async function loadSuggestedProducts() {
  const container = document.getElementById("suggestedProductsList");
  container.innerHTML = "";
  const snapshot = await db.collection("mostcommonsection").get();
  snapshot.forEach(doc => {
    const data = doc.data();
    const card = `
      <div style="border:1px solid #ccc; padding:10px; margin-bottom:10px; width:300px">
        <img src="${data.image}" height="100"><br><br>
        <strong>الاسم:</strong> ${data.text} <br>
        <strong>السعر:</strong> ${data.price} <br>
        <strong>الوصف:</strong> ${data.description} <br><br>
        <button onclick="deleteSuggestedProduct('${doc.id}')">🗑️ حذف</button>
      </div>
    `;
    container.innerHTML += card;
  });
}

async function deleteSuggestedProduct(id) {
  if (confirm("هل أنت متأكد أنك تريد حذف هذا المنتج؟")) {
    await db.collection("mostcommonsection").doc(id).delete();
    await loadSuggestedProducts();
  }
}

async function loadSectionsForSelect() {
  const select = document.getElementById("productSectionSelect");
  select.innerHTML = '<option value="">اختر القسم</option>';

  const snapshot = await db.collection("sections").get();
  snapshot.forEach(doc => {
    const data = doc.data();
    const option = document.createElement("option");
    option.value = doc.id;
    option.textContent = data.name || data.text || "قسم بدون اسم";
    select.appendChild(option);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  loadAreas();
  loadSuggestedProducts();
});
