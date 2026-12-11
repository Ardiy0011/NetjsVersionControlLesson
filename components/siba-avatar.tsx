"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { avatarGradient, avatarUrl, initials, type AvatarGender } from "@/lib/avatar";

/**
 * Gendered avatar. Falls back to initials on a deterministic gradient if the
 * DiceBear request fails (it's a runtime call to api.dicebear.com, so this also
 * covers offline).
 */
export function SibaAvatar({
  name,
  gender,
  size = 36,
  className,
}: {
  name: string;
  gender?: AvatarGender;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !name) {
    return (
      <span
        style={{
          backgroundImage: avatarGradient(name || "?"),
          width: size,
          height: size,
          fontSize: Math.round(size * 0.34),
        }}
        className={cn(
          "grid shrink-0 place-items-center rounded-full font-bold text-white",
          className,
        )}
      >
        {initials(name)}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={avatarUrl(name, gender, size * 2)}
      alt={name}
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className={cn("bg-surface-high shrink-0 rounded-full object-cover", className)}
    />
  );
}
