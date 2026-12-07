-- Apply only to the approved Studio DEV database after the Studio 19.2 migration.
BEGIN;
ALTER TABLE fotopolis_studio13.category_drafts
  ADD COLUMN preview_version integer,
  ADD COLUMN preview_body text,
  ADD COLUMN preview_media_id uuid REFERENCES fotopolis_studio13.media_assets(id),
  ADD CONSTRAINT category_preview_snapshot CHECK (
    (preview_version IS NULL AND preview_body IS NULL AND preview_media_id IS NULL) OR
    (preview_version IS NOT NULL AND preview_version BETWEEN 1 AND version
      AND preview_body IS NOT NULL AND (preview_body <> '' OR preview_media_id IS NOT NULL))
  );
COMMIT;
