-- Core record for a public property submission and its private admin review history.
CREATE TABLE IF NOT EXISTS listings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 100),
    purpose TEXT NOT NULL CHECK (purpose IN ('sale', 'rent', 'student', 'commercial')),
    property_type TEXT NOT NULL CHECK (property_type IN ('apartment', 'house', 'townhouse', 'room', 'commercial', 'land', 'other')),
    location TEXT NOT NULL CHECK (length(trim(location)) BETWEEN 1 AND 120),
    price_zar INTEGER NOT NULL CHECK (price_zar >= 0),
    size_sqm INTEGER CHECK (size_sqm IS NULL OR size_sqm >= 0),
    bedrooms INTEGER CHECK (bedrooms IS NULL OR bedrooms >= 0),
    bathrooms INTEGER CHECK (bathrooms IS NULL OR bathrooms >= 0),
    parking INTEGER CHECK (parking IS NULL OR parking >= 0),
    description TEXT NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 2500),
    owner_name TEXT NOT NULL CHECK (length(trim(owner_name)) BETWEEN 1 AND 100),
    owner_phone TEXT NOT NULL CHECK (length(trim(owner_phone)) BETWEEN 7 AND 30),
    owner_email TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'listed', 'declined')),
    admin_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Keep recent work easy to filter by review state or sort by submission date.
CREATE INDEX IF NOT EXISTS listings_status_created_at
    ON listings (status, created_at DESC);

CREATE INDEX IF NOT EXISTS listings_created_at
    ON listings (created_at DESC);
