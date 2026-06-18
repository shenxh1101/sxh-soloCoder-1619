import { useState, useMemo } from "react";
import {
  Flower2,
  CheckCircle,
  AlertCircle,
  History,
  Plus,
  Save,
  Trash2,
  Sparkles,
  ClipboardList,
} from "lucide-react";
import { useFlowerStore } from "@/store/flowerStore";
import type { BouquetTemplate, BouquetFlower, PurchaseRecord } from "@/types";

const sortBatchesByFEFO = (batches: PurchaseRecord[]): PurchaseRecord[] => {
  return [...batches].sort((a, b) => {
    const expiryCompare = a.expiryDate.localeCompare(b.expiryDate);
    if (expiryCompare !== 0) return expiryCompare;
    return a.purchaseDate.localeCompare(b.purchaseDate);
  });
};

const simulateFlowerCost = (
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

type Mode = "template" | "custom";

export default function Bouquet() {
  const {
    flowers,
    bouquetTemplates,
    bouquetOrders,
    customerOrders,
    purchaseRecords,
    canMakeBouquet,
    canMakeBouquetFromFlowers,
    calculateBouquetCost,
    calculateBouquetCostFromFlowers,
    makeBouquet,
    makeBouquetFromFlowers,
    addCustomTemplate,
    deleteCustomTemplate,
  } = useFlowerStore();

  const [mode, setMode] = useState<Mode>("template");
  const [selectedTemplate, setSelectedTemplate] = useState<BouquetTemplate | null>(null);
  const [customFlowers, setCustomFlowers] = useState<BouquetFlower[]>([]);
  const [customName, setCustomName] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [customSuggestedPrice, setCustomSuggestedPrice] = useState("");
  const [sellPrice, setSellPrice] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [selectedCustomerOrderId, setSelectedCustomerOrderId] = useState("");

  const pendingOrders = useMemo(
    () =>
      customerOrders.filter(
        (o) => o.status === "pending" || o.status === "confirmed" || o.status === "making"
      ),
    [customerOrders]
  );

  const getFlowerEmoji = (flowerId: string) => flowers.find((f) => f.id === flowerId)?.emoji || "🌿";

  const handleSelectTemplate = (template: BouquetTemplate) => {
    setSelectedTemplate(template);
    setSellPrice(template.suggestedPrice.toString());
    setCustomFlowers([]);
    setCustomName("");
    setCustomDescription("");
    setCustomSuggestedPrice("");
    setMessage(null);
  };

  const handleAddCustomFlower = (flowerId: string) => {
    const existing = customFlowers.find((f) => f.flowerId === flowerId);
    if (existing) {
      setCustomFlowers(customFlowers.map((f) => (f.flowerId === flowerId ? { ...f, quantity: f.quantity + 1 } : f)));
    } else {
      setCustomFlowers([...customFlowers, { flowerId, quantity: 1 }]);
    }
    setMessage(null);
  };

  const handleUpdateCustomQuantity = (flowerId: string, quantity: number) => {
    if (quantity <= 0) {
      setCustomFlowers(customFlowers.filter((f) => f.flowerId !== flowerId));
    } else {
      setCustomFlowers(customFlowers.map((f) => (f.flowerId === flowerId ? { ...f, quantity } : f)));
    }
    setMessage(null);
  };

  const handleSwitchToCustom = () => {
    setMode("custom");
    setSelectedTemplate(null);
    setSellPrice("");
    setCustomFlowers([]);
    setCustomName("");
    setCustomDescription("");
    setCustomSuggestedPrice("");
    setMessage(null);
  };

  const handleSwitchToTemplate = () => {
    setMode("template");
    setCustomFlowers([]);
    setCustomName("");
    setCustomDescription("");
    setCustomSuggestedPrice("");
    setSellPrice("");
    setMessage(null);
  };

  const handleSaveAsTemplate = () => {
    if (!customName.trim()) {
      setMessage({ type: "error", text: "请输入花束名称" });
      return;
    }
    if (customFlowers.filter((f) => f.quantity > 0).length === 0) {
      setMessage({ type: "error", text: "请至少选择一种花材" });
      return;
    }
    if (!customSuggestedPrice || Number(customSuggestedPrice) <= 0) {
      setMessage({ type: "error", text: "请输入有效的建议售价" });
      return;
    }
    const id = addCustomTemplate(
      customName,
      customDescription,
      Number(customSuggestedPrice),
      customFlowers.filter((f) => f.quantity > 0)
    );
    if (id) {
      setMessage({ type: "success", text: "✨ 模板保存成功！" });
      setShowSaveTemplate(false);
      setCustomName("");
      setCustomDescription("");
      setCustomSuggestedPrice("");
      // 切换到模板模式并选中新模板
      const newTemplate = bouquetTemplates.find((t) => t.id === id);
      if (newTemplate) {
        setMode("template");
        setSelectedTemplate(newTemplate);
        setSellPrice(newTemplate.suggestedPrice.toString());
      }
    } else {
      setMessage({ type: "error", text: "保存失败，请检查输入" });
    }
  };

  const handleDeleteTemplate = (templateId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("确定要删除这个自定义模板吗？")) {
      deleteCustomTemplate(templateId);
      if (selectedTemplate?.id === templateId) {
        setSelectedTemplate(null);
        setSellPrice("");
      }
      setMessage({ type: "success", text: "模板已删除" });
    }
  };

  const handleMakeFromTemplate = () => {
    if (!selectedTemplate) {
      setMessage({ type: "error", text: "请选择一个花束样式" });
      return;
    }
    if (!sellPrice || Number(sellPrice) <= 0 || isNaN(Number(sellPrice))) {
      setMessage({ type: "error", text: "请输入有效的售价（必须大于0）" });
      return;
    }
    const result = makeBouquet(
      selectedTemplate.id,
      Number(sellPrice),
      selectedCustomerOrderId || undefined
    );
    if (result.success) {
      setMessage({ type: "success", text: "✅ 制作成功！库存已扣减" });
      setTimeout(() => {
        setMessage(null);
        setSelectedTemplate(null);
        setSellPrice("");
        setSelectedCustomerOrderId("");
      }, 2000);
    } else {
      setMessage({ type: "error", text: result.message });
    }
  };

  const handleMakeCustom = () => {
    const validFlowers = customFlowers.filter((f) => f.quantity > 0);
    if (validFlowers.length === 0) {
      setMessage({ type: "error", text: "请至少选择一种花材" });
      return;
    }
    if (!sellPrice || Number(sellPrice) <= 0 || isNaN(Number(sellPrice))) {
      setMessage({ type: "error", text: "请输入有效的售价（必须大于0）" });
      return;
    }
    const result = makeBouquetFromFlowers(
      customName.trim() || "自定义花束",
      validFlowers,
      Number(sellPrice),
      selectedCustomerOrderId || undefined
    );
    if (result.success) {
      setMessage({ type: "success", text: "✅ 制作成功！库存已扣减" });
      setTimeout(() => {
        setMessage(null);
        setCustomFlowers([]);
        setSellPrice("");
        setCustomName("");
        setSelectedCustomerOrderId("");
      }, 2000);
    } else {
      setMessage({ type: "error", text: result.message });
    }
  };

  const currentCost =
    mode === "template" && selectedTemplate
      ? calculateBouquetCost(selectedTemplate.id)
      : calculateBouquetCostFromFlowers(customFlowers.filter((f) => f.quantity > 0));

  const currentCanMake =
    mode === "template" && selectedTemplate
      ? canMakeBouquet(selectedTemplate.id)
      : canMakeBouquetFromFlowers(customFlowers.filter((f) => f.quantity > 0));

  const currentFlowers =
    mode === "template" && selectedTemplate
      ? selectedTemplate.flowers
      : customFlowers.filter((f) => f.quantity > 0);

  const isValidPrice = sellPrice !== "" && Number(sellPrice) > 0 && !isNaN(Number(sellPrice));
  const profit = isValidPrice ? Number(sellPrice) - currentCost : 0;
  const profitMargin = isValidPrice && Number(sellPrice) > 0 ? (profit / Number(sellPrice)) * 100 : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">花束制作</h1>
        <p className="text-gray-500 mt-1">选择或自定义花束样式，系统自动计算成本与利润</p>
      </div>

      <div className="flex gap-2 mb-4">
        <button
          onClick={handleSwitchToTemplate}
          className={`px-4 py-2 rounded-xl font-medium transition-all ${
            mode === "template"
              ? "bg-rose-300 text-white shadow-sm"
              : "bg-white text-gray-600 hover:bg-rose-50 border border-rose-100"
          }`}
        >
          选择模板
        </button>
        <button
          onClick={handleSwitchToCustom}
          className={`px-4 py-2 rounded-xl font-medium transition-all ${
            mode === "custom"
              ? "bg-rose-300 text-white shadow-sm"
              : "bg-white text-gray-600 hover:bg-rose-50 border border-rose-100"
          }`}
        >
          <span className="flex items-center gap-1">
            <Sparkles size={16} />
            自定义花束
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {mode === "template" ? (
            <>
              <h2 className="font-serif text-lg font-semibold text-gray-800 mb-4">选择花束样式</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {bouquetTemplates.map((template) => {
                  const { canMake, shortages } = canMakeBouquet(template.id);
                  const cost = calculateBouquetCost(template.id);
                  const isSelected = selectedTemplate?.id === template.id;

                  return (
                    <div
                      key={template.id}
                      onClick={() => handleSelectTemplate(template)}
                      className={`card card-hover cursor-pointer relative ${
                        isSelected ? "ring-2 ring-rose-300 border-rose-300" : ""
                      }`}
                    >
                      {template.isCustom && (
                        <button
                          onClick={(e) => handleDeleteTemplate(template.id, e)}
                          className="absolute top-3 right-3 p-1.5 rounded-lg bg-gray-100 hover:bg-warm-300/30 text-gray-400 hover:text-warm-600 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                      <div className="flex items-start justify-between pr-8">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-gray-800">{template.name}</h3>
                            {template.isCustom && (
                              <span className="text-xs bg-purple-100 text-purple-600 px-2 py-0.5 rounded-full">
                                自定义
                              </span>
                            )}
                          </div>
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
            </>
          ) : (
            <>
              <h2 className="font-serif text-lg font-semibold text-gray-800 mb-4">自定义花束</h2>

              <div className="card mb-4">
                <h3 className="font-medium text-gray-700 mb-3">选择花材</h3>
                <div className="grid grid-cols-5 gap-2 mb-4">
                  {flowers.map((f) => {
                    const used = customFlowers.find((cf) => cf.flowerId === f.id)?.quantity || 0;
                    return (
                      <button
                        key={f.id}
                        onClick={() => handleAddCustomFlower(f.id)}
                        disabled={f.stock === 0}
                        className={`p-3 rounded-xl text-center transition-all border-2 ${
                          f.stock === 0
                            ? "bg-gray-50 border-gray-100 opacity-50 cursor-not-allowed"
                            : used > 0
                            ? "bg-rose-50 border-rose-200"
                            : "bg-white border-rose-100 hover:bg-rose-50"
                        }`}
                      >
                        <span className="text-2xl block">{f.emoji}</span>
                        <span className="text-xs text-gray-600 block mt-1">{f.name}</span>
                        <span className="text-xs text-gray-400 block">库存{f.stock}</span>
                        {used > 0 && (
                          <span className="text-xs bg-rose-300 text-white px-1.5 py-0.5 rounded-full mt-1 inline-block">
                            已选{used}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {customFlowers.filter((f) => f.quantity > 0).length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-gray-600">已选花材（可调整数量）</p>
                    {customFlowers
                      .filter((f) => f.quantity > 0)
                      .map((cf) => {
                        const flower = flowers.find((f) => f.id === cf.flowerId)!;
                        const maxAvailable = flower.stock;
                        return (
                          <div
                            key={cf.flowerId}
                            className="flex items-center justify-between bg-rose-50 rounded-xl p-3"
                          >
                            <span>
                              {flower.emoji} {flower.name}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleUpdateCustomQuantity(cf.flowerId, cf.quantity - 1)}
                                className="w-8 h-8 rounded-lg bg-white border border-rose-200 text-gray-600 hover:bg-rose-100"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min="0"
                                max={maxAvailable}
                                value={cf.quantity}
                                onChange={(e) =>
                                  handleUpdateCustomQuantity(
                                    cf.flowerId,
                                    Math.min(maxAvailable, Math.max(0, Number(e.target.value) || 0))
                                  )
                                }
                                className="w-16 text-center rounded-lg border border-rose-200 py-1"
                              />
                              <button
                                onClick={() => handleUpdateCustomQuantity(cf.flowerId, cf.quantity + 1)}
                                disabled={cf.quantity >= maxAvailable}
                                className="w-8 h-8 rounded-lg bg-white border border-rose-200 text-gray-600 hover:bg-rose-100 disabled:opacity-50"
                              >
                                +
                              </button>
                              <span className="text-xs text-gray-400 ml-2">最多{maxAvailable}枝</span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-medium text-gray-700">花束信息</h3>
                  <button
                    onClick={() => setShowSaveTemplate(!showSaveTemplate)}
                    className="text-sm text-rose-500 hover:text-rose-600 flex items-center gap-1"
                  >
                    <Save size={14} />
                    保存为模板
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="label">花束名称</label>
                    <input
                      type="text"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="如：送给妈妈的花束"
                      className="input-field"
                    />
                  </div>
                  {showSaveTemplate && (
                    <>
                      <div>
                        <label className="label">描述</label>
                        <input
                          type="text"
                          value={customDescription}
                          onChange={(e) => setCustomDescription(e.target.value)}
                          placeholder="简要描述"
                          className="input-field"
                        />
                      </div>
                      <div>
                        <label className="label">建议售价</label>
                        <input
                          type="number"
                          min="0"
                          value={customSuggestedPrice}
                          onChange={(e) => setCustomSuggestedPrice(e.target.value)}
                          placeholder="如：268"
                          className="input-field"
                        />
                      </div>
                      <button
                        onClick={handleSaveAsTemplate}
                        className="btn-secondary w-full"
                      >
                        <span className="flex items-center justify-center gap-1">
                          <Save size={16} />
                          确认保存模板
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="space-y-4">
          <div className="card sticky top-6">
            <div className="flex items-center gap-2 mb-4">
              <Flower2 size={20} className="text-rose-400" />
              <h2 className="font-serif text-lg font-semibold text-gray-800">制作确认</h2>
            </div>

            {currentFlowers.length > 0 ? (
              <>
                {mode === "template" && selectedTemplate && (
                  <div className="bg-rose-50 rounded-xl p-4 mb-4">
                    <h3 className="font-semibold text-gray-800">{selectedTemplate.name}</h3>
                    <p className="text-sm text-gray-500 mt-1">{selectedTemplate.description}</p>
                  </div>
                )}

                <div className="space-y-2 mb-4">
                  <p className="text-sm font-medium text-gray-600">花材明细</p>
                  {currentFlowers.map((bf) => {
                    const flower = flowers.find((f) => f.id === bf.flowerId);
                    const subtotal = simulateFlowerCost(purchaseRecords, bf.flowerId, bf.quantity);
                    const available = flower?.stock || 0;
                    const isShort = bf.quantity > available;
                    return (
                      <div
                        key={bf.flowerId}
                        className={`flex justify-between items-center text-sm py-2 border-b border-gray-50 ${
                          isShort ? "text-warm-600" : "text-gray-600"
                        }`}
                      >
                        <span>
                          {flower?.emoji} {flower?.name} × {bf.quantity}
                          {isShort && (
                            <span className="text-xs ml-2">（库存仅{available}）</span>
                          )}
                        </span>
                        <span>¥{subtotal.toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-3 mb-4">
                  {pendingOrders.length > 0 && (
                    <div>
                      <label className="label flex items-center gap-1">
                        <ClipboardList size={14} />
                        关联订单（可选）
                      </label>
                      <select
                        value={selectedCustomerOrderId}
                        onChange={(e) => {
                          setSelectedCustomerOrderId(e.target.value);
                          setMessage(null);
                        }}
                        className="input-field"
                      >
                        <option value="">— 不关联订单 —</option>
                        {pendingOrders.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.customerName} · {o.pickupDate} {o.pickupTime} · ¥{o.totalAmount}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="label">售价（元）</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={sellPrice}
                      onChange={(e) => {
                        setSellPrice(e.target.value);
                        setMessage(null);
                      }}
                      placeholder="请输入售价"
                      className={`input-field ${
                        !isValidPrice && sellPrice !== "" ? "border-warm-500 bg-warm-50" : ""
                      }`}
                    />
                    {!isValidPrice && sellPrice !== "" && (
                      <p className="text-xs text-warm-600 mt-1">⚠️ 售价必须大于0</p>
                    )}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-leaf-50 to-rose-50 rounded-xl p-4 mb-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">成本</span>
                    <span className="text-gray-800">¥{currentCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">售价</span>
                    <span className="text-gray-800">¥{isValidPrice ? Number(sellPrice).toFixed(2) : "0.00"}</span>
                  </div>
                  <div className="h-px bg-gray-200 my-2" />
                  <div className="flex justify-between">
                    <span className="text-gray-600 font-medium">利润</span>
                    <span
                      className={`font-bold text-lg ${
                        isValidPrice && profit >= 0 ? "text-leaf-600" : "text-gray-400"
                      }`}
                    >
                      ¥{isValidPrice ? profit.toFixed(2) : "0.00"}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">利润率</span>
                    <span className={isValidPrice && profit >= 0 ? "text-leaf-500" : "text-gray-400"}>
                      {isValidPrice ? profitMargin.toFixed(1) : "0.0"}%
                    </span>
                  </div>
                </div>

                {!currentCanMake.canMake && currentCanMake.shortages.length > 0 && (
                  <div className="bg-warm-300/20 text-warm-600 rounded-xl p-3 text-sm mb-4">
                    ⚠️ 库存不足：
                    {currentCanMake.shortages
                      .map((s) => `${s.flower.name}缺${s.needed - s.available}枝`)
                      .join("、")}
                  </div>
                )}

                {message && (
                  <div
                    className={`rounded-xl p-3 text-sm text-center mb-4 ${
                      message.type === "success"
                        ? "bg-leaf-50 text-leaf-600"
                        : "bg-warm-300/20 text-warm-600"
                    }`}
                  >
                    {message.text}
                  </div>
                )}

                <button
                  onClick={mode === "template" ? handleMakeFromTemplate : handleMakeCustom}
                  disabled={!currentCanMake.canMake || !isValidPrice || currentFlowers.length === 0}
                  className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  确认制作
                </button>
              </>
            ) : (
              <div className="text-center py-12">
                <Flower2 size={48} className="text-rose-200 mx-auto" />
                <p className="text-gray-400 mt-4">
                  {mode === "template" ? "请先选择一个花束样式" : "请选择花材组成花束"}
                </p>
              </div>
            )}
          </div>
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
                  <th className="pb-3 font-medium">关联订单</th>
                  <th className="pb-3 font-medium">成本</th>
                  <th className="pb-3 font-medium">售价</th>
                  <th className="pb-3 font-medium">利润</th>
                </tr>
              </thead>
              <tbody>
                {bouquetOrders.map((o) => {
                  const co = customerOrders.find((x) => x.id === o.customerOrderId);
                  return (
                    <tr key={o.id} className="border-b border-gray-50">
                      <td className="py-3 text-gray-600 text-sm">{o.date}</td>
                      <td className="py-3 font-medium text-gray-800">{o.templateName}</td>
                      <td className="py-3 text-sm text-gray-500">
                        {co ? `${co.customerName} · ${co.pickupDate}` : "—"}
                      </td>
                      <td className="py-3 text-gray-600">¥{o.actualCost.toFixed(2)}</td>
                      <td className="py-3 text-gray-800">¥{o.sellPrice.toFixed(2)}</td>
                      <td className="py-3 font-medium text-leaf-600">+¥{o.profit.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
