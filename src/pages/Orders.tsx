import { useState, useMemo } from "react";
import {
  ClipboardList,
  Plus,
  Phone,
  Calendar,
  Clock,
  DollarSign,
  CheckCircle,
  X,
  Trash2,
  ChevronDown,
  ChevronUp,
  Flower2,
} from "lucide-react";
import { useFlowerStore } from "@/store/flowerStore";
import type { CustomerOrder, CustomerOrderStatus } from "@/types";
import {
  CUSTOMER_ORDER_STATUS_LABELS,
  CUSTOMER_ORDER_STATUS_COLORS,
} from "@/types";

const STATUS_FLOW: Record<CustomerOrderStatus, CustomerOrderStatus | null> = {
  pending: "confirmed",
  confirmed: "making",
  making: "ready",
  ready: "delivered",
  delivered: null,
  cancelled: null,
};

const STATUS_FILTER_OPTIONS: (CustomerOrderStatus | "all")[] = [
  "all",
  "pending",
  "confirmed",
  "making",
  "ready",
  "delivered",
  "cancelled",
];

export default function Orders() {
  const {
    customerOrders,
    addCustomerOrder,
    updateCustomerOrderStatus,
    deleteCustomerOrder,
    getBouquetOrdersByCustomerOrderId,
    getCustomerOrderProfit,
  } = useFlowerStore();

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [pickupDate, setPickupDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [pickupTime, setPickupTime] = useState("10:00");
  const [deposit, setDeposit] = useState("");
  const [finalPayment, setFinalPayment] = useState("");
  const [note, setNote] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<CustomerOrderStatus | "all">(
    "all"
  );
  const [filterDate, setFilterDate] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!customerName.trim()) {
      setErrorMsg("请输入客户姓名");
      return;
    }
    if (!phone.trim()) {
      setErrorMsg("请输入客户手机号");
      return;
    }
    if (!pickupDate) {
      setErrorMsg("请选择取花日期");
      return;
    }

    const numDeposit = deposit === "" ? 0 : Number(deposit);
    const numFinalPayment = finalPayment === "" ? 0 : Number(finalPayment);

    if (isNaN(numDeposit) || numDeposit < 0) {
      setErrorMsg("请输入正确的定金金额");
      return;
    }
    if (isNaN(numFinalPayment) || numFinalPayment < 0) {
      setErrorMsg("请输入正确的尾款金额");
      return;
    }

    const id = addCustomerOrder({
      customerName: customerName.trim(),
      phone: phone.trim(),
      pickupDate,
      pickupTime,
      deposit: numDeposit,
      finalPayment: numFinalPayment,
      totalAmount: numDeposit + numFinalPayment,
      note: note.trim(),
    });

    if (id) {
      setCustomerName("");
      setPhone("");
      setPickupDate(new Date().toISOString().split("T")[0]);
      setPickupTime("10:00");
      setDeposit("");
      setFinalPayment("");
      setNote("");
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } else {
      setErrorMsg("订单创建失败，请检查输入");
    }
  };

  const handleNextStatus = (order: CustomerOrder) => {
    const nextStatus = STATUS_FLOW[order.status];
    if (nextStatus) {
      updateCustomerOrderStatus(order.id, nextStatus);
    }
  };

  const handleCancelOrder = (order: CustomerOrder) => {
    if (confirm(`确定要取消 ${order.customerName} 的订单吗？`)) {
      updateCustomerOrderStatus(order.id, "cancelled");
    }
  };

  const handleDeleteOrder = (orderId: string) => {
    if (confirm("确定要删除此订单吗？此操作不可恢复。")) {
      deleteCustomerOrder(orderId);
      if (expandedOrderId === orderId) {
        setExpandedOrderId(null);
      }
    }
  };

  const filteredOrders = useMemo(() => {
    return customerOrders.filter((order) => {
      if (filterStatus !== "all" && order.status !== filterStatus) return false;
      if (filterDate && order.pickupDate !== filterDate) return false;
      return true;
    });
  }, [customerOrders, filterStatus, filterDate]);

  const totalDisplayAmount = filteredOrders.reduce(
    (sum, o) => sum + (o.deposit + o.finalPayment),
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">订单管理</h1>
        <p className="text-gray-500 mt-1">管理客户订单、跟踪订单状态与进度</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Plus size={20} className="text-rose-400" />
            <h2 className="font-serif text-lg font-semibold text-gray-800">
              新建订单
            </h2>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">客户姓名</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="请输入客户姓名"
                className="input-field"
              />
            </div>
            <div>
              <label className="label flex items-center gap-1">
                <Phone size={14} /> 手机号
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="请输入手机号"
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label flex items-center gap-1">
                  <Calendar size={14} /> 取花日期
                </label>
                <input
                  type="date"
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label flex items-center gap-1">
                  <Clock size={14} /> 取花时间
                </label>
                <input
                  type="time"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label flex items-center gap-1">
                  <DollarSign size={14} /> 定金（元）
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={deposit}
                  onChange={(e) => setDeposit(e.target.value)}
                  placeholder="0.00"
                  className="input-field"
                />
              </div>
              <div>
                <label className="label flex items-center gap-1">
                  <DollarSign size={14} /> 尾款（元）
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={finalPayment}
                  onChange={(e) => setFinalPayment(e.target.value)}
                  placeholder="0.00"
                  className="input-field"
                />
              </div>
            </div>
            {(deposit !== "" || finalPayment !== "") && (
              <div className="bg-gradient-to-r from-rose-50 to-leaf-50 rounded-xl p-4">
                <p className="text-sm text-gray-500">订单总金额</p>
                <p className="text-xl font-semibold text-rose-500 mt-1">
                  ¥
                  {(
                    (deposit === "" ? 0 : Number(deposit)) +
                    (finalPayment === "" ? 0 : Number(finalPayment))
                  ).toFixed(2)}
                </p>
              </div>
            )}
            <div>
              <label className="label">备注</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="如：包装要求、贺卡内容等"
                className="input-field"
              />
            </div>
            {showSuccess && (
              <div className="bg-leaf-50 text-leaf-600 rounded-xl p-3 text-sm text-center">
                ✅ 订单创建成功！
              </div>
            )}
            {errorMsg && (
              <div className="bg-warm-300/20 text-warm-600 rounded-xl p-3 text-sm text-center">
                ⚠️ {errorMsg}
              </div>
            )}
            <button type="submit" className="btn-primary w-full">
              创建订单
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
              <div className="flex items-center gap-2">
                <ClipboardList size={20} className="text-rose-400" />
                <h2 className="font-serif text-lg font-semibold text-gray-800">
                  订单列表
                </h2>
                <span className="text-sm text-gray-400">
                  共 {filteredOrders.length} 单
                </span>
              </div>
              <div className="text-right">
                <span className="text-sm text-gray-500">当前筛选总金额</span>
                <p className="text-lg font-bold text-rose-500">
                  ¥{totalDisplayAmount.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="flex-1">
                <label className="label text-xs mb-1">按取花日期筛选</label>
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="flex-1">
                <label className="label text-xs mb-1">按状态筛选</label>
                <select
                  value={filterStatus}
                  onChange={(e) =>
                    setFilterStatus(e.target.value as CustomerOrderStatus | "all")
                  }
                  className="input-field"
                >
                  {STATUS_FILTER_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s === "all" ? "全部状态" : CUSTOMER_ORDER_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
              {(filterDate || filterStatus !== "all") && (
                <div className="flex items-end">
                  <button
                    onClick={() => {
                      setFilterDate("");
                      setFilterStatus("all");
                    }}
                    className="btn-secondary whitespace-nowrap"
                  >
                    清除筛选
                  </button>
                </div>
              )}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="text-center py-12">
                <ClipboardList size={48} className="text-rose-200 mx-auto" />
                <p className="text-gray-400 mt-4">
                  {customerOrders.length === 0
                    ? "暂无订单，快去创建第一个吧"
                    : "没有符合筛选条件的订单"}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order) => {
                  const isExpanded = expandedOrderId === order.id;
                  const nextStatus = STATUS_FLOW[order.status];
                  const bouquetOrders = getBouquetOrdersByCustomerOrderId(order.id);
                  const profitData = getCustomerOrderProfit(order.id);

                  return (
                    <div
                      key={order.id}
                      className={`border border-rose-100 rounded-2xl overflow-hidden transition-all ${
                        isExpanded ? "shadow-md" : "hover:shadow-sm"
                      }`}
                    >
                      <div
                        className="bg-white p-5 cursor-pointer hover:bg-rose-50/30 transition-colors"
                        onClick={() =>
                          setExpandedOrderId(isExpanded ? null : order.id)
                        }
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 flex-wrap">
                              <span className="font-semibold text-gray-800 text-lg">
                                {order.customerName}
                              </span>
                              <span
                                className={`inline-flex items-center text-xs px-2.5 py-1 rounded-full font-medium ${CUSTOMER_ORDER_STATUS_COLORS[order.status]}`}
                              >
                                {CUSTOMER_ORDER_STATUS_LABELS[order.status]}
                              </span>
                              {bouquetOrders.length > 0 && (
                                <span className="inline-flex items-center gap-1 text-xs bg-leaf-50 text-leaf-600 px-2 py-1 rounded-full">
                                  <Flower2 size={12} />
                                  {bouquetOrders.length} 束
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-4 mt-2 text-sm text-gray-500 flex-wrap">
                              <span className="flex items-center gap-1">
                                <Phone size={14} /> {order.phone}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar size={14} /> {order.pickupDate}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock size={14} /> {order.pickupTime}
                              </span>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-xs text-gray-400">总金额</p>
                            <p className="text-xl font-bold text-rose-500">
                              ¥{(order.deposit + order.finalPayment).toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              定金 ¥{order.deposit.toFixed(2)} / 尾款 ¥
                              {order.finalPayment.toFixed(2)}
                            </p>
                          </div>
                          <div className="flex-shrink-0">
                            {isExpanded ? (
                              <ChevronUp size={20} className="text-gray-400" />
                            ) : (
                              <ChevronDown size={20} className="text-gray-400" />
                            )}
                          </div>
                        </div>

                        {order.status !== "delivered" &&
                          order.status !== "cancelled" && (
                            <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-50">
                              {nextStatus && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleNextStatus(order);
                                  }}
                                  className="btn-primary text-sm py-2 px-4"
                                >
                                  <span className="flex items-center gap-1">
                                    <CheckCircle size={14} />
                                    {CUSTOMER_ORDER_STATUS_LABELS[nextStatus]}
                                  </span>
                                </button>
                              )}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCancelOrder(order);
                                }}
                                className="btn-warm text-sm py-2 px-4"
                              >
                                <span className="flex items-center gap-1">
                                  <X size={14} /> 取消订单
                                </span>
                              </button>
                              <div className="flex-1" />
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteOrder(order.id);
                                }}
                                className="p-2 rounded-lg bg-gray-50 hover:bg-warm-300/20 text-gray-400 hover:text-warm-600 transition-colors"
                                title="删除订单"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          )}

                        {(order.status === "delivered" ||
                          order.status === "cancelled") && (
                          <div className="flex items-center justify-end mt-4 pt-4 border-t border-gray-50">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteOrder(order.id);
                              }}
                              className="p-2 rounded-lg bg-gray-50 hover:bg-warm-300/20 text-gray-400 hover:text-warm-600 transition-colors"
                              title="删除订单"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        )}
                      </div>

                      {isExpanded && (
                        <div className="bg-gradient-to-b from-rose-50/40 to-white p-5 border-t border-rose-100">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <h3 className="font-medium text-gray-700 mb-3 flex items-center gap-1">
                                <Flower2 size={16} className="text-rose-400" />
                                关联花束制作记录
                              </h3>
                              {bouquetOrders.length === 0 ? (
                                <div className="bg-white rounded-xl p-4 text-center text-gray-400 text-sm border border-gray-100">
                                  暂无关联的花束制作记录
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  {bouquetOrders.map((bo) => (
                                    <div
                                      key={bo.id}
                                      className="bg-white rounded-xl p-4 border border-gray-100"
                                    >
                                      <div className="flex items-center justify-between mb-2">
                                        <span className="font-medium text-gray-800">
                                          {bo.templateName}
                                        </span>
                                        <span className="text-sm text-gray-500">
                                          {bo.date}
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between text-sm">
                                        <span className="text-gray-500">
                                          成本：
                                          <span className="text-gray-700">
                                            ¥{bo.actualCost.toFixed(2)}
                                          </span>
                                        </span>
                                        <span className="text-gray-500">
                                          售价：
                                          <span className="text-rose-500 font-medium">
                                            ¥{bo.sellPrice.toFixed(2)}
                                          </span>
                                        </span>
                                        <span className="text-leaf-600 font-medium">
                                          利润 +¥{bo.profit.toFixed(2)}
                                        </span>
                                      </div>
                                      <div className="mt-2 pt-2 border-t border-gray-50 flex flex-wrap gap-2">
                                        {bo.flowersUsed.map((fu, idx) => (
                                          <span
                                            key={idx}
                                            className="text-xs bg-rose-50 text-rose-600 px-2 py-1 rounded-full"
                                          >
                                            {fu.name} × {fu.quantity}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="space-y-4">
                              {order.note && (
                                <div>
                                  <h3 className="font-medium text-gray-700 mb-2">
                                    订单备注
                                  </h3>
                                  <div className="bg-white rounded-xl p-4 border border-gray-100 text-gray-600">
                                    {order.note}
                                  </div>
                                </div>
                              )}

                              <div>
                                <h3 className="font-medium text-gray-700 mb-3 flex items-center gap-1">
                                  <DollarSign
                                    size={16}
                                    className="text-rose-400"
                                  />
                                  收入与利润统计
                                </h3>
                                <div className="bg-gradient-to-br from-rose-50 to-leaf-50 rounded-xl p-4 border border-rose-100">
                                  <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                      <span className="text-gray-500">
                                        订单总金额
                                      </span>
                                      <span className="text-lg font-semibold text-gray-800">
                                        ¥
                                        {(order.deposit + order.finalPayment).toFixed(
                                          2
                                        )}
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <span className="text-gray-500">
                                        已收定金
                                      </span>
                                      <span className="text-gray-700">
                                        ¥{order.deposit.toFixed(2)}
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <span className="text-gray-500">
                                        待收尾款
                                      </span>
                                      <span className="text-warm-600">
                                        ¥{order.finalPayment.toFixed(2)}
                                      </span>
                                    </div>
                                    <div className="h-px bg-gray-200/60 my-2" />
                                    <div className="flex justify-between items-center">
                                      <span className="text-gray-500">
                                        花束制作成本
                                      </span>
                                      <span className="text-gray-700">
                                        ¥{profitData.cost.toFixed(2)}
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <span className="text-gray-500">
                                        花束销售收入
                                      </span>
                                      <span className="text-gray-700">
                                        ¥{profitData.revenue.toFixed(2)}
                                      </span>
                                    </div>
                                    <div className="h-px bg-gray-200/60 my-2" />
                                    <div className="flex justify-between items-center">
                                      <span className="text-gray-600 font-medium">
                                        花束制作利润
                                      </span>
                                      <span
                                        className={`text-lg font-bold ${
                                          profitData.profit >= 0
                                            ? "text-leaf-600"
                                            : "text-warm-600"
                                        }`}
                                      >
                                        {profitData.profit >= 0 ? "+" : ""}¥
                                        {profitData.profit.toFixed(2)}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="text-xs text-gray-400 space-y-1">
                                <p>
                                  创建时间：
                                  {new Date(order.createdAt).toLocaleString(
                                    "zh-CN"
                                  )}
                                </p>
                                <p>
                                  更新时间：
                                  {new Date(order.updatedAt).toLocaleString(
                                    "zh-CN"
                                  )}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
