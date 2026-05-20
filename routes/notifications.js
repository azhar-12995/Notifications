const express = require('express');
const router = express.Router();
const tokenService = require('../services/tokenService');
const fcmService = require('../services/fcmService');
const { saveNotification } = require('../services/notificationStore');

/**
 * @swagger
 * /api/notifications/send-chat:
 *   post:
 *     summary: Send a chat notification
 *     tags: [Notifications]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               toUserId:
 *                 type: string
 *               fromUserId:
 *                 type: string
 *               fromName:
 *                 type: string
 *               conversationId:
 *                 type: string
 *               message:
 *                 type: string
 *               toAdmins:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Notification sent
 *       404:
 *         description: No device token found
 */
router.post('/send-chat', async (req, res) => {
  try {
    const { toUserId, fromUserId, fromName, conversationId, message, toAdmins } = req.body;

    const receiverFcmToken = await tokenService.getTokenByUserId(toUserId);
    if (!receiverFcmToken) {
      return res.status(404).json({ message: 'No active device token found for receiver' });
    }

    const firebaseMessageId = await fcmService.sendChatNotification(
      receiverFcmToken, conversationId, fromName
    );

    // Save to Firestore notifications collection
    await saveNotification({
      userId: toUserId,
      title: `New message from ${fromName}`,
      message: message || 'You have a new message',
      type: 'CHAT'
    });

    res.json({ message: 'Chat notification sent', firebaseMessageId });
  } catch (error) {
    res.status(500).json({ message: 'Error sending chat notification', error: error.message });
  }
});

/**
 * @swagger
 * /api/notifications/send-announcement:
 *   post:
 *     summary: Send announcement to a topic
 *     tags: [Notifications]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               topic:
 *                 type: string
 *                 default: all_users
 *               title:
 *                 type: string
 *               body:
 *                 type: string
 *               announcementId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Announcement sent
 */
router.post('/send-announcement', async (req, res) => {
  try {
    const { topic = 'all_users', title, body, announcementId } = req.body;

    const firebaseMessageId = await fcmService.sendAnnouncementToTopic(
      topic, title, body, announcementId
    );

    res.json({ message: 'Announcement sent', firebaseMessageId });
  } catch (error) {
    res.status(500).json({ message: 'Error sending announcement', error: error.message });
  }
});

/**
 * @swagger
 * /api/notifications/send-new-order:
 *   post:
 *     summary: Send new order notification to store and customer
 *     tags: [Notifications]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               customerUserId:
 *                 type: string
 *               storeUserId:
 *                 type: string
 *               orderId:
 *                 type: string
 *               storeName:
 *                 type: string
 *               totalAmount:
 *                 type: number
 *               itemCount:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Order notifications sent
 */
router.post('/send-new-order', async (req, res) => {
  try {
    const { customerUserId, storeUserId, orderId, storeName, totalAmount, itemCount } = req.body;

    // Notify the store
    const storeFcmToken = await tokenService.getTokenByUserId(storeUserId);
    let storeMessageId = null;
    if (storeFcmToken) {
      storeMessageId = await fcmService.sendNewOrderNotification(
        storeFcmToken, orderId, storeName, totalAmount, itemCount
      );
    }

    // Notify the customer
    const customerFcmToken = await tokenService.getTokenByUserId(customerUserId);
    let customerMessageId = null;
    if (customerFcmToken) {
      customerMessageId = await fcmService.sendNewOrderNotification(
        customerFcmToken, orderId, storeName, totalAmount, itemCount
      );
    }

    // Save to Firestore notifications
    await saveNotification({
      userId: customerUserId,
      title: 'New Order Placed',
      message: `Order #${orderId} from ${storeName} - ${itemCount} item(s), Rs ${totalAmount}`,
      type: 'ORDER_STATUS',
      orderId
    });

    res.json({
      message: 'New order notifications sent',
      storeNotified: !!storeFcmToken,
      storeMessageId,
      customerNotified: !!customerFcmToken,
      customerMessageId
    });
  } catch (error) {
    res.status(500).json({ message: 'Error sending order notification', error: error.message });
  }
});

/**
 * @swagger
 * /api/notifications/send-order-status-change:
 *   post:
 *     summary: Send order status change notification to customer
 *     tags: [Notifications]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               customerUserId:
 *                 type: string
 *               orderId:
 *                 type: string
 *               newStatus:
 *                 type: string
 *                 enum: [confirmed, preparing, ready, out_for_delivery, delivered, cancelled]
 *               storeName:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status notification sent
 *       404:
 *         description: No device token found
 */
router.post('/send-order-status-change', async (req, res) => {
  try {
    const { customerUserId, orderId, newStatus, storeName } = req.body;

    const customerFcmToken = await tokenService.getTokenByUserId(customerUserId);
    if (!customerFcmToken) {
      return res.status(404).json({ message: 'No active device token found for customer' });
    }

    const firebaseMessageId = await fcmService.sendOrderStatusChangeNotification(
      customerFcmToken, orderId, newStatus, storeName
    );

    // Save to Firestore notifications (matches your app's format)
    const statusMessages = {
      confirmed: 'Your order has been confirmed.',
      preparing: 'Your order is being prepared.',
      ready: 'Your order is ready for pickup.',
      out_for_delivery: 'Your order is out for delivery.',
      delivered: 'Your order has been delivered.',
      cancelled: 'Your order has been cancelled.'
    };

    await saveNotification({
      userId: customerUserId,
      title: 'Order ' + (newStatus.charAt(0).toUpperCase() + newStatus.slice(1).replace('_', ' ')),
      message: statusMessages[newStatus.toLowerCase()] || `Order status: ${newStatus}`,
      type: 'ORDER_STATUS',
      orderId
    });

    res.json({
      message: 'Order status change notification sent',
      orderId,
      newStatus,
      firebaseMessageId
    });
  } catch (error) {
    res.status(500).json({ message: 'Error sending status notification', error: error.message });
  }
});

module.exports = router;
