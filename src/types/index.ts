export interface Flower {
  id: string;
  name: string;
  emoji: string;
  stock: number;
  avgCost: number;
  totalCost: number;
  lowThreshold: number;
  color: string;
}

export interface PurchaseRecord {
  id: string;
  flowerId: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  remaining: number;
  date: string;
  purchaseDate: string;
  supplier: string;
  remark: string;
}

export interface BouquetFlower {
  flowerId: string;
  quantity: number;
}

export interface BouquetTemplate {
  id: string;
  name: string;
  description: string;
  suggestedPrice: number;
  flowers: BouquetFlower[];
  isCustom?: boolean;
}

export interface BouquetFlowerUsed {
  flowerId: string;
  name: string;
  quantity: number;
  unitCost: number;
}

export interface BouquetOrder {
  id: string;
  templateId: string;
  templateName: string;
  actualCost: number;
  sellPrice: number;
  profit: number;
  flowersUsed: BouquetFlowerUsed[];
  date: string;
}

export interface WasteRecord {
  id: string;
  flowerId: string;
  flowerName: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  reason: string;
  date: string;
}

export interface MonthlyFlowerSummary {
  flowerId: string;
  name: string;
  emoji: string;
  purchaseCost: number;
  purchaseQuantity: number;
  usedQuantity: number;
  usedCost: number;
  wasteQuantity: number;
  wasteCost: number;
  remainingStock: number;
  remainingValue: number;
}

export const INITIAL_FLOWERS: Flower[] = [
  { id: "rose", name: "玫瑰", emoji: "🌹", stock: 0, avgCost: 0, totalCost: 0, lowThreshold: 20, color: "#E8B4B8" },
  { id: "lily", name: "百合", emoji: "🌸", stock: 0, avgCost: 0, totalCost: 0, lowThreshold: 10, color: "#F5E6D3" },
  { id: "carnation", name: "康乃馨", emoji: "🌷", stock: 0, avgCost: 0, totalCost: 0, lowThreshold: 15, color: "#FFB5B5" },
  { id: "sunflower", name: "向日葵", emoji: "🌻", stock: 0, avgCost: 0, totalCost: 0, lowThreshold: 10, color: "#FFD93D" },
  { id: "eustoma", name: "洋桔梗", emoji: "💐", stock: 0, avgCost: 0, totalCost: 0, lowThreshold: 15, color: "#C9B1FF" },
];

export const INITIAL_BOUQUET_TEMPLATES: BouquetTemplate[] = [
  {
    id: "rose-19",
    name: "19朵红玫瑰",
    description: "19枝红玫瑰，表达浓浓爱意",
    suggestedPrice: 299,
    flowers: [{ flowerId: "rose", quantity: 19 }],
    isCustom: false,
  },
  {
    id: "rose-33",
    name: "33朵红玫瑰",
    description: "33枝红玫瑰，三生三世的爱",
    suggestedPrice: 499,
    flowers: [{ flowerId: "rose", quantity: 33 }],
    isCustom: false,
  },
  {
    id: "rose-lily",
    name: "11朵玫瑰+2枝百合",
    description: "11枝玫瑰搭配2枝香水百合",
    suggestedPrice: 199,
    flowers: [
      { flowerId: "rose", quantity: 11 },
      { flowerId: "lily", quantity: 2 },
    ],
    isCustom: false,
  },
  {
    id: "sunflower-6",
    name: "向日葵花束(6枝)",
    description: "6枝向日葵，阳光灿烂",
    suggestedPrice: 168,
    flowers: [{ flowerId: "sunflower", quantity: 6 }],
    isCustom: false,
  },
  {
    id: "carnation-20",
    name: "康乃馨花束(20枝)",
    description: "20枝粉色康乃馨，感恩之选",
    suggestedPrice: 188,
    flowers: [{ flowerId: "carnation", quantity: 20 }],
    isCustom: false,
  },
  {
    id: "mixed",
    name: "混合花束",
    description: "玫瑰6枝+百合2枝+洋桔梗5枝+康乃馨3枝",
    suggestedPrice: 268,
    flowers: [
      { flowerId: "rose", quantity: 6 },
      { flowerId: "lily", quantity: 2 },
      { flowerId: "eustoma", quantity: 5 },
      { flowerId: "carnation", quantity: 3 },
    ],
    isCustom: false,
  },
];
