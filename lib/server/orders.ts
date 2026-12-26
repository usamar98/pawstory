import "server-only";
import { orderTerms } from "./order-offer";
import { edition } from "./regional-locale";
import { isLocale, type Locale, type Offer, type Theme } from "@/lib/core";
import { adminSession } from "./admin";
import { db } from "./db";
import { isId, isToken, mayViewOrder } from "./security";

export type OrderSummary = {
  id: string;
  project_id: string;
  status: string;
  locale: Locale;
  tier: string;
  offer?: Offer;
  is_admin_test: boolean;
  paid_at: string | null;
  confirmation_sent_at: string | null;
};

export async function getAdminTestOrderId(projectId: string, email: string) {
  const { data, error } = await db().from("orders").select("id")
    .eq("project_id", projectId).eq("is_admin_test", true).eq("email", email).maybeSingle();
  if (error) throw error;
  return data?.id as string | undefined;
}

export async function getOwnedOrder(id: string) {
  if (!isId(id)) return null;
  const { data, error } = await db().from("orders").select("id,project_id,status,locale,tier,paid_at,confirmation_sent_at,is_admin_test,email")
    .eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data || !isLocale(data.locale)) return null;
  const { email, ...summary } = data;
  const order = summary as OrderSummary;
  if (order.is_admin_test && (await adminSession())?.email !== email) return null;
  const { data: project, error: projectError } = await db().from("story_projects")
    .select("session_hash,deleted_at,photos_deletion_requested_at,photos_deleted_at").eq("id", order.project_id).maybeSingle();
  if (projectError) throw projectError;
  if (!project || project.deleted_at || !await mayViewOrder(order.id, project.session_hash,
    order.is_admin_test ? email : undefined, order.project_id)) return null;
  const terms = await orderTerms(id);
  return { ...order, ...terms, locale: edition(order.locale, terms),
    removalRequested: Boolean(project.photos_deletion_requested_at || project.photos_deleted_at) };
}

type ItemRow = {
  id: string; theme: Theme; status: string; title: string | null; cover_path: string | null;
  pages: number; dedication: string | null;
  pdf_path: string | null; share_square_path: string | null; share_story_path: string | null;
};

export async function orderItems(orderId: string): Promise<ItemRow[]> {
  const { data, error } = await db().from("order_items")
    .select("id,theme,status,title,cover_path,pages,dedication,pdf_path,share_square_path,share_story_path")
    .eq("order_id", orderId).order("created_at").order("id");
  if (error) throw error;
  return data as ItemRow[];
}

export async function getSharedCover(slug: string) {
  if (!isToken(slug)) return null;
  const { data: link, error } = await db().from("share_links").select("order_id,order_item_id").eq("slug", slug).is("revoked_at", null).maybeSingle();
  if (error) throw error;
  if (!link) return null;
  const { data: order, error: orderError } = await db().from("orders").select("locale,status,project_id").eq("id", link.order_id).maybeSingle();
  if (orderError) throw orderError;
  if (!order || order.status !== "completed") return null;
  const { data: item, error: itemError } = await db().from("order_items").select("title,cover_path,share_square_path,theme")
    .eq("id", link.order_item_id).eq("order_id", link.order_id).eq("status", "completed").maybeSingle();
  if (itemError) throw itemError;
  return item?.cover_path ? item : null;
}
