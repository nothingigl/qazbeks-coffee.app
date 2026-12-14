import { useWindowDimensions } from "react-native";

export interface ResponsiveMetrics {
  width: number;
  height: number;
  isPhone: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  /** True for tablet (≥ 768px), laptop, and desktop */
  isWide: boolean;
  /** Centered max content width for standard screens */
  contentMaxWidth: number;
  /** Horizontal page padding */
  paddingX: number;
}

/**
 * Shared responsive breakpoints for phone, tablet, laptop, and desktop:
 * - Phone:   < 640px
 * - Tablet:  640px – 1023px
 * - Desktop: ≥ 1024px (laptops & monitors)
 */
export function useResponsive(): ResponsiveMetrics {
  const { width, height } = useWindowDimensions();

  const isPhone = width < 640;
  const isTablet = width >= 640 && width < 1024;
  const isDesktop = width >= 1024;
  const isWide = width >= 768;

  const contentMaxWidth = isDesktop ? 1100 : isTablet ? 860 : 540;
  const paddingX = isDesktop ? 32 : isTablet ? 24 : 18;

  return {
    width,
    height,
    isPhone,
    isTablet,
    isDesktop,
    isWide,
    contentMaxWidth,
    paddingX,
  };
}
