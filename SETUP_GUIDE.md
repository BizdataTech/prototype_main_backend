# Backend Setup and Operations Guide

This guide is for a new maintainer setting up the prototype main backend on a local machine or server.

For architecture, API routes, models, and repository file descriptions, use [README.md](./README.md). This guide focuses on:

- Installing and starting the backend
- Creating `.env`
- MongoDB and admin seeding
- Auth/CORS/cookies
- Cloudinary and notifications
- Verification and troubleshooting
- Production handoff

## 1. Before you begin

You need:

- A current Node.js LTS release
- npm
- MongoDB, either local or hosted
- A terminal/PowerShell
- A frontend URL for CORS/cookie testing
- Optional integrations:
  - Cloudinary for product/category/brand/home-section images
  - Resend/SMTP/Gmail for email
  - Meta WhatsApp Cloud API/Twilio/CallMeBot for WhatsApp
  - Fast2SMS for SMS

Check Node/npm:

```powershell
node --version
npm --version
```

`package.json` does not specify a Node `engines` requirement. Older guides said Node 16+, but current Express/Mongoose/dependencies may require a newer Node. Use a current LTS Node and test the install/start process on that version.

## 2. Install dependencies

From this backend directory:

```powershell
npm install
```

For a clean reproducible install from `package-lock.json`:

```powershell
npm ci
```

Use `npm ci` on CI/clean servers. Use `npm install` when intentionally updating dependencies or the lockfile.

The project uses ES modules (`"type": "module"`), Express 5, Mongoose 8, and CommonJS-incompatible package behavior should be handled through ES-module imports.

## 3. Create `.env`

Create `.env` in this backend directory. Do not commit real credentials.

A `.env.example` template is included in the repository. Copy it:

```powershell
Copy-Item .env.example .env
```

Then replace placeholders and remove integrations you do not use.

The backend loads `.env` through `dotenv/config` in `server.js` and other test scripts. `.env.development` is **not** automatically loaded by `npm run dev`.

### Minimum local configuration

```env
PORT=1000
CONNECTION_STRING=mongodb://127.0.0.1:27017/prototype_main
JWT_SECRET=replace_with_long_random_user_secret
JWT_ADMIN_SECRET=replace_with_different_long_random_admin_secret
email=admin@example.com
FRONTEND_URL=http://localhost:3000
```

`CONNECTION_STRING` must be a real MongoDB URI. `server.js` has a placeholder fallback `samplestring`, which cannot connect.

For local MongoDB, typical URI:

```env
CONNECTION_STRING=mongodb://127.0.0.1:27017/prototype_main
```

For MongoDB Atlas or a hosted database, use the provider connection string and ensure the server IP/network is allowed.

### Secret generation

Generate independent random secrets:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Use the first value for `JWT_SECRET` and the second for `JWT_ADMIN_SECRET`.

Do not use the same secret for user and admin JWTs.

## 4. MongoDB and startup

`server.js` performs this sequence:

1. Loads `.env`.
2. Reads `PORT` or defaults to `1000`.
3. Reads `CONNECTION_STRING` or defaults to `samplestring`.
4. Calls `mongoose.connect(CONNECTION_STRING)`.
5. On success, runs `seedAdmin()`.
6. Starts Express with `app.listen(PORT)`.

The server does **not** listen until MongoDB connects.

Start development with hot reload:

```powershell
npm run dev
```

Start production:

```powershell
npm start
```

Expected startup logs:

```text
Database connected
Admin account <email> already exists.
Server listening for request via port 1000
```

Or, on a fresh database:

```text
Database connected
Seeding default admin account: <email>
Admin account seeded successfully.
Server listening for request via port 1000
```

If MongoDB connection fails, Express does not listen. Check:

- `CONNECTION_STRING`
- MongoDB service/process
- Network/firewall
- Database username/password
- Atlas IP allowlist
- URI encoding for special characters in password

## 5. Default admin seed

