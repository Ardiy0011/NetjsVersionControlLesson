import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "User Management",
  description: "Manage system users and their permissions",
}

export default function UserLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
