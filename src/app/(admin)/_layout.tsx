import { Tabs } from "expo-router";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { Platform } from "react-native";

export default function AdminTabsLayout() {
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
          height: Platform.OS === "ios" ? 88 : 64,
          paddingBottom: Platform.OS === "ios" ? 28 : 10,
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
          headerTitle: "نظام إدارة خدمة الشباب",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="stats-chart" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="attendance-log"
        options={{
          title: "تسجيل الحضور",
          headerTitle: "سجل الحضور العام",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="checkbox-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="red-flags"
        options={{
          title: "حالات الغياب",
          headerTitle: "المتابعة العاجلة",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="warning" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="all-youth"
        options={{
          title: "كل المخدومين",
          headerTitle: "دليل الشباب",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "حسابي",
          headerTitle: "بيانات المسؤول",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="my-group"
        options={{
          title: "مجموعتي",
          headerTitle: "مجموعتي الشخصية",
          href: null,
        }}
      />
      <Tabs.Screen
        name="weekly-report"
        options={{
          title: "تقريري الأسبوعي",
          headerTitle: "تسجيل التقرير الأسبوعي",
          href: null,
        }}
      />
    </Tabs>
  );
}
