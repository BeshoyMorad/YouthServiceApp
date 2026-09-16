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

  // SuperAdmin role -> SuperAdmin dashboard
  if (user.role === "superAdmin") {
    return <Redirect href={APP_ROUTES.superAdmin.dashboard} />;
  }

  // Admin role -> Admin dashboard
  if (user.role === "admin") {
    return <Redirect href={APP_ROUTES.admin.dashboard} />;
  }

  // Servant role -> Servant dashboard
  return <Redirect href={APP_ROUTES.servant.dashboard} />;
}
