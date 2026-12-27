import "server-only";
import { themes } from "@/lib/core";
import { adminSession } from "./admin";
import { db } from "./db";
import { edition, readProject } from "./regional-locale";
import { adminPreviewOwner, isId, session } from "./security";

export async function getOwnedPreview(id: string) {
  if (!isId(id)) return null;
  const hash = await session();
  if (!hash) return null;
  const find = async (owner: string) => {
    const { data, error } = await db().from("story_projects").select("id,input,locale,photos_deleted_at,photos_deletion_requested_at")
      .eq("id", id).eq("session_hash", owner).maybeSingle();
    if (error) throw error;
    return data;
  };
  let ownerHash = hash;
  let project = await find(hash);
  if (!project) {
    const admin = await adminSession();
    if (!admin) return null;
    ownerHash = adminPreviewOwner(hash, admin.email, id);
    project = await find(ownerHash);
  }
  if (!project || project.input?.product === "video") return null;
  project.locale = edition(project.locale, project.input);
  project.input = readProject(project.input);
  const { data: preview, error: previewError } = await db().from("previews").select("status,title,intro,cover_path")
    .eq("project_id", id).maybeSingle();
  if (previewError) throw previewError;
  const canOrder = themes.includes(project.input.theme) && !project.photos_deleted_at && !project.photos_deletion_requested_at;
  return preview ? { ...preview, project, canOrder, ownerHash } : null;
}
