# Setup Guide

## Prerequisites

- Node.js v16 or higher
- MongoDB database (local or cloud instance)
- Cloudinary account (for image uploads)

## Installation Steps

### 1. Install Dependencies

```bash
npm install
```

This installs all required packages including:

- Express.js (web framework)
- Mongoose (MongoDB ODM)
- JWT (authentication)
- bcrypt (password hashing)
- Multer (file uploads)
- Cloudinary (image storage)
- CORS (cross-origin support)

### 2. Create Environment Configuration

Create a `.env` file (or `.env.development` for dev mode) in the root directory with the required variables like PORT, CONNECTION_STRING and other confidentails data.

### WhatsApp Order Confirmations (Meta Cloud API)

After an order is created, the backend sends an approved template to the customer and a new-order alert to the configured admin WhatsApp number(s). Configure these values in `.env`:

```env
WHATSAPP_ACCESS_TOKEN=your_meta_access_token
WHATSAPP_PHONE_NUMBER_ID=your_meta_phone_number_id
WHATSAPP_CLOUD_API_VERSION=vXX.X
WHATSAPP_ORDER_TEMPLATE_NAME=order_confirmation
WHATSAPP_ORDER_TEMPLATE_LANGUAGE=en
WHATSAPP_ADMIN_TEMPLATE_NAME=new_order_alert
WHATSAPP_ADMIN_TEMPLATE_LANGUAGE=en
NOTIFY_PHONE_WHATSAPP=919048499445
```

Replace `vXX.X` with a Graph API version available to your Meta app. Create and approve both templates in WhatsApp Manager. Each template must have exactly three body placeholders, in this order: customer name, order ID, and order amount. Ensure both the customer and admin recipient have opted in to receive WhatsApp messages. In Meta test mode, add the admin number as an allowed test recipient. Admin numbers can be comma-separated. The customer recipient is read from the order shipping address; ten-digit Indian numbers are automatically prefixed with `91`.

Both messages are sent in the background and do not delay the order response. Meta may charge for delivered template messages.

### 3. Start the Server

**Development Mode (with hot-reload):**

```bash
npm run dev
```

## CORS Configuration

The server allows requests from:

- `https://ecom-prototype-one.vercel.app`
- `http://localhost:5173`
- `http://localhost:3000`

To add more origins, edit the `allowedURLs` array in `app.js`.

## Database Connection

MongoDB connection is established via Mongoose in `server.js`. The application waits for successful database connection before starting the server.

## Available Routes

The API uses the `/api` prefix for all endpoints:

- `/api/auth/*` - User authentication
- `/api/admin-users/*` - Admin management
- `/api/products/*` - Product management
- `/api/categories/*` - Category management
- `/api/brands/*` - Brand management
- `/api/attributes/*` - Product attributes
- `/api/cart/*` - Shopping cart
- `/api/content-blocks/*` - Content management
- `/api/home-sections/*` - Homepage sections

## Project Structure

```
backend/
├── app.js                    # Express app setup
├── server.js                 # Entry point
├── config.js                 # Environment config
├── controllers/              # Business logic
├── models/                   # MongoDB schemas
├── routers/                  # API routes
├── middlewares/              # Authentication & file upload
├── utils/                    # Helper functions
└── sample_images/            # Static assets
```
