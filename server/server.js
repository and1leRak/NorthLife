/*
 * NorthLife's web server joins the public website to its SQLite listing database.
 * It validates owner submissions, protects admin routes with signed sessions,
 * serves the site, and keeps private configuration and database files off the web.
 */
require("dotenv").config();

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const ROOT = path.resolve(__dirname, "..");
const PUBLIC_ROOT = path.join(ROOT, "public");
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const SESSION_SECRET = process.env.SESSION_SECRET || "";
const SESSION_COOKIE = "northlife_admin";
const SESSION_DURATION_SECONDS = 8 * 60 * 60;
const ALLOWED_PURPOSES = new Set(["sale", "rent", "student", "commercial"]);
const ALLOWED_PROPERTY_TYPES = new Set([
    "apartment",
    "house",
    "townhouse",
    "room",
    "commercial",
    "land",
    "other"
]);
const ALLOWED_STATUSES = new Set(["pending", "reviewing", "listed", "declined"]);

// Fail early so the application never starts with an unusable port or credentials.
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    console.error("PORT must be a valid TCP port.");
    process.exit(1);
}

if (ADMIN_USERNAME.length < 3 || ADMIN_PASSWORD.length < 12 || SESSION_SECRET.length < 32) {
    console.error("Configure ADMIN_USERNAME, a 12+ character ADMIN_PASSWORD, and a 32+ character SESSION_SECRET in .env.");
    process.exit(1);
}

// SQLite is local to this Node process; production hosting must provide persistent disk.
const configuredDbPath = process.env.DB_PATH || "data/northlife.sqlite";
const databasePath = configuredDbPath === ":memory:"
    ? configuredDbPath
    : path.resolve(ROOT, configuredDbPath);

if (databasePath !== ":memory:") {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
}

const database = new DatabaseSync(databasePath);
database.exec("PRAGMA foreign_keys = ON");
database.exec("PRAGMA journal_mode = WAL");
database.exec(fs.readFileSync(path.join(ROOT, "db", "schema.sql"), "utf8"));

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "24kb" }));

app.use((request, response, next) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("X-Frame-Options", "DENY");
    response.setHeader("Referrer-Policy", "same-origin");
    response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    next();
});

// Expected input errors carry an HTTP status; unexpected errors are handled centrally.
class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// Compare equal-length digests in constant time rather than comparing secret strings directly.
function safeCompare(actual, expected) {
    const actualDigest = crypto.createHash("sha256").update(String(actual)).digest();
    const expectedDigest = crypto.createHash("sha256").update(String(expected)).digest();
    return crypto.timingSafeEqual(actualDigest, expectedDigest);
}

// The signed cookie is tamper-evident and expires after eight hours.
function createSessionToken() {
    const payload = Buffer.from(JSON.stringify({
        username: ADMIN_USERNAME,
        expiresAt: Date.now() + SESSION_DURATION_SECONDS * 1000,
        nonce: crypto.randomBytes(24).toString("base64url")
    })).toString("base64url");
    const signature = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
    return `${payload}.${signature}`;
}

function readCookie(request, name) {
    const cookies = request.headers.cookie || "";
    const cookie = cookies.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
    return cookie ? cookie.slice(name.length + 1) : "";
}

function getSession(request) {
    const token = readCookie(request, SESSION_COOKIE);
    const separator = token.lastIndexOf(".");
    if (separator <= 0) return null;

    const payload = token.slice(0, separator);
    const signature = Buffer.from(token.slice(separator + 1), "base64url");
    const expectedSignature = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest();
    if (signature.length !== expectedSignature.length || !crypto.timingSafeEqual(signature, expectedSignature)) {
        return null;
    }

    try {
        const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        if (session.username !== ADMIN_USERNAME || session.expiresAt <= Date.now()) return null;
        return session;
    } catch {
        return null;
    }
}

// Keep every listing-management endpoint behind the same session check.
function requireAdmin(request, response, next) {
    const session = getSession(request);
    if (!session) {
        response.status(401).json({ error: "Please sign in to continue." });
        return;
    }
    request.admin = session;
    next();
}

function requiredText(body, key, label, maxLength) {
    const value = typeof body[key] === "string" ? body[key].trim() : "";
    if (!value || value.length > maxLength) {
        throw new HttpError(400, `${label} is required and must be ${maxLength} characters or fewer.`);
    }
    return value;
}

