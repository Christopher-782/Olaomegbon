const express = require("express");
const path = require("path");
const fs = require("fs");
const fsp = fs.promises;
const crypto = require("crypto");
const { DatabaseSync } = require("node:sqlite");

loadEnvFile(path.join(__dirname, ".env"));

const app = express();
const PORT = Number(process.env.PORT || 3000);
const NODE_ENV = String(process.env.NODE_ENV || "development").trim().toLowerCase();
const ADMIN_GALLERY_KEY = String(process.env.ADMIN_KEY || process.env.ADMIN_GALLERY_KEY || "").trim();
const PUBLIC_DIR = path.join(__dirname, "public");
const LEGACY_GALLERY_FILE = path.join(__dirname, "data", "gallery.json");
const DEFAULT_STORAGE_ROOT =
  NODE_ENV === "production" ? "/var/lib/olaomegbon" : path.join(__dirname, "var");
const STORAGE_ROOT = path.resolve(process.env.GALLERY_STORAGE_ROOT || DEFAULT_STORAGE_ROOT);
const DB_PATH = path.resolve(process.env.GALLERY_DB_PATH || path.join(STORAGE_ROOT, "gallery.db"));
const UPLOAD_DIR = path.resolve(
  process.env.GALLERY_UPLOAD_DIR || path.join(STORAGE_ROOT, "gallery"),
);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_CATEGORIES = new Set([
  "exterior",
  "interior",
  "progress",
  "construction",
  "site",
  "projects",
  "properties",
  "team",
  "events",
  "general",
]);
const MIME_EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

let db;

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.use(express.json({ limit: "16mb" }));

// In production Nginx should normally serve this directory directly. Keeping
// this mount also makes local development work with the same /uploads/gallery URL.
app.use(
  "/uploads/gallery",
  express.static(UPLOAD_DIR, {
    fallthrough: true,
    immutable: true,
    maxAge: NODE_ENV === "production" ? "30d" : 0,
  }),
);

app.get("/api/gallery", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    res.json(readGallery());
  } catch (error) {
    console.error("Gallery read failed:", error);
    res.status(500).json({ error: "Unable to load the gallery." });
  }
});

app.get("/api/gallery/projects", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    res.json(readProjects());
  } catch (error) {
    console.error("Project read failed:", error);
    res.status(500).json({ error: "Unable to load gallery projects." });
  }
});

app.get("/api/gallery/admin/verify", requireAdmin, (req, res) => {
  res.json({ ok: true });
});

app.get("/api/admin/verify", requireAdmin, (req, res) => {
  res.json({ ok: true });
});

app.get("/api/admin/pages", requireAdmin, (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    res.json(listManagedPages());
  } catch (error) {
    console.error("Page listing failed:", error);
    res.status(500).json({ error: "Unable to load website pages." });
  }
});

app.get("/api/admin/pages/:filename", requireAdmin, (req, res) => {
  try {
    const filename = validatePageFilename(req.params.filename);
    const page = getManagedPage(filename, { includeDeleted: true });
    if (!page) throw apiError(404, "Page not found.");
    res.setHeader("Cache-Control", "no-store");
    res.json(page);
  } catch (error) {
    handleApiError(res, error);
  }
});

