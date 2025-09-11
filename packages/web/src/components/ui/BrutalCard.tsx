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
    "border-[3px]",
    "border-[var(--color-outline-main)]",
    "transition-transform",
    "duration-100",
    "ease-linear"
  ];

  const variantClasses = {
    default: [
      "bg-[var(--color-background-container)]",
      "shadow-[4px_4px_0px_var(--color-outline-main)]"
    ],
    upload: [
      isDragOver 
        ? "bg-[var(--color-accent-secondary)]" 
        : "bg-[var(--color-background-container)]",
      "border-dashed",
      "shadow-[4px_4px_0px_var(--color-outline-main)]"
    ],
    progress: [
      "bg-[var(--color-background-container)]",
      "shadow-[4px_4px_0px_var(--color-outline-main)]"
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
