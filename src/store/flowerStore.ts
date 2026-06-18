import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  Flower,
  PurchaseRecord,
  BouquetTemplate,
  BouquetOrder,
  WasteRecord,
  INITIAL_FLOWERS,
  INITIAL_BOUQUET_TEMPLATES,
  BouquetFlowerUsed,
} from "@/types";

interface FlowerStore {
  flowers: Flower[];
  purchaseRecords: PurchaseRecord[];
  bouquetTemplates: BouquetTemplate[];
  bouquetOrders: BouquetOrder[];
  wasteRecords: WasteRecord[];

  addPurchase: (flowerId: string, quantity: number, unitCost: number) => void;
  canMakeBouquet: (templateId: string) => { canMake: boolean; shortages: { flower: Flower; needed: number; available: number }[] };
  calculateBouquetCost: (templateId: string) => number;
  makeBouquet: (templateId: string, sellPrice: number) => boolean;
  addWaste: (flowerId: string, quantity: number, reason: string) => void;

  getTodayOrders: () => BouquetOrder[];
  getTodayWasteCost: () => number;
  getMonthWasteCost: () => number;
  getWeeklyFlowerUsage: () => { flowerId: string; name: string; quantity: number }[];
  getMonthlyWasteByFlower: () => { flowerId: string; name: string; quantity: number; cost: number }[];
  getWeeklyTrend: () => { week: string; orders: number; wasteCost: number }[];
}

const generateId = () => Math.random().toString(36).substring(2, 11);
const today = () => new Date().toISOString().split("T")[0];

