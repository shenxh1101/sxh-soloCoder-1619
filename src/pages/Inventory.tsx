import { useState } from "react";
import { Plus, History } from "lucide-react";
import { useFlowerStore } from "@/store/flowerStore";

export default function Inventory() {
  const { flowers, purchaseRecords, addPurchase } = useFlowerStore();
  const [selectedFlower, setSelectedFlower] = useState(flowers[0]?.id || "");
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFlower || !quantity || !unitCost) return;
    addPurchase(selectedFlower, Number(quantity), Number(unitCost));
    setQuantity("");
    setUnitCost("");
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 2000);
  };

  const totalInventoryValue = flowers.reduce((sum, f) => sum + f.totalCost, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">库存管理</h1>
        <p className="text-gray-500 mt-1">管理花材库存和进货记录</p>
      </div>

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
                onChange={(e) => setSelectedFlower(e.target.value)}
                className="input-field"
              >
                {flowers.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.emoji} {f.name}（当前库存：{f.stock}枝）
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">进货数量（枝）</label>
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
              <label className="label">进价（元/枝）</label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                placeholder="请输入单枝进价"
                className="input-field"
              />
            </div>
            {quantity && unitCost && (
              <div className="bg-rose-50 rounded-xl p-4">
                <p className="text-sm text-gray-500">本次进货总价</p>
                <p className="text-xl font-semibold text-rose-500 mt-1">
                  ¥{(Number(quantity) * Number(unitCost)).toFixed(2)}
                </p>
              </div>
            )}
            {showSuccess && (
              <div className="bg-leaf-50 text-leaf-600 rounded-xl p-3 text-sm text-center">
                ✅ 进货登记成功！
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
                <span className="text-gray-500">库存总价值</span>
                <span className="text-2xl font-bold text-gray-800">¥{totalInventoryValue.toFixed(2)}</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-sm text-gray-500 border-b border-gray-100">
                    <th className="pb-3 font-medium">花材</th>
                    <th className="pb-3 font-medium">库存</th>
                    <th className="pb-3 font-medium">均价</th>
                    <th className="pb-3 font-medium">总价值</th>
                    <th className="pb-3 font-medium">状态</th>
                  </tr>
                </thead>
                <tbody>
                  {flowers.map((f) => (
                    <tr key={f.id} className="border-b border-gray-50">
                      <td className="py-3">
                        <span className="text-xl mr-2">{f.emoji}</span>
                        <span className="font-medium text-gray-800">{f.name}</span>
                      </td>
                      <td className="py-3 text-gray-700">{f.stock} 枝</td>
                      <td className="py-3 text-gray-700">¥{f.avgCost.toFixed(2)}</td>
                      <td className="py-3 text-gray-700">¥{f.totalCost.toFixed(2)}</td>
                      <td className="py-3">
                        {f.stock < f.lowThreshold ? (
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
                  ))}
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
                      <th className="pb-3 font-medium">日期</th>
                      <th className="pb-3 font-medium">花材</th>
                      <th className="pb-3 font-medium">数量</th>
                      <th className="pb-3 font-medium">进价</th>
                      <th className="pb-3 font-medium">总价</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchaseRecords.map((r) => {
                      const flower = flowers.find((f) => f.id === r.flowerId);
                      return (
                        <tr key={r.id} className="border-b border-gray-50">
                          <td className="py-3 text-gray-600 text-sm">{r.date}</td>
                          <td className="py-3">
                            {flower?.emoji} {flower?.name}
                          </td>
                          <td className="py-3 text-gray-700">{r.quantity} 枝</td>
                          <td className="py-3 text-gray-700">¥{r.unitCost.toFixed(2)}</td>
                          <td className="py-3 font-medium text-gray-800">¥{r.totalCost.toFixed(2)}</td>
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
