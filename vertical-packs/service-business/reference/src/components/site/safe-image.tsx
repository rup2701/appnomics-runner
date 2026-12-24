"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  sizes?: string;
  priority?: boolean;
  fill?: boolean;
};

/** A framework image with set dimensions. If it fails to load, a calm tinted shape keeps its place. */
export function SafeImage({ src, alt, width, height, className, sizes, priority, fill }: Props) {
  const [failed, setFailed] = useState(false);
  const unoptimized = src.startsWith("/api/");
  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        data-image-fallback
        className={cn("bg-tint-strong", fill ? "absolute inset-0" : "", className)}
        style={fill ? undefined : { aspectRatio: `${width} / ${height}` }}
      />
    );
  }
  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes ?? "100vw"}
        priority={priority}
        unoptimized={unoptimized}
        className={cn("object-cover", className)}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      priority={priority}
      unoptimized={unoptimized}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
