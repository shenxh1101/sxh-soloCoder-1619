import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  Flower,
  PurchaseRecord,
  BouquetTemplate,
  BouquetOrder,
  WasteRecord,
  MonthlyFlowerSummary,
  INITIAL_FLOWERS,
  INITIAL_BOUQUET_TEMPLATES,
  BouquetFlowerUsed,
  BouquetFlower,
} from "@/types";

interface FlowerStore {
  flowers: Flower[];
  purchaseRecords: PurchaseRecord[];
  bouquetTemplates: BouquetTemplate[];
  bouquetOrders: BouquetOrder[];
  wasteRecords: WasteRecord[];

  addPurchase: (
    flowerId: string,
    quantity: number,
    unitCost: number,
    supplier: string,
    purchaseDate: string,
    remark: string
  ) => boolean;
  getFlowerBatches: (flowerId: string) => PurchaseRecord[];
  addCustomTemplate: (
    name: string,
    description: string,
    suggestedPrice: number,
    flowers: BouquetFlower[]
  ) => string | null;
  deleteCustomTemplate: (templateId: string) => boolean;
  canMakeBouquet: (templateId: string) => {
    canMake: boolean;
    shortages: { flower: Flower; needed: number; available: number }[];
  };
  canMakeBouquetFromFlowers: (flowers: BouquetFlower[]) => {
    canMake: boolean;
    shortages: { flower: Flower; needed: number; available: number }[];
  };
  calculateBouquetCost: (templateId: string) => number;
  calculateBouquetCostFromFlowers: (flowers: BouquetFlower[]) => number;
  makeBouquet: (templateId: string, sellPrice: number) => {
    success: boolean;
    message: string;
  };
  makeBouquetFromFlowers: (
    templateName: string,
    flowers: BouquetFlower[],
    sellPrice: number
  ) => {
    success: boolean;
    message: string;
  };
  addWaste: (
    flowerId: string,
    quantity: number,
    reason: string
  ) => {
    success: boolean;
    message: string;
  };
  getMaxWasteQuantity: (flowerId: string) => number;
  getMonthlySummary: (yearMonth?: string) => MonthlyFlowerSummary[];
  exportMonthlyCSV: (yearMonth?: string) => string;

  getTodayOrders: () => BouquetOrder[];
  getTodayWasteCost: () => number;
  getMonthWasteCost: () => number;
  getWeeklyFlowerUsage: () => { flowerId: string; name: string; quantity: number }[];
  getMonthlyWasteByFlower: () => {
    flowerId: string;
    name: string;
    quantity: number;
    cost: number;
  }[];
  getWeeklyTrend: () => { week: string; orders: number; wasteCost: number }[];
}

const generateId = () => Math.random().toString(36).substring(2, 11);
const today = () => new Date().toISOString().split("T")[0];

const consumeFromBatches = (
  records: PurchaseRecord[],
  flowerId: string,
  quantity: number
): { updatedRecords: PurchaseRecord[]; consumed: { quantity: number; unitCost: number }[] } => {
  const batches = records
    .filter((r) => r.flowerId === flowerId && r.remaining > 0)
    .sort((a, b) => a.purchaseDate.localeCompare(b.purchaseDate));

  const consumed: { quantity: number; unitCost: number }[] = [];
  let remainingToConsume = quantity;
  const updatedRecords = [...records];

  for (const batch of batches) {
    if (remainingToConsume <= 0) break;

    const take = Math.min(batch.remaining, remainingToConsume);
    if (take > 0) {
      consumed.push({ quantity: take, unitCost: batch.unitCost });
      remainingToConsume -= take;

      const idx = updatedRecords.findIndex((r) => r.id === batch.id);
      if (idx !== -1) {
        updatedRecords[idx] = { ...updatedRecords[idx], remaining: batch.remaining - take };
      }
    }
  }

  return { updatedRecords, consumed };
};

