import "./App.css";
import { useLocation } from "react-router-dom";
import RouteApp from "./RouterApp/RouteApp";
import Sidebar from "./Components/Sidebar";

function App() {
  const location = useLocation();
  const isAuthPage =
    location.pathname === "/login" || location.pathname === "/register";

  if (isAuthPage) {
    return <RouteApp />;
  }

  return (
    <div className="flex h-screen bg-[#F8FAFC] overflow-hidden">
      <Sidebar />
      <div className="flex-1 min-w-0 overflow-y-auto">
        <RouteApp />
      </div>
    </div>
  );
}

export default App
