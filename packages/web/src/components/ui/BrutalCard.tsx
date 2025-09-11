/**
 * @file BrutalCard.tsx
 * @description Neobrutalist card component with thick borders, drop shadows,
 * and high-contrast styling following the TextRay design system.
 */

import { type ReactNode } from "react";
import { cn } from "~/lib/utils";

interface BrutalCardProps {
  children: ReactNode;
  className?: string;
  variant?: "default" | "upload" | "progress";
  isDragOver?: boolean;
}

/**
 * A Neobrutalist-styled card component with thick borders and drop shadows.
 *
 * @param children - The content to display inside the card
 * @param className - Additional CSS classes to apply
 * @param variant - The card variant for different use cases
 * @param isDragOver - Whether the card is in a drag-over state (for upload variant)
 * @returns JSX.Element The rendered card component
 */
export function BrutalCard({ 
  children, 
  className, 
  variant = "default",
  isDragOver = false 
}: BrutalCardProps) {
  const baseClasses = [
    "relative",
    "border-[2px]",
    "border-[var(--color-text-secondary)]",
    "transition-all",
    "duration-150",
    "ease-out"
  ];

  const variantClasses = {
    default: [
      "bg-[var(--color-background-container)]"
    ],
    upload: [
      isDragOver 
        ? "bg-[var(--color-accent-primary)]" 
        : "bg-[var(--color-background-container)]",
      "border-dashed",
      isDragOver ? "border-[var(--color-text-primary)]" : "border-[var(--color-text-secondary)]"
    ],
    progress: [
      "bg-[var(--color-background-container)]"
    ]
  };

  return (
    <div 
      className={cn(
        ...baseClasses,
        ...variantClasses[variant],
        className
      )}
    >
      {children}
    </div>
  );
}