app.post("/api/admin/pages", requireAdmin, (req, res) => {
  try {
    const filename = normalizeNewPageFilename(req.body.filename);
    if (isProtectedPage(filename)) throw apiError(400, "That page name is reserved.");
    if (getManagedPage(filename, { includeDeleted: true })) {
      throw apiError(409, "A page with that filename already exists.");
    }
    const html = validatePageHtml(req.body.html || defaultPageHtml(filename));
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO site_pages (filename, html, is_custom, is_deleted, created_at, updated_at)
       VALUES (?, ?, 1, 0, ?, ?)`,
    ).run(filename, html, now, now);
    res.status(201).json(getManagedPage(filename, { includeDeleted: true }));
  } catch (error) {
    handleApiError(res, error);
  }
});

app.put("/api/admin/pages/:filename", requireAdmin, (req, res) => {
  try {
    const filename = validatePageFilename(req.params.filename);
    if (isProtectedPage(filename)) throw apiError(403, "The admin page cannot be edited here.");
    const current = getManagedPage(filename, { includeDeleted: true });
    if (!current) throw apiError(404, "Page not found.");
    const html = validatePageHtml(req.body.html);
    const now = new Date().toISOString();
    const isCustom = current.isCustom ? 1 : 0;
    db.prepare(
      `INSERT INTO site_pages (filename, html, is_custom, is_deleted, created_at, updated_at)
       VALUES (?, ?, ?, 0, ?, ?)
       ON CONFLICT(filename) DO UPDATE SET
         html = excluded.html,
         is_custom = excluded.is_custom,
         is_deleted = 0,
         updated_at = excluded.updated_at`,
    ).run(filename, html, isCustom, current.createdAt || now, now);
    res.json(getManagedPage(filename, { includeDeleted: true }));
  } catch (error) {
    handleApiError(res, error);
  }
});

app.delete("/api/admin/pages/:filename", requireAdmin, (req, res) => {
  try {
    const filename = validatePageFilename(req.params.filename);
    if (isProtectedPage(filename) || filename === "index.html") {
      throw apiError(403, "The home page and admin page cannot be deleted.");
    }
    const current = getManagedPage(filename, { includeDeleted: true });
    if (!current) throw apiError(404, "Page not found.");
    if (current.isDeleted) return res.json({ ok: true, filename, deleted: true });
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO site_pages (filename, html, is_custom, is_deleted, created_at, updated_at)
       VALUES (?, ?, ?, 1, ?, ?)
       ON CONFLICT(filename) DO UPDATE SET
         html = excluded.html,
         is_custom = excluded.is_custom,
         is_deleted = 1,
         updated_at = excluded.updated_at`,
    ).run(filename, current.html, current.isCustom ? 1 : 0, current.createdAt || now, now);
    res.json({ ok: true, filename, deleted: true });
  } catch (error) {
    handleApiError(res, error);
  }
});

app.post("/api/admin/pages/:filename/restore", requireAdmin, (req, res) => {
  try {
    const filename = validatePageFilename(req.params.filename);
    const row = getPageOverride(filename);
    if (!row) throw apiError(404, "There is no deleted page to restore.");
    db.prepare("UPDATE site_pages SET is_deleted = 0, updated_at = ? WHERE filename = ?").run(
      new Date().toISOString(),
      filename,
    );
    res.json(getManagedPage(filename, { includeDeleted: true }));
  } catch (error) {
    handleApiError(res, error);
  }
});

app.post("/api/admin/pages/:filename/reset", requireAdmin, (req, res) => {
  try {
    const filename = validatePageFilename(req.params.filename);
    if (isProtectedPage(filename)) throw apiError(403, "The admin page cannot be reset here.");
    const sourcePath = publicPagePath(filename);
    if (!fs.existsSync(sourcePath)) throw apiError(400, "Custom pages do not have an original file to reset to.");
    db.prepare("DELETE FROM site_pages WHERE filename = ?").run(filename);
    res.json(getManagedPage(filename, { includeDeleted: true }));
  } catch (error) {
    handleApiError(res, error);
  }
});

