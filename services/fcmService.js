const admin = require('firebase-admin');
const messaging = admin.messaging();

async function sendChatNotification(fcmToken, conversationId, senderName) {
  const message = {
    token: fcmToken,
    notification: {
      title: 'New message',
      body: `You have a new message from ${senderName}`
    },
    data: {
      type: 'chat',
      conversationId,
      screen: 'chat_detail'
    },
    android: {
      priority: 'high',
      notification: {
        channelId: 'chat_channel',
        clickAction: 'OPEN_CHAT'
      }
    }
  };
  return await messaging.send(message);
}

async function sendAnnouncementToTopic(topic, title, body, announcementId) {
  const message = {
    topic,
    notification: { title, body },
    data: {
      type: 'announcement',
      announcementId,
      screen: 'announcement_detail'
    },
    android: {
      priority: 'normal',
      notification: {
        channelId: 'announcement_channel',
        clickAction: 'OPEN_ANNOUNCEMENT'
      }
    }
  };
  return await messaging.send(message);
}

async function sendNewOrderNotification(fcmToken, orderId, storeName, totalAmount, itemCount) {
  const message = {
    token: fcmToken,
    notification: {
      title: 'New Order Placed!',
      body: `Order #${orderId} from ${storeName} - ${itemCount} item(s), Rs ${Number(totalAmount).toFixed(2)}`
    },
    data: {
      type: 'new_order',
      orderId,
      storeName,
      totalAmount: String(totalAmount),
      screen: 'order_detail'
    },
    android: {
      priority: 'high',
      notification: {
        channelId: 'order_channel',
        clickAction: 'OPEN_ORDER'
      }
    }
  };
  return await messaging.send(message);
}

async function sendOrderStatusChangeNotification(fcmToken, orderId, newStatus, storeName) {
  const statusMessages = {
    confirmed: 'Your order has been confirmed',
    preparing: 'Your order is being prepared',
    ready: 'Your order is ready for pickup',
    out_for_delivery: 'Your order is out for delivery',
    delivered: 'Your order has been delivered',
    cancelled: 'Your order has been cancelled'
  };

  const msg = statusMessages[newStatus.toLowerCase()];
  const body = msg
    ? `${msg} - Order #${orderId} from ${storeName}`
    : `Order #${orderId} status updated to: ${newStatus}`;

  const message = {
    token: fcmToken,
    notification: {
      title: 'Order Update',
      body
    },
    data: {
      type: 'order_status_change',
      orderId,
      newStatus,
      storeName,
      screen: 'order_detail'
    },
    android: {
      priority: 'high',
      notification: {
        channelId: 'order_channel',
        clickAction: 'OPEN_ORDER'
      }
    }
  };
  return await messaging.send(message);
}

module.exports = {
  sendChatNotification,
  sendAnnouncementToTopic,
  sendNewOrderNotification,
  sendOrderStatusChangeNotification
};
