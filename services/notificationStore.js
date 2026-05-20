const admin = require('firebase-admin');
const db = admin.firestore();

async function saveNotification({ userId, title, message, type, orderId = null }) {
  const docRef = db.collection('notifications').doc();
  await docRef.set({
    id: docRef.id,
    userId,
    title,
    message,
    type,
    orderId,
    read: false,
    createdAt: Date.now()
  });
  return docRef.id;
}

module.exports = { saveNotification };
