import { describe, expect, it } from "vitest";
import { findMatchingMenuItems, type MenuItemContext } from "@/server/services/ai-menu.service";

const SAMPLE_MENU: MenuItemContext[] = [
  {
    name: "Hazelnut Cold Brew",
    category: "Cold Brew & Coffee",
    description: "18-hour steeped cold brew",
    pricePaise: 26000,
    isVeg: true,
  },
  {
    name: "Chicken Tikka Croissant",
    category: "Bites & Bakery",
    description: "Spiced chicken filling",
    pricePaise: 34000,
    isVeg: false,
  },
  {
    name: "Truffle Mushroom Croissant",
    category: "Bites & Bakery",
    description: "Roasted garlic mushrooms",
    pricePaise: 32000,
    isVeg: true,
  },
];

describe("findMatchingMenuItems", () => {
  it("filters out non-veg items when guest asks for veg options", () => {
    const matches = findMatchingMenuItems(SAMPLE_MENU, "veg croissant kya hai?");
    expect(matches.every((m) => m.isVeg)).toBe(true);
    expect(matches[0]?.name).toBe("Truffle Mushroom Croissant");
  });

  it("matches coffee keywords accurately", () => {
    const matches = findMatchingMenuItems(SAMPLE_MENU, "hazelnut cold brew");
    expect(matches[0]?.name).toBe("Hazelnut Cold Brew");
  });

  it("returns empty array when no menu items match specific keywords", () => {
    const matches = findMatchingMenuItems(SAMPLE_MENU, "masala dosa");
    expect(matches).toEqual([]);
  });
});
