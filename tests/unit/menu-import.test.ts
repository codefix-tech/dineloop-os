import { describe, it, expect } from "vitest";
import { parseExtractedMenuJson } from "@/server/services/menu-import.service";

describe("parseExtractedMenuJson", () => {
  it("parses valid JSON array and preserves descriptions", () => {
    const raw = JSON.stringify([
      {
        category: "Starters",
        name: "Paneer Tikka",
        description: "Char-grilled cottage cheese cubes marinated in spiced yogurt.",
        priceRupees: 280,
        isVeg: true,
      },
      {
        category: "Main Course",
        name: "Butter Chicken",
        description: "",
        priceRupees: 360,
        isVeg: false,
      },
    ]);

    const items = parseExtractedMenuJson(raw);
    expect(items).toHaveLength(2);
    expect(items[0]).toEqual({
      category: "Starters",
      name: "Paneer Tikka",
      description: "Char-grilled cottage cheese cubes marinated in spiced yogurt.",
      priceRupees: 280,
      isVeg: true,
    });
    expect(items[1]).toEqual({
      category: "Main Course",
      name: "Butter Chicken",
      description: "Freshly prepared Butter Chicken.",
      priceRupees: 360,
      isVeg: false,
    });
  });

  it("extracts JSON from markdown code fences and filters invalid rows", () => {
    const raw = `Here are the extracted dishes:
\`\`\`json
[
  { "category": "Beverages", "name": "Cold Coffee", "priceRupees": "149", "isVeg": true },
  { "category": "Invalid", "name": "Missing Price", "priceRupees": 0 },
  { "category": "", "name": "" }
]
\`\`\``;

    const items = parseExtractedMenuJson(raw);
    expect(items).toHaveLength(1);
    expect(items[0]).toEqual({
      category: "Beverages",
      name: "Cold Coffee",
      description: "Freshly prepared Cold Coffee.",
      priceRupees: 149,
      isVeg: true,
    });
  });

  it("throws on non-JSON responses", () => {
    expect(() => parseExtractedMenuJson("Sorry, I cannot read this image.")).toThrow(
      /JSON/
    );
  });
});