app.post("/api/gallery/projects", requireAdmin, (req, res) => {
  try {
    const fields = validateProjectFields(req.body);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    try {
      db.prepare(
        `INSERT INTO projects (id, name, location, description, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(id, fields.name, fields.location, fields.description, now, now);
    } catch (error) {
      if (isUniqueConstraint(error)) throw apiError(409, "A project with that name already exists.");
      throw error;
    }
    res.status(201).json(getProject(id));
  } catch (error) {
    handleApiError(res, error);
  }
});

app.patch("/api/gallery/projects/:id", requireAdmin, (req, res) => {
  try {
    const id = cleanText(req.params.id, 100);
    if (!id || !getProject(id)) throw apiError(404, "Project not found.");
    const fields = validateProjectFields(req.body);
    const now = new Date().toISOString();
    try {
      db.prepare(
        `UPDATE projects
         SET name = ?, location = ?, description = ?, updated_at = ?
         WHERE id = ?`,
      ).run(fields.name, fields.location, fields.description, now, id);
    } catch (error) {
      if (isUniqueConstraint(error)) throw apiError(409, "A project with that name already exists.");
      throw error;
    }
    res.json(getProject(id));
  } catch (error) {
    handleApiError(res, error);
  }
});

app.delete("/api/gallery/projects/:id", requireAdmin, (req, res) => {
  try {
    const id = cleanText(req.params.id, 100);
    const project = getProject(id);
    if (!project) throw apiError(404, "Project not found.");
    if (Number(project.imageCount) > 0) {
      throw apiError(409, "Delete or move this project's images before deleting the project.");
    }
    db.prepare("DELETE FROM projects WHERE id = ?").run(id);
    res.json({ ok: true, id });
  } catch (error) {
    handleApiError(res, error);
  }
});

app.post("/api/gallery", requireAdmin, async (req, res) => {
  try {
    const fields = validateImageFields(req.body, { requireImage: true });
    const projectId = resolveProjectId(req.body, { createLegacyProject: true });
    const imageUrl = await saveImageData(req.body.imageData);
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    try {
      db.prepare(
        `INSERT INTO gallery_images
          (id, project_id, title, category, image_url, description, featured, display_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        projectId,
        fields.title,
        fields.category,
        imageUrl,
        fields.description,
        fields.featured ? 1 : 0,
        fields.order,
        now,
        now,
      );
    } catch (error) {
      await removeManagedImage(imageUrl);
      throw error;
    }
    res.status(201).json(getGalleryItem(id));
  } catch (error) {
    handleApiError(res, error);
  }
});

app.patch("/api/gallery/:id", requireAdmin, async (req, res) => {
  try {
    const id = cleanText(req.params.id, 100);
    const current = getGalleryItem(id);
    if (!current) throw apiError(404, "Gallery image not found.");

    const fields = validateImageFields(req.body, { requireImage: false });
    const projectId = resolveProjectId(req.body, {
      createLegacyProject: false,
      fallbackProjectId: current.projectId,
    });
    let newImageUrl = null;
    if (req.body.imageData) newImageUrl = await saveImageData(req.body.imageData);
    const imageUrl = newImageUrl || current.imageUrl;
    const now = new Date().toISOString();

    try {
      db.prepare(
        `UPDATE gallery_images
         SET project_id = ?, title = ?, category = ?, image_url = ?, description = ?,
             featured = ?, display_order = ?, updated_at = ?
         WHERE id = ?`,
      ).run(
        projectId,
        fields.title,
        fields.category,
        imageUrl,
        fields.description,
        fields.featured ? 1 : 0,
        fields.order,
        now,
        id,
      );
    } catch (error) {
      if (newImageUrl) await removeManagedImage(newImageUrl);
      throw error;
    }

    if (newImageUrl && current.imageUrl !== newImageUrl) {
      await removeManagedImage(current.imageUrl);
    }
    res.json(getGalleryItem(id));
  } catch (error) {
    handleApiError(res, error);
  }
});

app.delete("/api/gallery/:id", requireAdmin, async (req, res) => {
  try {
    const id = cleanText(req.params.id, 100);
    const current = getGalleryItem(id);
    if (!current) throw apiError(404, "Gallery image not found.");
    db.prepare("DELETE FROM gallery_images WHERE id = ?").run(id);
    await removeManagedImage(current.imageUrl);
    res.json({ ok: true, id });
  } catch (error) {
    handleApiError(res, error);
  }
});

app.get("/admin", (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "admin-gallery.html"));
});

