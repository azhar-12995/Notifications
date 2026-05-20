const express = require('express');
const admin = require('firebase-admin');
const swaggerUi = require('swagger-ui-express');

// Initialize Firebase
let credential;
if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  credential = admin.credential.cert(serviceAccount);
} else {
  const serviceAccount = require('./firebase-service-account.json');
  credential = admin.credential.cert(serviceAccount);
}

admin.initializeApp({
  credential,
  projectId: 'refreshmentcenter-847fc'
});

const app = express();
app.use(express.json());

// Swagger spec
const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Push Notification API',
    version: '1.0.0',
    description: 'FCM Push Notification Service'
  },
  servers: [{ url: process.env.RENDER_EXTERNAL_URL || 'http://172.16.7.127:5000' }],
  paths: {
    '/api/notifications/send-chat': {
      post: {
        summary: 'Send a chat notification',
        tags: ['Notifications'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  toUserId: { type: 'string', example: 'firebaseUID123' },
                  fromUserId: { type: 'string', example: 'firebaseUID456' },
                  fromName: { type: 'string', example: 'John' },
                  conversationId: { type: 'string', example: 'conv123' },
                  message: { type: 'string', example: 'Hello!' },
                  toAdmins: { type: 'boolean', example: false }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Notification sent' },
          404: { description: 'No device token found' }
        }
      }
    },
    '/api/notifications/send-announcement': {
      post: {
        summary: 'Send announcement to a topic',
        tags: ['Notifications'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  topic: { type: 'string', example: 'all_users' },
                  title: { type: 'string', example: 'Big Sale!' },
                  body: { type: 'string', example: '50% off all items' },
                  announcementId: { type: 'string', example: 'ann123' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Announcement sent' } }
      }
    },
    '/api/notifications/send-new-order': {
      post: {
        summary: 'Send new order notification to store and customer',
        tags: ['Notifications'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  customerUserId: { type: 'string', example: 'customerUID' },
                  storeUserId: { type: 'string', example: 'storeUID' },
                  orderId: { type: 'string', example: 'order123' },
                  storeName: { type: 'string', example: 'Pizza Place' },
                  totalAmount: { type: 'number', example: 599.00 },
                  itemCount: { type: 'integer', example: 3 }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Order notifications sent' } }
      }
    },
    '/api/notifications/send-order-status-change': {
      post: {
        summary: 'Send order status change notification to customer',
        tags: ['Notifications'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  customerUserId: { type: 'string', example: 'customerUID' },
                  orderId: { type: 'string', example: 'order123' },
                  newStatus: { type: 'string', enum: ['confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'], example: 'preparing' },
                  storeName: { type: 'string', example: 'Pizza Place' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Status notification sent' },
          404: { description: 'No device token found' }
        }
      }
    }
  }
};

app.use('/swagger', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  explorer: false,
  swaggerOptions: { url: null }
}));

// Serve raw spec
app.get('/swagger.json', (req, res) => res.json(swaggerSpec));

// Redirect root to swagger
app.get('/', (req, res) => res.redirect('/swagger'));

// Routes
const notificationRoutes = require('./routes/notifications');
app.use('/api/notifications', notificationRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Swagger UI: http://0.0.0.0:${PORT}/swagger`);
});