On every server start, `server.js` checks for an admin with:

```env
email=<configured email>
```

If `email` is missing, fallback is `arathyh8@gmail.com`.

If no matching admin exists, it creates:

- Username: `admin`
- Email: configured `email`/fallback
- Password: `123456`, hashed with bcrypt

**This is unsafe for production.**

Before production:

- Remove automatic seeding.
- Or change the seed behavior to require an explicit bootstrap password.
- Or create the admin through a controlled one-time process.
- Rotate/delete the default account if it was created.

Never expose the default password or leave it enabled on a public server.

## 6. CORS and frontend URL

Current CORS origins in `app.js`:

- `https://fortuneae.com`
- `https://www.fortuneae.com`
- `https://prototype-main-frontend.vercel.app`
- `http://localhost:3000`

Requests without an `Origin` header are allowed. This supports server-to-server requests but also means curl/Postman requests bypass origin checks.

To add a frontend origin, edit `allowedURLs` in `app.js`, then restart the server.

Older guides listed different origins (`ecom-prototype-one.vercel.app`, `localhost:5173`). Those values are stale and are not current `app.js` values.

`FRONTEND_URL` is used in reset-password and order/admin links. It is separate from CORS:

```env
FRONTEND_URL=http://localhost:3000
```

For production, set it to the actual frontend base URL.

## 7. Auth and cookies

### User auth

User JWT:

- Signed with `JWT_SECRET`
- Stored in cookie `token`
- Verified by `middlewares/authentication2.js`
- Sets `req.user` to `{ username, email, _id }`

User auth routes:

- Register/sign-in
- Verify current user
- Logout
- Forgot/reset password
- Profile/password/deactivation
- Addresses
- Cart/wishlist
- Current-user orders/chatbot

### Admin auth

Admin JWT:

- Signed with `JWT_ADMIN_SECRET`
- Stored in cookie `admin_token`
- Verified by `middlewares/authenticateAdmin.js`
- Sets `req.adminId`

The admin middleware accepts:

- `admin_token` cookie
- `token` cookie
- `Authorization: Bearer ...`

### Cookie deployment

Inspect controller cookie options before production:

- `secure`
- `httpOnly`
- `sameSite`
- `domain`
- `path`
- `maxAge`

Cross-site frontend/backend deployments often require cookie changes. If the frontend and backend are on different sites, `SameSite=None; Secure` may be required, but only with HTTPS and a correct frontend/backend CORS setup.

Do not assume localhost cookie behavior equals production behavior.

### Auth protection caveat

Current router middleware is inconsistent. Some mutation routes that appear admin/CMS-style are currently public.

Before production, review current routers and decide authorization for:

- Product create/update/bulk-delete/import
- Category create/update/delete/bulk-delete
- Attribute/variant create/update/delete
- Home-section create/update/reorder/banner delete
- Order create
- Content-block create/update

The README route map shows current middleware, not intended security policy.

## 8. Cloudinary

For image uploads:

```env
CLOUD_NAME=your_cloud_name
CLOUD_API_KEY=your_api_key
CLOUD_API_SECRET=your_api_secret
```

Cloudinary is used by product/category/brand/home-section flows.

Test Cloudinary:

```powershell
node test_cloud.js
```

This script uploads a tiny base64 image. It is a manual test, not an automated test.

Check:

- Upload/create
- Update/replace
- Delete old image
- Public ID storage
- Cloudinary folder/preset behavior
- File size/type restrictions

The current multer middleware uses memory storage for some flows. Controllers upload buffers/files to Cloudinary.

## 9. Email

The backend supports:

1. Resend HTTP API
2. Custom SMTP
3. Gmail SMTP fallback

### Resend

```env
RESEND_API_KEY=re_...
RESEND_FROM=Store <onboarding@resend.dev>
NOTIFY_EMAIL=orders@example.com
```

Resend is used by password reset email and order email paths.

### Custom SMTP

```env
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=username
SMTP_PASS=password
NOTIFY_EMAIL=orders@example.com
```

