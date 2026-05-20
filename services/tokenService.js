const admin = require('firebase-admin');

const db = admin.firestore();

async function getTokenByUserId(userId) {
  if (!userId) return null;

  const userDoc = await db.collection('users').doc(userId).get();
  if (!userDoc.exists) return null;

  const data = userDoc.data();
  return data.fcmToken || null;
}

module.exports = { getTokenByUserId };
