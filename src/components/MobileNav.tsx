import { NavLink } from "react-router-dom";
import { LayoutDashboard, ClipboardList, Package, Flower2, Trash2 } from "lucide-react";

const menuItems = [
  { path: "/", label: "首页", icon: LayoutDashboard },
  { path: "/orders", label: "订单", icon: ClipboardList },
  { path: "/inventory", label: "库存", icon: Package },
  { path: "/bouquet", label: "花束", icon: Flower2 },
  { path: "/waste", label: "损耗", icon: Trash2 },
];

export default function MobileNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-rose-100 flex justify-around items-center h-16 md:hidden z-50">
      {menuItems.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end={item.path === "/"}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 px-2 py-1 text-xs ${
              isActive ? "text-rose-500" : "text-gray-400"
            }`
          }
        >
          <item.icon size={20} />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
