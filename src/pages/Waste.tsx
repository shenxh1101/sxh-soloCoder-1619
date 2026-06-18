import { useState, useEffect } from "react";
import { Trash2, AlertTriangle, History, Info } from "lucide-react";
import { useFlowerStore } from "@/store/flowerStore";
import type { PurchaseRecord } from "@/types";

const WASTE_REASONS = ["蔫了", "不新鲜", "碰伤", "过期", "其他"];

const sortBatchesByFEFO = (batches: PurchaseRecord[]): PurchaseRecord[] => {
  return [...batches].sort((a, b) => {
    const expiryCompare = a.expiryDate.localeCompare(b.expiryDate);
    if (expiryCompare !== 0) return expiryCompare;
    return a.purchaseDate.localeCompare(b.purchaseDate);
  });
};

const simulateWasteCost = (
  records: PurchaseRecord[],
  flowerId: string,
  quantity: number
): number => {
  const batches = sortBatchesByFEFO(
    records.filter((r) => r.flowerId === flowerId && r.remaining > 0)
  );
  let cost = 0;
  let remaining = quantity;
  for (const b of batches) {
    if (remaining <= 0) break;
    const take = Math.min(b.remaining, remaining);
    cost += take * b.unitCost;
    remaining -= take;
  }
  return Number(cost.toFixed(2));
};

