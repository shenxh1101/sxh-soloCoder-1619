import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { BarChart3, Download, TrendingDown, TrendingUp } from "lucide-react";
import { useFlowerStore } from "@/store/flowerStore";
import { useMemo, useState } from "react";

const COLORS = ["#E8B4B8", "#F5E6D3", "#FFB5B5", "#FFD93D", "#C9B1FF"];

export default function Statistics() {
  const {
    getWeeklyFlowerUsage,
    getMonthlyWasteByFlower,
    getWeeklyTrend,
    flowers,
    getMonthlySummary,
    exportMonthlyCSV,
  } = useFlowerStore();

  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const monthlySummary = useMemo(() => getMonthlySummary(selectedMonth), [getMonthlySummary, selectedMonth]);

  const weeklyUsage = getWeeklyFlowerUsage();
  const monthlyWaste = getMonthlyWasteByFlower();
  const weeklyTrend = getWeeklyTrend();

  const usageChartData = useMemo(() => {
    if (weeklyUsage.length === 0) {
      return flowers.map((f) => ({ name: f.name, quantity: 0, color: f.color }));
    }
    return weeklyUsage.map((u) => {
      const flower = flowers.find((f) => f.id === u.flowerId);
      return { name: u.name, quantity: u.quantity, color: flower?.color || "#ccc" };
    });
  }, [weeklyUsage, flowers]);

  const wasteChartData = useMemo(() => {
    if (monthlyWaste.length === 0) {
      return flowers.map((f, i) => ({ name: f.name, value: 0, fill: COLORS[i % COLORS.length] }));
    }
    return monthlyWaste.map((w, i) => ({
      name: w.name,
      value: w.cost,
      quantity: w.quantity,
      fill: COLORS[i % COLORS.length],
    }));
  }, [monthlyWaste, flowers]);

  const totalMonthWaste = monthlyWaste.reduce((sum, w) => sum + w.cost, 0);
  const totalWeeklyUsage = weeklyUsage.reduce((sum, u) => sum + u.quantity, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">数据统计</h1>
        <p className="text-gray-500 mt-1">查看销售排行、损耗情况和经营趋势</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card bg-gradient-to-br from-leaf-50 to-leaf-100/50 border-leaf-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">本周花材使用量</p>
              <p className="text-2xl font-bold text-leaf-600 mt-1">{totalWeeklyUsage} 枝</p>
            </div>
            <TrendingUp className="text-leaf-500" size={28} />
          </div>
        </div>
        <div className="card bg-gradient-to-br from-warm-300/20 to-warm-300/10 border-warm-300/50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">本月损耗金额</p>
              <p className="text-2xl font-bold text-warm-600 mt-1">¥{totalMonthWaste.toFixed(2)}</p>
            </div>
            <TrendingDown className="text-warm-500" size={28} />
          </div>
        </div>
        <div className="card bg-gradient-to-br from-rose-50 to-rose-100/50 border-rose-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">近4周制作花束</p>
              <p className="text-2xl font-bold text-rose-500 mt-1">
                {weeklyTrend.reduce((sum, w) => sum + w.orders, 0)} 束
              </p>
            </div>
            <BarChart3 className="text-rose-400" size={28} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-serif text-lg font-semibold text-gray-800 mb-4">本周花材使用排行</h2>
          <p className="text-sm text-gray-400 mb-4">近7天各花材使用量（枝）</p>
          {totalWeeklyUsage === 0 ? (
            <div className="h-64 flex items-center justify-center text-gray-400">暂无数据，制作花束后可见</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={usageChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#F5E6D3" />
                  <XAxis type="number" tick={{ fill: "#999", fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" tick={{ fill: "#666", fontSize: 12 }} width={60} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #F5D5CE",
                      borderRadius: "12px",
                    }}
                    formatter={(value: number) => [`${value} 枝`, "使用量"]}
                  />
                  <Bar dataKey="quantity" radius={[0, 8, 8, 0]}>
                    {usageChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {weeklyUsage.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-sm font-medium text-leaf-600">
                🏆 本周销量冠军：{weeklyUsage[0]?.name}，共使用 {weeklyUsage[0]?.quantity} 枝
              </p>
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="font-serif text-lg font-semibold text-gray-800 mb-4">本月损耗分布</h2>
          <p className="text-sm text-gray-400 mb-4">各花材损耗金额占比</p>
          {totalMonthWaste === 0 ? (
            <div className="h-64 flex items-center justify-center text-gray-400">暂无数据，登记损耗后可见</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={wasteChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {wasteChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #F5D5CE",
                      borderRadius: "12px",
                    }}
                    formatter={(value: number, name: string, props: any) => [
                      `¥${value.toFixed(2)} (${props.payload.quantity || 0}枝)`,
                      name,
                    ]}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          {monthlyWaste.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-sm font-medium text-warm-600">
                ⚠️ 损耗最多：{monthlyWaste.sort((a, b) => b.cost - a.cost)[0]?.name}，共损耗 ¥
                {monthlyWaste.sort((a, b) => b.cost - a.cost)[0]?.cost.toFixed(2)}，建议下次少进点
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="font-serif text-lg font-semibold text-gray-800 mb-4">近4周经营趋势</h2>
        <p className="text-sm text-gray-400 mb-4">花束制作数量与损耗金额对比</p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={weeklyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F5E6D3" />
              <XAxis dataKey="week" tick={{ fill: "#666", fontSize: 12 }} />
              <YAxis yAxisId="left" tick={{ fill: "#666", fontSize: 12 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: "#666", fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #F5D5CE",
                  borderRadius: "12px",
                }}
              />
              <Legend />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="orders"
                name="制作花束数(束)"
                stroke="#7BA05B"
                strokeWidth={3}
                dot={{ fill: "#7BA05B", strokeWidth: 2, r: 5 }}
                activeDot={{ r: 7 }}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="wasteCost"
                name="损耗金额(元)"
                stroke="#E8A87C"
                strokeWidth={3}
                dot={{ fill: "#E8A87C", strokeWidth: 2, r: 5 }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {monthlyWaste.length > 0 && (
        <div className="card">
          <h2 className="font-serif text-lg font-semibold text-gray-800 mb-4">本月损耗明细</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-gray-500 border-b border-gray-100">
                  <th className="pb-3 font-medium">花材</th>
                  <th className="pb-3 font-medium">损耗数量</th>
                  <th className="pb-3 font-medium">损耗金额</th>
                  <th className="pb-3 font-medium">占比</th>
                  <th className="pb-3 font-medium">建议</th>
                </tr>
              </thead>
              <tbody>
                {monthlyWaste
                  .sort((a, b) => b.cost - a.cost)
                  .map((w) => (
                    <tr key={w.flowerId} className="border-b border-gray-50">
                      <td className="py-3 font-medium text-gray-800">
                        {flowers.find((f) => f.id === w.flowerId)?.emoji} {w.name}
                      </td>
                      <td className="py-3 text-gray-700">{w.quantity} 枝</td>
                      <td className="py-3 font-medium text-warm-600">¥{w.cost.toFixed(2)}</td>
                      <td className="py-3 text-gray-600">
                        {totalMonthWaste > 0 ? ((w.cost / totalMonthWaste) * 100).toFixed(1) : 0}%
                      </td>
                      <td className="py-3">
                        {w.cost / totalMonthWaste > 0.3 ? (
                          <span className="bg-warm-300/30 text-warm-600 text-xs px-2 py-1 rounded-full">
                            建议减少进货
                          </span>
                        ) : (
                          <span className="bg-leaf-50 text-leaf-600 text-xs px-2 py-1 rounded-full">正常水平</span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <div>
            <h2 className="font-serif text-lg font-semibold text-gray-800">月度经营汇总</h2>
            <p className="text-sm text-gray-400 mt-1">各花材全月进销存明细</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="input px-4 py-2 w-40"
            />
            <button
              onClick={() => {
                const csv = exportMonthlyCSV(selectedMonth);
                const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `月度经营汇总_${selectedMonth}.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="btn-secondary flex items-center justify-center gap-2 px-4"
            >
              <Download size={16} />
              导出 CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="pb-3 font-medium whitespace-nowrap">花材</th>
                <th className="pb-3 font-medium whitespace-nowrap text-right">进货数量</th>
                <th className="pb-3 font-medium whitespace-nowrap text-right">进货成本</th>
                <th className="pb-3 font-medium whitespace-nowrap text-right">制作消耗</th>
                <th className="pb-3 font-medium whitespace-nowrap text-right">消耗成本</th>
                <th className="pb-3 font-medium whitespace-nowrap text-right">损耗数量</th>
                <th className="pb-3 font-medium whitespace-nowrap text-right">损耗金额</th>
                <th className="pb-3 font-medium whitespace-nowrap text-right">剩余库存</th>
                <th className="pb-3 font-medium whitespace-nowrap text-right">剩余价值</th>
              </tr>
            </thead>
            <tbody>
              {monthlySummary.map((item) => {
                const flower = flowers.find((f) => f.id === item.flowerId);
                return (
                  <tr key={item.flowerId} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="py-3 font-medium text-gray-800 whitespace-nowrap">
                      {flower?.emoji} {item.name}
                    </td>
                    <td className="py-3 text-gray-700 text-right">{item.purchaseQuantity} 枝</td>
                    <td className="py-3 text-gray-700 text-right">¥{item.purchaseCost.toFixed(2)}</td>
                    <td className="py-3 text-gray-700 text-right">{item.usedQuantity} 枝</td>
                    <td className="py-3 text-gray-700 text-right">¥{item.usedCost.toFixed(2)}</td>
                    <td className="py-3 text-gray-700 text-right">{item.wasteQuantity} 枝</td>
                    <td className="py-3 font-medium text-warm-600 text-right">¥{item.wasteCost.toFixed(2)}</td>
                    <td className="py-3 text-gray-700 text-right">{item.remainingStock} 枝</td>
                    <td className="py-3 font-medium text-leaf-600 text-right">
                      ¥{item.remainingValue.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
              <tr className="bg-gray-50 font-medium">
                <td className="py-3 text-gray-800">合计</td>
                <td className="py-3 text-right text-gray-700">
                  {monthlySummary.reduce((s, i) => s + i.purchaseQuantity, 0)} 枝
                </td>
                <td className="py-3 text-right text-gray-700">
                  ¥{monthlySummary.reduce((s, i) => s + i.purchaseCost, 0).toFixed(2)}
                </td>
                <td className="py-3 text-right text-gray-700">
                  {monthlySummary.reduce((s, i) => s + i.usedQuantity, 0)} 枝
                </td>
                <td className="py-3 text-right text-gray-700">
                  ¥{monthlySummary.reduce((s, i) => s + i.usedCost, 0).toFixed(2)}
                </td>
                <td className="py-3 text-right text-gray-700">
                  {monthlySummary.reduce((s, i) => s + i.wasteQuantity, 0)} 枝
                </td>
                <td className="py-3 text-right text-warm-600">
                  ¥{monthlySummary.reduce((s, i) => s + i.wasteCost, 0).toFixed(2)}
                </td>
                <td className="py-3 text-right text-gray-700">
                  {monthlySummary.reduce((s, i) => s + i.remainingStock, 0)} 枝
                </td>
                <td className="py-3 text-right text-leaf-600">
                  ¥{monthlySummary.reduce((s, i) => s + i.remainingValue, 0).toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {monthlySummary.every(
          (i) =>
            i.purchaseQuantity === 0 &&
            i.usedQuantity === 0 &&
            i.wasteQuantity === 0
        ) && (
          <div className="py-8 text-center text-gray-400">该月暂无经营数据</div>
        )}
      </div>
    </div>
  );
}
