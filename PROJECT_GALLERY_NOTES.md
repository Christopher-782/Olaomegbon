# Project Gallery Notes

The October Libra gallery is now database-driven.

- Use `/admin` to create projects and manage their images.
- Project identity is stored in SQLite, not inferred from repeated text on each image.
- The public page reads `/api/gallery`, which returns each image together with its linked project name and location.
- Production uploads live outside the application directory by default at `/var/lib/olaomegbon/gallery/`.
- Production metadata lives in `/var/lib/olaomegbon/gallery.db`.
- The original `data/gallery.json` is retained only as a one-time migration source for an empty database.

See `ADMIN_GALLERY_SETUP.md` for VPS deployment, Nginx, systemd, backup and restore instructions.

## Public gallery project display

The October Libra public gallery is intentionally limited to one project at a time. There is no public "All Projects" gallery state. On page load, the first available project is selected automatically. Visitors can switch projects using the project selector or project filter buttons, and the Exterior/Interior filter applies only to the currently selected project.