app.get("/", (req, res, next) => serveManagedPage("index.html", req, res, next));

app.get("/:page", (req, res, next) => {
  const rawPage = String(req.params.page || "");
  if (rawPage === "admin" || rawPage.startsWith("api")) return next();
  if (!rawPage.endsWith(".html") && path.extname(rawPage)) return next();
  const filename = rawPage.endsWith(".html") ? rawPage : `${rawPage}.html`;
  serveManagedPage(filename, req, res, next);
});

app.use(express.static(PUBLIC_DIR, { extensions: ["html"] }));

app.use((req, res) => {
  res.status(404).json({ error: "Not found." });
});

initializeStorage()
  .then(() => {
    if (!ADMIN_GALLERY_KEY) {
      console.warn(
        "WARNING: ADMIN_GALLERY_KEY is not configured. Gallery read access works, but admin write access is disabled.",
      );
    }
    app.listen(PORT, () => {
      console.log(`Olaomegbon website running at http://localhost:${PORT}`);
      console.log(`Gallery admin: http://localhost:${PORT}/admin`);
      console.log(`Gallery database: ${DB_PATH}`);
      console.log(`Gallery uploads: ${UPLOAD_DIR}`);
    });
  })
  .catch((error) => {
    console.error("Unable to initialize gallery storage:", error);
    process.exit(1);
  });

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

function shutdown() {
  try {
    db?.close();
  } catch {}
  process.exit(0);
}

function loadEnvFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return;
    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const separator = trimmed.indexOf("=");
      if (separator < 1) continue;
      const key = trimmed.slice(0, separator).trim();
      let value = trimmed.slice(separator + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = value;
    }
  } catch (error) {
    console.warn("Could not read .env:", error.message);
  }
}

