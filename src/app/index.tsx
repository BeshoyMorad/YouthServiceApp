import { Redirect } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { AppLoader } from "@/components/AppLoader";
import { APP_ROUTES } from "@/navigation/routes";

export default function IndexGatekeeper() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <AppLoader fullScreen message="جاري تجهيز بيانات الخدمة..." />;
  }

  // Not logged in -> Auth flow
  if (!user) {
    return <Redirect href={APP_ROUTES.auth.login} />;
  }

  // Admin role -> Admin dashboard
  if (user.role === "admin" || user.role === "superAdmin") {
    return <Redirect href={APP_ROUTES.admin.dashboard} />;
  }

  // Servant role -> Servant group
  return <Redirect href={APP_ROUTES.servant.myGroup} />;
}
