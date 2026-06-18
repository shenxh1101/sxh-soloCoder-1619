import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  Flower,
  PurchaseRecord,
  BouquetTemplate,
  BouquetOrder,
  WasteRecord,
  MonthlyFlowerSummary,
  CustomerOrder,
  CustomerOrderStatus,
  SupplierSummary,
  RestockSuggestion,
  INITIAL_FLOWERS,
  INITIAL_BOUQUET_TEMPLATES,
  BouquetFlowerUsed,
  BouquetFlower,
  DEFAULT_SHELF_LIFE_DAYS,
} from "@/types";

interface FlowerStore {
  flowers: Flower[];
  purchaseRecords: PurchaseRecord[];
  bouquetTemplates: BouquetTemplate[];
  bouquetOrders: BouquetOrder[];
  wasteRecords: WasteRecord[];
  customerOrders: CustomerOrder[];

  addPurchase: (
    flowerId: string,
    quantity: number,
    unitCost: number,
    supplier: string,
    purchaseDate: string,
    expiryDate: string,
    remark: string
  ) => boolean;
  getFlowerBatches: (flowerId: string) => PurchaseRecord[];
  getExpiringBatches: (daysThreshold?: number) => PurchaseRecord[];
  calculateFlowerRemainingValue: (flowerId: string) => number;
  calculateTotalRemainingValue: () => number;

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
  makeBouquet: (
    templateId: string,
    sellPrice: number,
    customerOrderId?: string
  ) => { success: boolean; message: string };
  makeBouquetFromFlowers: (
    templateName: string,
    flowers: BouquetFlower[],
    sellPrice: number,
    customerOrderId?: string
  ) => { success: boolean; message: string };

  addWaste: (
    flowerId: string,
    quantity: number,
    reason: string
  ) => { success: boolean; message: string };
  getMaxWasteQuantity: (flowerId: string) => number;

  addCustomerOrder: (order: Omit<CustomerOrder, "id" | "createdAt" | "updatedAt" | "status"> & { status?: CustomerOrderStatus }) => string | null;
  updateCustomerOrder: (id: string, patch: Partial<CustomerOrder>) => boolean;
  updateCustomerOrderStatus: (id: string, status: CustomerOrderStatus) => boolean;
  deleteCustomerOrder: (id: string) => boolean;
  getCustomerOrderById: (id: string) => CustomerOrder | undefined;
  getCustomerOrdersByDate: (date: string) => CustomerOrder[];
  getBouquetOrdersByCustomerOrderId: (customerOrderId: string) => BouquetOrder[];
  getCustomerOrderProfit: (customerOrderId: string) => { cost: number; revenue: number; profit: number };

  getSupplierSummary: (yearMonth?: string) => SupplierSummary[];
  exportSupplierCSV: (yearMonth?: string) => string;

