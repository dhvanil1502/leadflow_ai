"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export interface CityCluster {
  id: string;
  city: string;
  leads: number;
  enriched: number;
  replied: number;
  avgFit: number;
  lat: number;
  lng: number;
  labelSide?: "left" | "right" | "top";
  topIndustries: string[];
  topLead: {
    initials: string;
    name: string;
    company: string;
    status: string;
  };
}

interface LeadMapProps {
  clusters: CityCluster[];
  activeCityId: string;
  onSelectCity: (id: string) => void;
}

interface StateRegion {
  id: string;
  name: string;
  code: string;
  center: [number, number];
  coords: [number, number][];
}

// Conformal Web Mercator projection tuned to India's true aspect ratio in a 960x640 viewport
const VIEW_W = 960;
const VIEW_H = 640;
const CENTER_LNG = 82.6;
const LAT_MAX = 38.4;
const LAT_MIN = 5.4;

function mercY(lat: number): number {
  const rad = (lat * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + rad / 2));
}

const MERC_MAX = mercY(LAT_MAX);
const MERC_MIN = mercY(LAT_MIN);
const MERC_SCALE = VIEW_H / (MERC_MAX - MERC_MIN);

function project(lng: number, lat: number): [number, number] {
  const x = VIEW_W / 2 + (((lng - CENTER_LNG) * Math.PI) / 180) * MERC_SCALE;
  const y = (MERC_MAX - mercY(lat)) * MERC_SCALE;
  return [x, y];
}

function unproject(x: number, y: number): { lat: number; lng: number } {
  const lng = CENTER_LNG + (((x - VIEW_W / 2) / MERC_SCALE) * 180) / Math.PI;
  const my = MERC_MAX - y / MERC_SCALE;
  const lat = ((2 * Math.atan(Math.exp(my)) - Math.PI / 2) * 180) / Math.PI;
  return { lat, lng };
}

// 3-pass deterministic fractal subdivision so shared borders interlock seamlessly with organic cartographic detail
function hashPair(a: [number, number], b: [number, number], level: number): number {
  const s =
    Math.sin(
      a[0] * 127.1 + a[1] * 311.7 + b[0] * 269.5 + b[1] * 183.3 + level * 71.9
    ) * 43758.5453;
  return s - Math.floor(s);
}

function subdivideCanonical(
  p1: [number, number],
  p2: [number, number],
  depth: number
): [number, number][] {
  const reversed = p1[0] > p2[0] || (p1[0] === p2[0] && p1[1] > p2[1]);
  const [a, b] = reversed ? [p2, p1] : [p1, p2];

  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);

  if (depth === 0 || len < 0.24) {
    return [p1, p2];
  }

  const nx = -dy / len;
  const ny = dx / len;
  const r = hashPair(a, b, depth) - 0.5;
  const amp = Math.min(0.16, len * 0.13);
  const mid: [number, number] = [
    (a[0] + b[0]) / 2 + nx * r * amp,
    (a[1] + b[1]) / 2 + ny * r * amp,
  ];

  const left = subdivideCanonical(a, mid, depth - 1);
  const right = subdivideCanonical(mid, b, depth - 1);
  const combined = [...left.slice(0, -1), ...right];
  return reversed ? combined.reverse() : combined;
}

