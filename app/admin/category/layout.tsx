import { ReactNode } from "react"

interface CategoryLayoutProps {
  children: ReactNode
}

export default function CategoryLayout({ children }: CategoryLayoutProps) {
  return (
    <div className="space-y-6">
      {children}
    </div>
  )
}
