# Olaomegbon Website Admin: VPS Setup

The gallery is now designed for a persistent Linux VPS rather than ephemeral/serverless hosting.

## Production storage

The application code and uploaded content are deliberately separated:

- Application: `/var/www/olaomegbon/`
- SQLite database: `/var/lib/olaomegbon/gallery.db`
- Uploaded images: `/var/lib/olaomegbon/gallery/`
- Suggested backups: `/var/backups/olaomegbon/`

The browser continues to use image URLs such as `/uploads/gallery/<generated-file-name>.webp`. Nginx serves those URLs directly from `/var/lib/olaomegbon/gallery/`.

For local development, when `NODE_ENV` is not `production`, the same server automatically uses `./var/gallery.db` and `./var/gallery/` inside the project so root permissions are not needed.

## Database design

SQLite contains the gallery entities plus website-page overrides:

- `projects`: project name, location, description and timestamps.
- `gallery_images`: image metadata, category, display order, image URL and a foreign key to a project.
- `site_pages`: admin-created pages and persistent overrides for the public HTML pages, including hidden/deleted state.

Renaming a project therefore updates the grouping everywhere without rewriting every image record. An image can also be moved from one project to another in the admin page.

On the first run, if the SQLite database is empty, the server imports the existing `data/gallery.json` records automatically. It also copies any existing files from the old `public/uploads/gallery/` location into the persistent upload directory without overwriting files already there. The JSON file is migration input only after this upgrade; normal gallery writes go to SQLite. A migration marker prevents deleted seed records from being imported again on later restarts.

SQLite is configured with WAL mode, foreign keys, a busy timeout and normal synchronous mode.

## Requirements

- Linux VPS
- Node.js 24.15 or newer, because the project uses Node's built-in `node:sqlite` module and targets its newer release-candidate implementation
- Nginx
- `sqlite3` command-line utility for the supplied live backup script

On Ubuntu/Debian, the system packages needed for Nginx and backup support can be installed with:

```bash
sudo apt update
sudo apt install -y nginx sqlite3
```

Install Node.js 24 using your preferred trusted Node.js distribution method.

## Initial server setup

Assuming the site will live at `/var/www/olaomegbon`:

```bash
sudo mkdir -p /var/www/olaomegbon
sudo mkdir -p /var/lib/olaomegbon/gallery
sudo mkdir -p /var/backups/olaomegbon
sudo chown -R www-data:www-data /var/lib/olaomegbon
sudo chown -R www-data:www-data /var/backups/olaomegbon
```

Copy the project into `/var/www/olaomegbon`, then:

```bash
cd /var/www/olaomegbon
npm install --omit=dev
cp .env.example .env
```

Edit `.env` and replace `ADMIN_GALLERY_KEY` with a long random secret. `ADMIN_KEY` is also supported and takes precedence when both are present. A practical way to generate one is:

```bash
openssl rand -hex 32
```

Do not commit `.env` to Git.

## Environment file

Production `.env` should contain values equivalent to:

```dotenv
NODE_ENV=production
PORT=3000
ADMIN_GALLERY_KEY=YOUR_PRIVATE_RANDOM_KEY
GALLERY_STORAGE_ROOT=/var/lib/olaomegbon
GALLERY_DB_PATH=/var/lib/olaomegbon/gallery.db
GALLERY_UPLOAD_DIR=/var/lib/olaomegbon/gallery
```

## systemd

A sample service is provided at `deploy/olaomegbon.service`.

```bash
sudo cp deploy/olaomegbon.service /etc/systemd/system/olaomegbon.service
sudo systemctl daemon-reload
sudo systemctl enable --now olaomegbon
sudo systemctl status olaomegbon
```

If Node is installed somewhere other than `/usr/bin/node`, update `ExecStart` in the service file.

## Nginx

A sample configuration is provided at `deploy/nginx-olaomegbon.conf`.

1. Replace `your-domain.com` with the real domain.
2. Copy it to Nginx:

```bash
sudo cp deploy/nginx-olaomegbon.conf /etc/nginx/sites-available/olaomegbon
sudo ln -s /etc/nginx/sites-available/olaomegbon /etc/nginx/sites-enabled/olaomegbon
sudo nginx -t
sudo systemctl reload nginx
```

The config proxies application requests to Node on port 3000 and serves `/uploads/gallery/` directly from persistent storage. `client_max_body_size` is set high enough for the current 10 MB image limit plus request encoding overhead.

Add HTTPS with your normal certificate process before exposing the admin page publicly.

## Admin workflow

Open `/admin`, enter `ADMIN_GALLERY_KEY`, then:

### Website pages

1. Open the **Website pages** tab to see every public HTML page.
2. Use **Edit** to modify the full HTML source of an existing page. Admin changes are stored in SQLite so they survive application restarts and code deployments.
3. Use **Preview draft** before saving major HTML changes.
4. Use **New page** to create a new root-level HTML page.
5. Use **Hide / delete page** to make a page return HTTP 404 without permanently destroying its stored content. Hidden pages can be restored later.
6. Use **Reset original** on a built-in page to remove the admin override and return to the HTML file shipped with the application.
7. The home page cannot be deleted, and the admin page itself is intentionally excluded from page editing so an administrator cannot accidentally lock the dashboard out.

### Project gallery

1. Select **New project** to create a project with a name and location.
2. Select **Add image** to upload a photo and attach it to a project.
3. Use **Edit / replace** to change metadata, replace the file or move the image to another project.
4. Use **Edit project** to rename the project or change its location. The public gallery reflects the new project information automatically.
5. Empty projects can be deleted. Projects that still contain images are protected from deletion.

The public `october-libra.html` page continues to read `/api/gallery` and receives project names and locations from the SQLite join.

## Backups

The supplied `scripts/backup-gallery.sh` uses SQLite's online `.backup` command for a consistent database copy, then archives the uploaded images.

Run manually:

```bash
sudo GALLERY_BACKUP_DIR=/var/backups/olaomegbon /var/www/olaomegbon/scripts/backup-gallery.sh
```

A daily cron entry at 02:30 could be:

```cron
30 2 * * * GALLERY_BACKUP_DIR=/var/backups/olaomegbon /var/www/olaomegbon/scripts/backup-gallery.sh >> /var/log/olaomegbon-backup.log 2>&1
```

The script keeps 30 days of dated backup folders by default.

To restore, stop the Node service first, restore a selected backup, then start it again:

```bash
sudo systemctl stop olaomegbon
sudo /var/www/olaomegbon/scripts/restore-gallery.sh /var/backups/olaomegbon/YYYYMMDDTHHMMSSZ
sudo chown -R www-data:www-data /var/lib/olaomegbon
sudo systemctl start olaomegbon
```

## Security notes

- Public gallery reads do not require authentication.
- Website-page, project and image write operations require the private admin key in the request header.
- The key is stored by the admin page in `sessionStorage`, not local storage.
- Uploaded files are limited to JPEG, PNG, WebP, GIF and AVIF, limited to 10 MB, and checked against basic image signatures.
- The upload filenames are generated by the server and cannot overwrite an existing file by source filename.
- Keep `/var/lib/olaomegbon` writable by the Node service user but not by arbitrary system users.
- Use HTTPS before entering the admin key over the public internet.

## Deployment behavior

Replacing or updating `/var/www/olaomegbon` no longer removes gallery uploads, gallery data, or page overrides because the persistent state is in `/var/lib/olaomegbon`. A built-in HTML file can still be updated by a deployment, but an existing admin override continues to take precedence until **Reset original** is used for that page.
