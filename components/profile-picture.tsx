"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"

import { SibaAvatar } from "@/components/siba-avatar"
import type { AvatarGender } from "@/lib/avatar"
import { cn } from "@/lib/utils"

/**
 * A user's profile picture, with an honest loading state.
 *
 * The generated (DiceBear) avatar is a *fallback for having no picture*, not a
 * placeholder for one that hasn't arrived — showing it while we're still
 * resolving made every page flash a stranger's face and then swap it. So while
 * anything is in flight this renders a tonal circle under a dark overlay and a
 * spinner, and only commits to the generated avatar once we know there's no
 * uploaded picture to show.
 *
 * In flight means any of:
 *   - `pending`  — the user record hasn't resolved yet (we don't know if there
 *                  is a picture)
 *   - `busy`     — the caller is uploading a new one
 *   - the <img> for `src` hasn't fired `load` yet
 */
export function ProfilePicture({
  src,
  name,
  gender,
  size = 36,
  busy = false,
  pending = false,
  className,
}: {
  /** The uploaded picture, when the user has one. */
  src?: string | null
  /** Seeds the generated fallback and the alt text. */
  name: string
  gender?: AvatarGender
  size?: number
  /** An upload is in flight. */
  busy?: boolean
  /** The user record hasn't resolved yet. */
  pending?: boolean
  className?: string
}) {
  // Track which src actually finished loading, so changing the picture (a fresh
  // upload) re-enters the loading state instead of showing the old one as done.
  const [loaded, setLoaded] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  const broken = !!src && failed === src
  const loading = !!src && !broken && loaded !== src
  const inFlight = pending || busy || loading

  const spinner = Math.max(14, Math.round(size * 0.28))

  return (
    <span
      style={{ width: size, height: size }}
      className={cn("relative block shrink-0 overflow-hidden rounded-full", className)}
    >
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          onLoad={() => setLoaded(src)}
          onError={() => setFailed(src)}
          style={{ width: size, height: size }}
          className="bg-surface-high rounded-full object-cover"
        />
      ) : pending ? (
        // Nothing to commit to yet — a plain tonal disc, never the generated face.
        <span
          style={{ width: size, height: size }}
          className="bg-surface-high block rounded-full"
        />
      ) : (
        <SibaAvatar name={name} gender={gender} size={size} />
      )}

      {inFlight && (
        <span className="bg-ink/55 absolute inset-0 grid place-items-center rounded-full">
          <Loader2 className="animate-spin text-white" style={{ width: spinner, height: spinner }} />
        </span>
      )}
    </span>
  )
}
