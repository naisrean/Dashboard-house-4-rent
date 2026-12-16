import { Route, Routes } from "react-router-dom";
import Dashboard from "../pages/AdminSite/Dashboard";
import User from "../pages/AdminSite/User";
import Houses from "../pages/AdminSite/Houses";
import HousePost from "../pages/AdminSite/HousePost";
import Category from "../pages/AdminSite/Category";
import Location from "../pages/AdminSite/Location";
import Notification from "../pages/AdminSite/Notification";
import Login from "../pages/Login";
import Register from "../pages/Register";

function RouteApp() {
  return (
    <Routes>
      <Route index element={<Dashboard />} />
      <Route path="/user" element={<User />} />
      <Route path="/category" element={<Category />} />
      <Route path="/house" element={<Houses />} />
      <Route path="/housepost" element={<HousePost />} />
      <Route path="/location" element={<Location />} />
      <Route path="/notification" element={<Notification />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
    </Routes>
  );
}

export default RouteApp