For port 465, `SMTP_SECURE=true` is typical.

### Gmail

```env
GMAIL_USER=you@gmail.com
GMAIL_APP_PASSWORD=16_character_app_password
NOTIFY_EMAIL=orders@example.com
```

Use a Google App Password, not the normal Gmail password.

`sendEmail.js` also collects admin recipients from:

- `NOTIFY_EMAIL`
- `ADMIN_EMAIL`
- `email`
- SMTP/Gmail user
- AdminUser documents in MongoDB

Recipient values are comma-separated for environment variables.

### Password reset email

`sendPasswordResetEmail.js` currently requires `RESEND_API_KEY` and does not fall back to SMTP/Gmail.

```env
RESEND_API_KEY=re_...
RESEND_FROM=Store <onboarding@resend.dev>
FRONTEND_URL=https://your-frontend.example
```

The reset URL format is:

```text
<FRONTEND_URL>/register/reset-password/<token>
```

## 10. WhatsApp

### Meta WhatsApp Cloud API

```env
WHATSAPP_ACCESS_TOKEN=your_meta_access_token
WHATSAPP_PHONE_NUMBER_ID=your_meta_phone_number_id
WHATSAPP_CLOUD_API_VERSION=v20.0
WHATSAPP_ORDER_TEMPLATE_NAME=order_confirmation
WHATSAPP_ORDER_TEMPLATE_LANGUAGE=en
WHATSAPP_ADMIN_TEMPLATE_NAME=new_order_alert
WHATSAPP_ADMIN_TEMPLATE_LANGUAGE=en
NOTIFY_PHONE_WHATSAPP=919048499445,919999999999
```

Replace `v20.0` with a Graph API version available to your Meta app.

Both customer and admin templates must be approved in Meta WhatsApp Manager.

The current setup guide/template contract expects exactly three body placeholders in this order:

1. Customer name
2. Order ID
3. Order amount

Customer recipient:

- Read from order shipping address phone
- Ten-digit Indian numbers are prefixed with `91`
- Other international numbers should include country code

Admin recipients:

- `NOTIFY_PHONE_WHATSAPP` comma-separated
- Fallback may use `NOTIFY_PHONE`

In Meta test mode, add test recipients/allowed numbers as required by Meta.

### Twilio