function toDetailedPath(
  coords: [number, number][],
  close = true,
  depth = 3
): string {
  const dense: [number, number][] = [];
  const count = close ? coords.length : coords.length - 1;

  for (let i = 0; i < count; i++) {
    const p1 = coords[i];
    const p2 = coords[(i + 1) % coords.length];
    const sub = subdivideCanonical(p1, p2, depth);
    if (i === 0) dense.push(sub[0]);
    for (let j = 1; j < sub.length; j++) {
      dense.push(sub[j]);
    }
  }

  return (
    dense
      .map(([lng, lat], idx) => {
        const [x, y] = project(lng, lat);
        return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ") + (close ? " Z" : "")
  );
}

// Surrounding South Asian Landmasses extended beyond viewport bounds (no hard clipping box)
const NEIGHBOR_LANDMASSES: { id: string; coords: [number, number][] }[] = [
  // Pakistan, Afghanistan & Iran (West / Northwest)
  {
    id: "west-asia",
    coords: [
      [48.0, 44.0],
      [73.85, 44.0],
      [73.85, 37.05],
      [72.72, 36.68],
      [72.55, 35.85],
      [74.35, 35.1],
      [73.85, 34.82],
      [73.52, 34.18],
      [73.75, 33.45],
      [73.65, 32.75],
      [74.65, 32.68],
      [74.55, 31.45],
      [73.92, 30.15],
      [72.65, 29.02],
      [70.55, 27.95],
      [69.52, 26.85],
      [70.25, 25.75],
      [71.1, 24.65],
      [68.88, 24.3],
      [68.2, 23.68],
      [67.05, 24.85],
      [64.2, 25.25],
      [59.5, 25.35],
      [56.2, 26.8],
      [48.0, 29.5],
    ],
  },
  // China & Tibetan Plateau (North / Northeast)
  {
    id: "tibet-china",
    coords: [
      [73.85, 44.0],
      [115.0, 44.0],
      [115.0, 21.5],
      [105.0, 22.0],
      [98.8, 25.2],
      [97.42, 28.05],
      [97.15, 28.75],
      [96.35, 29.42],
      [95.65, 29.28],
      [94.45, 28.78],
      [93.15, 28.28],
      [92.15, 27.92],
      [91.62, 27.62],
      [88.92, 27.35],
      [88.62, 28.08],
      [88.22, 27.95],
      [88.08, 27.2],
      [85.2, 27.85],
      [81.02, 30.18],
      [80.15, 30.65],
      [79.02, 31.35],
      [79.08, 32.25],
      [79.42, 32.95],
      [79.82, 33.75],
      [80.32, 34.35],
      [80.58, 35.15],
      [80.35, 35.85],
      [79.58, 36.15],
      [78.65, 35.92],
      [77.82, 35.55],
      [77.22, 36.18],
      [76.12, 36.82],
      [74.92, 37.09],
      [73.85, 37.05],
    ],
  },
  // Nepal
  {
    id: "nepal",
    coords: [
      [80.25, 29.05],
      [81.02, 30.18],
      [85.2, 27.85],
      [88.08, 27.2],
      [88.1, 26.7],
      [87.2, 26.42],
      [85.2, 26.85],
      [83.4, 27.55],
      [81.6, 28.15],
    ],
  },
  // Bhutan
  {
    id: "bhutan",
    coords: [
      [88.88, 26.85],
      [88.92, 27.35],
      [91.62, 27.62],
      [91.62, 26.9],
      [90.3, 26.82],
    ],
  },
  // Bangladesh
  {
    id: "bangladesh",
    coords: [
      [88.55, 26.25],
      [89.82, 26.05],
      [90.0, 25.3],
      [92.35, 25.1],
      [91.25, 24.25],
      [91.3, 23.15],
      [91.85, 23.95],
      [92.25, 23.75],
      [92.4, 22.15],
      [91.8, 21.55],
      [90.2, 21.85],
      [88.95, 21.75],
      [88.65, 23.3],
      [88.85, 24.55],
      [88.35, 25.35],
    ],
  },
  // Myanmar & Southeast Asia (East)
  {
    id: "myanmar",
    coords: [
      [97.42, 28.05],
      [98.8, 25.2],
      [105.0, 22.0],
      [115.0, 21.5],
      [115.0, 6.0],
      [99.5, 8.0],
      [98.2, 13.5],
      [96.5, 16.4],
      [94.3, 16.0],
      [93.2, 19.6],
      [92.4, 22.15],
      [93.15, 22.05],
      [93.5, 23.95],
      [94.55, 24.45],
      [94.85, 25.6],
      [95.35, 26.65],
      [96.1, 27.0],
      [96.75, 27.35],
    ],
  },
];

// Official Survey of India Outer Boundary (Full J&K, Ladakh + Aksai Chin, Full Arunachal Pradesh)
const INDIA_OUTLINE: [number, number][] = [
  [73.65, 32.75],
  [73.75, 33.45],
  [73.52, 34.18],
  [73.85, 34.82],
  [74.35, 35.1],
  [72.55, 35.85],
  [72.72, 36.68],
  [73.85, 37.05],
  [74.92, 37.09],
  [76.12, 36.82],
  [77.22, 36.18],
  [77.82, 35.55],
  // Aksai Chin
  [78.65, 35.92],
  [79.58, 36.15],
  [80.35, 35.85],
  [80.58, 35.15],
  [80.32, 34.35],
  [79.82, 33.75],
  [79.42, 32.95],
  [79.08, 32.25],
  // Himachal & Uttarakhand
  [79.02, 31.35],
  [80.15, 30.65],
  [81.02, 30.18],
  [80.25, 29.05],
  // UP & Bihar (Nepal Border)
  [81.6, 28.15],
  [83.4, 27.55],
  [85.2, 26.85],
  [87.2, 26.42],
  [88.1, 26.7],
  // Sikkim
  [88.08, 27.2],
  [88.22, 27.95],
  [88.62, 28.08],
  [88.92, 27.35],
  [88.88, 26.85],
  // Bhutan Border
  [90.3, 26.82],
  [91.62, 26.9],
  // Full Arunachal Pradesh
  [91.62, 27.62],
  [92.15, 27.92],
  [93.15, 28.28],
  [94.45, 28.78],
  [95.65, 29.28],
  [96.35, 29.42],
  [97.15, 28.75],
  [97.42, 28.05],
  [96.75, 27.35],
  // Northeast States
  [96.1, 27.0],
  [95.35, 26.65],
  [94.85, 25.6],
  [94.55, 24.45],
  [93.5, 23.95],
  [93.15, 22.05],
  [92.4, 22.15],
  [92.25, 23.75],
  [91.85, 23.95],
  [91.3, 23.15],
  [91.25, 24.25],
  [92.35, 25.1],
  [90.0, 25.3],
  [89.82, 26.05],
  // West Bengal & Sundarbans
  [88.55, 26.25],
  [88.35, 25.35],
  [88.85, 24.55],
  [88.65, 23.3],
  [88.95, 21.75],
  // East Coast (Odisha, AP, TN)
  [87.55, 21.6],
  [86.68, 20.32],
  [85.82, 19.8],
  [84.9, 19.25],
  [83.3, 17.68],
  [82.25, 16.95],
  [81.15, 16.18],
  [80.25, 15.55],
  [80.12, 14.45],
  [80.28, 13.08],
  [79.82, 11.94],
  [79.85, 10.3],
  [79.32, 9.28],
  [78.2, 8.75],
  [77.55, 8.08],
  // West Coast (Kerala, Karnataka, Goa, Maharashtra)
  [76.95, 8.5],
  [76.26, 9.93],
  [75.78, 11.25],
  [74.85, 12.88],
  [74.15, 14.75],
  [73.8, 15.45],
  [73.32, 17.0],
  [72.85, 19.05],
  [72.78, 20.32],
  // Gujarat Peninsulas (Khambhat, Kathiawar, Kutch)
  [72.88, 21.65],
  [72.58, 22.28],
  [72.18, 21.62],
  [71.45, 21.02],
  [70.45, 20.88],
  [69.65, 21.55],
  [69.02, 22.25],
  [70.35, 22.82],
  [69.05, 22.88],
  [68.2, 23.68],
  [68.88, 24.3],
  [71.1, 24.65],
  // Western Border (Rajasthan & Punjab)
  [70.25, 25.75],
  [69.52, 26.85],
  [70.55, 27.95],
  [72.65, 29.02],
  [73.92, 30.15],
  [74.55, 31.45],
  [74.65, 32.68],
];

// All 28 States + UTs with Shared Interlocking Coordinates & Centroids
const INDIAN_STATES: StateRegion[] = [
  {
    id: "jk",
    name: "Jammu & Kashmir",
    code: "JK",
    center: [74.9, 33.8],
    coords: [
      [73.65, 32.75],
      [73.75, 33.45],
      [73.52, 34.18],
      [73.85, 34.82],
      [74.35, 35.1],
      [75.48, 34.28],
      [75.85, 33.65],
      [76.25, 33.15],
      [76.65, 32.85],
      [75.65, 32.95],
      [74.65, 32.68],
    ],
  },
  {
    id: "ladakh",
    name: "Ladakh (incl. Aksai Chin)",
    code: "LA",
    center: [77.6, 34.8],
    coords: [
      [74.35, 35.1],
      [72.55, 35.85],
      [72.72, 36.68],
      [73.85, 37.05],
      [74.92, 37.09],
      [76.12, 36.82],
      [77.22, 36.18],
      [77.82, 35.55],
      [78.65, 35.92],
      [79.58, 36.15],
      [80.35, 35.85],
      [80.58, 35.15],
      [80.32, 34.35],
      [79.82, 33.75],
      [79.42, 32.95],
      [79.08, 32.25],
      [78.85, 32.15],
      [76.65, 32.85],
      [76.25, 33.15],
      [75.85, 33.65],
      [75.48, 34.28],
    ],
  },
  {
    id: "hp",
    name: "Himachal Pradesh",
    code: "HP",
    center: [77.1, 31.9],
    coords: [
      [75.65, 32.95],
      [76.65, 32.85],
      [78.85, 32.15],
      [79.02, 31.35],
      [77.85, 31.15],
      [77.55, 30.35],
      [76.78, 30.73],
      [76.35, 30.85],
      [75.65, 31.95],
    ],
  },
  {
    id: "uk",
    name: "Uttarakhand",
    code: "UK",
    center: [79.1, 30.1],
    coords: [
      [77.85, 31.15],
      [79.02, 31.35],
      [80.15, 30.65],
      [81.02, 30.18],
      [80.25, 29.05],
      [79.55, 28.85],
      [78.15, 29.65],
      [77.55, 30.35],
    ],
  },
  {
    id: "pb",
    name: "Punjab",
    code: "PB",
    center: [75.3, 31.1],
    coords: [
      [74.65, 32.68],
      [75.65, 32.95],
      [75.65, 31.95],
      [76.35, 30.85],
      [76.78, 30.73],
      [76.45, 29.85],
      [75.15, 29.75],
      [73.92, 30.15],
      [74.55, 31.45],
    ],
  },
  {
    id: "hr",
    name: "Haryana",
    code: "HR",
    center: [76.1, 29.2],
    coords: [
      [76.78, 30.73],
      [77.55, 30.35],
      [77.45, 29.15],
      [77.32, 28.88],
      [76.85, 28.88],
      [76.85, 28.42],
      [77.32, 28.42],
      [77.45, 28.05],
      [76.65, 27.85],
      [75.95, 28.15],
      [74.75, 29.25],
      [75.15, 29.75],
      [76.45, 29.85],
    ],
  },
  {
    id: "dl",
    name: "Delhi NCR",
    code: "DL",
    center: [77.1, 28.65],
    coords: [
      [76.85, 28.88],
      [77.32, 28.88],
      [77.32, 28.42],
      [76.85, 28.42],
    ],
  },
  {
    id: "rj",
    name: "Rajasthan",
    code: "RJ",
    center: [73.8, 26.8],
    coords: [
      [73.92, 30.15],
      [74.75, 29.25],
      [75.95, 28.15],
      [76.65, 27.85],
      [77.65, 27.55],
      [77.85, 26.65],
      [76.55, 25.45],
      [76.65, 24.45],
      [75.35, 24.35],
      [74.45, 23.35],
      [73.35, 23.85],
      [72.25, 24.35],
      [71.1, 24.65],
      [70.25, 25.75],
      [69.52, 26.85],
      [70.55, 27.95],
      [72.65, 29.02],
    ],
  },
  {
    id: "gj",
    name: "Gujarat",
    code: "GJ",
    center: [71.6, 22.8],
    coords: [
      [68.2, 23.68],
      [68.88, 24.3],
      [71.1, 24.65],
      [72.25, 24.35],
      [73.35, 23.85],
      [74.45, 23.35],
      [74.35, 22.15],
      [73.75, 21.35],
      [72.78, 20.32],
      [72.88, 21.65],
      [72.58, 22.28],
      [72.18, 21.62],
      [71.45, 21.02],
      [70.45, 20.88],
      [69.65, 21.55],
      [69.02, 22.25],
      [70.35, 22.82],
      [69.05, 22.88],
    ],
  },
  {
    id: "up",
    name: "Uttar Pradesh",
    code: "UP",
    center: [80.6, 26.9],
    coords: [
      [77.55, 30.35],
      [78.15, 29.65],
      [79.55, 28.85],
      [80.25, 29.05],
      [81.6, 28.15],
      [83.4, 27.55],
      [84.35, 26.85],
      [84.15, 25.35],
      [83.25, 24.15],
      [82.15, 24.85],
      [79.65, 25.15],
      [78.45, 24.35],
      [78.15, 25.25],
      [77.85, 26.65],
      [77.65, 27.55],
      [77.45, 28.05],
      [77.32, 28.42],
      [77.32, 28.88],
      [77.45, 29.15],
    ],
  },
  {
    id: "mp",
    name: "Madhya Pradesh",
    code: "MP",
    center: [77.8, 23.4],
    coords: [
      [74.45, 23.35],
      [75.35, 24.35],
      [76.65, 24.45],
      [76.55, 25.45],
      [77.85, 26.65],
      [78.15, 25.25],
      [78.45, 24.35],
      [79.65, 25.15],
      [82.15, 24.85],
      [82.65, 23.85],
      [81.85, 22.85],
      [80.55, 21.25],
      [78.65, 21.45],
      [75.85, 21.45],
      [74.35, 22.15],
    ],
  },
  {
    id: "cg",
    name: "Chhattisgarh",
    code: "CG",
    center: [82.0, 21.2],
    coords: [
      [82.15, 24.85],
      [83.25, 24.15],
      [83.95, 23.55],
      [84.15, 21.85],
      [82.45, 19.65],
      [81.45, 17.85],
      [80.65, 18.65],
      [80.55, 21.25],
      [81.85, 22.85],
      [82.65, 23.85],
    ],
  },
  {
    id: "br",
    name: "Bihar",
    code: "BR",
    center: [85.8, 25.7],
    coords: [
      [84.35, 26.85],
      [85.2, 26.85],
      [87.2, 26.42],
      [88.1, 26.7],
      [87.85, 24.85],
      [85.45, 24.55],
      [83.65, 24.65],
      [84.15, 25.35],
    ],
  },
  {
    id: "jh",
    name: "Jharkhand",
    code: "JH",
    center: [85.4, 23.5],
    coords: [
      [83.65, 24.65],
      [85.45, 24.55],
      [87.85, 24.85],
      [86.95, 22.45],
      [85.25, 22.15],
      [84.15, 21.85],
      [83.95, 23.55],
      [83.25, 24.15],
    ],
  },
  {
    id: "sk",
    name: "Sikkim",
    code: "SK",
    center: [88.5, 27.5],
    coords: [
      [88.1, 26.7],
      [88.08, 27.2],
      [88.22, 27.95],
      [88.62, 28.08],
      [88.92, 27.35],
      [88.88, 26.85],
    ],
  },
  {
    id: "wb",
    name: "West Bengal",
    code: "WB",
    center: [87.9, 23.4],
    coords: [
      [88.1, 26.7],
      [88.88, 26.85],
      [89.82, 26.05],
      [88.55, 26.25],
      [88.35, 25.35],
      [88.85, 24.55],
      [88.65, 23.3],
      [88.95, 21.75],
      [87.55, 21.6],
      [86.95, 22.45],
      [87.85, 24.85],
    ],
  },
  {
    id: "od",
    name: "Odisha",
    code: "OD",
    center: [84.6, 20.3],
    coords: [
      [84.15, 21.85],
      [85.25, 22.15],
      [86.95, 22.45],
      [87.55, 21.6],
      [86.68, 20.32],
      [85.82, 19.8],
      [84.9, 19.25],
      [82.85, 18.25],
      [81.45, 17.85],
      [82.45, 19.65],
    ],
  },
  {
    id: "mh",
    name: "Maharashtra",
    code: "MH",
    center: [76.4, 19.4],
    coords: [
      [72.78, 20.32],
      [73.75, 21.35],
      [75.85, 21.45],
      [78.65, 21.45],
      [80.55, 21.25],
      [80.65, 18.65],
      [78.85, 18.75],
      [77.35, 17.85],
      [74.45, 16.45],
      [73.68, 15.75],
      [73.32, 17.0],
      [72.85, 19.05],
    ],
  },
  {
    id: "ga",
    name: "Goa",
    code: "GA",
    center: [74.0, 15.4],
    coords: [
      [73.68, 15.75],
      [74.25, 15.55],
      [74.15, 14.85],
      [73.8, 15.45],
    ],
  },
  {
    id: "tg",
    name: "Telangana",
    code: "TG",
    center: [79.1, 17.7],
    coords: [
      [77.35, 17.85],
      [78.85, 18.75],
      [80.65, 18.65],
      [81.45, 17.85],
      [80.15, 16.45],
      [77.75, 16.05],
    ],
  },
  {
    id: "ap",
    name: "Andhra Pradesh",
    code: "AP",
    center: [79.7, 15.6],
    coords: [
      [77.75, 16.05],
      [80.15, 16.45],
      [81.45, 17.85],
      [82.85, 18.25],
      [84.9, 19.25],
      [83.3, 17.68],
      [82.25, 16.95],
      [81.15, 16.18],
      [80.25, 15.55],
      [80.12, 14.45],
      [80.28, 13.45],
      [78.55, 13.75],
      [77.25, 14.65],
    ],
  },
  {
    id: "ka",
    name: "Karnataka",
    code: "KA",
    center: [75.8, 14.8],
    coords: [
      [74.45, 16.45],
      [77.35, 17.85],
      [77.75, 16.05],
      [77.25, 14.65],
      [78.55, 13.75],
      [77.65, 12.15],
      [76.25, 11.65],
      [74.85, 12.88],
      [74.15, 14.85],
      [74.25, 15.55],
      [73.68, 15.75],
    ],
  },
  {
    id: "kl",
    name: "Kerala",
    code: "KL",
    center: [76.4, 10.6],
    coords: [
      [74.85, 12.88],
      [76.25, 11.65],
      [76.85, 10.15],
      [77.55, 8.08],
      [76.95, 8.5],
      [76.26, 9.93],
      [75.78, 11.25],
    ],
  },
  {
    id: "tn",
    name: "Tamil Nadu",
    code: "TN",
    center: [78.4, 11.1],
    coords: [
      [76.25, 11.65],
      [77.65, 12.15],
      [78.55, 13.75],
      [80.28, 13.45],
      [80.28, 13.08],
      [79.82, 11.94],
      [79.85, 10.3],
      [79.32, 9.28],
      [78.2, 8.75],
      [77.55, 8.08],
      [76.85, 10.15],
    ],
  },
  {
    id: "ar",
    name: "Arunachal Pradesh",
    code: "AR",
    center: [94.8, 28.2],
    coords: [
      [91.62, 26.9],
      [91.62, 27.62],
      [92.15, 27.92],
      [93.15, 28.28],
      [94.45, 28.78],
      [95.65, 29.28],
      [96.35, 29.42],
      [97.15, 28.75],
      [97.42, 28.05],
      [96.75, 27.35],
      [95.65, 27.75],
      [93.65, 27.15],
    ],
  },
  {
    id: "as",
    name: "Assam",
    code: "AS",
    center: [92.8, 26.3],
    coords: [
      [89.82, 26.05],
      [90.3, 26.82],
      [91.62, 26.9],
      [93.65, 27.15],
      [95.65, 27.75],
      [96.1, 27.0],
      [94.85, 26.55],
      [93.65, 25.95],
      [92.85, 24.75],
      [92.35, 25.1],
      [92.45, 25.75],
      [90.05, 25.85],
    ],
  },
  {
    id: "ml",
    name: "Meghalaya",
    code: "ML",
    center: [91.3, 25.5],
    coords: [
      [90.05, 25.85],
      [92.45, 25.75],
      [92.35, 25.1],
      [90.0, 25.3],
    ],
  },
  {
    id: "nl",
    name: "Nagaland",
    code: "NL",
    center: [94.5, 26.1],
    coords: [
      [93.65, 25.95],
      [94.85, 26.55],
      [96.1, 27.0],
      [95.35, 26.65],
      [94.85, 25.6],
      [93.75, 25.55],
    ],
  },
  {
    id: "mn",
    name: "Manipur",
    code: "MN",
    center: [93.9, 24.7],
    coords: [
      [93.15, 25.45],
      [93.75, 25.55],
      [94.85, 25.6],
      [94.55, 24.45],
      [93.5, 23.95],
      [93.05, 24.35],
    ],
  },
  {
    id: "mz",
    name: "Mizoram",
    code: "MZ",
    center: [92.8, 23.3],
    coords: [
      [92.25, 23.75],
      [93.05, 24.35],
      [93.5, 23.95],
      [93.15, 22.05],
      [92.4, 22.15],
    ],
  },
  {
    id: "tr",
    name: "Tripura",
    code: "TR",
    center: [91.7, 23.8],
    coords: [
      [91.25, 24.25],
      [92.35, 25.1],
      [92.25, 23.75],
      [91.85, 23.95],
      [91.3, 23.15],
    ],
  },
];

const CITY_TO_STATE: Record<string, string> = {
  delhi: "dl",
  mumbai: "mh",
  pune: "mh",
  hyderabad: "tg",
  bengaluru: "ka",
  chennai: "tn",
};

// Detailed Hydrographic Network (10 Major Rivers)
const MAJOR_RIVERS: { name: string; coords: [number, number][] }[] = [
  {
    name: "Indus",
    coords: [
      [79.4, 32.8],
      [77.5, 34.1],
      [75.6, 35.4],
      [73.2, 35.6],
    ],
  },
  {
    name: "Satluj",
    coords: [
      [78.6, 31.8],
      [76.8, 31.3],
      [75.1, 30.9],
      [74.1, 30.3],
    ],
  },
  {
    name: "Ganga",
    coords: [
      [78.9, 30.8],
      [78.2, 28.5],
      [80.3, 26.5],
      [81.8, 25.4],
      [85.1, 25.6],
      [87.8, 24.9],
      [88.6, 22.2],
    ],
  },
  {
    name: "Yamuna",
    coords: [
      [78.4, 30.9],
      [77.2, 28.6],
      [78.0, 27.2],
      [81.8, 25.4],
    ],
  },
  {
    name: "Brahmaputra",
    coords: [
      [95.5, 28.2],
      [94.2, 27.1],
      [91.7, 26.2],
      [89.9, 25.6],
    ],
  },
  {
    name: "Narmada",
    coords: [
      [81.7, 22.7],
      [78.5, 22.8],
      [75.8, 22.2],
      [72.7, 21.7],
    ],
  },
  {
    name: "Mahanadi",
    coords: [
      [81.9, 20.3],
      [83.1, 21.5],
      [85.1, 20.5],
      [86.6, 20.3],
    ],
  },
  {
    name: "Godavari",
    coords: [
      [73.7, 19.9],
      [76.8, 19.2],
      [79.6, 18.6],
      [82.2, 16.8],
    ],
  },
  {
    name: "Krishna",
    coords: [
      [73.8, 17.9],
      [76.5, 16.4],
      [79.2, 16.2],
      [81.0, 15.8],
    ],
  },
  {
    name: "Kaveri",
    coords: [
      [75.8, 12.4],
      [77.6, 11.8],
      [79.8, 11.1],
    ],
  },
];

// Topographic Mountain Ridges (Himalayas, Karakoram, Aravalli, Western & Eastern Ghats)
const MOUNTAIN_RIDGES: [number, number][][] = [
  [
    [74.0, 35.9],
    [76.3, 35.2],
    [78.2, 34.4],
    [79.9, 34.8],
  ],
  [
    [76.6, 32.4],
    [78.4, 31.3],
    [80.2, 30.2],
  ],
  [
    [91.9, 27.5],
    [93.6, 28.1],
    [95.4, 28.8],
    [96.8, 28.2],
  ],
  [
    [72.6, 24.8],
    [74.2, 26.2],
    [76.1, 27.6],
  ],
  [
    [73.5, 19.2],
    [74.2, 16.5],
    [75.4, 13.4],
    [76.7, 10.6],
  ],
];

// Secondary Tier-2 Satellite City Nodes for Rich Cartographic Context
const SATELLITE_CITIES: { name: string; lng: number; lat: number }[] = [
  { name: "Srinagar", lng: 74.79, lat: 34.08 },
  { name: "Leh", lng: 77.58, lat: 34.15 },
  { name: "Chandigarh", lng: 76.78, lat: 30.73 },
  { name: "Jaipur", lng: 75.78, lat: 26.91 },
  { name: "Lucknow", lng: 80.94, lat: 26.84 },
  { name: "Ahmedabad", lng: 72.57, lat: 23.02 },
  { name: "Bhopal", lng: 77.41, lat: 23.25 },
  { name: "Kolkata", lng: 88.36, lat: 22.57 },
  { name: "Raipur", lng: 81.63, lat: 21.25 },
  { name: "Nagpur", lng: 79.08, lat: 21.14 },
  { name: "Visakhapatnam", lng: 83.21, lat: 17.68 },
  { name: "Kochi", lng: 76.26, lat: 9.93 },
  { name: "Guwahati", lng: 91.73, lat: 26.14 },
  { name: "Itanagar", lng: 93.61, lat: 27.08 },
];

// Sri Lanka + Detailed Andaman & Nicobar Islands
const ISLANDS: [number, number][][] = [
  [
    [79.8, 9.7],
    [81.1, 8.9],
    [81.85, 7.4],
    [80.8, 6.0],
    [79.8, 6.8],
    [79.75, 8.4],
  ],
  [
    [92.75, 13.65],
    [93.05, 13.55],
    [92.92, 12.6],
    [92.65, 12.68],
  ],
  [
    [92.62, 12.45],
    [92.92, 12.4],
    [92.82, 11.55],
    [92.55, 11.62],
  ],
  [
    [92.42, 10.95],
    [92.68, 10.9],
    [92.6, 10.52],
    [92.36, 10.58],
  ],
  [
    [92.72, 9.25],
    [92.88, 9.22],
    [92.85, 9.05],
    [92.7, 9.08],
  ],
  [
    [93.62, 8.2],
    [93.92, 8.12],
    [93.85, 6.8],
    [93.56, 6.9],
  ],
];

const LAKSHADWEEP: [number, number][] = [
  [72.18, 11.55],
  [72.65, 10.85],
  [72.95, 10.12],
  [73.02, 8.28],
];

export default function LeadMap({
  clusters,
  activeCityId,
  onSelectCity,
}: LeadMapProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [expanded, setExpanded] = useState(false);
  const [hoveredState, setHoveredState] = useState<StateRegion | null>(null);
  const [cursorGeo, setCursorGeo] = useState<{ lat: number; lng: number }>({
    lat: 12.97,
    lng: 77.59,
  });

  // Live Toggleable GIS Layers
  const [layers, setLayers] = useState({
    arcs3d: true,
    heatmap: true,
    terrain: true,
    cities: true,
    borders: true,
  });

  const activeCluster =
    clusters.find((c) => c.id === activeCityId) || clusters[0];
  const activeStateId = CITY_TO_STATE[activeCityId] || "";

  // Precompute ultra-detailed organic SVG paths
  const neighborPaths = useMemo(
    () =>
      NEIGHBOR_LANDMASSES.map((n) => ({
        id: n.id,
        d: toDetailedPath(n.coords, true, 2),
      })),
    []
  );

  const indiaOutlinePath = useMemo(
    () => toDetailedPath(INDIA_OUTLINE, true, 3),
    []
  );

  const statePaths = useMemo(
    () =>
      INDIAN_STATES.map((st) => ({
        ...st,
        d: toDetailedPath(st.coords, true, 3),
      })),
    []
  );

  const riverPaths = useMemo(
    () =>
      MAJOR_RIVERS.map((r) => ({
        name: r.name,
        d: toDetailedPath(r.coords, false, 2),
      })),
    []
  );

  const ridgePaths = useMemo(
    () => MOUNTAIN_RIDGES.map((r) => toDetailedPath(r, false, 2)),
    []
  );

  const islandPaths = useMemo(
    () => ISLANDS.map((isl) => toDetailedPath(isl, true, 2)),
    []
  );

  // Compute 3D elevated arcs + ground-projected shadows + animated arrow timings
  const arcs3D = useMemo(() => {
    if (!activeCluster) return [];
    const [x1, y1] = project(activeCluster.lng, activeCluster.lat);

    return clusters
      .filter((c) => c.id !== activeCluster.id)
      .map((target, idx) => {
        const [x2, y2] = project(target.lng, target.lat);
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const dist = Math.hypot(x2 - x1, y2 - y1) || 1;

        // 3D vertical lift above map plane creates an elevated parabolic flight path
        const lift = Math.min(115, Math.max(38, dist * 0.42));
        const sideways = (x2 >= x1 ? 1 : -1) * Math.min(26, dist * 0.08);
        const cx = mx + sideways;
        const cy = my - lift;

        // Subtle ground shadow directly beneath the elevated 3D arc
        const shadowCx = mx + sideways * 0.35;
        const shadowCy = my + Math.min(18, dist * 0.05);

        const duration = +(2.1 + (dist / 220) * 1.4).toFixed(2);
        const delay = +(idx * 0.35).toFixed(2);

        return {
          id: `${activeCluster.id}-${target.id}`,
          arcPath: `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(
            1
          )},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`,
          shadowPath: `M${x1.toFixed(1)},${y1.toFixed(1)} Q${shadowCx.toFixed(
            1
          )},${shadowCy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`,
          duration: `${duration}s`,
          begin: `${delay}s`,
        };
      });
  }, [activeCluster, clusters]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    setDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    const relY = ((e.clientY - rect.top) / rect.height) * VIEW_H;
    setCursorGeo(unproject(relX, relY));

    if (!dragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => setDragging(false);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    setZoom((z) => Math.min(2.8, Math.max(0.9, +(z + delta).toFixed(2))));
  };

  const handleZoomIn = () =>
    setZoom((z) => Math.min(2.8, +(z + 0.25).toFixed(2)));
  const handleZoomOut = () =>
    setZoom((z) => Math.max(0.9, +(z - 0.25).toFixed(2)));
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const toggleLayer = (key: keyof typeof layers) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const tropicY = project(82.6, 23.436)[1];

  return (
    <div className="space-y-3">
      {/* Quick-Jump City Pills + GIS Layer Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {clusters.map((c) => {
            const active = c.id === activeCityId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCity(c.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                  active
                    ? "bg-[#6366F1] text-white border-indigo-400 shadow-sm shadow-indigo-500/40"
                    : "bg-[#0B0F1A] text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700"
                }`}
              >
                {c.city}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {(
            [
              ["arcs3d", "3D Arrows"],
              ["heatmap", "Glow"],
              ["terrain", "Rivers & Peaks"],
              ["cities", "Cities"],
              ["borders", "States"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => toggleLayer(key)}
              className={`px-2 py-1 rounded-md border transition ${
                layers[key]
                  ? "bg-indigo-500/15 text-indigo-300 border-indigo-500/35"
                  : "bg-[#0B0F1A] text-slate-500 border-slate-800/80"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Deep-Dark Ultra-Detailed 3D Cartographic Viewport */}
      <div
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className={`relative ${
          expanded ? "h-[640px]" : "h-[490px]"
        } rounded-xl bg-[#070B14] border border-slate-800 overflow-hidden select-none transition-all duration-200 ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <style>{`
          @keyframes arcFlow {
            to {
              stroke-dashoffset: -28;
            }
          }
          .arc-energy-line {
            stroke-dasharray: 6 8;
            animation: arcFlow 1.3s linear infinite;
          }
        `}</style>

        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "center center",
          }}
          className="relative w-full h-full flex items-center justify-center transition-transform duration-150 ease-out"
        >
          <div className="relative h-full aspect-[960/640] max-w-full">
            <svg viewBox="0 0 960 640" className="w-full h-full">
              <defs>
                {/* Dark Midnight Surface & Ocean Gradients */}
                <linearGradient id="indiaDarkPlate" x1="0" y1="0" x2="0.15" y2="1">
                  <stop offset="0%" stopColor="#1E2B42" />
                  <stop offset="50%" stopColor="#162034" />
                  <stop offset="100%" stopColor="#101829" />
                </linearGradient>

                <radialGradient id="oceanDepth" cx="50%" cy="52%" r="58%">
                  <stop offset="0%" stopColor="#1E1B4B" stopOpacity="0.34" />
                  <stop offset="60%" stopColor="#09101F" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#070B14" stopOpacity="0" />
                </radialGradient>

                <radialGradient id="heatIndigo" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#6366F1" stopOpacity="0.52" />
                  <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
                </radialGradient>

                <radialGradient id="heatCyan" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
                </radialGradient>

                {/* Glowing 3D Arc Stroke Gradient */}
                <linearGradient id="arc3dGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#22D3EE" />
                  <stop offset="50%" stopColor="#818CF8" />
                  <stop offset="100%" stopColor="#6366F1" />
                </linearGradient>

                {/* Edge Vignette to seamlessly fade surrounding continents into #070B14 */}
                <radialGradient id="edgeVignette" cx="50%" cy="50%" r="65%">
                  <stop offset="68%" stopColor="#070B14" stopOpacity="0" />
                  <stop offset="100%" stopColor="#070B14" stopOpacity="0.95" />
                </radialGradient>

                {/* Crisp Neon Coastal & 3D Arrow Glow Filters */}
                <filter
                  id="indiaReliefGlow"
                  x="-15%"
                  y="-15%"
                  width="130%"
                  height="130%"
                >
                  <feDropShadow
                    dx="0"
                    dy="0"
                    stdDeviation="7"
                    floodColor="#38BDF8"
                    floodOpacity="0.2"
                  />
                  <feDropShadow
                    dx="0"
                    dy="9"
                    stdDeviation="11"
                    floodColor="#020617"
                    floodOpacity="0.95"
                  />
                </filter>

                <filter
                  id="arrowGlow"
                  x="-60%"
                  y="-60%"
                  width="220%"
                  height="220%"
                >
                  <feGaussianBlur stdDeviation="2.4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Deep Dark Ocean Backdrop */}
              <rect width="960" height="640" fill="#070B14" />
              <rect width="960" height="640" fill="url(#oceanDepth)" />

              {/* Surrounding Neighboring Continents (Full-Bleed, Subtle Dark Slate) */}
              <g
                fill="#0D1322"
                stroke="#1B253A"
                strokeWidth="0.75"
                strokeLinejoin="round"
              >
                {neighborPaths.map((nb) => (
                  <path key={nb.id} d={nb.d} />
                ))}
              </g>

              {/* Latitude & Longitude Coordinate Graticule */}
              <g stroke="#1E293B" strokeWidth="0.65" opacity="0.48">
                {[64, 70, 76, 82, 88, 94, 100].map((lng) => {
                  const [x] = project(lng, 20);
                  return (
                    <g key={lng}>
                      <line x1={x} y1={0} x2={x} y2={640} />
                      <text
                        x={x + 3}
                        y={12}
                        fill="#475569"
                        fontSize="7.5"
                        stroke="none"
                      >
                        {lng}°E
                      </text>
                    </g>
                  );
                })}
                {[8, 14, 20, 26, 32, 36].map((lat) => {
                  const [, y] = project(82.6, lat);
                  return (
                    <g key={lat}>
                      <line x1={0} y1={y} x2={960} y2={y} />
                      <text
                        x={6}
                        y={y - 3}
                        fill="#475569"
                        fontSize="7.5"
                        stroke="none"
                      >
                        {lat}°N
                      </text>
                    </g>
                  );
                })}
              </g>

              {/* Tropic of Cancer (23.5°N) */}
              <line
                x1={0}
                y1={tropicY}
                x2={960}
                y2={tropicY}
                stroke="#334155"
                strokeWidth="0.75"
                strokeDasharray="3 5"
                opacity="0.55"
              />
              <text
                x={26}
                y={tropicY - 4}
                fill="#475569"
                fontSize="7"
                letterSpacing="1.6"
              >
                TROPIC OF CANCER 23.5°N
              </text>

              {/* Bathymetric Coastal Shelf Halo */}
              <path
                d={indiaOutlinePath}
                fill="none"
                stroke="#1E3A5F"
                strokeWidth="13"
                strokeLinejoin="round"
                opacity="0.24"
              />
              <path
                d={indiaOutlinePath}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="4.5"
                strokeLinejoin="round"
                opacity="0.16"
              />

              {/* 3D Extruded Relief Plate Depth Layers beneath India */}
              <path
                d={indiaOutlinePath}
                transform="translate(0, 5.5)"
                fill="#060A13"
                stroke="#0F172A"
                strokeWidth="1"
              />
              <path
                d={indiaOutlinePath}
                transform="translate(0, 3)"
                fill="#101A2E"
                stroke="#23324D"
                strokeWidth="1"
              />

              {/* Official Base Landmass of India (Full J&K, Aksai Chin, Arunachal Pradesh) */}
              <path
                d={indiaOutlinePath}
                fill="url(#indiaDarkPlate)"
                stroke="#5F79A1"
                strokeWidth="1.35"
                strokeLinejoin="round"
                filter="url(#indiaReliefGlow)"
              />

              {/* All 28 Interactive States + UTs */}
              {layers.borders &&
                statePaths.map((st) => {
                  const isActiveState = st.id === activeStateId;
                  const isHovered = hoveredState?.id === st.id;
                  const [cx, cy] = project(st.center[0], st.center[1]);
                  return (
                    <g key={st.id}>
                      <path
                        d={st.d}
                        onMouseEnter={() => setHoveredState(st)}
                        onMouseLeave={() => setHoveredState(null)}
                        fill={
                          isActiveState
                            ? "#6366F1"
                            : isHovered
                            ? "#38BDF8"
                            : "transparent"
                        }
                        fillOpacity={isActiveState ? 0.24 : isHovered ? 0.14 : 0}
                        stroke={
                          isActiveState
                            ? "#818CF8"
                            : isHovered
                            ? "#38BDF8"
                            : "#344666"
                        }
                        strokeWidth={isActiveState || isHovered ? 1.15 : 0.72}
                        strokeLinejoin="round"
                        className="transition-colors duration-150 cursor-pointer"
                      />
                      {/* Subtle State Micro-Code */}
                      {zoom >= 1.15 && (
                        <text
                          x={cx}
                          y={cy}
                          textAnchor="middle"
                          fill={isActiveState ? "#C7D2FE" : "#64748B"}
                          fontSize="7"
                          fontWeight="600"
                          className="pointer-events-none select-none"
                          opacity="0.75"
                        >
                          {st.code}
                        </text>
                      )}
                    </g>
                  );
                })}

              {/* Topographic Mountain Ridges & Major River Systems */}
              {layers.terrain && (
                <>
                  <g
                    fill="none"
                    stroke="#64748B"
                    strokeWidth="0.95"
                    strokeDasharray="2 3"
                    opacity="0.42"
                    className="pointer-events-none"
                  >
                    {ridgePaths.map((d, idx) => (
                      <path key={`ridge-${idx}`} d={d} />
                    ))}
                  </g>

                  <g
                    fill="none"
                    stroke="#284670"
                    strokeWidth="1.05"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.85"
                    className="pointer-events-none"
                  >
                    {riverPaths.map((r) => (
                      <path key={r.name} d={r.d} />
                    ))}
                  </g>
                </>
              )}

              {/* Sri Lanka & Detailed Andaman and Nicobar Island Chain */}
              <g
                fill="#141D2F"
                stroke="#465C7E"
                strokeWidth="0.95"
                strokeLinejoin="round"
              >
                {islandPaths.map((d, idx) => (
                  <path key={`isl-${idx}`} d={d} />
                ))}
              </g>

              {/* Lakshadweep Atolls */}
              <g fill="#38BDF8" opacity="0.65">
                {LAKSHADWEEP.map(([lng, lat], idx) => {
                  const [x, y] = project(lng, lat);
                  return <circle key={idx} cx={x} cy={y} r="1.4" />;
                })}
              </g>

              {/* Secondary Tier-2 Satellite City Nodes */}
              {layers.cities && (
                <g className="pointer-events-none">
                  {SATELLITE_CITIES.map((city) => {
                    const [x, y] = project(city.lng, city.lat);
                    return (
                      <g key={city.name}>
                        <circle
                          cx={x}
                          cy={y}
                          r="1.9"
                          fill="#475569"
                          stroke="#94A3B8"
                          strokeWidth="0.6"
                        />
                        <text
                          x={x + 4}
                          y={y + 2.5}
                          fill="#64748B"
                          fontSize="6.8"
                          fontWeight="500"
                          opacity="0.85"
                        >
                          {city.name}
                        </text>
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Regional Heat-Density Radial Orbs */}
              {layers.heatmap &&
                clusters.map((cluster) => {
                  const [x, y] = project(cluster.lng, cluster.lat);
                  const isSelected = cluster.id === activeCityId;
                  const radius = 24 + (cluster.leads / 342) * 32;
                  return (
                    <circle
                      key={`heat-${cluster.id}`}
                      cx={x}
                      cy={y}
                      r={radius}
                      fill={
                        isSelected ? "url(#heatIndigo)" : "url(#heatCyan)"
                      }
                      className="pointer-events-none"
                    />
                  );
                })}

              {/* Seamless Radial Vignette Over Outer Margins */}
              <rect
                width="960"
                height="640"
                fill="url(#edgeVignette)"
                className="pointer-events-none"
              />

              {/* Cartographic Watermarks */}
              <text
                x={project(78.6, 23.0)[0]}
                y={project(78.6, 23.0)[1]}
                textAnchor="middle"
                fill="#94A3B8"
                opacity="0.45"
                fontSize="11.5"
                fontWeight="700"
                letterSpacing="5"
                className="pointer-events-none"
              >
                INDIA
              </text>
              <text
                x={project(66.5, 14.5)[0]}
                y={project(66.5, 14.5)[1]}
                textAnchor="middle"
                fill="#334155"
                fontSize="8.5"
                fontWeight="600"
                letterSpacing="3"
                className="pointer-events-none"
              >
                ARABIAN SEA
              </text>
              <text
                x={project(88.2, 14.5)[0]}
                y={project(88.2, 14.5)[1]}
                textAnchor="middle"
                fill="#334155"
                fontSize="8.5"
                fontWeight="600"
                letterSpacing="3"
                className="pointer-events-none"
              >
                BAY OF BENGAL
              </text>

              {/* 3D Elevated Parabolic Outreach Arcs + Ground Shadows + Moving Glowing Arrows */}
              {layers.arcs3d &&
                arcs3D.map((arc) => (
                  <g key={arc.id} className="pointer-events-none">
                    {/* Ground-Projected Shadow Curve (creates 3D height illusion) */}
                    <path
                      d={arc.shadowPath}
                      fill="none"
                      stroke="#020617"
                      strokeWidth="2.8"
                      opacity="0.5"
                      strokeLinecap="round"
                    />

                    {/* Elevated Soft Outer Neon Halo */}
                    <path
                      d={arc.arcPath}
                      fill="none"
                      stroke="#6366F1"
                      strokeWidth="3.5"
                      opacity="0.18"
                      strokeLinecap="round"
                    />

                    {/* Elevated Solid Core Track */}
                    <path
                      d={arc.arcPath}
                      fill="none"
                      stroke="url(#arc3dGrad)"
                      strokeWidth="1.25"
                      opacity="0.45"
                      strokeLinecap="round"
                    />

                    {/* Animated Moving Dashed Energy Stream */}
                    <path
                      d={arc.arcPath}
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="1.5"
                      className="arc-energy-line"
                      opacity="0.85"
                      strokeLinecap="round"
                    />

                    {/* Moving 3D Glowing Arrowhead Gliding & Rotating Along the Arc */}
                    <g filter="url(#arrowGlow)">
                      <polygon
                        points="-6,-3.8 6.5,0 -6,3.8 -3.2,0"
                        fill="#38BDF8"
                        stroke="#E0F2FE"
                        strokeWidth="0.7"
                      />
                      <circle cx="-1" cy="0" r="1.6" fill="#FFFFFF" />
                      <animateMotion
                        dur={arc.duration}
                        begin={arc.begin}
                        repeatCount="indefinite"
                        rotate="auto"
                        path={arc.arcPath}
                      />
                    </g>
                  </g>
                ))}
            </svg>

            {/* Interactive City Hub Pins & Non-Overlapping Callout Badges */}
            {clusters.map((cluster) => {
              const [x, y] = project(cluster.lng, cluster.lat);
              const leftPct = (x / VIEW_W) * 100;
              const topPct = (y / VIEW_H) * 100;
              const isSelected = cluster.id === activeCityId;

              // Carefully separated placements so Mumbai, Pune, Hyderabad, Bengaluru & Chennai never collide
              const placementClass =
                cluster.id === "mumbai"
                  ? "right-6 -top-1"
                  : cluster.id === "pune"
                  ? "right-5 top-5"
                  : cluster.id === "hyderabad"
                  ? "left-6 top-1/2 -translate-y-1/2"
                  : cluster.id === "bengaluru"
                  ? "right-6 top-1/2 -translate-y-1/2"
                  : cluster.id === "chennai"
                  ? "left-6 top-1/2 -translate-y-1/2"
                  : "left-6 top-1/2 -translate-y-1/2";

              return (
                <button
                  key={cluster.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectCity(cluster.id);
                  }}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 group focus:outline-none ${
                    isSelected ? "z-30" : "z-20 hover:z-30"
                  }`}
                >
                  <div className="relative flex items-center justify-center">
                    {isSelected && (
                      <>
                        <span className="absolute w-12 h-12 rounded-full bg-indigo-500/35 animate-ping" />
                        <span className="absolute w-8 h-8 rounded-full bg-indigo-500/25 border border-indigo-400/60" />
                      </>
                    )}

                    {/* Glowing Teardrop Pin */}
                    <svg
                      viewBox="0 0 24 24"
                      className={`relative z-10 w-6 h-6 transition-transform duration-200 ${
                        isSelected ? "scale-125" : "group-hover:scale-110"
                      }`}
                      fill={isSelected ? "#6366F1" : "#22D3EE"}
                      stroke="#070B14"
                      strokeWidth="1.4"
                    >
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
                    </svg>

                    {/* City Pill Callout */}
                    <span
                      className={`absolute ${placementClass} whitespace-nowrap px-2.5 py-1 rounded-lg text-[11px] font-semibold border shadow-lg transition-all flex items-center gap-1.5 ${
                        isSelected
                          ? "bg-[#6366F1] text-white border-indigo-300 shadow-indigo-500/45"
                          : "bg-[#131A2B]/95 text-slate-200 border-slate-700/90 group-hover:border-cyan-400/70"
                      }`}
                    >
                      <span>{cluster.city}:</span>
                      <span className="font-bold">{cluster.leads}</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Top-Left Live Geo-Telemetry & Hovered State Badge */}
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="absolute top-3.5 left-3.5 z-40 flex flex-wrap items-center gap-2 pointer-events-none"
        >
          <div className="px-2.5 py-1 rounded-lg bg-[#131A2B]/90 backdrop-blur border border-slate-800 text-[10px] font-mono text-slate-400">
            {cursorGeo.lat.toFixed(2)}°N, {cursorGeo.lng.toFixed(2)}°E
          </div>
          {hoveredState && (
            <div className="px-2.5 py-1 rounded-lg bg-indigo-500/20 backdrop-blur border border-indigo-400/40 text-[11px] font-semibold text-indigo-200 flex items-center gap-1.5">
              <span>{hoveredState.name}</span>
              <span className="text-[9px] px-1.5 rounded bg-indigo-500/30 text-indigo-100">
                {hoveredState.code}
              </span>
            </div>
          )}
        </div>

        {/* Top-Right Fullscreen Expand Button */}
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setExpanded(!expanded)}
          title={expanded ? "Collapse map" : "Expand map"}
          className="absolute top-3.5 right-3.5 z-40 w-8 h-8 rounded-lg bg-[#131A2B]/90 hover:bg-slate-800 border border-slate-700/90 flex items-center justify-center text-slate-300 text-xs transition"
        >
          {expanded ? "⤡" : "⛶"}
        </button>

        {/* Bottom-Left Regional Distribution Bar */}
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="absolute bottom-3.5 left-3.5 z-40 bg-[#131A2B]/90 backdrop-blur border border-slate-800 rounded-xl px-3.5 py-2.5 shadow-xl"
        >
          <div className="flex items-center justify-between gap-4 mb-1.5">
            <p className="text-[11px] font-medium text-slate-300">
              Regional Lead Density
            </p>
            <span className="text-[10px] text-indigo-400 font-semibold">
              {Math.round(zoom * 100)}%
            </span>
          </div>
          <div className="w-36 h-2 rounded-full bg-gradient-to-r from-[#6366F1] via-[#38BDF8] to-[#F59E0B]" />
          <div className="flex justify-between text-[10px] text-slate-400 mt-1">
            <span>100</span>
            <span>342</span>
          </div>
        </div>

        {/* Bottom-Right Zoom & Reset Controls */}
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="absolute bottom-3.5 right-3.5 z-40 flex flex-col rounded-xl bg-[#131A2B]/95 border border-slate-700/90 overflow-hidden shadow-xl"
        >
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="w-8 h-8 flex items-center justify-center text-slate-200 hover:bg-slate-800 text-base font-bold border-b border-slate-800 transition"
          >
            +
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="w-8 h-8 flex items-center justify-center text-slate-200 hover:bg-slate-800 text-base font-bold border-b border-slate-800 transition"
          >
            −
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset map view"
            className="w-8 h-7 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 text-[10px] font-semibold transition"
          >
            1x
          </button>
        </div>
      </div>

      {/* Selected Cluster Summary Strip */}
      {activeCluster && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0B0F1A] border border-slate-800 rounded-xl px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-bold text-white">
              📍 {activeCluster.city} • {activeCluster.leads} Contacts
            </span>
            <span className="text-xs text-slate-400">
              Avg AI Fit:{" "}
              <strong className="text-[#10B981]">
                {activeCluster.avgFit}%
              </strong>{" "}
              • Enriched: {activeCluster.enriched} • Replied:{" "}
              {activeCluster.replied}
            </span>
            <div className="hidden md:flex items-center gap-1.5">
              {activeCluster.topIndustries.map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] px-2 py-0.5 rounded-md bg-[#131A2B] text-slate-300 border border-slate-800"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <Link
            href={`/contacts?city=${encodeURIComponent(activeCluster.city)}`}
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
          >
            Open {activeCluster.city} Contact Book →
          </Link>
        </div>
      )}
    </div>
  );
}