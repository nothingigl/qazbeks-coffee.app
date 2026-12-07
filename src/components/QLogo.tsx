import React from "react";
import Svg, { Ellipse, Path } from "react-native-svg";

interface QLogoProps {
  size?: number;
  color?: string;
  accentColor?: string;
}

/**
 * Minimalist monogram "Q" styled with an inner coffee-bean crease,
 * matching the QAZBEK'S COFFEE brand identity.
 */
export function QLogo({
  size = 44,
  color = "#1E1613",
  accentColor = "#FAF6F0",
}: QLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      {/* Outer serif-inspired coffee bean oval */}
      <Ellipse cx="31" cy="29" rx="19" ry="22" fill={color} />
      {/* Inner S-curve coffee bean split */}
      <Path
        d="M32 10C26.5 17 26.5 23 31 29C35.5 35 35.5 41 30 48"
        stroke={accentColor}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Elegant Q tail */}
      <Path
        d="M36 45C40 49.5 45.5 53.5 53 53C50 57.5 42.5 57 35 51.5"
        fill={color}
      />
      <Path
        d="M35 44C40 49 46 53 53 53"
        stroke={color}
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </Svg>
  );
}
