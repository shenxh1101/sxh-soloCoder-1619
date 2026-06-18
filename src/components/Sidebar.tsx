import { NavLink } from "react-router-dom";
import { LayoutDashboard, Package, Flower2, Trash2, BarChart3, ClipboardList, Building2 } from "lucide-react";

const menuItems = [
  { path: "/", label: "仪表盘", icon: LayoutDashboard },
  { path: "/orders", label: "订单管理", icon: ClipboardList },
  { path: "/inventory", label: "库存管理", icon: Package },
  { path: "/bouquet", label: "花束制作", icon: Flower2 },
  { path: "/waste", label: "损耗管理", icon: Trash2 },
  { path: "/suppliers", label: "供应商对账", icon: Building2 },
  { path: "/statistics", label: "数据统计", icon: BarChart3 },
];

export default function Sidebar() {
  return (
    <aside className="w-60 bg-white border-r border-rose-100 min-h-screen flex flex-col">
      <div className="p-6 border-b border-rose-100">
        <h1 className="font-serif text-xl font-semibold text-gray-800 flex items-center gap-2">
          <span className="text-2xl">💐</span>
          花语轩
        </h1>
        <p className="text-xs text-gray-400 mt-1">鲜花店管理系统</p>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? "bg-rose-100 text-rose-500"
                  : "text-gray-600 hover:bg-rose-50 hover:text-gray-800"
              }`
            }
          >
            <item.icon size={18} />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="p-4 border-t border-rose-100">
        <div className="bg-rose-50 rounded-xl p-4">
          <p className="text-xs text-gray-500">今日日期</p>
          <p className="font-medium text-gray-800 mt-1">
            {new Date().toLocaleDateString("zh-CN", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
      </div>
    </aside>
  );
}
