import { Navigate, Route, Routes } from "react-router-dom";
import Dashboard from "../pages/AdminSite/Dashboard";
import User from "../pages/AdminSite/User";
import ProfileUser from "../pages/AdminSite/ProfileUser";
import Houses from "../pages/AdminSite/Houses";
import HousePost from "../pages/AdminSite/HousePost";
import Category from "../pages/AdminSite/Category";
import Location from "../pages/AdminSite/Location";
import Notification from "../pages/AdminSite/Notification";
import Login from "../pages/Login";
import { getToken } from "../api/Api";

function RequireAdmin({ children }) {
  const token = getToken();
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function RouteApp() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        index
        element={
          <RequireAdmin>
            <Dashboard />
          </RequireAdmin>
        }
      />
      <Route
        path="/user"
        element={
          <RequireAdmin>
            <User />
          </RequireAdmin>
        }
      />
      <Route
        path="/user/:id"
        element={
          <RequireAdmin>
            <ProfileUser />
          </RequireAdmin>
        }
      />
      <Route
        path="/category"
        element={
          <RequireAdmin>
            <Category />
          </RequireAdmin>
        }
      />
      <Route
        path="/house"
        element={
          <RequireAdmin>
            <Houses />
          </RequireAdmin>
        }
      />
      <Route
        path="/housepost"
        element={
          <RequireAdmin>
            <HousePost />
          </RequireAdmin>
        }
      />
      <Route
        path="/location"
        element={
          <RequireAdmin>
            <Location />
          </RequireAdmin>
        }
      />
      <Route
        path="/notification"
        element={
          <RequireAdmin>
            <Notification />
          </RequireAdmin>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default RouteApp;
