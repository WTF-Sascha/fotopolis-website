-- Development preview only. Apply manually after approval against Studio 13 DEV.
BEGIN;
CREATE TABLE fotopolis_studio13.category_drafts (
  id uuid PRIMARY KEY,
  category text NOT NULL CHECK (category IN ('fotobox','fotospiegel','fotowohnwagen')),
  body text NOT NULL CHECK (length(body) <= 1200),
  media_id uuid REFERENCES fotopolis_studio13.media_assets(id),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid NOT NULL,
  CHECK (length(trim(body)) > 0 OR media_id IS NOT NULL)
);
REVOKE ALL ON fotopolis_studio13.category_drafts FROM PUBLIC;
COMMIT;
