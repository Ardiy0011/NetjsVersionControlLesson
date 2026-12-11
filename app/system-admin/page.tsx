import { redirect } from "next/navigation"

/**
 * Moved to /apps/admin.
 *
 * The admin screens used to live in their own shell with their own rail, which
 * meant an operator lost the apps navigation the moment they opened one — and
 * that rail listed four routes (users, roles, logs, config) that were never
 * built and returned 404. They now render inside the apps area like every other
 * page, so this is a redirect rather than a page.
 *
 * Kept, not deleted: the URL is in browser histories and bookmarks, and it is
 * the one people were told to type when they could not find the screen.
 *
 * `redirect()` is basePath-aware — do NOT prefix /sibaapps here.
 */
export default function SystemAdminRedirect() {
  redirect("/apps/admin")
}