async function initializeStorage() {
  await fsp.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fsp.mkdir(UPLOAD_DIR, { recursive: true });

  db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA synchronous = NORMAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      location TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_name_nocase
      ON projects(name COLLATE NOCASE);

    CREATE TABLE IF NOT EXISTS gallery_images (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      image_url TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE RESTRICT
    );

    CREATE INDEX IF NOT EXISTS idx_gallery_project ON gallery_images(project_id);
    CREATE INDEX IF NOT EXISTS idx_gallery_order ON gallery_images(display_order, created_at);

    CREATE TABLE IF NOT EXISTS site_pages (
      filename TEXT PRIMARY KEY,
      html TEXT NOT NULL,
      is_custom INTEGER NOT NULL DEFAULT 0,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  await migrateLegacyUploadFiles();
  await importLegacyGalleryIfNeeded();
}

async function migrateLegacyUploadFiles() {
  const legacyUploadDir = path.join(PUBLIC_DIR, "uploads", "gallery");
  if (path.resolve(legacyUploadDir) === UPLOAD_DIR || !fs.existsSync(legacyUploadDir)) return;
  const entries = await fsp.readdir(legacyUploadDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || entry.name === ".gitkeep") continue;
    const source = path.join(legacyUploadDir, entry.name);
    const destination = path.join(UPLOAD_DIR, path.basename(entry.name));
    try {
      await fsp.copyFile(source, destination, fs.constants.COPYFILE_EXCL);
      console.log(`Copied legacy gallery upload into persistent storage: ${entry.name}`);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
}

async function importLegacyGalleryIfNeeded() {
  const marker = db
    .prepare("SELECT value FROM app_meta WHERE key = 'legacy_gallery_imported'")
    .get();
  if (marker) return;

  const count = Number(db.prepare("SELECT COUNT(*) AS count FROM gallery_images").get().count || 0);
  if (count > 0) {
    markLegacyImportComplete();
    return;
  }
  if (!fs.existsSync(LEGACY_GALLERY_FILE)) {
    markLegacyImportComplete();
    return;
  }

  let legacy;
  try {
    legacy = JSON.parse(await fsp.readFile(LEGACY_GALLERY_FILE, "utf8"));
  } catch (error) {
    console.warn("Legacy gallery JSON was not imported:", error.message);
    return;
  }
  if (!Array.isArray(legacy) || !legacy.length) {
    markLegacyImportComplete();
    return;
  }

  db.exec("BEGIN IMMEDIATE;");
  try {
    const projectCache = new Map();
    for (const item of legacy) {
      const projectName = cleanText(item.projectName || item.project || "Imported Project", 140);
      const key = projectName.toLowerCase();
      let projectId = projectCache.get(key);
      if (!projectId) {
        const existing = db
          .prepare("SELECT id FROM projects WHERE name = ? COLLATE NOCASE")
          .get(projectName);
        if (existing) {
          projectId = existing.id;
        } else {
          projectId = crypto.randomUUID();
          const now = new Date().toISOString();
          db.prepare(
            `INSERT INTO projects (id, name, location, description, created_at, updated_at)
             VALUES (?, ?, ?, '', ?, ?)`,
          ).run(
            projectId,
            projectName,
            cleanText(item.projectLocation || item.location || "", 180),
            now,
            now,
          );
        }
        projectCache.set(key, projectId);
      }

      const now = new Date().toISOString();
      db.prepare(
        `INSERT OR IGNORE INTO gallery_images
          (id, project_id, title, category, image_url, description, featured, display_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        cleanText(item.id || crypto.randomUUID(), 100),
        projectId,
        cleanText(item.title || "Project image", 120),
        normalizeCategory(item.category),
        cleanText(item.imageUrl || item.image || "", 500),
        cleanText(item.description || "", 800),
        item.featured ? 1 : 0,
        Number.isFinite(Number(item.order)) ? Math.trunc(Number(item.order)) : 0,
        cleanText(item.createdAt || now, 80),
        cleanText(item.updatedAt || now, 80),
      );
    }
    db.prepare(
      "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('legacy_gallery_imported', ?)",
    ).run(new Date().toISOString());
    db.exec("COMMIT;");
    console.log(`Imported ${legacy.length} legacy gallery record(s) into SQLite.`);
  } catch (error) {
    try {
      db.exec("ROLLBACK;");
    } catch {}
    throw error;
  }
}

function markLegacyImportComplete() {
  db.prepare(
    "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('legacy_gallery_imported', ?)",
  ).run(new Date().toISOString());
}

function readGallery() {
  return db
    .prepare(
      `SELECT
         gi.id,
         gi.project_id AS projectId,
         p.name AS projectName,
         p.location AS projectLocation,
         gi.title,
         gi.category,
         gi.image_url AS imageUrl,
         gi.description,
         gi.featured,
         gi.display_order AS "order",
         gi.created_at AS createdAt,
         gi.updated_at AS updatedAt
       FROM gallery_images gi
       INNER JOIN projects p ON p.id = gi.project_id
       ORDER BY gi.display_order ASC, gi.created_at ASC`,
    )
    .all()
    .map(normalizeGalleryRow);
}

function getGalleryItem(id) {
  if (!id) return null;
  const row = db
    .prepare(
      `SELECT
         gi.id,
         gi.project_id AS projectId,
         p.name AS projectName,
         p.location AS projectLocation,
         gi.title,
         gi.category,
         gi.image_url AS imageUrl,
         gi.description,
         gi.featured,
         gi.display_order AS "order",
         gi.created_at AS createdAt,
         gi.updated_at AS updatedAt
       FROM gallery_images gi
       INNER JOIN projects p ON p.id = gi.project_id
       WHERE gi.id = ?`,
    )
    .get(id);
  return row ? normalizeGalleryRow(row) : null;
}

function normalizeGalleryRow(row) {
  return { ...row, featured: Boolean(row.featured), order: Number(row.order || 0) };
}

function readProjects() {
  return db
    .prepare(
      `SELECT
         p.id,
         p.name,
         p.location,
         p.description,
         p.created_at AS createdAt,
         p.updated_at AS updatedAt,
         COUNT(gi.id) AS imageCount
       FROM projects p
       LEFT JOIN gallery_images gi ON gi.project_id = p.id
       GROUP BY p.id
       ORDER BY p.name COLLATE NOCASE ASC`,
    )
    .all()
    .map((row) => ({ ...row, imageCount: Number(row.imageCount || 0) }));
}

function getProject(id) {
  if (!id) return null;
  const row = db
    .prepare(
      `SELECT
         p.id,
         p.name,
         p.location,
         p.description,
         p.created_at AS createdAt,
         p.updated_at AS updatedAt,
         COUNT(gi.id) AS imageCount
       FROM projects p
       LEFT JOIN gallery_images gi ON gi.project_id = p.id
       WHERE p.id = ?
       GROUP BY p.id`,
    )
    .get(id);
  return row ? { ...row, imageCount: Number(row.imageCount || 0) } : null;
}

function listManagedPages() {
  const diskPages = new Set(
    fs
      .readdirSync(PUBLIC_DIR, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".html") && !isProtectedPage(entry.name))
      .map((entry) => entry.name),
  );
  const storedPages = db.prepare("SELECT filename FROM site_pages ORDER BY filename COLLATE NOCASE").all();
  storedPages.forEach((row) => {
    if (!isProtectedPage(row.filename)) diskPages.add(row.filename);
  });

  return [...diskPages]
    .map((filename) => getManagedPage(filename, { includeDeleted: true, includeHtml: false }))
    .filter(Boolean)
    .sort((a, b) => {
      if (a.filename === "index.html") return -1;
      if (b.filename === "index.html") return 1;
      return a.title.localeCompare(b.title);
    });
}

function getManagedPage(filename, { includeDeleted = false, includeHtml = true } = {}) {
  const safeFilename = validatePageFilename(filename);
  if (isProtectedPage(safeFilename)) return null;

  const sourcePath = publicPagePath(safeFilename);
  const sourceExists = fs.existsSync(sourcePath) && fs.statSync(sourcePath).isFile();
  const override = getPageOverride(safeFilename);
  if (!sourceExists && !override) return null;
  if (override?.isDeleted && !includeDeleted) return null;

  let html = "";
  if (override) {
    html = override.html;
  } else if (sourceExists) {
    html = fs.readFileSync(sourcePath, "utf8");
  }

  const metadata = extractPageMetadata(html, safeFilename);
  const sourceStats = sourceExists ? fs.statSync(sourcePath) : null;
  const page = {
    filename: safeFilename,
    url: safeFilename === "index.html" ? "/" : `/${safeFilename}`,
    title: metadata.title,
    description: metadata.description,
    isCustom: Boolean(override?.isCustom || !sourceExists),
    isDeleted: Boolean(override?.isDeleted),
    hasOverride: Boolean(override),
    canReset: sourceExists && Boolean(override),
    createdAt: override?.createdAt || sourceStats?.birthtime?.toISOString?.() || "",
    updatedAt: override?.updatedAt || sourceStats?.mtime?.toISOString?.() || "",
  };
  if (includeHtml) page.html = html;
  return page;
}

function getPageOverride(filename) {
  const row = db
    .prepare(
      `SELECT filename, html, is_custom AS isCustom, is_deleted AS isDeleted,
              created_at AS createdAt, updated_at AS updatedAt
       FROM site_pages WHERE filename = ?`,
    )
    .get(filename);
  if (!row) return null;
  return {
    ...row,
    isCustom: Boolean(row.isCustom),
    isDeleted: Boolean(row.isDeleted),
  };
}

function serveManagedPage(filename, req, res, next) {
  let safeFilename;
  try {
    safeFilename = validatePageFilename(filename);
  } catch {
    return next();
  }
  if (isProtectedPage(safeFilename)) return next();
  const page = getManagedPage(safeFilename, { includeDeleted: true });
  if (!page) return next();
  if (page.isDeleted) return res.status(404).send("Page not found.");
  res.setHeader("Cache-Control", "no-cache");
  res.type("html").send(page.html);
}

function publicPagePath(filename) {
  return path.join(PUBLIC_DIR, validatePageFilename(filename));
}

function normalizeNewPageFilename(value) {
  let filename = cleanText(value, 100).toLowerCase();
  if (!filename) throw apiError(400, "Page filename is required.");
  if (!filename.endsWith(".html")) filename += ".html";
  return validatePageFilename(filename);
}

function validatePageFilename(value) {
  const filename = String(value || "").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,80}\.html$/.test(filename)) {
    throw apiError(400, "Use a simple page filename such as services.html.");
  }
  return filename;
}

function validatePageHtml(value) {
  const html = String(value ?? "");
  if (!html.trim()) throw apiError(400, "Page HTML cannot be empty.");
  if (Buffer.byteLength(html, "utf8") > 2 * 1024 * 1024) {
    throw apiError(413, "Page HTML must be 2 MB or smaller.");
  }
  if (!/<html[\s>]/i.test(html) || !/<body[\s>]/i.test(html)) {
    throw apiError(400, "Page HTML must contain both <html> and <body> elements.");
  }
  return html;
}

function extractPageMetadata(html, filename) {
  const titleMatch = String(html).match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descriptionMatch = String(html).match(
    /<meta\s+[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i,
  ) || String(html).match(
    /<meta\s+[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i,
  );
  return {
    title: decodeBasicHtml(titleMatch?.[1]?.replace(/\s+/g, " ").trim()) || humanizeFilename(filename),
    description: decodeBasicHtml(descriptionMatch?.[1]?.trim() || ""),
  };
}

function humanizeFilename(filename) {
  const base = String(filename).replace(/\.html$/i, "");
  if (base === "index") return "Home";
  return base
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function decodeBasicHtml(value) {
  return String(value || "")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
}

function defaultPageHtml(filename) {
  const title = humanizeFilename(filename);
  return `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <meta name="description" content="${title} | Olaomegbon Group" />\n  <title>${title} | Olaomegbon Group</title>\n</head>\n<body>\n  <main>\n    <h1>${title}</h1>\n    <p>Add your page content here.</p>\n  </main>\n</body>\n</html>\n`;
}

function isProtectedPage(filename) {
  return String(filename || "").toLowerCase() === "admin-gallery.html";
}

function requireAdmin(req, res, next) {
  if (!ADMIN_GALLERY_KEY) {
    return res.status(503).json({
      error: "Admin access is not configured. Set ADMIN_GALLERY_KEY on the server.",
    });
  }
  const supplied = String(req.get("x-admin-key") || "");
  const expectedBuffer = Buffer.from(ADMIN_GALLERY_KEY);
  const suppliedBuffer = Buffer.from(supplied);
  if (
    expectedBuffer.length !== suppliedBuffer.length ||
    !crypto.timingSafeEqual(expectedBuffer, suppliedBuffer)
  ) {
    return res.status(401).json({ error: "Invalid admin key." });
  }
  next();
}

function validateProjectFields(body) {
  const name = cleanText(body.name ?? body.projectName, 140);
  const location = cleanText(body.location ?? body.projectLocation, 180);
  const description = cleanText(body.description, 1000);
  if (!name) throw apiError(400, "Project name is required.");
  return { name, location, description };
}

function validateImageFields(body, { requireImage }) {
  const title = cleanText(body.title, 120);
  const category = cleanText(body.category || "general", 40).toLowerCase();
  const description = cleanText(body.description, 800);
  const orderValue = Number(body.order);
  const order = Number.isFinite(orderValue) ? Math.trunc(orderValue) : 0;
  const featured = typeof body.featured === "boolean" ? body.featured : Boolean(body.featured);

  if (!title) throw apiError(400, "Image title is required.");
  if (!ALLOWED_CATEGORIES.has(category)) {
    throw apiError(400, "Choose a valid image category.");
  }
  if (requireImage && !body.imageData) {
    throw apiError(400, "Choose an image to upload.");
  }
  return { title, category, description, order, featured };
}

function resolveProjectId(body, { createLegacyProject, fallbackProjectId = "" }) {
  const requestedId = cleanText(body.projectId, 100);
  if (requestedId) {
    if (!getProject(requestedId)) throw apiError(400, "Choose a valid project.");
    return requestedId;
  }

  // Backward-compatible path for older admin clients that still send projectName.
  const projectName = cleanText(body.projectName, 140);
  if (projectName) {
    const existing = db
      .prepare("SELECT id FROM projects WHERE name = ? COLLATE NOCASE")
      .get(projectName);
    if (existing) return existing.id;
    if (createLegacyProject) {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO projects (id, name, location, description, created_at, updated_at)
         VALUES (?, ?, ?, '', ?, ?)`,
      ).run(id, projectName, cleanText(body.projectLocation, 180), now, now);
      return id;
    }
  }

  if (fallbackProjectId && getProject(fallbackProjectId)) return fallbackProjectId;
  throw apiError(400, "Choose a project before saving the image.");
}

function normalizeCategory(value) {
  const category = cleanText(value || "general", 40).toLowerCase();
  return ALLOWED_CATEGORIES.has(category) ? category : "general";
}

function cleanText(value, maxLength) {
  return String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

async function saveImageData(dataUrl) {
  if (typeof dataUrl !== "string") throw apiError(400, "Invalid image data.");
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\r\n]+)$/);
  if (!match) throw apiError(400, "Invalid image upload format.");
  const mime = match[1].toLowerCase();
  const extension = MIME_EXTENSIONS[mime];
  if (!extension) {
    throw apiError(400, "Only JPEG, PNG, WebP, GIF and AVIF images are allowed.");
  }
  const buffer = Buffer.from(match[2], "base64");
  if (!buffer.length) throw apiError(400, "The uploaded image is empty.");
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw apiError(413, "Image is too large. Maximum size is 10 MB.");
  }
  if (!hasExpectedImageSignature(buffer, mime)) {
    throw apiError(400, "The uploaded file does not match its image format.");
  }
  const fileName = `${Date.now()}-${crypto.randomUUID()}${extension}`;
  await fsp.writeFile(path.join(UPLOAD_DIR, fileName), buffer, { flag: "wx", mode: 0o640 });
  return `/uploads/gallery/${fileName}`;
}

