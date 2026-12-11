import { cn } from "@/lib/utils"

/**
 * Full-bleed tonal backdrop for a settings page. Cancels the app content
 * area's padding (px-5/8, pt-5, pb-12) so the wash reaches the edges, then
 * restores it inside. Variants are shades of the signature blue family —
 * account leans azure, organization leans steel/navy.
 */
export function PageCarpet({
  variant,
  children,
}: {
  variant: "account" | "organization"
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "-mx-5 -mt-5 -mb-12 flex-1 px-5 pt-5 pb-12 md:-mx-8 md:px-8",
        variant === "account" ? "carpet-account" : "carpet-organization",
      )}
    >
      {children}
    </div>
  )
}