export default function Waste() {
  const {
    flowers,
    wasteRecords,
    purchaseRecords,
    addWaste,
    getMonthWasteCost,
    getTodayWasteCost,
    getMaxWasteQuantity,
  } = useFlowerStore();
  const [selectedFlower, setSelectedFlower] = useState(flowers[0]?.id || "");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState(WASTE_REASONS[0]);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const maxQuantity = getMaxWasteQuantity(selectedFlower);
  const currentFlower = flowers.find((f) => f.id === selectedFlower);

  useEffect(() => {
    setQuantity("");
    setMessage(null);
  }, [selectedFlower]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!selectedFlower) {
      setMessage({ type: "error", text: "请选择花材" });
      return;
    }
    if (!quantity || Number(quantity) <= 0) {
      setMessage({ type: "error", text: "请输入正确的损耗数量" });
      return;
    }

    const numQuantity = Number(quantity);
    if (numQuantity > maxQuantity) {
      setMessage({
        type: "error",
        text: `损耗数量不能超过当前库存（最多${maxQuantity}枝）`,
      });
      return;
    }

    const result = addWaste(selectedFlower, numQuantity, reason);
    if (result.success) {
      setQuantity("");
      setMessage({ type: "success", text: "✅ 损耗登记成功！库存已扣减" });
      setTimeout(() => setMessage(null), 2000);
    } else {
      setMessage({ type: "error", text: result.message });
    }
  };

  const todayWaste = getTodayWasteCost();
  const monthWaste = getMonthWasteCost();
  const numQuantity = Number(quantity) || 0;
  const estimatedCost =
    numQuantity > 0 ? simulateWasteCost(purchaseRecords, selectedFlower, numQuantity) : 0;
  const isOverStock = numQuantity > maxQuantity;
  const isValidQuantity = numQuantity > 0 && numQuantity <= maxQuantity;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">损耗管理</h1>
        <p className="text-gray-500 mt-1">每日结束时登记蔫掉的花材，系统自动扣减库存</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card bg-gradient-to-br from-warm-300/20 to-warm-300/10 border-warm-300/50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">今日损耗金额</p>
              <p className="text-2xl font-bold text-warm-600 mt-1">¥{todayWaste.toFixed(2)}</p>
            </div>
            <AlertTriangle className="text-warm-500" size={28} />
          </div>
        </div>
        <div className="card bg-gradient-to-br from-rose-50 to-rose-100/50 border-rose-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">本月累计损耗</p>
              <p className="text-2xl font-bold text-rose-500 mt-1">¥{monthWaste.toFixed(2)}</p>
            </div>
            <Trash2 className="text-rose-400" size={28} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Trash2 size={20} className="text-warm-500" />
            <h2 className="font-serif text-lg font-semibold text-gray-800">登记损耗</h2>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">选择花材</label>
              <select
                value={selectedFlower}
                onChange={(e) => setSelectedFlower(e.target.value)}
                className="input-field"
              >
                {flowers.map((f) => (
                  <option key={f.id} value={f.id} disabled={f.stock === 0}>
                    {f.emoji} {f.name}（库存：{f.stock}枝，均价¥{f.avgCost.toFixed(2)}）
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
              <div className="flex items-start gap-2">
                <Info size={16} className="text-blue-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-blue-700">
                    当前最多可登记 <b>{maxQuantity}</b> 枝
                    {currentFlower && maxQuantity > 0 && (
                      <span className="text-blue-600">
                        （{currentFlower.emoji} {currentFlower.name}）
                      </span>
                    )}
                  </p>
                  {maxQuantity === 0 && (
                    <p className="text-xs text-blue-500 mt-0.5">该花材已无库存，请先进货</p>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="label">损耗数量（枝）</label>
              <input
                type="number"
                min="1"
                max={maxQuantity}
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  setMessage(null);
                }}
                placeholder={`请输入数量（最多${maxQuantity}）`}
                disabled={maxQuantity === 0}
                className={`input-field ${isOverStock ? "border-warm-500 bg-warm-50" : ""} ${
                  maxQuantity === 0 ? "opacity-50 cursor-not-allowed" : ""
                }`}
              />
              {isOverStock && (
                <p className="text-xs text-warm-600 mt-1">
                  ⚠️ 数量超过库存！最多只能登记 {maxQuantity} 枝
                </p>
              )}
            </div>
            <div>
              <label className="label">损耗原因</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="input-field"
              >
                {WASTE_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            {isValidQuantity && (
              <div className="bg-warm-300/20 rounded-xl p-4">
                <p className="text-sm text-gray-500">本次损耗金额</p>
                <p className="text-xl font-semibold text-warm-600 mt-1">¥{estimatedCost.toFixed(2)}</p>
              </div>
            )}
            {message && (
              <div
                className={`rounded-xl p-3 text-sm text-center ${
                  message.type === "success"
                    ? "bg-leaf-50 text-leaf-600"
                    : "bg-warm-300/20 text-warm-600"
                }`}
              >
                {message.text}
              </div>
            )}
            <button
              type="submit"
              disabled={maxQuantity === 0 || !isValidQuantity}
              className="btn-warm w-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              确认损耗
            </button>
          </form>
        </div>

        <div className="lg:col-span-2">
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <History size={20} className="text-warm-500" />
              <h2 className="font-serif text-lg font-semibold text-gray-800">损耗记录</h2>
            </div>
            {wasteRecords.length === 0 ? (
              <p className="text-gray-400 text-center py-12">暂无损耗记录</p>
            ) : (
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full">
                  <thead className="sticky top-0 bg-white">
                    <tr className="text-left text-sm text-gray-500 border-b border-gray-100">
                      <th className="pb-3 font-medium">日期</th>
                      <th className="pb-3 font-medium">花材</th>
                      <th className="pb-3 font-medium">数量</th>
                      <th className="pb-3 font-medium">单价</th>
                      <th className="pb-3 font-medium">金额</th>
                      <th className="pb-3 font-medium">原因</th>
                    </tr>
                  </thead>
                  <tbody>
                    {wasteRecords.map((r) => (
                      <tr key={r.id} className="border-b border-gray-50">
                        <td className="py-3 text-gray-600 text-sm">{r.date}</td>
                        <td className="py-3">
                          {flowers.find((f) => f.id === r.flowerId)?.emoji} {r.flowerName}
                        </td>
                        <td className="py-3 text-gray-700">{r.quantity} 枝</td>
                        <td className="py-3 text-gray-600">¥{r.unitCost.toFixed(2)}</td>
                        <td className="py-3 font-medium text-warm-600">¥{r.totalCost.toFixed(2)}</td>
                        <td className="py-3 text-gray-500 text-sm">{r.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
