# Prototype Main Backend — Complete Handoff README

This repository is the Node.js/Express/MongoDB backend for the prototype e-commerce application. It provides REST APIs for storefront users, admin users, catalog, cart, wishlist, orders, content sections, attributes, variants, chatbot search, notifications, and image/file handling.

> **Scope:** This repository contains **no frontend pages or UI components**. It has API routes only. Frontend pages such as cart, checkout, account, and admin pages live in the separate frontend repository/worktree. `fix.cjs` and `fix.py` in this repository are hard-coded one-off frontend-edit scripts; they are not backend runtime code.

## Contents

- [System overview](#system-overview)
- [Runtime and dependencies](#runtime-and-dependencies)
- [Quick start](#quick-start)
- [Environment variables](#environment-variables)
- [How requests flow](#how-requests-flow)
- [Authentication and authorization](#authentication-and-authorization)
- [API route map](#api-route-map)
- [Data models](#data-models)
- [Product import/export](#product-importexport)
- [Orders and notifications](#orders-and-notifications)
- [File and asset handling](#file-and-asset-handling)
- [Repository file map](#repository-file-map)
- [Scripts and one-off tools](#scripts-and-one-off-tools)
- [Operational caveats and known issues](#operational-caveats-and-known-issues)
- [Handoff checklist](#handoff-checklist)
- [Existing documentation](#existing-documentation)

## System overview

The backend is an ES-module Node.js application:

```text
Client / frontend
    -> HTTP request
    -> Express app (app.js)
    -> /api router
    -> middleware (auth, upload, rate limit)
    -> controller
    -> Mongoose model
    -> MongoDB
    -> optional Cloudinary/email/SMS/WhatsApp integration
    -> JSON response
```

The server entry point is `server.js`. It loads `.env`, connects to MongoDB, optionally seeds a default admin, and then listens on `PORT`.

All API routers are mounted under `/api`. There are no HTML page routes. The only static route is `/sample_images`, but the `sample_images` directory is not present in the current repository inventory.

## Runtime and dependencies

- Node.js: `package.json` does not set an engine; the old setup guide says Node 16+, but current dependencies may require a newer Node release. Use a current LTS Node and verify with `node --version`.
- Module system: ES modules (`"type": "module"`).
- Web framework: Express 5.
- Database: MongoDB through Mongoose 8.
- Auth: JSON Web Tokens (`jsonwebtoken`) stored in cookies.
- Password hashing: `bcryptjs`.
- File uploads: Multer.
- Image storage: Cloudinary.
- Spreadsheet import/export: SheetJS `xlsx`.
- Email: Nodemailer, SMTP/Gmail, or Resend HTTP API.
- WhatsApp/SMS: Meta WhatsApp Cloud API, Twilio, CallMeBot, and Fast2SMS integrations.
- CORS: `cors`.
- Rate limiting: `express-rate-limit`.
- HTML sanitization: `sanitize-html`.

Install with:

```bash
npm install
```

`node_modules` and `package-lock.json` are present in the current worktree. In a clean clone, commit/use `package-lock.json` and run `npm ci` for reproducible installs.

## Quick start

1. Install Node.js LTS and a MongoDB database (local or hosted).
2. Create `.env` from the included template:

   ```bash
   cp .env.example .env
   ```

   On PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```
3. Set at least:
   - `CONNECTION_STRING`
   - `JWT_SECRET`
   - `JWT_ADMIN_SECRET`
   - `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_API_SECRET` if image uploads are needed
   - `email` if you want to change the default seeded admin email
4. Install dependencies:

   ```bash
   npm install
   ```

5. Start development:

   ```bash
   npm run dev
   ```

   Or production:

   ```bash
   npm start
   ```

6. Confirm the server:

   ```bash
   curl http://localhost:1000/api/products
   ```

The default port is **1000**. `server.js` uses `process.env.PORT || 1000`. The old endpoint guide says port 4000; that guide is stale.

The server does not listen until `mongoose.connect(CONNECTION_STRING)` succeeds. A failed connection prints an error and exits the `connectDB` flow without starting Express.

## Environment variables

The repository has a `.env` file in the current worktree, but it is intentionally not documented here because it may contain secrets. Never commit real credentials. The values below are variable names and purposes only.

### Core server/database/auth

| Variable | Purpose |
|---|---|
| `PORT` | Express listen port. Default: `1000`. |
| `CONNECTION_STRING` | MongoDB connection URI. `server.js` has a placeholder fallback `samplestring`; a real URI is required. |
| `JWT_SECRET` | User JWT signing/verifying secret. |
| `JWT_ADMIN_SECRET` | Admin JWT signing/verifying secret. |
| `email` | Seeded default admin email. Default: `arathyh8@gmail.com`. Lowercase variable name is intentional in `server.js`. |
| `FRONTEND_URL` | Frontend URL used in reset-password/order email links. Defaults vary by utility. |
| `CURRENCY` | Product export currency value. Optional. |

### Cloudinary

| Variable | Purpose |
|---|---|
| `CLOUD_NAME` | Cloudinary cloud name. |
| `CLOUD_API_KEY` | Cloudinary API key. |
| `CLOUD_API_SECRET` | Cloudinary API secret. |

### Email

| Variable | Purpose |
|---|---|
| `RESEND_API_KEY` | Resend API key. |
| `RESEND_FROM` | Resend sender string. |
| `SMTP_HOST` | SMTP host. |
| `SMTP_PORT` | SMTP port. Default in utility: `587`. |
| `SMTP_SECURE` | Set `true` for a secure SMTP connection. |
| `SMTP_USER` | SMTP username; fallback to `GMAIL_USER`. |
| `SMTP_PASS` | SMTP password; fallback to `GMAIL_APP_PASSWORD`. |
| `GMAIL_USER` | Gmail account for SMTP. |
| `GMAIL_APP_PASSWORD` | Gmail app password, not normal account password. |
| `NOTIFY_EMAIL` | Comma-separated order notification recipients. |
| `ADMIN_EMAIL` | Comma-separated admin notification recipients. |
| `email` | Also used as notification recipient list by `sendEmail.js` and default admin seed email. |

### SMS / WhatsApp / notification providers

| Variable | Purpose |
|---|---|
| `FAST2SMS_API_KEY` | Fast2SMS API key. |
| `NOTIFY_PHONE` | Notification phone number. |
| `NOTIFY_PHONE_WHATSAPP` | WhatsApp admin recipient(s), comma-separated. |
| `CALLMEBOT_API_KEY` | CallMeBot API key for free WhatsApp test notifications. |
| `WHATSAPP_ACCESS_TOKEN` | Meta WhatsApp Cloud API access token. |
| `WHATSAPP_PHONE_NUMBER_ID` | Meta WhatsApp phone number ID. |
| `WHATSAPP_CLOUD_API_VERSION` | Graph API version, such as `v20.0`. |
| `WHATSAPP_ORDER_TEMPLATE_NAME` | Customer order template name. Default: `order_confirmation`. |
| `WHATSAPP_ORDER_TEMPLATE_LANGUAGE` | Customer template language. Default: `en`. |
| `WHATSAPP_ADMIN_TEMPLATE_NAME` | Admin new-order template name. Default: `new_order_alert`. |
| `WHATSAPP_ADMIN_TEMPLATE_LANGUAGE` | Admin template language. Default: `en`. |
| `TWILIO_ACCOUNT_SID` | Twilio account SID. |
| `TWILIO_AUTH_TOKEN` | Twilio auth token. |
| `TWILIO_WHATSAPP_FROM` | Twilio WhatsApp sender, for example `whatsapp:+14155238886`. |

### Example `.env` shape

```env
PORT=1000
CONNECTION_STRING=mongodb://127.0.0.1:27017/prototype_main
JWT_SECRET=replace_with_long_random_value
JWT_ADMIN_SECRET=replace_with_a_different_long_random_value
email=admin@example.com

CLOUD_NAME=
CLOUD_API_KEY=
CLOUD_API_SECRET=

FRONTEND_URL=http://localhost:3000
RESEND_API_KEY=
RESEND_FROM=Store <onboarding@resend.dev>
NOTIFY_EMAIL=orders@example.com
```

Do not copy real secrets into documentation or commits.

## How requests flow

1. `server.js` imports `app.js`.
2. `app.js` applies CORS, cookie parsing, JSON/form parsing, and static serving.
3. Routers are mounted at `/api`.
4. Routers apply upload/auth/rate-limit middleware.
5. Controllers perform validation/business logic and call Mongoose models.
6. Controllers return JSON. The final error middleware catches unhandled errors and returns:

   ```json
   {
     "success": false,
     "message": "..."
   }
   ```

Response shapes are not completely consistent across controllers. Some endpoints return `{ success, message }`, some return data directly, and some return `{ user }`, `{ cart }`, `{ order }`, etc. Inspect the controller before integrating a new frontend.

## Authentication and authorization

### User auth

- User JWT is generated by `utils/getToken.js`.
- `middlewares/authentication2.js` reads `req.cookies.token`, verifies `JWT_SECRET`, and sets `req.user`.
- `middlewares/authentication.js` is an older alternative that imports `config.js`; `config.js` is missing from the current inventory. It is not used by current routers.
- User login/register/logout/forgot-password/reset-password/profile/address routes use `authentication2.js`.
- User JWT payload expected by `authentication2.js` is `{ user: { username, email, _id } }`.

Cookies:

- User cookie name: `token`
- Admin cookie name: `admin_token`
- Cookies are set by auth controllers. Check `sameSite`, `secure`, and domain behavior in `userController.js`/`adminUser.controller.js` when deploying cross-site.

### Admin auth

- `utils/adminToken.js` signs/verifies admin JWT with `JWT_ADMIN_SECRET`.
- `middlewares/authenticateAdmin.js` accepts:
  - `req.cookies.admin_token`
  - `req.cookies.token`
  - `Authorization: Bearer ...`
- It sets `req.adminId`.
- Current router protection is inconsistent. Some mutation routes are public, even where the old endpoint guide says admin auth is required.

### Default admin seed

`server.js` runs `seedAdmin()` after MongoDB connects:

- Email: `process.env.email || "arathyh8@gmail.com"`
- Username: `admin`
- Password: `"123456"` hashed with bcrypt
- The account is created only when that email does not already exist.

This is a security risk for production. Disable/remove automatic seeding or replace the default credentials before production. The seed catches errors and continues; a failed seed does not stop server startup.

### Rate limiting

`middlewares/rateLimit.js` applies limits to forgot-password and reset-password routes. Other routes are not rate limited.

## API route map

All routes below are prefixed with `/api`.

### User auth/profile

| Method | Route | Auth | Controller purpose |
|---|---|---|---|
| GET | `/auth/verify/me` | User JWT | Verify current user |
| POST | `/auth/register` | No | Register |
| POST | `/auth/sign-in` | No | Sign in |
| POST | `/auth/logout` | No | Clear auth cookie |
| POST | `/auth/forgot-password` | Rate limit | Send reset email |
| POST | `/auth/reset-password/:token` | Rate limit | Reset password |
| PUT | `/auth/profile` | User JWT | Update profile |
| PUT | `/auth/change-password` | User JWT | Change password |
| DELETE | `/auth/deactivate` | User JWT | Deactivate account |
| GET | `/auth/addresses` | User JWT | List addresses |
| POST | `/auth/addresses` | User JWT | Add address |
| DELETE | `/auth/addresses/:addressId` | User JWT | Delete address |

### Admin auth/client management

| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/admin-users/verify` | Admin | Verify admin |
| POST | `/admin-users/sign-up` | No | Create admin |
| POST | `/admin-users/sign-in` | No | Admin sign in |
| POST | `/admin-users/logout` | No | Admin logout |
| GET | `/admin-users/clients` | Admin | List users |
| PATCH | `/admin-users/clients/:id/status` | Admin | Block/unblock user |
| DELETE | `/admin-users/clients/:id` | Admin | Delete user |

### Products

| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/products` | No | List/filter products |
| GET | `/products/:id` | No | Get product |
| POST | `/products` | No | Create product with multipart files |
| PATCH | `/products/:id` | No | Update product with multipart files |
| POST | `/products/bulk-delete` | No | Bulk delete products |
| DELETE | `/products/:id` | Admin | Delete product |
| POST | `/products/import` | No | Import spreadsheet |
| GET | `/products/export` | No | Export spreadsheet |

The product router imports `authenticateAdmin`, but only the DELETE route currently uses it. Create/update/bulk-delete/import are public in the current router.

### Categories

| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/auto-categories` | No | List categories |
| GET | `/categories/:id/attribute-collections` | No | Category attribute collections |
| GET | `/auto-categories/:id/variants` | No | Category variants |
| GET | `/auto-categories/:id` | No | Category by ID |
| POST | `/auto-categories` | No | Create category with image |
| POST | `/auto-categories/bulk-delete` | No | Bulk delete categories |
| POST | `/categories/bulk-delete` | No | Alias bulk delete |
| DELETE | `/auto-categories` | No | Bulk delete categories |
| PUT | `/auto-categories/:id` | No | Update category |
| DELETE | `/auto-categories/:id` | No | Delete category |

### Brands

| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | `/brands` | Admin | Create brand |
| GET | `/brands` | No | List brands |
| GET | `/brands/:id` | No | Brand by ID |
| PATCH | `/brands/:id` | Admin | Update brand |
| DELETE | `/brands/:id` | Admin | Delete brand |

### Standalone attributes and variants

| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | `/attributes` | No | Create attribute |
| GET | `/attributes` | No | List attributes |
| GET | `/attributes/:id` | No | Attribute by ID |
| PUT | `/attributes/:id` | No | Update attribute |
| DELETE | `/attributes/:id` | No | Delete attribute |
| POST | `/variant` or `/variants` | No | Create variant |
| GET | `/variant` or `/variants` | No | List variants |
| GET | `/variants/:id` | No | Variant by ID |
| PUT | `/variants/:id` | No | Update variant |
| DELETE | `/variant/:id` or `/variants/:id` | No | Delete variant |

### Attribute collections

| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/attribute-collections/category` | No | Collections for category query |
| GET | `/attribute-collections/:id` | No | Collection data |
| GET | `/attribute-collections` | No | List collections |
| POST | `/attribute-collections` | Admin | Create collection |
| POST | `/attribute-collections/:id` | Admin | Add attributes |
| PATCH | `/attribute-collections/:coll_id/:att_id` | Admin | Update attribute |
| DELETE | `/attribute-collections/:coll_id` | Admin | Delete collection |
| DELETE | `/attribute-collections/:coll_id/:att_id` | Admin | Delete attribute |

### Cart and wishlist

| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/cart` | User JWT | Get populated cart |
| POST | `/cart` | User JWT | Add item |
| DELETE | `/cart` | User JWT | Clear cart |
| DELETE | `/cart/:productId` | User JWT | Remove item |
| PUT | `/cart` | User JWT | Update quantity |
| GET | `/wishlist` | User JWT | Get populated wishlist |
| POST | `/wishlist` | User JWT | Add item |
| DELETE | `/wishlist/:productId` | User JWT | Remove item |
| DELETE | `/wishlist` | User JWT | Clear wishlist |

### Orders

| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | `/orders` | No | Create order |
| GET | `/orders/:id` | User JWT | Get order |
| GET | `/orders/user/:userId` | User JWT | Get user orders |
| GET | `/admin/orders` | Admin | List all orders |
| GET | `/admin/orders/:id` | Admin | Get order |
| PUT | `/admin/orders/:id/status` | Admin | Update order status |
| PUT | `/admin/orders/:id/item/:itemId/status` | Admin | Update item status |
| DELETE | `/admin/orders/:id` | Admin | Delete order |

`POST /orders` is public in the current router. It expects a user ID and shipping/payment fields.

### Chatbot

| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/chatbot/products` | No | Search products |
| GET | `/chatbot/orders` | User JWT | Get current user orders |

### Content blocks and home sections

| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/content-blocks` | No | List blocks |
| GET | `/content-blocks/:id` | No | Block by ID |
| POST | `/content-blocks` | Admin | Create block |
| PATCH | `/content-blocks/:id` | Admin | Update block |
| GET | `/home-sections/references/:type` | No | References by type |
| GET | `/home-sections` | No | List sections |
| GET | `/home-sections/:id` | No | Section by ID |
| POST | `/home-sections` | No | Create section |
| PUT | `/home-sections/reorder` | No | Reorder sections |
| PUT | `/home-sections/:id/banners` | No | Replace/update banners |
| DELETE | `/home-sections/:id/banners/:index` | No | Delete banner |
| PUT | `/home-sections/:id` | No | Update section |
| DELETE | `/home-sections/:id` | No | Delete section |

Home section create/update/reorder routes are public in the current router despite being CMS/admin-style operations.

## Data models

MongoDB collections are created by Mongoose model names. Important fields:

| Model/file | Collection/model | Main data |
|---|---|---|
| `userModel.js` | `user` | username, email, hashed password, blocked, reset token/expires, addresses |
| `adminUserModel.js` | `adminuser` | username, email, hashed password |
| `product.model.js` | `product` | title/type/SKU/category/brand/description/price/sale price/stock/images/status/variant options/attributes/variants |
| `categoryModel.js` | `category` | title, unique sparse slug, description, status, image, level, parent, attribute collection, variants, nav item, deleted flag |
| `brand.model.js` | `brand` | brand fields and Cloudinary image |
| `attribute.model.js` | `attribute` | standalone attribute fields |
| `attributes.model.js` | `attributeCollection` | collection name and attribute labels/input types/options |
| `variants.model.js` | `variant` | variant name/value data and category/product relationships |
| `cartModel.js` | `cart` | user reference and product/quantity entries |
| `wishlistModel.js` | `wishlist` | user reference and product entries |
| `orderModel.js` | `order` | user, items, shipping address, payment method/status, order status, total |
| `content.block.model.js` | `content-blocks` | CMS content block fields |
| `home.section.model.js` | `section` | discriminated section types: `hero_banner`, `product_listing`, `mid_page_banner` |

The product model supports:

- A base product with price/stock.
- `variantOptions` referencing variant IDs and values.
- `attributes` referencing attribute IDs and mixed values.
- Embedded `variants` with SKU, price, sale price, stock, status, weight, image, and combination.

The order model stores item status separately from overall order status. Status enums:

- `Order Placed`
- `Confirmed`
- `Shipped`
- `Out for Delivery`
- `Delivered`
- `Cancelled`

Payment status enum:

- `Pending`
- `Paid`
- `Failed`

## Product import/export

`controllers/product.controller.js` imports/exports spreadsheet files through `xlsx`.

The generated test spreadsheet `generate_test_excel.js` shows the expected WooCommerce-style columns:

- `Type`: `simple`, `variable`, or `variation`
- `SKU`
- `Name`
- `Published`
- `Description`
- `Regular price`
- `Sale price`
- `Stock`
- `Categories`
- `Brand`
- `Images`
- `Parent`
- `Attribute 1 name/value(s)`
- `Attribute 2 name/value(s)`

`test_import_products.xlsx` and `test.xlsx` are sample spreadsheet artifacts. `generate_test_excel.js` creates `test.xlsx` and contains sample simple/variable/variation products.

The import controller performs category/brand/variant creation and product upserts. Inspect `controllers/product.controller.js` around `importProducts()` before changing spreadsheet columns.

Export includes product data and may use `CURRENCY`. It returns a spreadsheet response rather than JSON.

## Orders and notifications

`POST /orders`:

1. Creates an order.
2. Populates product/item data.
3. Responds to the client.
4. Sends notifications in background/non-blocking paths where implemented.

Notification utilities:

- `utils/sendEmail.js`: SMTP/Gmail or Resend email; order admin/customer notifications.
- `utils/sendPasswordResetEmail.js`: password reset email.
- `utils/sendSMS.js`: Fast2SMS.
- `utils/sendWhatsApp.js`: Meta WhatsApp Cloud API, Twilio, and CallMeBot fallback paths.
- `test_notifications.js`: manual email/WhatsApp test script.

Order WhatsApp templates require Meta-approved templates and recipient opt-in. `SETUP_GUIDE.md` documents template placeholder order:

1. Customer name
2. Order ID
3. Order amount

The customer phone is read from the order shipping address. Ten-digit Indian numbers are prefixed with `91`.

Notification failures should be inspected in logs. Some notification paths are intentionally background and should not delay order creation.

## File and asset handling

### Multer

`middlewares/multer.js` configures upload storage. Product routes use `upload.any()`, category routes use `upload.single("image")`, and brand routes use `upload.single("image")`.

### Cloudinary

`utils/cloudinary.js` configures Cloudinary from environment variables.

- `utils/uploadToCloudinary.js`: upload helper.
- `utils/deleteFromCloudinary.js`: delete helper.
- Product/category/brand/home-section controllers use Cloudinary or direct Cloudinary SDK calls.

### Static files

`app.js` mounts:

```text
/sample_images -> process.cwd()/sample_images
```

The current repository inventory does not contain `sample_images`, so this static route currently serves a missing directory. If sample images are expected, restore/create the directory and populate it.

### Spreadsheet files

`test.xlsx`, `test_import_products.xlsx`, and `Product_Catalog_Creation_Guide.docx` are repository artifacts. They are not runtime dependencies.

## Repository file map

### Entry/runtime

| File | Purpose |
|---|---|
| `server.js` | Loads `.env`, connects MongoDB, seeds default admin, starts Express |
| `app.js` | Express middleware, CORS, static route, router mounts, final error handler |
| `package.json` | ES-module configuration, scripts, dependencies |
| `package-lock.json` | Locked dependency graph |
| `.env` | Current local secrets/configuration; never commit real values |
| `.gitignore` | Git exclusions |

### Routers

| File | Routes |
|---|---|
| `routers/userRouter.js` | User auth/profile/address |
| `routers/adminUser.router.js` | Admin auth/client management |
| `routers/product.router.js` | Products/import/export/bulk delete |
| `routers/categoryRouter.js` | Categories |
| `routers/brand.router.js` | Brands |
| `routers/attribute.router.js` | Standalone attributes |
| `routers/attribute.routes.js` | Attribute collections |
| `routers/variant.router.js` | Variants |
| `routers/cartRouter.js` | Cart |
| `routers/wishlistRouter.js` | Wishlist |
| `routers/orderRouter.js` | Orders |
| `routers/chatbot.router.js` | Chatbot product/order search |
| `routers/content.block.routes.js` | Content blocks |
| `routers/home.sections.routes.js` | Home sections/banners |

### Controllers

| File | Responsibility |
|---|---|
| `controllers/userController.js` | Register/login/logout/reset/profile/change password/deactivate/address |
| `controllers/adminUser.controller.js` | Admin auth/client status/delete |
| `controllers/product.controller.js` | Product CRUD/filter/import/export/bulk delete |
| `controllers/categoryController.js` | Category CRUD/bulk delete/attribute collections/variants |
| `controllers/brandController.js` | Brand CRUD |
| `controllers/attribute.controller.js` | Standalone attribute CRUD |
| `controllers/attributes.collection.js` | Attribute collection CRUD |
| `controllers/variants.controller.js` | Variant CRUD |
| `controllers/cartController.js` | Cart population/add/remove/update/clear |
| `controllers/wishlistController.js` | Wishlist population/add/remove/clear |
| `controllers/orderController.js` | Order creation/retrieval/status/delete |
| `controllers/chatbot.controller.js` | Product search/order lookup |
| `controllers/content.block.controller.js` | Content block CRUD |
| `controllers/home.section.controller.js` | Home section/banners/references/reorder |

### Models

| File | Model |
|---|---|
| `models/userModel.js` | User |
| `models/adminUserModel.js` | Admin user |
| `models/product.model.js` | Product |
| `models/categoryModel.js` | Category |
| `models/brand.model.js` | Brand |
| `models/attribute.model.js` | Standalone attribute |
| `models/attributes.model.js` | Attribute collection |
| `models/variants.model.js` | Variant |
| `models/cartModel.js` | Cart |
| `models/wishlistModel.js` | Wishlist |
| `models/orderModel.js` | Order |
| `models/content.block.model.js` | Content block |
| `models/home.section.model.js` | Section discriminators |

### Middleware

| File | Purpose |
|---|---|
| `middlewares/authentication2.js` | Current user JWT cookie verifier used by current routers |
| `middlewares/authenticateAdmin.js` | Admin JWT verifier |
| `middlewares/rateLimit.js` | Forgot/reset password limits |
| `middlewares/multer.js` | Upload storage configuration |
| `middlewares/authentication.js` | Older user auth middleware; imports missing `config.js` and is unused |

### Utilities

| File | Purpose |
|---|---|
| `utils/getToken.js` | User JWT generation |
| `utils/adminToken.js` | Admin JWT generation/verification |
| `utils/bcrypt.js` | bcrypt hash/verify |
| `utils/getPassword.js` | Password helper |
| `utils/verifyPassword.js` | Password verification helper |
| `utils/cloudinary.js` | Cloudinary configuration |
| `utils/uploadToCloudinary.js` | Upload helper |
| `utils/deleteFromCloudinary.js` | Delete helper |
| `utils/generateSlug.js` | Slug generation |
| `utils/sendEmail.js` | Order email notifications |
| `utils/sendPasswordResetEmail.js` | Password reset email |
| `utils/sendSMS.js` | Fast2SMS |
| `utils/sendWhatsApp.js` | WhatsApp provider integrations |

### Docs and data artifacts

| File | Purpose |
|---|---|
| `README.md` | This handoff guide |
| `SETUP_GUIDE.md` | Current setup, environment, integration, verification, and production handoff guide |
| `ENDPOINTS_GUIDE.md` | Older endpoint guide; incomplete/stale auth and port details |
| `Product_Catalog_Creation_Guide.docx` | Catalog creation guide |
| `test.xlsx` | Sample spreadsheet |
| `test_import_products.xlsx` | Sample import spreadsheet |

## Scripts and one-off tools

`package.json` scripts:

| Script | Command | Purpose |
|---|---|---|
| `npm run dev` | `nodemon server.js` | Development server |
| `npm start` | `node server.js` | Production server |
| `npm run create` | `nodemon create_product.js` | References a missing file |
| `npm run products` | `nodemon sampleCreation.js` | References missing files |
| `npm run test:notify` | `node test_notifications.js` | Test email/WhatsApp notification configuration |

`create_product.js` and `sampleCreation.js` are not present. The `create`/`products` scripts are currently broken.

Other one-off files:

- `generate_test_excel.js`: generates a test spreadsheet using `xlsx`.
- `test_cloud.js`: uploads a tiny base64 image to Cloudinary.
- `test_notifications.js`: tests Resend/Gmail email and CallMeBot WhatsApp.
- `fix.cjs`: hard-coded frontend cart/checkout price formatting edits.
- `fix.py`: Python equivalent of `fix.cjs`.

`fix.cjs` and `fix.py` reference the sibling frontend worktree at `c:\Users\dell\bizdata\prototype_main\frontend`. They are environment-specific, not portable, and should not be run on another machine without updating paths.

## Operational caveats and known issues

1. **No frontend pages in this repository.** The backend has API routes only. Frontend pages are elsewhere.
2. **Old README/setup/endpoint guides are stale.** CORS origins, ports, auth requirements, and file structure in older guides do not match current code.
3. **CORS current origins:** `https://fortuneae.com`, `https://www.fortuneae.com`, `https://prototype-main-frontend.vercel.app`, and `http://localhost:3000`. `app.js` also allows requests without an Origin header.
4. **Current default port:** `1000`, not 4000.
5. **Missing `config.js`:** `middlewares/authentication.js` imports it, but it is absent. This middleware is unused by current routers.
6. **Missing `create_product.js` and `sampleCreation.js`:** package scripts reference files that do not exist.
7. **Missing `sample_images`:** static route points to a directory that is absent.
8. **Default admin seed:** creates username `admin`, email `email`/fallback, password `123456`. Remove or secure this for production.
9. **Fallback database URI:** `samplestring` is not a valid usable connection. Set `CONNECTION_STRING`.
10. **Auth protection inconsistent:** many CMS/category/product mutation routes are public in current routers. Verify intended authorization before production.
11. **Order creation public:** `POST /orders` has no auth middleware. Verify user ID ownership/authorization.
12. **Response shapes inconsistent:** controllers do not all use the same success/error format.
13. **No automated test suite:** `package.json` has no test runner or test script. Use targeted manual/API tests.
14. **No rate limiting on most routes:** only password reset/forgot-password routes are limited.
15. **Cookie deployment:** inspect `sameSite`, `secure`, domain, and cross-site behavior for production frontend/backend domains.
16. **Secrets:** current `.env` may contain real credentials. Do not print/share it. Rotate credentials if it was ever committed or exposed.
17. **One-off frontend scripts:** `fix.cjs`/`fix.py` contain absolute Windows paths and frontend file edits. They are not backend utilities.
18. **Order notifications:** provider configuration and template approval may be incomplete. Test with `npm run test:notify` and real order creation.
19. **Endpoint guide auth labels:** old endpoint guide says some create/update routes require admin, but current router middleware does not always match.
20. **Database schema flexibility:** product/category/section schemas have mixed/loose fields. Validate data before migration or frontend integration.

## Handoff checklist

Before production handoff:

- [ ] Rotate all credentials in `.env`.
- [ ] Set a real `CONNECTION_STRING`.
- [ ] Set strong, different `JWT_SECRET` and `JWT_ADMIN_SECRET`.
- [ ] Remove/disable default admin seeding or change default password/email.
- [ ] Decide which product/category/attribute/variant/home-section mutation routes require admin auth.
- [ ] Decide whether `POST /orders` should require user auth and verify user ownership.
- [ ] Confirm CORS origins for the actual frontend domains.
- [ ] Confirm cookie `secure`, `sameSite`, and domain settings.
- [ ] Configure Cloudinary and test create/update/delete image flows.
- [ ] Configure email/WhatsApp/SMS providers and test real order notifications.
- [ ] Restore/create `sample_images` or remove the static route.
- [ ] Remove/restore missing `create_product.js`/`sampleCreation.js` scripts.
- [ ] Decide whether to keep or remove `fix.cjs`/`fix.py`.
- [ ] Add automated API tests for auth, product CRUD, cart/wishlist, orders, and authorization.
- [ ] Add request logging/structured error logging.
- [ ] Add rate limiting to auth/order/admin mutation endpoints as appropriate.
- [ ] Confirm frontend API response assumptions for each controller.
- [ ] Run `npm ci`, `npm start`, and targeted curl/API tests on a clean environment.
- [ ] Review database indexes and unique constraints for production scale.

## Existing documentation

- [SETUP_GUIDE.md](./SETUP_GUIDE.md) — current setup, environment, integration, verification, troubleshooting, and production handoff guide.
- [ENDPOINTS_GUIDE.md](./ENDPOINTS_GUIDE.md) — older endpoint list. It is incomplete/stale; use the route map in this README and current router files as source of truth.
- [Product_Catalog_Creation_Guide.docx](./Product_Catalog_Creation_Guide.docx) — catalog creation reference.

When behavior changes, update this README and the current router/controller files together. Current source code and router middleware are the authoritative source of truth; older Markdown guides are not.
