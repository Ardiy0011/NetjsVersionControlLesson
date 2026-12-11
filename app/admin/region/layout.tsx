import { ReactNode } from "react"

interface RegionLayoutProps {
  children: ReactNode
}

export default function RegionLayout({ children }: RegionLayoutProps) {
  return (
    <div className="space-y-6">
      {children}
    </div>
  )
}