```env
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

### CallMeBot

```env
CALLMEBOT_API_KEY=...
NOTIFY_PHONE_WHATSAPP=919048499445
```

CallMeBot is primarily a test/free notification path. It requires recipient setup/opt-in according to CallMeBot.

### WhatsApp test

```powershell
npm run test:notify
```

This script tests Resend/Gmail email and CallMeBot WhatsApp. It does not fully test Meta Cloud API/Twilio.

## 11. SMS

Fast2SMS:

```env
FAST2SMS_API_KEY=...
NOTIFY_PHONE=9995451633
```

`sendSMS.js` expects a ten-digit Indian number without country code.

SMS is optional and should be tested separately.

## 12. Verification checklist

Start server, then test:

```powershell
curl http://localhost:1000/api/products
```

Expected:

- Server responds with JSON or a product list
- MongoDB is connected
- No CORS error when called from allowed frontend

Test in order:

1. `GET /api/products`
2. `POST /api/auth/register`
3. `POST /api/auth/sign-in`
4. `GET /api/auth/verify/me` with cookie
5. `GET /api/cart` with user cookie
6. `POST /api/cart`
7. `GET /api/wishlist`
8. `POST /api/orders` with test data
9. Admin sign-in and verify
10. Admin order list/status update
11. Cloudinary create/update/delete
12. Password reset email
13. Order email/WhatsApp/SMS

Use a disposable test database and test account. Do not run destructive tests against production.

## 13. Troubleshooting

### Database connection failed

- Verify `CONNECTION_STRING`.
- Check MongoDB service/network.
- Confirm database credentials.
- Check Atlas IP allowlist.
- Ensure URI password special characters are encoded.
- Check the server log for the full Mongoose error.

### Server starts but API returns 500

- Check the final error middleware log: `Backend Error`.
- Inspect the specific controller/model.
- Confirm required environment variables.
- Confirm MongoDB collections/data shape.
- Check for missing `config.js` only if using old `authentication.js`.

### CORS error

- Confirm frontend origin exactly matches `allowedURLs`.
- Include protocol and port.
- Add origin to `app.js`.
- Restart server.
- Check if frontend uses `credentials: true`.
- Check browser Private Network Access preflight.

### Cookie auth fails

- Confirm cookie name (`token`/`admin_token`).
- Confirm frontend sends credentials/cookies.
- Confirm browser accepts cookie.
- Inspect `secure`, `sameSite`, `domain`, and `path`.
- Confirm `JWT_SECRET`/`JWT_ADMIN_SECRET`.
- Confirm JWT payload format.
- Check clock/time synchronization.

### Cloudinary upload fails

- Confirm all three Cloudinary variables.
- Test `node test_cloud.js`.
- Check Cloudinary account limits.
- Check file size/type.
- Inspect controller/public ID handling.

### Password reset email fails

- Confirm `RESEND_API_KEY`.
- Confirm `RESEND_FROM` sender/domain status.
- Confirm `FRONTEND_URL`.
- Check reset route format.
- Confirm recipient email.

### Order notifications do not send

- Check logs for skipped provider messages.
- Confirm provider credentials.
- Confirm recipient phone/email.
- Confirm Meta templates are approved.
- Confirm template placeholder count/order.
- Confirm recipient opt-in/test-mode settings.
- Test `npm run test:notify`.
- Remember some notification paths run in background and do not delay order response.

### Missing scripts/files

Current package scripts reference missing files:

- `npm run create` -> `create_product.js`
- `npm run products` -> `sampleCreation.js`

These scripts are broken. Restore the files or remove/update the scripts.

`middlewares/authentication.js` imports missing `config.js`. It is unused by current routers. Do not use it unless you restore `config.js` and verify behavior.

`/sample_images` static route points to a missing `sample_images` directory. Restore/create it or remove the route.

## 14. Production handoff

Before production:

- [ ] Rotate all credentials.
- [ ] Set real `CONNECTION_STRING`.
- [ ] Set strong, independent JWT secrets.
- [ ] Disable/remove default admin seeding.
- [ ] Confirm admin account and password ownership.
- [ ] Review every mutation route authorization.
- [ ] Protect `POST /orders` or verify user ownership.
- [ ] Confirm CORS origins.
- [ ] Confirm cookie cross-site settings.
- [ ] Configure HTTPS.
- [ ] Configure Cloudinary.
- [ ] Configure email/WhatsApp/SMS.
- [ ] Test Meta templates and recipient opt-in.
- [ ] Add rate limiting to auth/order/admin mutation routes.
- [ ] Add structured logging and error monitoring.
- [ ] Add automated API tests.
- [ ] Add database backup/restore process.
- [ ] Add database indexes/unique constraints.
- [ ] Confirm response shapes with frontend.
- [ ] Run `npm ci`.
- [ ] Run `npm start` on a clean server.
- [ ] Run targeted curl/API tests.
- [ ] Restore/remove missing sample scripts/static directory.
- [ ] Remove/secure old test spreadsheets and one-off scripts.

## 15. Source-of-truth references

- [README.md](./README.md) — architecture, route map, models, file map, caveats
- [app.js](./app.js) — current CORS/static/router mounts
- [server.js](./server.js) — current database/startup/admin seed
- [routers/](./routers/) — current route/middleware wiring
- [controllers/](./controllers/) — current business logic
- [models/](./models/) — current Mongoose schema
- [.env.example](./.env.example) — environment template

Current source code and router middleware are authoritative. Older Markdown guides may contain stale ports, CORS origins, auth labels, and structure.
