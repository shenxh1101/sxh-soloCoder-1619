import { useMemo, useState } from "react";
import { Building2, Download, ChevronDown, ChevronUp } from "lucide-react";
import { useFlowerStore } from "@/store/flowerStore";

export default function Suppliers() {
  const { getSupplierSummary, exportSupplierCSV, flowers } = useFlowerStore();

  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [expandedSuppliers, setExpandedSuppliers] = useState<Set<string>>(new Set());

  const supplierSummary = useMemo(
    () => getSupplierSummary(selectedMonth),
    [getSupplierSummary, selectedMonth]
  );

  const grandTotalCost = supplierSummary.reduce((sum, s) => sum + s.totalCost, 0);
  const grandTotalQuantity = supplierSummary.reduce((sum, s) => sum + s.totalQuantity, 0);

  const toggleSupplier = (supplier: string) => {
    setExpandedSuppliers((prev) => {
      const next = new Set(prev);
      if (next.has(supplier)) {
        next.delete(supplier);
      } else {
        next.add(supplier);
      }
      return next;
    });
  };

  const handleExportCSV = () => {
    const csv = exportSupplierCSV(selectedMonth);
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `供应商对账单_${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getFlowerEmoji = (flowerId: string, flowerName: string) => {
    const flower = flowers.find((f) => f.id === flowerId);
    return flower?.emoji || "🌸";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">供应商对账单</h1>
        <p className="text-gray-500 mt-1">查看各供应商进货明细与应付金额</p>
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Building2 className="text-rose-400" size={20} />
            <h2 className="font-serif text-lg font-semibold text-gray-800">供应商对账</h2>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <div>
              <label className="label">选择月份</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="input-field w-40"
              />
            </div>
            <div className="sm:self-end">
              <button
                onClick={handleExportCSV}
                className="btn-primary flex items-center justify-center gap-2 px-4 py-2"
              >
                <Download size={16} />
                导出 CSV
              </button>
            </div>
          </div>
        </div>

        {supplierSummary.length === 0 ? (
          <div className="py-12 text-center text-gray-400">
            <Building2 size={48} className="mx-auto mb-4 opacity-30" />
            <p>该月暂无供应商进货记录</p>
          </div>
        ) : (
          <div className="space-y-3">
            {supplierSummary.map((supplier) => {
              const isExpanded = expandedSuppliers.has(supplier.supplier);
              return (
                <div
                  key={supplier.supplier}
                  className="border border-gray-100 rounded-xl overflow-hidden hover:border-rose-200 transition-colors"
                >
                  <button
                    onClick={() => toggleSupplier(supplier.supplier)}
                    className="w-full flex items-center justify-between p-4 bg-gray-50/50 hover:bg-rose-50/50 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center">
                        <Building2 className="text-rose-500" size={20} />
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{supplier.supplier}</p>
                        <p className="text-sm text-gray-500">
                          {supplier.flowers.length} 种花材 · 共 {supplier.totalQuantity} 枝
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-xs text-gray-400">进货总金额</p>
                        <p className="text-lg font-bold text-rose-500">
                          ¥{supplier.totalCost.toFixed(2)}
                        </p>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="text-gray-400" size={20} />
                      ) : (
                        <ChevronDown className="text-gray-400" size={20} />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-gray-100 bg-white">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-left text-gray-500 bg-gray-50/50">
                              <th className="px-4 py-3 font-medium">花材</th>
                              <th className="px-4 py-3 font-medium text-right">进货数量</th>
                              <th className="px-4 py-3 font-medium text-right">进货金额</th>
                              <th className="px-4 py-3 font-medium text-right">占比</th>
                            </tr>
                          </thead>
                          <tbody>
                            {supplier.flowers.map((flower) => (
                              <tr
                                key={flower.flowerId}
                                className="border-b border-gray-50 last:border-b-0 hover:bg-leaf-50/30"
                              >
                                <td className="px-4 py-3 font-medium text-gray-800">
                                  <span className="mr-1">
                                    {getFlowerEmoji(flower.flowerId, flower.flowerName)}
                                  </span>
                                  {flower.flowerName}
                                </td>
                                <td className="px-4 py-3 text-gray-700 text-right">
                                  {flower.quantity} 枝
                                </td>
                                <td className="px-4 py-3 font-medium text-leaf-600 text-right">
                                  ¥{flower.totalCost.toFixed(2)}
                                </td>
                                <td className="px-4 py-3 text-gray-500 text-right">
                                  {supplier.totalCost > 0
                                    ? ((flower.totalCost / supplier.totalCost) * 100).toFixed(1)
                                    : 0}
                                  %
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="bg-warm-300/10 font-medium">
                              <td className="px-4 py-3 text-gray-800">
                                <span className="text-warm-600">{supplier.supplier}</span> 小计
                              </td>
                              <td className="px-4 py-3 text-right text-gray-700">
                                {supplier.totalQuantity} 枝
                              </td>
                              <td className="px-4 py-3 text-right text-warm-600 font-bold">
                                ¥{supplier.totalCost.toFixed(2)}
                              </td>
                              <td className="px-4 py-3 text-right text-gray-500">100%</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="card bg-gradient-to-br from-rose-50 to-warm-300/20 border-rose-100">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <p className="text-sm text-gray-500">本月供应商进货合计</p>
                  <p className="text-2xl font-bold text-rose-500 mt-1">
                    ¥{grandTotalCost.toFixed(2)}
                  </p>
                </div>
                <div className="flex gap-6">
                  <div className="text-right">
                    <p className="text-xs text-gray-400">供应商数</p>
                    <p className="text-lg font-semibold text-gray-700 mt-0.5">
                      {supplierSummary.length} 家
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400">总进货量</p>
                    <p className="text-lg font-semibold text-leaf-600 mt-0.5">
                      {grandTotalQuantity} 枝
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
