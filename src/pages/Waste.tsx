import { useState } from "react";
import { Trash2, AlertTriangle, History } from "lucide-react";
import { useFlowerStore } from "@/store/flowerStore";

const WASTE_REASONS = ["蔫了", "不新鲜", "碰伤", "过期", "其他"];

export default function Waste() {
  const { flowers, wasteRecords, addWaste, getMonthWasteCost, getTodayWasteCost } = useFlowerStore();
  const [selectedFlower, setSelectedFlower] = useState(flowers[0]?.id || "");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState(WASTE_REASONS[0]);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFlower || !quantity) return;
    addWaste(selectedFlower, Number(quantity), reason);
    setQuantity("");
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 2000);
  };

  const todayWaste = getTodayWasteCost();
  const monthWaste = getMonthWasteCost();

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
                  <option key={f.id} value={f.id}>
                    {f.emoji} {f.name}（当前库存：{f.stock}枝，均价¥{f.avgCost.toFixed(2)}）
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">损耗数量（枝）</label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="请输入数量"
                className="input-field"
              />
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
            {quantity && selectedFlower && (
              <div className="bg-warm-300/20 rounded-xl p-4">
                <p className="text-sm text-gray-500">本次损耗金额</p>
                <p className="text-xl font-semibold text-warm-600 mt-1">
                  ¥{(Number(quantity) * (flowers.find((f) => f.id === selectedFlower)?.avgCost || 0)).toFixed(2)}
                </p>
              </div>
            )}
            {showSuccess && (
              <div className="bg-leaf-50 text-leaf-600 rounded-xl p-3 text-sm text-center">
                ✅ 损耗登记成功！库存已扣减
              </div>
            )}
            <button type="submit" className="btn-warm w-full">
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
