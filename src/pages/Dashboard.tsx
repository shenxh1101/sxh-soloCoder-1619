import { useNavigate } from "react-router-dom";
import { Package, Flower2, Trash2, TrendingUp, AlertTriangle } from "lucide-react";
import { useFlowerStore } from "@/store/flowerStore";

export default function Dashboard() {
  const navigate = useNavigate();
  const { flowers, getTodayOrders, getTodayWasteCost, getMonthWasteCost } = useFlowerStore();

  const todayOrders = getTodayOrders();
  const todayWasteCost = getTodayWasteCost();
  const monthWasteCost = getMonthWasteCost();
  const todayProfit = todayOrders.reduce((sum, o) => sum + o.profit, 0);

  const lowStockFlowers = flowers.filter((f) => f.stock < f.lowThreshold);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">仪表盘</h1>
        <p className="text-gray-500 mt-1">欢迎回来，查看今日经营概况</p>
      </div>

      {lowStockFlowers.length > 0 && (
        <div className="bg-warm-300/20 border border-warm-300 rounded-2xl p-4 flex items-start gap-3 animate-pulse-soft">
          <AlertTriangle className="text-warm-600 flex-shrink-0 mt-0.5" size={20} />
          <div>
            <p className="font-medium text-warm-600">库存预警</p>
            <p className="text-sm text-warm-600/80 mt-1">
              {lowStockFlowers.map((f) => `${f.emoji}${f.name}只剩${f.stock}枝`).join("、")}，请及时补货！
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card card-hover bg-gradient-to-br from-rose-50 to-rose-100/50 border-rose-100">
          <div className="flex items-center justify-between">
            <span className="text-3xl">🌹</span>
            <Package className="text-rose-400" size={20} />
          </div>
          <p className="text-sm text-gray-500 mt-3">今日制作花束</p>
          <p className="text-2xl font-semibold text-gray-800 mt-1">{todayOrders.length} 束</p>
        </div>

        <div className="card card-hover bg-gradient-to-br from-leaf-50 to-leaf-100/50 border-leaf-100">
          <div className="flex items-center justify-between">
            <span className="text-3xl">💰</span>
            <TrendingUp className="text-leaf-500" size={20} />
          </div>
          <p className="text-sm text-gray-500 mt-3">今日利润</p>
          <p className="text-2xl font-semibold text-gray-800 mt-1">¥{todayProfit.toFixed(2)}</p>
        </div>

        <div className="card card-hover bg-gradient-to-br from-warm-300/20 to-warm-300/10 border-warm-300/50">
          <div className="flex items-center justify-between">
            <span className="text-3xl">🍂</span>
            <Trash2 className="text-warm-500" size={20} />
          </div>
          <p className="text-sm text-gray-500 mt-3">今日损耗</p>
          <p className="text-2xl font-semibold text-gray-800 mt-1">¥{todayWasteCost.toFixed(2)}</p>
        </div>

        <div className="card card-hover bg-gradient-to-br from-purple-50 to-purple-100/50 border-purple-100">
          <div className="flex items-center justify-between">
            <span className="text-3xl">📊</span>
            <TrendingUp className="text-purple-400" size={20} />
          </div>
          <p className="text-sm text-gray-500 mt-3">本月累计损耗</p>
          <p className="text-2xl font-semibold text-gray-800 mt-1">¥{monthWasteCost.toFixed(2)}</p>
        </div>
      </div>

      <div>
        <h2 className="font-serif text-lg font-semibold text-gray-800 mb-4">库存概览</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {flowers.map((flower) => {
            const isLow = flower.stock < flower.lowThreshold;
            return (
              <div
                key={flower.id}
                className={`card card-hover ${
                  isLow ? "border-warm-500 animate-pulse-soft" : ""
                }`}
              >
                <div className="text-center">
                  <span className="text-4xl">{flower.emoji}</span>
                  <p className="font-medium text-gray-800 mt-2">{flower.name}</p>
                  <p className={`text-2xl font-bold mt-1 ${isLow ? "text-warm-600" : "text-gray-800"}`}>
                    {flower.stock}
                    <span className="text-sm font-normal text-gray-400 ml-1">枝</span>
                  </p>
                  <p className="text-xs text-gray-400 mt-1">均价 ¥{flower.avgCost.toFixed(2)}/枝</p>
                  {isLow && <p className="text-xs text-warm-600 mt-1">库存不足</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="font-serif text-lg font-semibold text-gray-800 mb-4">快速操作</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => navigate("/inventory")}
            className="card card-hover text-left group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-rose-100 rounded-xl flex items-center justify-center group-hover:bg-rose-200 transition-colors">
                <Package className="text-rose-500" size={24} />
              </div>
              <div>
                <p className="font-medium text-gray-800">登记进货</p>
                <p className="text-sm text-gray-400">新增花材入库</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => navigate("/bouquet")}
            className="card card-hover text-left group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-leaf-100 rounded-xl flex items-center justify-center group-hover:bg-leaf-50 transition-colors">
                <Flower2 className="text-leaf-500" size={24} />
              </div>
              <div>
                <p className="font-medium text-gray-800">制作花束</p>
                <p className="text-sm text-gray-400">接单制作并扣减库存</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => navigate("/waste")}
            className="card card-hover text-left group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-warm-300/30 rounded-xl flex items-center justify-center group-hover:bg-warm-300/50 transition-colors">
                <Trash2 className="text-warm-500" size={24} />
              </div>
              <div>
                <p className="font-medium text-gray-800">登记损耗</p>
                <p className="text-sm text-gray-400">记录蔫掉的花材</p>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
