import { Tabs, useRouter } from "expo-router";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { STRINGS } from "@/constants/strings";
import { APP_ROUTES } from "@/navigation/routes";
import { TouchableOpacity, I18nManager } from "react-native";

export default function ServantTabsLayout() {
  const router = useRouter();

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: COLORS.card,
        },
        headerTitleStyle: {
          fontFamily: "Cairo_700Bold",
          color: COLORS.primary,
          fontSize: 18,
        },
        headerTitleAlign: "center",
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.border,
          height: 88,
          paddingBottom: 28,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontFamily: "Cairo_600SemiBold",
          fontSize: 12,
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "لوحة المتابعة",
          headerTitle: "متابعة مجموعتي",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="speedometer-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="my-group"
        options={{
          title: STRINGS.myGroupTitle,
          headerTitle: STRINGS.myGroupTitle,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="attendance-log"
        options={{
          title: STRINGS.attendanceLogTabTitle,
          headerTitle: STRINGS.attendanceLogTitle,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="checkbox-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="weekly-report"
        options={{
          title: STRINGS.weeklyReportTabTitle,
          headerTitle: STRINGS.weeklyReportTitle,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="document-text-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: STRINGS.profileTabTitle,
          headerTitle: STRINGS.profileTitle,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="add-youth"
        options={{
          title: STRINGS.addYouthTabTitle,
          headerTitle: STRINGS.addYouthTitle,
          href: null,
          tabBarStyle: { display: "none" },
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => {
                router.replace(APP_ROUTES.servant.myGroup);
              }}
              style={{ paddingHorizontal: 16 }}
            >
              <Ionicons
                name={I18nManager.isRTL ? "chevron-forward" : "chevron-back"}
                size={24}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          ),
        }}
      />
      <Tabs.Screen
        name="youth/[id]"
        options={{
          title: STRINGS.youthProfileTabTitle,
          headerTitle: STRINGS.youthProfileTitle,
          href: null,
          tabBarStyle: { display: "none" },
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => {
                router.replace(APP_ROUTES.servant.myGroup);
              }}
              style={{ paddingHorizontal: 16 }}
            >
              <Ionicons
                name={I18nManager.isRTL ? "chevron-forward" : "chevron-back"}
                size={24}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          ),
        }}
      />
      <Tabs.Screen
        name="youth/[id]/edit"
        options={{
          title: "تعديل بيانات المخدوم",
          headerTitle: "تعديل بيانات المخدوم",
          href: null,
          tabBarStyle: { display: "none" },
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => {
                router.replace(APP_ROUTES.servant.myGroup);
              }}
              style={{ paddingHorizontal: 16 }}
            >
              <Ionicons
                name={I18nManager.isRTL ? "chevron-forward" : "chevron-back"}
                size={24}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          ),
        }}
      />
    </Tabs>
  );
}
