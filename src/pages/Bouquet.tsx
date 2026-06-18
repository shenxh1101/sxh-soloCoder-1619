import { useState } from "react";
import { Flower2, CheckCircle, AlertCircle, History } from "lucide-react";
import { useFlowerStore } from "@/store/flowerStore";
import type { BouquetTemplate } from "@/types";

export default function Bouquet() {
  const {
    flowers,
    bouquetTemplates,
    bouquetOrders,
    canMakeBouquet,
    calculateBouquetCost,
    makeBouquet,
  } = useFlowerStore();

  const [selectedTemplate, setSelectedTemplate] = useState<BouquetTemplate | null>(null);
  const [sellPrice, setSellPrice] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSelect = (template: BouquetTemplate) => {
    setSelectedTemplate(template);
    setSellPrice(template.suggestedPrice.toString());
  };

  const handleMake = () => {
    if (!selectedTemplate || !sellPrice) return;
    const success = makeBouquet(selectedTemplate.id, Number(sellPrice));
    if (success) {
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        setSelectedTemplate(null);
        setSellPrice("");
      }, 2000);
    }
  };

  const getFlowerEmoji = (flowerId: string) => flowers.find((f) => f.id === flowerId)?.emoji || "🌿";
  const getFlowerName = (flowerId: string) => flowers.find((f) => f.id === flowerId)?.name || flowerId;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">花束制作</h1>
        <p className="text-gray-500 mt-1">选择花束样式，系统自动计算成本与利润</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <h2 className="font-serif text-lg font-semibold text-gray-800 mb-4">选择花束样式</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bouquetTemplates.map((template) => {
              const { canMake, shortages } = canMakeBouquet(template.id);
              const cost = calculateBouquetCost(template.id);
              const isSelected = selectedTemplate?.id === template.id;

              return (
                <div
                  key={template.id}
                  onClick={() => handleSelect(template)}
                  className={`card card-hover cursor-pointer ${
                    isSelected ? "ring-2 ring-rose-300 border-rose-300" : ""
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-800">{template.name}</h3>
                      <p className="text-sm text-gray-500 mt-1">{template.description}</p>
                    </div>
                    <span className="text-3xl">
                      {template.flowers.map((f) => getFlowerEmoji(f.flowerId)).join("")}
                    </span>
                  </div>
                  <div className="mt-4 pt-4 border-t border-rose-50">
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="text-xs text-gray-400">建议售价</span>
                        <p className="text-lg font-bold text-rose-500">¥{template.suggestedPrice}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-gray-400">成本</span>
                        <p className="text-lg font-semibold text-gray-700">¥{cost.toFixed(2)}</p>
                      </div>
                      {canMake ? (
                        <span className="bg-leaf-50 text-leaf-600 text-xs px-2 py-1 rounded-full flex items-center gap-1">
                          <CheckCircle size={12} />
                          可制作
                        </span>
                      ) : (
                        <span className="bg-warm-300/30 text-warm-600 text-xs px-2 py-1 rounded-full flex items-center gap-1">
                          <AlertCircle size={12} />
                          库存不足
                        </span>
                      )}
                    </div>
                    {!canMake && shortages.length > 0 && (
                      <p className="text-xs text-warm-600 mt-2">
                        缺少：{shortages.map((s) => `${s.flower.name}${s.needed - s.available}枝`).join("、")}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          {selectedTemplate ? (
            <div className="card sticky top-6">
              <div className="flex items-center gap-2 mb-4">
                <Flower2 size={20} className="text-rose-400" />
                <h2 className="font-serif text-lg font-semibold text-gray-800">制作确认</h2>
              </div>

              <div className="bg-rose-50 rounded-xl p-4 mb-4">
                <h3 className="font-semibold text-gray-800">{selectedTemplate.name}</h3>
                <p className="text-sm text-gray-500 mt-1">{selectedTemplate.description}</p>
              </div>

              <div className="space-y-2 mb-4">
                <p className="text-sm font-medium text-gray-600">花材明细</p>
                {selectedTemplate.flowers.map((bf) => {
                  const flower = flowers.find((f) => f.id === bf.flowerId);
                  const subtotal = (flower?.avgCost || 0) * bf.quantity;
                  return (
                    <div key={bf.flowerId} className="flex justify-between items-center text-sm py-2 border-b border-gray-50">
                      <span>
                        {flower?.emoji} {flower?.name} × {bf.quantity}
                      </span>
                      <span className="text-gray-600">¥{subtotal.toFixed(2)}</span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3 mb-4">
                <div>
                  <label className="label">售价（元）</label>
                  <input
                    type="number"
                    min="0"
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="bg-gradient-to-br from-leaf-50 to-rose-50 rounded-xl p-4 mb-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">成本</span>
                  <span className="text-gray-800">¥{calculateBouquetCost(selectedTemplate.id).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">售价</span>
                  <span className="text-gray-800">¥{Number(sellPrice || 0).toFixed(2)}</span>
                </div>
                <div className="h-px bg-gray-200 my-2" />
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">利润</span>
                  <span className="text-leaf-600 font-bold text-lg">
                    ¥{(Number(sellPrice || 0) - calculateBouquetCost(selectedTemplate.id)).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">利润率</span>
                  <span className="text-leaf-500">
                    {sellPrice && Number(sellPrice) > 0
                      ? (((Number(sellPrice) - calculateBouquetCost(selectedTemplate.id)) / Number(sellPrice)) * 100).toFixed(1)
                      : 0}
                    %
                  </span>
                </div>
              </div>

              {showSuccess && (
                <div className="bg-leaf-50 text-leaf-600 rounded-xl p-3 text-sm text-center mb-4">
                  ✅ 制作成功！库存已扣减
                </div>
              )}

              <button
                onClick={handleMake}
                disabled={!canMakeBouquet(selectedTemplate.id).canMake || !sellPrice}
                className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
              >
                确认制作
              </button>
            </div>
          ) : (
            <div className="card text-center py-12">
              <Flower2 size={48} className="text-rose-200 mx-auto" />
              <p className="text-gray-400 mt-4">请先选择一个花束样式</p>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <History size={20} className="text-rose-400" />
          <h2 className="font-serif text-lg font-semibold text-gray-800">制作记录</h2>
        </div>
        {bouquetOrders.length === 0 ? (
          <p className="text-gray-400 text-center py-8">暂无制作记录</p>
        ) : (
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-white">
                <tr className="text-left text-sm text-gray-500 border-b border-gray-100">
                  <th className="pb-3 font-medium">日期</th>
                  <th className="pb-3 font-medium">花束</th>
                  <th className="pb-3 font-medium">成本</th>
                  <th className="pb-3 font-medium">售价</th>
                  <th className="pb-3 font-medium">利润</th>
                </tr>
              </thead>
              <tbody>
                {bouquetOrders.map((o) => (
                  <tr key={o.id} className="border-b border-gray-50">
                    <td className="py-3 text-gray-600 text-sm">{o.date}</td>
                    <td className="py-3 font-medium text-gray-800">{o.templateName}</td>
                    <td className="py-3 text-gray-600">¥{o.actualCost.toFixed(2)}</td>
                    <td className="py-3 text-gray-800">¥{o.sellPrice.toFixed(2)}</td>
                    <td className="py-3 font-medium text-leaf-600">+¥{o.profit.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