  getRestockSuggestions: () => RestockSuggestion[];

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
const nowISO = () => new Date().toISOString();

const addDays = (dateStr: string, days: number): string => {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
};

const diffDays = (from: string, to: string): number => {
  const a = new Date(from);
  const b = new Date(to);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
};

const sortBatchesByFEFO = (batches: PurchaseRecord[]): PurchaseRecord[] => {
  return [...batches].sort((a, b) => {
    const expiryCompare = a.expiryDate.localeCompare(b.expiryDate);
    if (expiryCompare !== 0) return expiryCompare;
    return a.purchaseDate.localeCompare(b.purchaseDate);
  });
};

const simulateConsumeFromBatches = (
  records: PurchaseRecord[],
  flowerId: string,
  quantity: number
): { consumed: { quantity: number; unitCost: number }[]; canFullyConsume: boolean } => {
  const batches = sortBatchesByFEFO(
    records.filter((r) => r.flowerId === flowerId && r.remaining > 0)
  );

  const consumed: { quantity: number; unitCost: number }[] = [];
  let remainingToConsume = quantity;

  for (const batch of batches) {
    if (remainingToConsume <= 0) break;
    const take = Math.min(batch.remaining, remainingToConsume);
    if (take > 0) {
      consumed.push({ quantity: take, unitCost: batch.unitCost });
      remainingToConsume -= take;
    }
  }

  return { consumed, canFullyConsume: remainingToConsume <= 0 };
};

const consumeFromBatches = (
  records: PurchaseRecord[],
  flowerId: string,
  quantity: number
): {
  updatedRecords: PurchaseRecord[];
  consumed: { quantity: number; unitCost: number }[];
} => {
  const batches = sortBatchesByFEFO(
    records.filter((r) => r.flowerId === flowerId && r.remaining > 0)
  );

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

const recalcFlowerStockFromBatches = (
  flowerId: string,
  records: PurchaseRecord[]
): { stock: number; totalCost: number; avgCost: number } => {
  let stock = 0;
  let totalCost = 0;
  for (const r of records) {
    if (r.flowerId === flowerId && r.remaining > 0) {
      stock += r.remaining;
      totalCost += r.remaining * r.unitCost;
    }
  }
  totalCost = Number(totalCost.toFixed(2));
  const avgCost = stock > 0 ? Number((totalCost / stock).toFixed(2)) : 0;
  return { stock, totalCost, avgCost };
};

export const useFlowerStore = create<FlowerStore>()(
  persist(
    (set, get) => ({
      flowers: INITIAL_FLOWERS,
      purchaseRecords: [],
      bouquetTemplates: INITIAL_BOUQUET_TEMPLATES,
      bouquetOrders: [],
      wasteRecords: [],
      customerOrders: [],

      addPurchase: (flowerId, quantity, unitCost, supplier, purchaseDate, expiryDate, remark) => {
        if (quantity <= 0 || unitCost < 0) {
          return false;
        }
        const actualPurchaseDate = purchaseDate || today();
        const actualExpiryDate =
          expiryDate || addDays(actualPurchaseDate, DEFAULT_SHELF_LIFE_DAYS[flowerId] || 7);
        const totalCost = Number((quantity * unitCost).toFixed(2));
        const record: PurchaseRecord = {
          id: generateId(),
          flowerId,
          quantity,
          unitCost,
          totalCost,
          remaining: quantity,
          date: today(),
          purchaseDate: actualPurchaseDate,
          expiryDate: actualExpiryDate,
          supplier: supplier || "—",
          remark: remark || "",
        };
        set((state) => {
          const newPurchaseRecords = [record, ...state.purchaseRecords];
          const flowers = state.flowers.map((f) => {
            if (f.id === flowerId) {
              const recalc = recalcFlowerStockFromBatches(flowerId, newPurchaseRecords);
              return { ...f, ...recalc };
            }
            return f;
          });
          return { flowers, purchaseRecords: newPurchaseRecords };
        });
        return true;
      },

      getFlowerBatches: (flowerId) => {
        return sortBatchesByFEFO(
          get().purchaseRecords.filter((r) => r.flowerId === flowerId)
        ).reverse();
      },

      getExpiringBatches: (daysThreshold = 2) => {
        const todayStr = today();
        return sortBatchesByFEFO(
          get().purchaseRecords.filter((r) => {
            if (r.remaining <= 0) return false;
            const daysToExpiry = diffDays(todayStr, r.expiryDate);
            return daysToExpiry <= daysThreshold;
          })
        );
      },

      calculateFlowerRemainingValue: (flowerId) => {
        let value = 0;
        for (const r of get().purchaseRecords) {
          if (r.flowerId === flowerId && r.remaining > 0) {
            value += r.remaining * r.unitCost;
          }
        }
        return Number(value.toFixed(2));
      },

      calculateTotalRemainingValue: () => {
        let value = 0;
        for (const r of get().purchaseRecords) {
          if (r.remaining > 0) value += r.remaining * r.unitCost;
        }
        return Number(value.toFixed(2));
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
          const { consumed } = simulateConsumeFromBatches(
            get().purchaseRecords,
            bf.flowerId,
            bf.quantity
          );
          for (const c of consumed) cost += c.quantity * c.unitCost;
        }
        return Number(cost.toFixed(2));
      },

      makeBouquet: (templateId, sellPrice, customerOrderId) => {
        if (sellPrice <= 0 || isNaN(sellPrice)) {
          return { success: false, message: "售价必须大于0" };
        }
        const template = get().bouquetTemplates.find((t) => t.id === templateId);
        if (!template) return { success: false, message: "花束样式不存在" };
        return get().makeBouquetFromFlowers(
          template.name,
          template.flowers,
          sellPrice,
          customerOrderId
        );
      },

      makeBouquetFromFlowers: (templateName, flowers, sellPrice, customerOrderId) => {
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
          const affectedFlowerIds = flowers.map((bf) => bf.flowerId);
          const flowersList = state.flowers.map((f) => {
            if (affectedFlowerIds.includes(f.id)) {
              const recalc = recalcFlowerStockFromBatches(f.id, purchaseRecords);
              return { ...f, ...recalc };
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
            customerOrderId,
            date: today(),
          };

          const customerOrders = state.customerOrders.map((co) => {
            if (customerOrderId && co.id === customerOrderId && co.status !== "delivered") {
              return { ...co, status: "making" as CustomerOrderStatus, updatedAt: nowISO() };
            }
            return co;
          });

          return {
            flowers: flowersList,
            purchaseRecords,
            bouquetOrders: [order, ...state.bouquetOrders],
            customerOrders,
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
        for (const c of consumed) totalCost += c.quantity * c.unitCost;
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
              const recalc = recalcFlowerStockFromBatches(flowerId, purchaseRecords);
              return { ...f, ...recalc };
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

      addCustomerOrder: (order) => {
        if (!order.customerName.trim() || !order.phone.trim()) {
          return null;
        }
        const newOrder: CustomerOrder = {
          id: generateId(),
          customerName: order.customerName.trim(),
          phone: order.phone.trim(),
          pickupDate: order.pickupDate || today(),
          pickupTime: order.pickupTime || "10:00",
          deposit: Math.max(0, order.deposit || 0),
          finalPayment: Math.max(0, order.finalPayment || 0),
          totalAmount: Math.max(0, order.totalAmount || (order.deposit || 0) + (order.finalPayment || 0)),
          status: order.status || "pending",
          note: order.note || "",
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };
        set((state) => ({ customerOrders: [newOrder, ...state.customerOrders] }));
        return newOrder.id;
      },

      updateCustomerOrder: (id, patch) => {
        const existing = get().customerOrders.find((o) => o.id === id);
        if (!existing) return false;
        set((state) => ({
          customerOrders: state.customerOrders.map((o) =>
            o.id === id ? { ...o, ...patch, updatedAt: nowISO() } : o
          ),
        }));
        return true;
      },

      updateCustomerOrderStatus: (id, status) => {
        return get().updateCustomerOrder(id, { status });
      },

      deleteCustomerOrder: (id) => {
        const existing = get().customerOrders.find((o) => o.id === id);
        if (!existing) return false;
        set((state) => ({ customerOrders: state.customerOrders.filter((o) => o.id !== id) }));
        return true;
      },

      getCustomerOrderById: (id) => {
        return get().customerOrders.find((o) => o.id === id);
      },

      getCustomerOrdersByDate: (date) => {
        return get().customerOrders.filter((o) => o.pickupDate === date);
      },

      getBouquetOrdersByCustomerOrderId: (customerOrderId) => {
        return get().bouquetOrders.filter((o) => o.customerOrderId === customerOrderId);
      },

      getCustomerOrderProfit: (customerOrderId) => {
        const related = get().getBouquetOrdersByCustomerOrderId(customerOrderId);
        let cost = 0;
        let revenue = 0;
        for (const r of related) {
          cost += r.actualCost;
          revenue += r.sellPrice;
        }
        return {
          cost: Number(cost.toFixed(2)),
          revenue: Number(revenue.toFixed(2)),
          profit: Number((revenue - cost).toFixed(2)),
        };
      },

      getSupplierSummary: (yearMonth) => {
        const now = new Date();
        const targetMonth =
          yearMonth || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
        const map = new Map<string, SupplierSummary>();

        for (const p of get().purchaseRecords) {
          if (!p.purchaseDate.startsWith(targetMonth)) continue;
          const key = p.supplier;
          if (!map.has(key)) {
            map.set(key, { supplier: key, flowers: [], totalQuantity: 0, totalCost: 0 });
          }
          const s = map.get(key)!;
          const existingFlower = s.flowers.find((f) => f.flowerId === p.flowerId);
          const flowerName = get().flowers.find((f) => f.id === p.flowerId)?.name || p.flowerId;
          if (existingFlower) {
            existingFlower.quantity += p.quantity;
            existingFlower.totalCost = Number((existingFlower.totalCost + p.totalCost).toFixed(2));
          } else {
            s.flowers.push({
              flowerId: p.flowerId,
              flowerName,
              quantity: p.quantity,
              totalCost: p.totalCost,
            });
          }
          s.totalQuantity += p.quantity;
          s.totalCost = Number((s.totalCost + p.totalCost).toFixed(2));
        }

        return Array.from(map.values()).sort((a, b) => b.totalCost - a.totalCost);
      },

      exportSupplierCSV: (yearMonth) => {
        const summary = get().getSupplierSummary(yearMonth);
        const now = new Date();
        const targetMonth =
          yearMonth || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
        const headers = ["供应商", "花材", "数量(枝)", "金额(元)"];
        const lines: string[] = [`花语轩 ${targetMonth} 供应商对账单`, "", headers.join(",")];
        let grandTotal = 0;
        for (const s of summary) {
          for (const f of s.flowers) {
            lines.push([s.supplier, f.flowerName, f.quantity, f.totalCost.toFixed(2)].join(","));
          }
          lines.push([`${s.supplier} 小计`, "", s.totalQuantity, s.totalCost.toFixed(2)].join(","));
          lines.push("");
          grandTotal += s.totalCost;
        }
        lines.push(["合计", "", "", grandTotal.toFixed(2)].join(","));
        return lines.join("\n");
      },

      getRestockSuggestions: () => {
        const suggestions: RestockSuggestion[] = [];
        const now = new Date();
        const daysWindow = 14;
        const startDate = new Date(now);
        startDate.setDate(now.getDate() - daysWindow + 1);
        const startStr = startDate.toISOString().split("T")[0];

        const usageMap = new Map<string, number>();
        for (const o of get().bouquetOrders) {
          if (o.date >= startStr) {
            for (const fu of o.flowersUsed) {
              usageMap.set(fu.flowerId, (usageMap.get(fu.flowerId) || 0) + fu.quantity);
            }
          }
        }
        for (const w of get().wasteRecords) {
          if (w.date >= startStr) {
            usageMap.set(w.flowerId, (usageMap.get(w.flowerId) || 0) + w.quantity);
          }
        }

        for (const flower of get().flowers) {
          const totalUsage = usageMap.get(flower.id) || 0;
          const avgDailyUsage = Number((totalUsage / daysWindow).toFixed(2));
          const daysLeft = avgDailyUsage > 0 ? Math.floor(flower.stock / avgDailyUsage) : 999;
          const suggestedQuantity =
            avgDailyUsage > 0
              ? Math.max(flower.lowThreshold, Math.ceil(avgDailyUsage * 7) - flower.stock)
              : flower.lowThreshold;
          const urgent = flower.stock <= flower.lowThreshold || daysLeft <= 3;
          suggestions.push({
            flowerId: flower.id,
            flowerName: flower.name,
            emoji: flower.emoji,
            currentStock: flower.stock,
            avgDailyUsage,
            daysLeft,
            suggestedQuantity: Math.max(0, suggestedQuantity),
            urgent,
          });
        }

        return suggestions.sort((a, b) => {
          if (a.urgent && !b.urgent) return -1;
          if (!a.urgent && b.urgent) return 1;
          return a.daysLeft - b.daysLeft;
        });
      },

      getMonthlySummary: (yearMonth) => {
        const now = new Date();
        const targetMonth =
          yearMonth || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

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
            remainingValue: 0,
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

        for (const s of summaries.values()) {
          s.remainingValue = get().calculateFlowerRemainingValue(s.flowerId);
        }

        return Array.from(summaries.values());
      },

      exportMonthlyCSV: (yearMonth) => {
        const summary = get().getMonthlySummary(yearMonth);
        const now = new Date();
        const targetMonth =
          yearMonth || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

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
            const existing = wasteMap.get(w.flowerId) || {
              quantity: 0,
              cost: 0,
              name: w.flowerName,
            };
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

          const orders = get().bouquetOrders.filter(
            (o) => o.date >= weekStartStr && o.date <= weekEndStr
          ).length;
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
      version: 2,
      migrate: (persistedState: any, version) => {
        if (version < 2) {
          const records: PurchaseRecord[] = persistedState.purchaseRecords || [];
          const todayStr = today();
          records.forEach((r: any) => {
            if (!r.expiryDate) {
              const shelfLife = DEFAULT_SHELF_LIFE_DAYS[r.flowerId] || 7;
              r.expiryDate = addDays(r.purchaseDate || r.date || todayStr, shelfLife);
            }
          });
          if (!persistedState.customerOrders) persistedState.customerOrders = [];
        }
        return persistedState;
      },
    }
  )
);
