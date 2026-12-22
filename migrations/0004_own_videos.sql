-- Every exercise has its own generated video (/video/<pictogram>.mp4), so the links to external ones go.
-- The column stays, unused: dropping it would break the running Worker between this migration and the deploy.
UPDATE exercises SET video_url = NULL;