function hasExpectedImageSignature(buffer, mime) {
  if (mime === "image/jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    );
  }
  if (mime === "image/gif") {
    const header = buffer.subarray(0, 6).toString("ascii");
    return header === "GIF87a" || header === "GIF89a";
  }
  if (mime === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (mime === "image/avif") {
    if (buffer.length < 12 || buffer.subarray(4, 8).toString("ascii") !== "ftyp") return false;
    const brands = buffer.subarray(8, Math.min(buffer.length, 32)).toString("ascii");
    return brands.includes("avif") || brands.includes("avis");
  }
  return false;
}

async function removeManagedImage(imageUrl) {
  if (typeof imageUrl !== "string" || !imageUrl.startsWith("/uploads/gallery/")) return;
  const fileName = path.basename(imageUrl);
  const absolutePath = path.join(UPLOAD_DIR, fileName);
  try {
    await fsp.unlink(absolutePath);
  } catch (error) {
    if (error.code !== "ENOENT") console.warn("Could not remove old image:", error.message);
  }
}

function isUniqueConstraint(error) {
  return String(error?.message || "").includes("UNIQUE constraint failed");
}

function apiError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function handleApiError(res, error) {
  if (error?.status) return res.status(error.status).json({ error: error.message });
  console.error("Gallery API failed:", error);
  return res.status(500).json({ error: "The gallery update could not be completed." });
}
