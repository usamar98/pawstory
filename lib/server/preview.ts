import "server-only";
import { db } from "./db";
import { isId, session } from "./security";

export async function getOwnedPreview(id: string) {
  if (!isId(id)) return null;
  const hash = await session();
  if (!hash) return null;
  const { data: project, error } = await db().from("story_projects").select("id,input,locale,photos_deleted_at,photos_deletion_requested_at")
    .eq("id", id).eq("session_hash", hash).maybeSingle();
  if (error) throw error;
  if (!project) return null;
  const { data: preview, error: previewError } = await db().from("previews").select("status,title,intro,cover_path")
    .eq("project_id", id).maybeSingle();
  if (previewError) throw previewError;
  return preview ? { ...preview, project } : null;
}
