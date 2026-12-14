// Accept earlier product names in saved carts and bookmarked quote requests.
// Each alias still identifies the same catalog model; specifications do not change.
const batterySizes: Record<string, { series: string; size: string }> = {
  "350": { series: "05", size: "350" },
  "700": { series: "10", size: "700" },
  "1000": { series: "15", size: "1100" },
  "1100": { series: "15", size: "1100" },
  "1500": { series: "20", size: "1500" },
  "2200": { series: "30", size: "2200" },
  "2900": { series: "40", size: "3000" },
  "3000": { series: "40", size: "3000" },
  "3600": { series: "50", size: "3600" },
  "4400": { series: "60", size: "5000" },
  "4500": { series: "60", size: "5000" },
  "5000": { series: "60", size: "5000" },
  "6000": { series: "80", size: "6000" },
};

export function normalizeBatteryProductName(value: string): string {
  return value
    .replace(/\bBT[\s-]+Series\b/gi, "BTORQ Series")
    .replace(/\bBTORQ(?:1000|2900|4400)\b/gi, (value) => ({ BTORQ1000: "BTORQ1100", BTORQ2900: "BTORQ3000", BTORQ4400: "BTORQ5000" }[value.toUpperCase()]!))
    .replace(
      /\bBT(?:(\d{1,2})[-\s]+)?(\d{3,4})\b/gi,
      (original: string, series: string | undefined, size: string) => {
        const match = batterySizes[size];
        if (!match || (series && series.padStart(2, "0") !== match.series)) {
          return original;
        }
        return `BTORQ${match.size}`;
      },
    );
}
