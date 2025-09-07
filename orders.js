const ordersTableBody = document.querySelector('#ordersTable tbody');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');

let orders = [];

// جلب الطلبات بشكل مباشر من Firebase
function fetchOrdersLive() {
  db.collection('orders').onSnapshot(snapshot => {
    orders = snapshot.docs.map((doc, i) => {
      const data = doc.data();
      return {
        id: doc.id,
        orderNumber: String(i + 1).padStart(3, '0'),
        userName: data.userName || '',
        userPhone: data.userPhone || '',
        displayNameAddress: data.displayNameAddress || 'غير محدد',
        address: data.address || '',
        status: data.status || 'قيد المراجعة', // ← القيمة الافتراضية
        note: data.note || '',
        items: data.items || []
      };
    });
    renderOrders();
  }, err => {
    console.error('Error in real-time listener:', err);
    ordersTableBody.innerHTML = '<tr><td colspan="6">حدث خطأ في تحميل الطلبات</td></tr>';
  });
}

// عرض الطلبات في الجدول
function renderOrders() {
  const query = searchInput.value.trim();
  const status = statusFilter.value;

  const filtered = orders.filter(order => {
    const matchSearch =
      !query ||
      order.orderNumber.includes(query) ||
      order.userName.includes(query) ||
      order.userPhone.includes(query);

    const matchStatus = !status || order.status === status; // يستخدم الآن القيمة الافتراضية

    return matchSearch && matchStatus;
  });

  ordersTableBody.innerHTML = '';

  if (filtered.length === 0) {
    ordersTableBody.innerHTML = '<tr><td colspan="6">لا توجد طلبات حالياً</td></tr>';
    return;
  }

  filtered.forEach(order => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${order.orderNumber}</td>
      <td>${order.userName}</td>
      <td>${order.userPhone}</td>
      <td>${order.displayNameAddress}</td>
      <td>${order.address}</td>
      <td>
        <div style="margin-bottom: 6px;"><strong>الحالة:</strong> ${order.status}</div>
        <button onclick="printAndMarkDelivered('${order.id}')" style="width: 100px; padding: 4px; margin-bottom: 4px;">طباعة</button>
        <div style="margin-top: 4px; font-size: 12px; color: #555;"></div>
      </td>
    `;
    ordersTableBody.appendChild(tr);
  });
}

// دالة الطباعة + تغيير الحالة
function printAndMarkDelivered(orderId) {
  const order = orders.find(o => o.id === orderId);
  if (!order) {
    alert('الطلب غير موجود');
    return;
  }

  db.collection('orders').doc(orderId).update({
    status: "تم التسليم"
  }).then(() => {
    order.status = "تم التسليم"; // تحديث النسخة المحلية
    renderOrders(); // إعادة عرض الطلبات
    printOrder(order); // تنفيذ الطباعة
  }).catch(err => {
    console.error('فشل في تحديث الحالة:', err);
    alert('حدث خطأ أثناء تحديث الحالة ❌');
  });
}

function printOrderById(orderId) {
  const order = orders.find(o => o.id === orderId);
  if (!order) {
    alert('الطلب غير موجود');
    return;
  }
  printOrder(order);
}

function printOrder(order) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('يرجى السماح بالنوافذ المنبثقة لعرض صفحة الطباعة.');
    return;
  }

  const totalPrice = order.items.reduce((sum, item) => {
    const quantity = parseFloat(item.quantity) || 1;
    const price = parseFloat(item.price) || 0;
    return sum + (quantity * price);
  }, 0);

  const itemsRows = order.items.map(item => {
    const quantity = parseFloat(item.quantity) || 1;
    const price = parseFloat(item.price) || 0;
    const total = quantity * price;
    return `
      <tr>
        <td>${item.text || 'غير معروف'}</td>
        <td>${item.quantity || '1'}</td>
        <td>${item.price || '0'}</td>
        <td>${total.toFixed(2)}</td>
      </tr>
    `;
  }).join('');

  const htmlContent = `
    <html dir="rtl">
      <head>
        <title>طلب رقم ${order.orderNumber}</title>
        <style>
          body { font-family: Arial, sans-serif; direction: rtl; padding: 20px; }
          h1 { text-align: center; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #000; padding: 8px; text-align: center; }
        </style>
      </head>
      <body onload="window.print(); window.close();">
        <h1>شركه حلاوة سرور الشاميه الاصليه</h1>
        <p><strong>اسم المستخدم:</strong> ${order.userName}</p>
        <p><strong>رقم الهاتف:</strong> ${order.userPhone}</p>
        <p><strong>اسم المحل:</strong> ${order.displayNameAddress}</p>
        <p><strong>العنوان:</strong> ${order.address}</p>
        <p><strong>المجموع الكلي:</strong> ${totalPrice.toFixed(2)} دينار</p>
        ${order.note ? `<p><strong>ملاحظات:</strong> ${order.note}</p>` : ""}
        
        <h2>تفاصيل المنتجات:</h2>
        <table>
          <thead>
            <tr>
              <th>اسم المنتج</th>
              <th>الكمية</th>
              <th>السعر</th>
              <th>المجموع</th>
            </tr>
          </thead>
          <tbody>
            ${itemsRows}
          </tbody>
        </table>
      </body>
    </html>
  `;

  printWindow.document.write(htmlContent);
  printWindow.document.close();
}

function updateStatus(orderId, newStatus) {
  if (!newStatus) return;

  db.collection('orders').doc(orderId).update({
    status: newStatus
  }).then(() => {
    const order = orders.find(o => o.id === orderId);
    if (order) {
      order.status = newStatus;
    }
    renderOrders();
    alert('تم تحديث حالة الطلب بنجاح ✅');
  }).catch(err => {
    console.error('فشل في تحديث الحالة:', err);
    alert('حدث خطأ أثناء تحديث الحالة ❌');
  });
}

// إضافة المستمعين للبحث والفلترة
searchInput.addEventListener('input', renderOrders);
statusFilter.addEventListener('change', renderOrders);

// تحميل الطلبات عند بدء الصفحة
document.addEventListener('DOMContentLoaded', () => {
  fetchOrdersLive();
});
