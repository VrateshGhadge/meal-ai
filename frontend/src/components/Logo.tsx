import type { ImgHTMLAttributes } from "react";

type LogoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  size?: number;
};

export function Logo({ size = 32, className, alt = "MealAI", ...props }: LogoProps) {
  return (
    <img
      src="/mealai_logo.png"
      alt={alt}
      width={size * 4}
      height={size}
      className={className}
      draggable={false}
      {...props}
    />
  );
}