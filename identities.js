const identitiesList = document.getElementById('identitiesList');

async function loadIdentities() {
  identitiesList.innerHTML = "جاري التحميل...";

  try {
    const snapshot = await db.collection('identities').get();

    if (snapshot.empty) {
      identitiesList.innerHTML = "<p>لا توجد طلبات دخول حالياً.</p>";
      return;
    }

    let html = '';

    snapshot.forEach(doc => {
      const data = doc.data();
      const id = doc.id;

      // زر عرض الملف فقط
      let viewButton = '<span style="color: gray;">لا يوجد ملف للعرض</span>';

if (data.fileUrl) {
  if (Array.isArray(data.fileUrl)) {
    // أكثر من صورة (مثل مستند PDF تم تحويله)
    viewButton = data.fileUrl.map((url, index) =>
      `<button onclick="openImage('${url}')" style="margin:5px; padding:5px 10px; cursor:pointer;">
        📄 صفحة ${index + 1}
      </button>`
    ).join('');
  } else {
    // صورة واحدة
    viewButton = `<button onclick="openImage('${data.fileUrl}')" style="margin-bottom:10px; padding:5px 10px; cursor:pointer;">
      👁️ عرض الملف
    </button>`;
  }
}

      const statusText = translateStatus(data.status);
      const statusColor = getStatusColor(data.status);
      const buttonsDisplay = (data.status === 'accepted' || data.status === 'rejected') ? 'display:none;' : '';

      html += `
        <div style="border:1px solid #ccc; padding:15px; margin-bottom:15px; max-width:400px; border-radius:8px; box-shadow: 0 0 5px #aaa; text-align:center;">
          ${viewButton}
          <p><strong>الاسم:</strong> ${data.username || '-'}</p>
          <p><strong>رقم الهاتف:</strong> ${data.phone || '-'}</p>
          <p><strong>الحالة:</strong> <span id="status-${id}" style="color:${statusColor};">${statusText}</span></p>
          <div id="buttons-${id}" style="${buttonsDisplay}">
            <button onclick="updateStatus('${id}', 'accepted')" style="background-color:#28a745; color:#fff; margin:5px; padding:5px 10px; border:none; border-radius:4px; cursor:pointer;">✅ قبول</button>
            <button onclick="updateStatus('${id}', 'rejected')" style="background-color:#dc3545; color:#fff; margin:5px; padding:5px 10px; border:none; border-radius:4px; cursor:pointer;">❌ رفض</button>
          </div>
        </div>
      `;
    });

    identitiesList.innerHTML = html;

  } catch (error) {
    console.error("خطأ في جلب طلبات الدخول:", error);
    identitiesList.innerHTML = "<p>حدث خطأ أثناء جلب البيانات.</p>";
  }
}

function translateStatus(status) {
  switch (status) {
    case 'accepted': return 'مقبول';
    case 'rejected': return 'مرفوض';
    case 'pending':
    default: return 'قيد المراجعة';
  }
}

function getStatusColor(status) {
  switch (status) {
    case 'accepted': return 'green';
    case 'rejected': return 'red';
    case 'pending':
    default: return 'gray';
  }
}

function openImage(url) {
  window.open(url, '_blank');
}

async function updateStatus(id, newStatus) {
  try {
    await db.collection('identities').doc(id).update({
      status: newStatus
    });

    const statusSpan = document.getElementById(`status-${id}`);
    if (statusSpan) {
      statusSpan.textContent = translateStatus(newStatus);
      statusSpan.style.color = getStatusColor(newStatus);
    }

    const buttonsDiv = document.getElementById(`buttons-${id}`);
    if (buttonsDiv) buttonsDiv.style.display = 'none';

  } catch (error) {
    alert("حدث خطأ أثناء تحديث الحالة.");
    console.error(error);
  }
}

// استدعاء تحميل الطلبات عند بداية الصفحة
loadIdentities();
