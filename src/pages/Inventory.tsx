import { useState, useMemo } from "react";
import {
  Plus,
  History,
  Package,
  ChevronDown,
  ChevronUp,
  CalendarClock,
  AlertTriangle,
  Lightbulb,
} from "lucide-react";
import { useFlowerStore } from "@/store/flowerStore";
import { DEFAULT_SHELF_LIFE_DAYS } from "@/types";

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

export default function Inventory() {
  const {
    flowers,
    purchaseRecords,
    addPurchase,
    getFlowerBatches,
    calculateFlowerRemainingValue,
    calculateTotalRemainingValue,
    getExpiringBatches,
    getRestockSuggestions,
  } = useFlowerStore();

  const todayStr = new Date().toISOString().split("T")[0];
  const [selectedFlower, setSelectedFlower] = useState(flowers[0]?.id || "");
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [supplier, setSupplier] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(todayStr);
  const [expiryDate, setExpiryDate] = useState(
    addDays(todayStr, DEFAULT_SHELF_LIFE_DAYS[flowers[0]?.id] || 7)
  );
  const [remark, setRemark] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [expandedFlower, setExpandedFlower] = useState<string | null>(null);

  const expiringBatches = useMemo(() => getExpiringBatches(2), [getExpiringBatches]);
  const restockSuggestions = useMemo(() => getRestockSuggestions(), [getRestockSuggestions]);

  const handleFlowerChange = (fid: string) => {
    setSelectedFlower(fid);
    setExpiryDate(addDays(purchaseDate, DEFAULT_SHELF_LIFE_DAYS[fid] || 7));
  };

  const handlePurchaseDateChange = (d: string) => {
    setPurchaseDate(d);
    setExpiryDate(addDays(d, DEFAULT_SHELF_LIFE_DAYS[selectedFlower] || 7));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!selectedFlower) {
      setErrorMsg("请选择花材");
      return;
    }
    if (!quantity || Number(quantity) <= 0) {
      setErrorMsg("请输入正确的进货数量");
      return;
    }
    if (unitCost === "" || Number(unitCost) < 0) {
      setErrorMsg("请输入正确的进价");
      return;
    }
    if (expiryDate && expiryDate < purchaseDate) {
      setErrorMsg("到期日期不能早于进货日期");
      return;
    }

    const success = addPurchase(
      selectedFlower,
      Number(quantity),
      Number(unitCost),
      supplier,
      purchaseDate,
      expiryDate,
      remark
    );

    if (success) {
      setQuantity("");
      setUnitCost("");
      setSupplier("");
      setRemark("");
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } else {
      setErrorMsg("进货登记失败，请检查输入");
    }
  };

  const totalInventoryValue = calculateTotalRemainingValue();

  const getBatchExpiryClass = (expiry: string, remaining: number) => {
    if (remaining <= 0) return "bg-gray-100 text-gray-400";
    const days = diffDays(todayStr, expiry);
    if (days < 0) return "bg-warm-300/40 text-warm-700";
    if (days <= 1) return "bg-rose-100 text-rose-600";
    if (days <= 2) return "bg-warm-300/30 text-warm-600";
    return "bg-leaf-50 text-leaf-600";
  };

  const getBatchExpiryLabel = (expiry: string, remaining: number) => {
    if (remaining <= 0) return "已用完";
    const days = diffDays(todayStr, expiry);
    if (days < 0) return `已过期${-days}天`;
    if (days === 0) return "今日到期";
    if (days === 1) return "明日到期";
    return `剩${days}天`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">库存管理</h1>
        <p className="text-gray-500 mt-1">管理花材库存和进货记录</p>
      </div>

      {expiringBatches.length > 0 && (
        <div className="card bg-gradient-to-r from-warm-300/20 to-rose-50 border-warm-300/50">
          <div className="flex items-start gap-3">
            <AlertTriangle className="text-warm-500 flex-shrink-0 mt-0.5" size={22} />
            <div className="flex-1">
              <h3 className="font-semibold text-warm-700 mb-2">
                ⚠️ 有 {expiringBatches.length} 个批次即将到期
              </h3>
              <div className="flex flex-wrap gap-2">
                {expiringBatches.slice(0, 5).map((b) => {
                  const f = flowers.find((x) => x.id === b.flowerId);
                  return (
                    <span
                      key={b.id}
                      className="bg-white/80 text-sm px-3 py-1.5 rounded-lg border border-warm-300/50"
                    >
                      {f?.emoji} {f?.name} {b.remaining}枝 · {getBatchExpiryLabel(b.expiryDate, b.remaining)}
                    </span>
                  );
                })}
                {expiringBatches.length > 5 && (
                  <span className="text-sm text-warm-600 self-center">
                    还有 {expiringBatches.length - 5} 个批次…
                  </span>
                )}
              </div>
              <p className="text-xs text-warm-600 mt-2">
                建议制作花束或登记损耗时优先使用这些批次，避免浪费
              </p>
            </div>
          </div>
        </div>
      )}

      {restockSuggestions.filter((r) => r.urgent).length > 0 && (
        <div className="card bg-gradient-to-r from-blue-50 to-leaf-50 border-leaf-100">
          <div className="flex items-start gap-3">
            <Lightbulb className="text-leaf-500 flex-shrink-0 mt-0.5" size={22} />
            <div className="flex-1">
              <h3 className="font-semibold text-leaf-700 mb-2">💡 智能补货建议</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {restockSuggestions
                  .filter((r) => r.urgent)
                  .map((r) => (
                    <div
                      key={r.flowerId}
                      className="bg-white/80 rounded-lg p-3 border border-leaf-100"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-gray-800">
                          {r.emoji} {r.flowerName}
                        </span>
                        <span className="text-xs bg-warm-300/30 text-warm-600 px-2 py-0.5 rounded-full">
                          需补货
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 space-y-0.5">
                        <p>当前库存：{r.currentStock} 枝</p>
                        <p>日均用量：{r.avgDailyUsage} 枝</p>
                        <p>
                          按目前用量还能撑{" "}
                          <b className={r.daysLeft <= 3 ? "text-warm-600" : "text-gray-700"}>
                            {r.daysLeft >= 999 ? "∞" : r.daysLeft} 天
                          </b>
                        </p>
                        <p className="text-leaf-600 font-medium pt-1">
                          建议补货：{r.suggestedQuantity} 枝
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Plus size={20} className="text-rose-400" />
            <h2 className="font-serif text-lg font-semibold text-gray-800">登记进货</h2>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">选择花材</label>
              <select
                value={selectedFlower}
                onChange={(e) => handleFlowerChange(e.target.value)}
                className="input-field"
              >
                {flowers.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.emoji} {f.name}（当前库存：{f.stock}枝）
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">进货数量（枝）</label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="数量"
                  className="input-field"
                />
              </div>
              <div>
                <label className="label">进价（元/枝）</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={unitCost}
                  onChange={(e) => setUnitCost(e.target.value)}
                  placeholder="进价"
                  className="input-field"
                />
              </div>
            </div>
            <div>
              <label className="label">供应商</label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="如：云南花卉基地"
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">进货日期</label>
                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => handlePurchaseDateChange(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label flex items-center gap-1">
                  <CalendarClock size={14} />
                  到期日期
                </label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>
            <div>
              <label className="label">备注</label>
              <input
                type="text"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="如：A级、红色"
                className="input-field"
              />
            </div>
            {quantity && unitCost && Number(quantity) > 0 && Number(unitCost) >= 0 && (
              <div className="bg-rose-50 rounded-xl p-4">
                <p className="text-sm text-gray-500">本次进货总价</p>
                <p className="text-xl font-semibold text-rose-500 mt-1">
                  ¥{(Number(quantity) * Number(unitCost)).toFixed(2)}
                </p>
              </div>
            )}
            {showSuccess && (
              <div className="bg-leaf-50 text-leaf-600 rounded-xl p-3 text-sm text-center">
                ✅ 进货登记成功！批次已创建
              </div>
            )}
            {errorMsg && (
              <div className="bg-warm-300/20 text-warm-600 rounded-xl p-3 text-sm text-center">
                ⚠️ {errorMsg}
              </div>
            )}
            <button type="submit" className="btn-primary w-full">
              确认进货
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h2 className="font-serif text-lg font-semibold text-gray-800 mb-4">花材库存</h2>
            <div className="bg-gradient-to-r from-rose-50 to-leaf-50 rounded-xl p-4 mb-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-500">库存总价值（按剩余批次计算）</span>
                <span className="text-2xl font-bold text-gray-800">
                  ¥{totalInventoryValue.toFixed(2)}
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-sm text-gray-500 border-b border-gray-100">
                    <th className="pb-3 font-medium"></th>
                    <th className="pb-3 font-medium">花材</th>
                    <th className="pb-3 font-medium">库存</th>
                    <th className="pb-3 font-medium">均价</th>
                    <th className="pb-3 font-medium">剩余价值</th>
                    <th className="pb-3 font-medium">状态</th>
                  </tr>
                </thead>
                <tbody>
                  {flowers.map((f) => {
                    const batches = getFlowerBatches(f.id).slice(0, 5);
                    const isExpanded = expandedFlower === f.id;
                    const remainingValue = calculateFlowerRemainingValue(f.id);
                    const suggestion = restockSuggestions.find((s) => s.flowerId === f.id);
                    return (
                      <>
                        <tr
                          key={f.id}
                          className="border-b border-gray-50 cursor-pointer hover:bg-rose-50/30"
                          onClick={() => setExpandedFlower(isExpanded ? null : f.id)}
                        >
                          <td className="py-3">
                            {batches.length > 0 &&
                              (isExpanded ? (
                                <ChevronUp size={16} className="text-gray-400" />
                              ) : (
                                <ChevronDown size={16} className="text-gray-400" />
                              ))}
                          </td>
                          <td className="py-3">
                            <span className="text-xl mr-2">{f.emoji}</span>
                            <span className="font-medium text-gray-800">{f.name}</span>
                            {batches.length > 0 && (
                              <span className="text-xs text-gray-400 ml-2">
                                （{batches.length} 批次）
                              </span>
                            )}
                          </td>
                          <td className="py-3 text-gray-700">{f.stock} 枝</td>
                          <td className="py-3 text-gray-700">¥{f.avgCost.toFixed(2)}</td>
                          <td className="py-3 text-gray-700 font-medium">
                            ¥{remainingValue.toFixed(2)}
                          </td>
                          <td className="py-3">
                            {suggestion?.urgent ? (
                              <span className="bg-warm-300/30 text-warm-600 text-xs px-2 py-1 rounded-full">
                                {f.stock === 0 ? "已缺货" : "建议补货"}
                              </span>
                            ) : f.stock < f.lowThreshold ? (
                              <span className="bg-warm-300/30 text-warm-600 text-xs px-2 py-1 rounded-full">
                                库存不足
                              </span>
                            ) : (
                              <span className="bg-leaf-50 text-leaf-600 text-xs px-2 py-1 rounded-full">
                                充足
                              </span>
                            )}
                          </td>
                        </tr>
                        {isExpanded && batches.length > 0 && (
                          <tr className="bg-gray-50">
                            <td colSpan={6} className="py-0">
                              <div className="p-4">
                                <p className="text-xs text-gray-400 mb-2 flex items-center gap-1">
                                  <Package size={12} /> 最近批次（按到期时间排序，FEFO）
                                </p>
                                <div className="space-y-2">
                                  {batches.map((batch) => {
                                    const daysToExpiry = diffDays(todayStr, batch.expiryDate);
                                    const isUrgent =
                                      batch.remaining > 0 && daysToExpiry <= 2;
                                    return (
                                      <div
                                        key={batch.id}
                                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm bg-white rounded-lg p-3 border ${
                                          isUrgent
                                            ? "border-warm-300 bg-warm-50/30"
                                            : "border-gray-100"
                                        }`}
                                      >
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                          <span className="text-gray-500">
                                            进货 {batch.purchaseDate}
                                          </span>
                                          <span className="text-gray-400">|</span>
                                          <span className="text-gray-600">
                                            {batch.supplier || "—"}
                                          </span>
                                          <span className="text-gray-400">|</span>
                                          <span className="text-gray-600 flex items-center gap-1">
                                            <CalendarClock size={12} />
                                            到期 {batch.expiryDate}
                                          </span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                          <span className="text-gray-600">
                                            进货 <b>{batch.quantity}</b> 枝 @ ¥
                                            {batch.unitCost.toFixed(2)}
                                          </span>
                                          <span
                                            className={`px-2 py-0.5 rounded-full text-xs ${getBatchExpiryClass(
                                              batch.expiryDate,
                                              batch.remaining
                                            )}`}
                                          >
                                            剩余 {batch.remaining} 枝 ·{" "}
                                            {getBatchExpiryLabel(batch.expiryDate, batch.remaining)}
                                          </span>
                                        </div>
                                        {batch.remark && (
                                          <div className="text-xs text-gray-400 w-full">
                                            备注：{batch.remark}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <History size={20} className="text-rose-400" />
              <h2 className="font-serif text-lg font-semibold text-gray-800">进货记录</h2>
            </div>
            {purchaseRecords.length === 0 ? (
              <p className="text-gray-400 text-center py-8">暂无进货记录</p>
            ) : (
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full">
                  <thead className="sticky top-0 bg-white">
                    <tr className="text-left text-sm text-gray-500 border-b border-gray-100">
                      <th className="pb-3 font-medium">进货日期</th>
                      <th className="pb-3 font-medium">到期日期</th>
                      <th className="pb-3 font-medium">花材</th>
                      <th className="pb-3 font-medium">供应商</th>
                      <th className="pb-3 font-medium">数量</th>
                      <th className="pb-3 font-medium">剩余</th>
                      <th className="pb-3 font-medium">进价</th>
                      <th className="pb-3 font-medium">总价</th>
                      <th className="pb-3 font-medium">备注</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchaseRecords.map((r) => {
                      const flower = flowers.find((f) => f.id === r.flowerId);
                      return (
                        <tr key={r.id} className="border-b border-gray-50">
                          <td className="py-3 text-gray-600 text-sm">{r.purchaseDate}</td>
                          <td className="py-3 text-sm">
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs ${getBatchExpiryClass(
                                r.expiryDate,
                                r.remaining
                              )}`}
                            >
                              {r.expiryDate}
                            </span>
                          </td>
                          <td className="py-3">
                            {flower?.emoji} {flower?.name}
                          </td>
                          <td className="py-3 text-gray-600 text-sm">{r.supplier || "—"}</td>
                          <td className="py-3 text-gray-700">{r.quantity} 枝</td>
                          <td className="py-3">
                            <span
                              className={
                                r.remaining === 0 ? "text-gray-400" : "text-leaf-600 font-medium"
                              }
                            >
                              {r.remaining} 枝
                            </span>
                          </td>
                          <td className="py-3 text-gray-700">¥{r.unitCost.toFixed(2)}</td>
                          <td className="py-3 font-medium text-gray-800">
                            ¥{r.totalCost.toFixed(2)}
                          </td>
                          <td className="py-3 text-gray-500 text-sm max-w-[120px] truncate">
                            {r.remark || "—"}
                          </td>
                        </tr>
                      );
                    })}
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