function optionalInteger(body, key, label) {
    const value = body[key];
    if (value === undefined || value === null || value === "") return null;
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 0) {
        throw new HttpError(400, `${label} must be a whole number greater than or equal to zero.`);
    }
    return parsed;
}

// Normalize and validate untrusted form data before it reaches a parameterized SQL query.
function validateListing(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw new HttpError(400, "Provide property details in the form.");
    }

    const title = requiredText(body, "title", "Listing title", 100);
    const purpose = requiredText(body, "purpose", "Listing type", 30);
    const propertyType = requiredText(body, "propertyType", "Property type", 30);
    const location = requiredText(body, "location", "Location", 120);
    const description = requiredText(body, "description", "Description", 2500);
    const ownerName = requiredText(body, "ownerName", "Your name", 100);
    const phone = requiredText(body, "phone", "Phone number", 30);

    if (!ALLOWED_PURPOSES.has(purpose)) throw new HttpError(400, "Choose a valid listing type.");
    if (!ALLOWED_PROPERTY_TYPES.has(propertyType)) throw new HttpError(400, "Choose a valid property type.");
    if (!/^[+\d\s().-]{7,30}$/.test(phone)) throw new HttpError(400, "Enter a valid phone number.");

    const price = optionalInteger(body, "price", "Price");
    if (price === null) throw new HttpError(400, "Price is required.");

    const email = typeof body.email === "string" ? body.email.trim() : "";
    if (email.length > 150 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
        throw new HttpError(400, "Enter a valid email address.");
    }

    return {
        title,
        purpose,
        propertyType,
        location,
        price,
        sizeSqm: optionalInteger(body, "sizeSqm", "Floor area"),
        bedrooms: optionalInteger(body, "bedrooms", "Bedrooms"),
        bathrooms: optionalInteger(body, "bathrooms", "Bathrooms"),
        parking: optionalInteger(body, "parking", "Parking spaces"),
        description,
        ownerName,
        phone,
        email: email || null
    };
}

// Limit repeated public submissions and password guesses from a single client.
const listingSubmissionLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => response.status(429).json({ error: "Too many submissions. Please try again later." })
});

const adminLoginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => response.status(429).json({ error: "Too many sign-in attempts. Please try again later." })
});

// Public intake endpoint: accepted submissions always start in the pending review state.
app.post("/api/listings", listingSubmissionLimit, (request, response, next) => {
    try {
        const listing = validateListing(request.body);
        const result = database.prepare(`
            INSERT INTO listings (
                title, purpose, property_type, location, price_zar, size_sqm,
                bedrooms, bathrooms, parking, description, owner_name, owner_phone, owner_email
            ) VALUES (
                @title, @purpose, @propertyType, @location, @price, @sizeSqm,
                @bedrooms, @bathrooms, @parking, @description, @ownerName, @phone, @email
            )
        `).run(listing);

        response.status(201).json({ id: Number(result.lastInsertRowid), status: "pending" });
    } catch (error) {
        next(error);
    }
});

// Admin API: login issues a signed cookie; the remaining routes require that cookie.
app.post("/api/admin/login", adminLoginLimit, (request, response) => {
    const username = typeof request.body?.username === "string" ? request.body.username : "";
    const password = typeof request.body?.password === "string" ? request.body.password : "";

    if (!safeCompare(username, ADMIN_USERNAME) || !safeCompare(password, ADMIN_PASSWORD)) {
        response.status(401).json({ error: "Username or password is incorrect." });
        return;
    }

    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    response.setHeader(
        "Set-Cookie",
        `${SESSION_COOKIE}=${createSessionToken()}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_DURATION_SECONDS}${secure}`
    );
    response.json({ username: ADMIN_USERNAME });
});

app.post("/api/admin/logout", (_request, response) => {
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    response.setHeader("Set-Cookie", `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`);
    response.status(204).end();
});

app.get("/api/admin/session", (request, response) => {
    const session = getSession(request);
    response.json(session
        ? { authenticated: true, username: session.username }
        : { authenticated: false });
});

// Dashboard reads: aggregate counts and return only the selected listing records.
app.get("/api/admin/stats", requireAdmin, (_request, response) => {
    const stats = database.prepare(`
        SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN status = 'reviewing' THEN 1 ELSE 0 END) AS reviewing,
            SUM(CASE WHEN status = 'listed' THEN 1 ELSE 0 END) AS listed,
            SUM(CASE WHEN status = 'declined' THEN 1 ELSE 0 END) AS declined
        FROM listings
    `).get();
    response.json(Object.fromEntries(
        Object.entries(stats).map(([key, value]) => [key, Number(value || 0)])
    ));
});

