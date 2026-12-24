import { Navigate, Outlet, useLocation } from "react-router-dom";
import NavItems from "./navItem";
import { canViewMarketingRoute } from "../../config/marketingPageAccess";
import { useAuth } from "../hook/useAuth";

export default function ProtectedRoute({ menuOpen = false }) {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (!user) {
    // user is not authenticated
    return <Navigate to="/" />;
  }

  if (!canViewMarketingRoute(user, pathname, NavItems)) {
    return <Navigate to="/solution/dashboard" replace />;
  }

  return (
    <div className="relative">
      <div
        className={`absolute left-[calc(5%/2)] top-[75px] w-[95%] ${
          menuOpen
            ? "md:left-[240px] lg:left-[260px] md:w-[calc(100%-260px)] lg:w-[calc(100%-300px)]"
            : ""
        } transition-all duration-300 ease-in-out`}
      >
        <Outlet />
      </div>
    </div>
  );
}
