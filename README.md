# NorthLife website and listing admin

The site now uses a small Node.js server with SQLite for property submissions. Run the server to use the property form and the protected admin dashboard; opening the HTML files directly or hosting them on a static-only service will not save submissions.

For an annotated file map and a step-by-step guide to adapting the site for another business, see [CODE-GUIDE.md](./CODE-GUIDE.md).

## Project layout

- `public/` contains the pages and static assets served to visitors.
- `public/assets/css/`, `public/assets/js/`, and `public/assets/images/` group the front-end files by type.
- `public/components/` contains reusable page fragments.
- `server/server.js` contains the Express API and serves only `public/`.
- `db/schema.sql` defines the SQLite database structure.
- `data/` is created at runtime for the private database and should not be committed.
- `.env.example` is the template for local settings; keep real secrets in an untracked `.env`.

## Local setup

Requirements: Node.js 22.5 or newer.

1. Copy `.env.example` to `.env`.
2. Set a unique `ADMIN_USERNAME`, a long `ADMIN_PASSWORD` (at least 12 characters), and a random `SESSION_SECRET` (at least 32 characters). Generate a secret with:

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

3. Install dependencies and start the server:

   ```sh
   npm install
   npm start
   ```

4. Open `http://localhost:3000/admin.html` and sign in with the credentials from `.env`.

The default SQLite file is `data/northlife.sqlite`. Override it with `DB_PATH` if needed. Keep `.env` and the database file private and back up the database regularly. For production, use a Node-capable host with persistent disk storage and set `NODE_ENV=production` so the admin session cookie is marked Secure.

## Listing workflow

Public submissions are validated and saved as `pending`. Admins can search and filter records, change a record to Pending, In review, Listed, or Declined, add internal notes, or delete a submission. “Listed” is an admin tracking status; the current dashboard does not automatically publish a property to the public property pages.

Property photos are not uploaded to the database. Owners can send photos separately using the NorthLife WhatsApp link on the submission form.

## Privacy policy and cookie settings

The shared footer links to [the privacy policy](./public/privacy-policy.html) and opens the cookie settings panel. The settings currently explain the essential admin-session cookie and the browser-local preference used to remember notice dismissal; optional analytics and advertising trackers are not enabled.

The policy page is a draft based on the supplied SERITI document (version 0.1), remains marked `noindex`, and contains pending legal-entity and contact details. Confirm that SERITI is the correct legal entity for NorthLife, complete those details, and obtain the appropriate review before approving or promoting the policy as final. Update the policy and consent implementation before adding optional tracking tools.

## Database structure

`db/schema.sql` creates the `listings` table and indexes. It stores property details, owner contact details, review status, admin notes, and timestamps. The database is initialized automatically when the server starts.