export const useFlowerStore = create<FlowerStore>()(
  persist(
    (set, get) => ({
      flowers: INITIAL_FLOWERS,
      purchaseRecords: [],
      bouquetTemplates: INITIAL_BOUQUET_TEMPLATES,
      bouquetOrders: [],
      wasteRecords: [],

      addPurchase: (flowerId, quantity, unitCost, supplier, purchaseDate, remark) => {
        if (quantity <= 0 || unitCost < 0) {
          return false;
        }
        const totalCost = Number((quantity * unitCost).toFixed(2));
        const record: PurchaseRecord = {
          id: generateId(),
          flowerId,
          quantity,
          unitCost,
          totalCost,
          remaining: quantity,
          date: today(),
          purchaseDate: purchaseDate || today(),
          supplier: supplier || "—",
          remark: remark || "",
        };
        set((state) => {
          const flowers = state.flowers.map((f) => {
            if (f.id === flowerId) {
              const newStock = f.stock + quantity;
              const newTotalCost = f.totalCost + totalCost;
              const newAvgCost = newStock > 0 ? newTotalCost / newStock : 0;
              return {
                ...f,
                stock: newStock,
                totalCost: Number(newTotalCost.toFixed(2)),
                avgCost: Number(newAvgCost.toFixed(2)),
              };
            }
            return f;
          });
          return { flowers, purchaseRecords: [record, ...state.purchaseRecords] };
        });
        return true;
      },

      getFlowerBatches: (flowerId) => {
        return get()
          .purchaseRecords.filter((r) => r.flowerId === flowerId)
          .sort((a, b) => b.purchaseDate.localeCompare(a.purchaseDate));
      },

      addCustomTemplate: (name, description, suggestedPrice, flowers) => {
        if (!name.trim() || flowers.length === 0 || suggestedPrice < 0) {
          return null;
        }
        const newTemplate: BouquetTemplate = {
          id: `custom-${generateId()}`,
          name: name.trim(),
          description: description.trim(),
          suggestedPrice,
          flowers: flowers.filter((f) => f.quantity > 0),
          isCustom: true,
        };
        set((state) => ({
          bouquetTemplates: [...state.bouquetTemplates, newTemplate],
        }));
        return newTemplate.id;
      },

      deleteCustomTemplate: (templateId) => {
        const template = get().bouquetTemplates.find((t) => t.id === templateId);
        if (!template || !template.isCustom) return false;
        set((state) => ({
          bouquetTemplates: state.bouquetTemplates.filter((t) => t.id !== templateId),
        }));
        return true;
      },

      canMakeBouquet: (templateId) => {
        const template = get().bouquetTemplates.find((t) => t.id === templateId);
        if (!template) return { canMake: false, shortages: [] };
        return get().canMakeBouquetFromFlowers(template.flowers);
      },

      canMakeBouquetFromFlowers: (flowers) => {
        const shortages: { flower: Flower; needed: number; available: number }[] = [];
        for (const bf of flowers) {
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
        return get().calculateBouquetCostFromFlowers(template.flowers);
      },

      calculateBouquetCostFromFlowers: (flowers) => {
        let cost = 0;
        for (const bf of flowers) {
          const flower = get().flowers.find((f) => f.id === bf.flowerId);
          if (flower) cost += flower.avgCost * bf.quantity;
        }
        return Number(cost.toFixed(2));
      },

      makeBouquet: (templateId, sellPrice) => {
        if (sellPrice <= 0 || isNaN(sellPrice)) {
          return { success: false, message: "售价必须大于0" };
        }
        const template = get().bouquetTemplates.find((t) => t.id === templateId);
        if (!template) return { success: false, message: "花束样式不存在" };
        return get().makeBouquetFromFlowers(template.name, template.flowers, sellPrice);
      },

      makeBouquetFromFlowers: (templateName, flowers, sellPrice) => {
        if (sellPrice <= 0 || isNaN(sellPrice)) {
          return { success: false, message: "售价必须大于0" };
        }
        if (flowers.length === 0) {
          return { success: false, message: "请至少选择一种花材" };
        }
        const { canMake, shortages } = get().canMakeBouquetFromFlowers(flowers);
        if (!canMake) {
          const shortageText = shortages
            .map((s) => `${s.flower.name}缺${s.needed - s.available}枝`)
            .join("、");
          return { success: false, message: `库存不足：${shortageText}` };
        }

        const flowersUsed: BouquetFlowerUsed[] = [];
        let actualCost = 0;
        let purchaseRecords = [...get().purchaseRecords];

        for (const bf of flowers) {
          const { updatedRecords, consumed } = consumeFromBatches(
            purchaseRecords,
            bf.flowerId,
            bf.quantity
          );
          purchaseRecords = updatedRecords;
          const flower = get().flowers.find((f) => f.id === bf.flowerId)!;
          let costForThisFlower = 0;
          let quantityUsed = 0;
          for (const c of consumed) {
            costForThisFlower += c.quantity * c.unitCost;
            quantityUsed += c.quantity;
          }
          const avgUnitCost = quantityUsed > 0 ? costForThisFlower / quantityUsed : flower.avgCost;
          actualCost += costForThisFlower;
          flowersUsed.push({
            flowerId: bf.flowerId,
            name: flower.name,
            quantity: bf.quantity,
            unitCost: Number(avgUnitCost.toFixed(2)),
          });
        }

        actualCost = Number(actualCost.toFixed(2));
        const profit = Number((sellPrice - actualCost).toFixed(2));

        set((state) => {
          const flowersList = state.flowers.map((f) => {
            const needed = flowers.find((bf) => bf.flowerId === f.id);
            if (needed) {
              const newStock = f.stock - needed.quantity;
              const newTotalCost = Number((f.avgCost * newStock).toFixed(2));
              return { ...f, stock: newStock, totalCost: newTotalCost };
            }
            return f;
          });
          const order: BouquetOrder = {
            id: generateId(),
            templateId: "custom-one-time",
            templateName,
            actualCost,
            sellPrice,
            profit,
            flowersUsed,
            date: today(),
          };
          return {
            flowers: flowersList,
            purchaseRecords,
            bouquetOrders: [order, ...state.bouquetOrders],
          };
        });
        return { success: true, message: "制作成功" };
      },

      addWaste: (flowerId, quantity, reason) => {
        const maxQuantity = get().getMaxWasteQuantity(flowerId);
        if (quantity <= 0) {
          return { success: false, message: "损耗数量必须大于0" };
        }
        if (quantity > maxQuantity) {
          return { success: false, message: `损耗数量不能超过当前库存（最多${maxQuantity}枝）` };
        }
        const flower = get().flowers.find((f) => f.id === flowerId);
        if (!flower) return { success: false, message: "花材不存在" };

        let purchaseRecords = [...get().purchaseRecords];
        const { updatedRecords, consumed } = consumeFromBatches(purchaseRecords, flowerId, quantity);
        purchaseRecords = updatedRecords;

        let totalCost = 0;
        for (const c of consumed) {
          totalCost += c.quantity * c.unitCost;
        }
        totalCost = Number(totalCost.toFixed(2));
        const unitCost = quantity > 0 ? totalCost / quantity : flower.avgCost;

        const record: WasteRecord = {
          id: generateId(),
          flowerId,
          flowerName: flower.name,
          quantity,
          unitCost: Number(unitCost.toFixed(2)),
          totalCost,
          reason,
          date: today(),
        };
        set((state) => {
          const flowersList = state.flowers.map((f) => {
            if (f.id === flowerId) {
              const newStock = f.stock - quantity;
              const newTotalCost = Number((f.avgCost * newStock).toFixed(2));
              return { ...f, stock: newStock, totalCost: newTotalCost };
            }
            return f;
          });
          return {
            flowers: flowersList,
            purchaseRecords,
            wasteRecords: [record, ...state.wasteRecords],
          };
        });
        return { success: true, message: "损耗登记成功" };
      },

      getMaxWasteQuantity: (flowerId) => {
        const flower = get().flowers.find((f) => f.id === flowerId);
        return flower?.stock || 0;
      },

      getMonthlySummary: (yearMonth) => {
        const now = new Date();
        const targetMonth = yearMonth || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

        const summaries: Map<string, MonthlyFlowerSummary> = new Map();

        for (const flower of get().flowers) {
          summaries.set(flower.id, {
            flowerId: flower.id,
            name: flower.name,
            emoji: flower.emoji,
            purchaseCost: 0,
            purchaseQuantity: 0,
            usedQuantity: 0,
            usedCost: 0,
            wasteQuantity: 0,
            wasteCost: 0,
            remainingStock: flower.stock,
            remainingValue: flower.totalCost,
          });
        }

        for (const p of get().purchaseRecords) {
          if (p.purchaseDate.startsWith(targetMonth)) {
            const s = summaries.get(p.flowerId);
            if (s) {
              s.purchaseCost += p.totalCost;
              s.purchaseQuantity += p.quantity;
            }
          }
        }

        for (const o of get().bouquetOrders) {
          if (o.date.startsWith(targetMonth)) {
            for (const fu of o.flowersUsed) {
              const s = summaries.get(fu.flowerId);
              if (s) {
                s.usedQuantity += fu.quantity;
                s.usedCost += Number((fu.quantity * fu.unitCost).toFixed(2));
              }
            }
          }
        }

        for (const w of get().wasteRecords) {
          if (w.date.startsWith(targetMonth)) {
            const s = summaries.get(w.flowerId);
            if (s) {
              s.wasteQuantity += w.quantity;
              s.wasteCost += w.totalCost;
            }
          }
        }

        return Array.from(summaries.values());
      },

      exportMonthlyCSV: (yearMonth) => {
        const summary = get().getMonthlySummary(yearMonth);
        const now = new Date();
        const targetMonth = yearMonth || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

        const headers = [
          "花材",
          "进货数量(枝)",
          "进货成本(元)",
          "制作消耗(枝)",
          "消耗成本(元)",
          "损耗数量(枝)",
          "损耗金额(元)",
          "剩余库存(枝)",
          "剩余价值(元)",
        ];

        const rows = summary.map((s) => [
          s.name,
          s.purchaseQuantity,
          s.purchaseCost.toFixed(2),
          s.usedQuantity,
          s.usedCost.toFixed(2),
          s.wasteQuantity,
          s.wasteCost.toFixed(2),
          s.remainingStock,
          s.remainingValue.toFixed(2),
        ]);

        const totals = summary.reduce(
          (acc, s) => ({
            purchaseQuantity: acc.purchaseQuantity + s.purchaseQuantity,
            purchaseCost: acc.purchaseCost + s.purchaseCost,
            usedQuantity: acc.usedQuantity + s.usedQuantity,
            usedCost: acc.usedCost + s.usedCost,
            wasteQuantity: acc.wasteQuantity + s.wasteQuantity,
            wasteCost: acc.wasteCost + s.wasteCost,
            remainingStock: acc.remainingStock + s.remainingStock,
            remainingValue: acc.remainingValue + s.remainingValue,
          }),
          {
            purchaseQuantity: 0,
            purchaseCost: 0,
            usedQuantity: 0,
            usedCost: 0,
            wasteQuantity: 0,
            wasteCost: 0,
            remainingStock: 0,
            remainingValue: 0,
          }
        );

        const totalRow = [
          "合计",
          totals.purchaseQuantity,
          totals.purchaseCost.toFixed(2),
          totals.usedQuantity,
          totals.usedCost.toFixed(2),
          totals.wasteQuantity,
          totals.wasteCost.toFixed(2),
          totals.remainingStock,
          totals.remainingValue.toFixed(2),
        ];

        const csvContent = [
          `花语轩 ${targetMonth} 月度经营汇总`,
          "",
          headers.join(","),
          ...rows.map((r) => r.join(",")),
          totalRow.join(","),
        ].join("\n");

        return csvContent;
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
