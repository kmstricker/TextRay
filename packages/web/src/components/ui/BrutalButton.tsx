/**
 * @file BrutalButton.tsx
 * @description Neobrutalist button component with transform animations,
 * thick borders, and bold styling following the TextRay design system.
 */

import { type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "~/lib/utils";

interface BrutalButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary";
  size?: "default" | "large";
  isLoading?: boolean;
}

/**
 * A Neobrutalist-styled button with transform hover effects and bold styling.
 *
 * @param children - The button content
 * @param variant - The button style variant
 * @param size - The button size
 * @param isLoading - Whether the button is in a loading state
 * @param className - Additional CSS classes
 * @param disabled - Whether the button is disabled
 * @returns JSX.Element The rendered button component
 */
export function BrutalButton({ 
  children, 
  variant = "primary",
  size = "default",
  isLoading = false,
  className,
  disabled,
  ...props 
}: BrutalButtonProps) {
  const baseClasses = [
    "relative",
    "font-[var(--font-sans)]",
    "font-medium",
    "tracking-wide",
    "border-[2px]",
    "border-[var(--color-text-secondary)]",
    "transition-all",
    "duration-150",
    "ease-out",
    "hover:brightness-110",
    "hover:border-[var(--color-text-primary)]",
    "active:brightness-90",
    "focus:outline-none",
    "focus:ring-2",
    "focus:ring-[var(--color-accent-primary)]",
    "disabled:opacity-50",
    "disabled:cursor-not-allowed",
    "disabled:hover:brightness-100",
    "disabled:hover:border-[var(--color-text-secondary)]"
  ];

  const variantClasses = {
    primary: [
      "bg-[var(--color-accent-primary)]",
      "text-[var(--color-background-main)]"
    ],
    secondary: [
      "bg-[var(--color-background-container)]",
      "text-[var(--color-text-primary)]"
    ]
  };

  const sizeClasses = {
    default: ["px-6", "py-3", "text-base"],
    large: ["px-8", "py-4", "text-lg"]
  };

  return (
    <button
      className={cn(
        ...baseClasses,
        ...variantClasses[variant],
        ...sizeClasses[size],
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="flex items-center gap-2">
          <span className="animate-spin">⚡</span>
          PROCESSING...
        </span>
      ) : (
        children
      )}
    </button>
  );
}
