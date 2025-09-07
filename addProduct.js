let editingProductId = null; // لتخزين ID المنتج الجاري تعديله

// رفع صورة إلى Cloudinary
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

async function uploadAndSaveNewProduct() {
  const name = document.getElementById("newProductName").value.trim();
  const price = parseFloat(document.getElementById("newProductPrice").value);
  const description = document.getElementById("newProductDescription").value.trim();
  const sectionId = document.getElementById("productSectionSelect").value;
  const fileInput = document.getElementById("newProductImageInput");
  const file = fileInput.files[0];

  if (!name || isNaN(price) || !description || !sectionId) {
    alert("🛑 يرجى تعبئة جميع الحقول");
    return;
  }

  let imageUrl = null;

  if (file) {
    imageUrl = await uploadImageToCloudinary(file);
    if (!imageUrl) return;
  }

  const productData = {
    text: name,               // <-- تم التغيير من title إلى text
    price: price,
    description: description,
    createdAt: new Date().toISOString(),
    sectionId: sectionId
  };

  if (imageUrl) productData.image = imageUrl;

  const productsRef = db.collection("sections").doc(sectionId).collection("products");

  if (editingProductId) {
    // تحديث
    await productsRef.doc(editingProductId).update(productData);
    alert("✅ تم تحديث المنتج");
    editingProductId = null;
    document.getElementById("saveProductBtn").innerText = "➕ إضافة المنتج";
  } else {
    // إضافة
    if (!imageUrl) {
      alert("🖼️ الرجاء اختيار صورة");
      return;
    }

    productData.image = imageUrl;

    await productsRef.add(productData); // حفظ في القسم

    await db.collection("allproducts").add(productData); // حفظ في allproducts

    alert("✅ تم حفظ المنتج");
  }

  // إعادة تعيين الحقول
  document.getElementById("newProductName").value = "";
  document.getElementById("newProductPrice").value = "";
  document.getElementById("newProductDescription").value = "";
  document.getElementById("productSectionSelect").value = "";
  fileInput.value = "";
  document.getElementById("newProductPreview").style.display = "none";

  await loadProductsInSelectedSection();
}

// تحميل المنتجات الظاهرة في القسم المختار أو كل الأقسام
async function loadProductsInSelectedSection() {
  const sectionId = document.getElementById("productSectionSelect").value;
  const container = document.getElementById("productsInSectionList");
  container.innerHTML = "";

  // عرض كل المنتجات من كل الأقسام إذا لم يتم اختيار قسم
  if (!sectionId) {
    const sectionsSnapshot = await db.collection("sections").get();
    if (sectionsSnapshot.empty) {
      container.innerHTML = "<p>لا توجد أقسام.</p>";
      return;
    }

    for (const sectionDoc of sectionsSnapshot.docs) {
      const sectionName = sectionDoc.data().name || "بدون اسم قسم";
      const sectionIdLoop = sectionDoc.id;

      const sectionProducts = await db.collection("sections").doc(sectionIdLoop).collection("products").get();

      sectionProducts.forEach(doc => {
        const data = doc.data();
        const cardId = `product-card-${doc.id}`;

        const card = document.createElement("div");
        card.id = cardId;
        card.style = "border:1px solid #ccc; padding:10px; margin-bottom:10px; width:300px;";
        card.innerHTML = `
          <img src="${data.image}" height="100"><br><br>
          <strong>الاسم:</strong> ${data.text} <br>           <!-- تم التغيير -->
          <strong>السعر:</strong> ${data.price} <br>
          <strong>الوصف:</strong> ${data.description} <br>
          <strong>القسم:</strong> ${sectionName} <br><br>
          <button id="edit-btn-${doc.id}-${sectionIdLoop}">✏️ تعديل</button>
          <button id="delete-btn-${doc.id}-${sectionIdLoop}" style="background-color:#ff4d4d; color:white;">🗑️ حذف</button>
        `;
        container.appendChild(card);

        // حذف المنتج
        document.getElementById(`delete-btn-${doc.id}-${sectionIdLoop}`).addEventListener('click', async () => {
          const confirmDelete = confirm("هل أنت متأكد أنك تريد حذف هذا المنتج؟");
          if (confirmDelete) {
            await deleteProduct(sectionIdLoop, doc.id);
            document.getElementById(cardId).remove();
          }
        });

        // تعديل المنتج
        document.getElementById(`edit-btn-${doc.id}-${sectionIdLoop}`).addEventListener('click', () => {
          document.getElementById("newProductName").value = data.text;  // تم التغيير
          document.getElementById("newProductPrice").value = data.price;
          document.getElementById("newProductDescription").value = data.description;
          document.getElementById("productSectionSelect").value = sectionIdLoop;
          editingProductId = doc.id;
          document.getElementById("saveProductBtn").innerText = "💾 تحديث المنتج";
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });
    }

    return;
  }

  // تحميل المنتجات في القسم المحدد
  const snapshot = await db.collection("sections").doc(sectionId)
    .collection("products")
    .get();

  if (snapshot.empty) {
    container.innerHTML = "<p>لا توجد منتجات في هذا القسم.</p>";
    return;
  }

  const sectionDoc = await db.collection("sections").doc(sectionId).get();
  const sectionName = sectionDoc.exists ? sectionDoc.data().name : "بدون اسم قسم";

  snapshot.forEach(doc => {
    const data = doc.data();
    const cardId = `product-card-${doc.id}`;

    const card = document.createElement("div");
    card.id = cardId;
    card.style = "border:1px solid #ccc; padding:10px; margin-bottom:10px; width:300px;";
    card.innerHTML = `
      <img src="${data.image}" height="100"><br><br>
      <strong>الاسم:</strong> ${data.text} <br>         <!-- تم التغيير -->
      <strong>السعر:</strong> ${data.price} <br>
      <strong>الوصف:</strong> ${data.description} <br>
      <strong>القسم:</strong> ${sectionName} <br><br>
      <button id="edit-btn-${doc.id}">✏️ تعديل</button>
      <button id="delete-btn-${doc.id}" style="background-color:#ff4d4d; color:white;">🗑️ حذف</button>
    `;
    container.appendChild(card);

    // حذف المنتج
    document.getElementById(`delete-btn-${doc.id}`).addEventListener('click', async () => {
      const confirmDelete = confirm("هل أنت متأكد أنك تريد حذف هذا المنتج؟");
      if (confirmDelete) {
        await deleteProduct(sectionId, doc.id);
        document.getElementById(cardId).remove();
      }
    });

    // تعديل المنتج
    document.getElementById(`edit-btn-${doc.id}`).addEventListener('click', () => {
      document.getElementById("newProductName").value = data.text;  // تم التغيير
      document.getElementById("newProductPrice").value = data.price;
      document.getElementById("newProductDescription").value = data.description;
      document.getElementById("productSectionSelect").value = sectionId;
      editingProductId = doc.id;
      document.getElementById("saveProductBtn").innerText = "💾 تحديث المنتج";
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

// حذف المنتج بالكامل
async function deleteProduct(sectionId, productId) {
  await db.collection("sections").doc(sectionId).collection("products").doc(productId).delete();
}

// تحميل المنتجات عند اختيار قسم
document.getElementById("productSectionSelect").addEventListener("change", loadProductsInSelectedSection);

// زر الحفظ أو التحديث
document.getElementById("saveProductBtn").addEventListener("click", uploadAndSaveNewProduct);
