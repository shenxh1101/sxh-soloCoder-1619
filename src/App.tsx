import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Inventory from "@/pages/Inventory";
import Bouquet from "@/pages/Bouquet";
import Waste from "@/pages/Waste";
import Statistics from "@/pages/Statistics";
import Orders from "@/pages/Orders";
import Suppliers from "@/pages/Suppliers";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/bouquet" element={<Bouquet />} />
          <Route path="/waste" element={<Waste />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/suppliers" element={<Suppliers />} />
        </Route>
      </Routes>
    </Router>
  );
}
