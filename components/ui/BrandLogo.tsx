import Image from "next/image";
import { cn } from "@/lib/utils";

export interface BrandLogoProps {
  /** "sm" for the navbar, "lg" for the footer. */
  size?: "sm" | "lg";
  className?: string;
}

/**
 * The blink blink logo, `public/images/logo.png` (1672 × 400, transparent
 * background, so it works on the white navbar and the dark footer). Set by
 * height; the width follows the picture's own shape.
 */
export default function BrandLogo({ size = "sm", className }: BrandLogoProps) {
  return (
    <Image
      src="/images/logo.png"
      alt="blink blink"
      width={1672}
      height={400}
      priority={size === "sm"}
      sizes={size === "sm" ? "160px" : "240px"}
      className={cn("block w-auto", size === "sm" ? "h-8 lg:h-9" : "h-14", className)}
    />
  );
}
