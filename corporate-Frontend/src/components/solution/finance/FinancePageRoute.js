import { Navigate } from "react-router-dom";
import { useAuth } from "../../hook/useAuth";
import { canViewMenuItem } from "../../../config/itPageAccess";

export default function FinancePageRoute({ access, children }) {
  const { user } = useAuth();

  if (!user) return <Navigate to="/" replace />;
  if (!canViewMenuItem(user, access)) {
    return <Navigate to="/solution/dashboard" replace />;
  }

  return children;
}