app.get("/api/admin/listings", requireAdmin, (request, response) => {
    const status = typeof request.query.status === "string" ? request.query.status : "";
    const search = typeof request.query.q === "string" ? request.query.q.trim().slice(0, 120) : "";
    if (status && !ALLOWED_STATUSES.has(status)) {
        response.status(400).json({ error: "Choose a valid listing status." });
        return;
    }

    const clauses = [];
    const parameters = {};
    if (status) {
        clauses.push("status = @status");
        parameters.status = status;
    }
    if (search) {
        clauses.push(`(
            instr(lower(title), lower(@search)) > 0 OR
            instr(lower(location), lower(@search)) > 0 OR
            instr(lower(owner_name), lower(@search)) > 0 OR
            instr(lower(owner_phone), lower(@search)) > 0
        )`);
        parameters.search = search;
    }
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const listings = database.prepare(`
        SELECT
            id, title, purpose, property_type AS propertyType, location, price_zar AS price,
            size_sqm AS sizeSqm, bedrooms, bathrooms, parking, description,
            owner_name AS ownerName, owner_phone AS phone, owner_email AS email,
            status, admin_notes AS adminNotes, created_at AS createdAt
        FROM listings
        ${where}
        ORDER BY created_at DESC, id DESC
    `).all(parameters);
    response.json({ listings });
});

// Dashboard writes: update only the review status and private admin notes.
app.patch("/api/admin/listings/:id", requireAdmin, (request, response, next) => {
    try {
        const id = Number(request.params.id);
        if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, "Invalid listing ID.");

        const body = request.body;
        if (!body || typeof body !== "object" || Array.isArray(body)) {
            throw new HttpError(400, "Provide listing changes.");
        }

        const updates = [];
        const parameters = { id };
        if (Object.hasOwn(body, "status")) {
            if (typeof body.status !== "string" || !ALLOWED_STATUSES.has(body.status)) {
                throw new HttpError(400, "Choose a valid listing status.");
            }
            updates.push("status = @status");
            parameters.status = body.status;
        }
        if (Object.hasOwn(body, "adminNotes")) {
            if (typeof body.adminNotes !== "string" || body.adminNotes.length > 2000) {
                throw new HttpError(400, "Admin notes must be 2,000 characters or fewer.");
            }
            updates.push("admin_notes = @adminNotes");
            parameters.adminNotes = body.adminNotes.trim();
        }
        if (!updates.length) throw new HttpError(400, "Provide a status or admin note to update.");

        updates.push("updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')");
        const result = database.prepare(`UPDATE listings SET ${updates.join(", ")} WHERE id = @id`).run(parameters);
        if (result.changes === 0) throw new HttpError(404, "Listing not found.");
        response.json({ updated: true });
    } catch (error) {
        next(error);
    }
});

app.delete("/api/admin/listings/:id", requireAdmin, (request, response, next) => {
    try {
        const id = Number(request.params.id);
        if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, "Invalid listing ID.");
        const result = database.prepare("DELETE FROM listings WHERE id = ?").run(id);
        if (result.changes === 0) throw new HttpError(404, "Listing not found.");
        response.status(204).end();
    } catch (error) {
        next(error);
    }
});

app.use("/api", (_request, response) => {
    response.status(404).json({ error: "API endpoint not found." });
});

// Only the public folder is exposed as static content; server code, secrets, and data stay outside it.
app.use(express.static(PUBLIC_ROOT, { dotfiles: "deny", index: "index.html" }));
app.use((_request, response) => response.status(404).send("Page not found."));

// Return clear client errors while logging server failures without exposing internals.
app.use((error, _request, response, _next) => {
    const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500
        ? error.status
        : 500;
    if (status >= 500) console.error("NorthLife request failed:", error);

    const message = status === 413
        ? "Request body is too large."
        : status === 400 && error.type === "entity.parse.failed"
            ? "Request body must be valid JSON."
            : error instanceof HttpError
                ? error.message
                : "An unexpected server error occurred.";
    response.status(status).json({ error: message });
});

const server = app.listen(PORT, HOST, () => {
    console.log(`NorthLife is listening at http://${HOST}:${PORT}`);
    console.log(`SQLite database: ${databasePath === ":memory:" ? databasePath : path.relative(ROOT, databasePath)}`);
});

function shutdown() {
    server.close(() => {
        database.close();
        process.exit(0);
    });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