export const useFlowerStore = create<FlowerStore>()(
  persist(
    (set, get) => ({
      flowers: INITIAL_FLOWERS,
      purchaseRecords: [],
      bouquetTemplates: INITIAL_BOUQUET_TEMPLATES,
      bouquetOrders: [],
      wasteRecords: [],

      addPurchase: (flowerId, quantity, unitCost) => {
        const totalCost = quantity * unitCost;
        const record: PurchaseRecord = {
          id: generateId(),
          flowerId,
          quantity,
          unitCost,
          totalCost,
          date: today(),
        };
        set((state) => {
          const flowers = state.flowers.map((f) => {
            if (f.id === flowerId) {
              const newStock = f.stock + quantity;
              const newTotalCost = f.totalCost + totalCost;
              const newAvgCost = newStock > 0 ? newTotalCost / newStock : 0;
              return { ...f, stock: newStock, totalCost: newTotalCost, avgCost: Number(newAvgCost.toFixed(2)) };
            }
            return f;
          });
          return { flowers, purchaseRecords: [record, ...state.purchaseRecords] };
        });
      },

      canMakeBouquet: (templateId) => {
        const template = get().bouquetTemplates.find((t) => t.id === templateId);
        if (!template) return { canMake: false, shortages: [] };
        const shortages: { flower: Flower; needed: number; available: number }[] = [];
        for (const bf of template.flowers) {
          const flower = get().flowers.find((f) => f.id === bf.flowerId);
          if (!flower || flower.stock < bf.quantity) {
            shortages.push({ flower: flower!, needed: bf.quantity, available: flower?.stock || 0 });
          }
        }
        return { canMake: shortages.length === 0, shortages };
      },

      calculateBouquetCost: (templateId) => {
        const template = get().bouquetTemplates.find((t) => t.id === templateId);
        if (!template) return 0;
        let cost = 0;
        for (const bf of template.flowers) {
          const flower = get().flowers.find((f) => f.id === bf.flowerId);
          if (flower) cost += flower.avgCost * bf.quantity;
        }
        return Number(cost.toFixed(2));
      },

      makeBouquet: (templateId, sellPrice) => {
        const { canMake } = get().canMakeBouquet(templateId);
        if (!canMake) return false;
        const template = get().bouquetTemplates.find((t) => t.id === templateId)!;
        const flowersUsed: BouquetFlowerUsed[] = [];
        const actualCost = get().calculateBouquetCost(templateId);

        set((state) => {
          const flowers = state.flowers.map((f) => {
            const needed = template.flowers.find((bf) => bf.flowerId === f.id);
            if (needed) {
              flowersUsed.push({
                flowerId: f.id,
                name: f.name,
                quantity: needed.quantity,
                unitCost: f.avgCost,
              });
              const newStock = f.stock - needed.quantity;
              const newTotalCost = f.avgCost * newStock;
              return { ...f, stock: newStock, totalCost: Number(newTotalCost.toFixed(2)) };
            }
            return f;
          });
          const order: BouquetOrder = {
            id: generateId(),
            templateId,
            templateName: template.name,
            actualCost,
            sellPrice,
            profit: Number((sellPrice - actualCost).toFixed(2)),
            flowersUsed: [...flowersUsed],
            date: today(),
          };
          return { flowers, bouquetOrders: [order, ...state.bouquetOrders] };
        });
        return true;
      },

      addWaste: (flowerId, quantity, reason) => {
        const flower = get().flowers.find((f) => f.id === flowerId);
        if (!flower) return;
        const totalCost = Number((flower.avgCost * quantity).toFixed(2));
        const record: WasteRecord = {
          id: generateId(),
          flowerId,
          flowerName: flower.name,
          quantity,
          unitCost: flower.avgCost,
          totalCost,
          reason,
          date: today(),
        };
        set((state) => {
          const flowers = state.flowers.map((f) => {
            if (f.id === flowerId) {
              const newStock = Math.max(0, f.stock - quantity);
              const newTotalCost = f.avgCost * newStock;
              return { ...f, stock: newStock, totalCost: Number(newTotalCost.toFixed(2)) };
            }
            return f;
          });
          return { flowers, wasteRecords: [record, ...state.wasteRecords] };
        });
      },

      getTodayOrders: () => {
        return get().bouquetOrders.filter((o) => o.date === today());
      },

      getTodayWasteCost: () => {
        return get()
          .wasteRecords.filter((w) => w.date === today())
          .reduce((sum, w) => sum + w.totalCost, 0);
      },

      getMonthWasteCost: () => {
        const now = new Date();
        const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
        return get()
          .wasteRecords.filter((w) => w.date.startsWith(month))
          .reduce((sum, w) => sum + w.totalCost, 0);
      },

      getWeeklyFlowerUsage: () => {
        const now = new Date();
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - 6);
        const weekStartStr = weekStart.toISOString().split("T")[0];

        const usageMap = new Map<string, number>();
        const nameMap = new Map<string, string>();

        for (const order of get().bouquetOrders) {
          if (order.date >= weekStartStr) {
            for (const fu of order.flowersUsed) {
              usageMap.set(fu.flowerId, (usageMap.get(fu.flowerId) || 0) + fu.quantity);
              nameMap.set(fu.flowerId, fu.name);
            }
          }
        }

        const result = Array.from(usageMap.entries())
          .map(([flowerId, quantity]) => ({
            flowerId,
            name: nameMap.get(flowerId) || flowerId,
            quantity,
          }))
          .sort((a, b) => b.quantity - a.quantity);

        return result;
      },

      getMonthlyWasteByFlower: () => {
        const now = new Date();
        const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

        const wasteMap = new Map<string, { quantity: number; cost: number; name: string }>();

        for (const w of get().wasteRecords) {
          if (w.date.startsWith(month)) {
            const existing = wasteMap.get(w.flowerId) || { quantity: 0, cost: 0, name: w.flowerName };
            wasteMap.set(w.flowerId, {
              quantity: existing.quantity + w.quantity,
              cost: Number((existing.cost + w.totalCost).toFixed(2)),
              name: w.flowerName,
            });
          }
        }

        return Array.from(wasteMap.entries()).map(([flowerId, data]) => ({
          flowerId,
          name: data.name,
          quantity: data.quantity,
          cost: data.cost,
        }));
      },

      getWeeklyTrend: () => {
        const weeks: { week: string; orders: number; wasteCost: number }[] = [];
        const now = new Date();

        for (let i = 3; i >= 0; i--) {
          const weekEnd = new Date(now);
          weekEnd.setDate(now.getDate() - i * 7);
          const weekStart = new Date(weekEnd);
          weekStart.setDate(weekEnd.getDate() - 6);

          const weekStartStr = weekStart.toISOString().split("T")[0];
          const weekEndStr = weekEnd.toISOString().split("T")[0];
          const weekLabel = `${weekStart.getMonth() + 1}/${weekStart.getDate()}-${weekEnd.getMonth() + 1}/${weekEnd.getDate()}`;

          const orders = get().bouquetOrders.filter((o) => o.date >= weekStartStr && o.date <= weekEndStr).length;
          const wasteCost = get()
            .wasteRecords.filter((w) => w.date >= weekStartStr && w.date <= weekEndStr)
            .reduce((sum, w) => sum + w.totalCost, 0);

          weeks.push({ week: weekLabel, orders, wasteCost: Number(wasteCost.toFixed(2)) });
        }

        return weeks;
      },
    }),
    {
      name: "flower-shop-storage",
    }
  )
);
