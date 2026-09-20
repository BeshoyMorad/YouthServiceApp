import React from "react";
import { View, StyleSheet, TouchableOpacity, Linking } from "react-native";
import { useAuth } from "@/context/AuthContext";
import { useMyGroup } from "@/hooks/useMyGroup";
import { useYouthList } from "@/hooks/useYouthList";
import { useUsers } from "@/hooks/useUsers";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppBadge } from "@/components/AppBadge";
import { COLORS } from "@/constants/colors";
import {
  getDaysUntilBirthday,
  getAge,
  formatBirthdayDisplay,
  isBirthdayThisMonth,
} from "@/utils/date";
import { Ionicons } from "@expo/vector-icons";

interface BirthdayPerson {
  id: string | number;
  name: string;
  phone?: string;
  birthdate: string;
  subtitle: string;
  isServant?: boolean;
}

interface BirthdaysWidgetProps {
  mode: "servant" | "admin";
}

export const BirthdaysWidget: React.FC<BirthdaysWidgetProps> = ({ mode }) => {
  const { user } = useAuth();

  // Call hooks unconditionally at top level
  const { data: myYouth } = useMyGroup(user?.id);
  const { data: allYouth } = useYouthList();
  const { data: allUsers } = useUsers();

  // superAdmin does not see birthdays at all
  if (user?.role === "superAdmin") {
    return null;
  }

  const handleCall = (phone?: string) => {
    if (phone) {
      Linking.openURL(`tel:${phone}`);
    }
  };

  const handleWhatsApp = (phone?: string) => {
    if (phone) {
      const clean = phone.replace(/\D/g, "");
      const international = clean.startsWith("0")
        ? "20" + clean.slice(1)
        : clean;
      const msg = `كل سنة وانت طيب يغالي وعقبال سنين كتير مع حبايبك وصحابك🎉🎂❤️`;
      Linking.openURL(
        `https://wa.me/${international}?text=${encodeURIComponent(msg)}`,
      );
    }
  };

  // Compile list of candidates based on mode
  const candidates: BirthdayPerson[] = [];

  if (mode === "servant") {
    (myYouth || []).forEach((y) => {
      if (y.birthdate) {
        candidates.push({
          id: y.id,
          name: y.name,
          phone: y.phone,
          birthdate: y.birthdate,
          subtitle: y.grade,
          isServant: false,
        });
      }
    });
  } else if (mode === "admin") {
    (allYouth || []).forEach((y) => {
      if (y.birthdate) {
        candidates.push({
          id: y.id,
          name: y.name,
          phone: y.phone,
          birthdate: y.birthdate,
          subtitle: `${y.grade} • ${y.servant_name || "مخدوم"}`,
          isServant: false,
        });
      }
    });

    (allUsers || []).forEach((u) => {
      // If user has a birthdate field
      const userBirthdate = (u as any).birthdate;
      if (userBirthdate) {
        candidates.push({
          id: u.id,
          name: u.name,
          phone: u.phone,
          birthdate: userBirthdate,
          subtitle: u.role === "admin" ? "أمين الخدمة" : "خادم",
          isServant: true,
        });
      }
    });
  }

  // Filter candidates: birthdays in current month OR upcoming in next 14 days
  const birthdayList = candidates
    .filter((c) => {
      const isThisMonth = isBirthdayThisMonth(c.birthdate);
      const daysUntil = getDaysUntilBirthday(c.birthdate);
      return isThisMonth || daysUntil <= 14;
    })
    .sort(
      (a, b) =>
        getDaysUntilBirthday(a.birthdate) - getDaysUntilBirthday(b.birthdate),
    );

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <View style={styles.titleRow}>
          <Ionicons name="gift-outline" size={20} color={COLORS.accent} />
          <AppText weight="bold" size={16} color={COLORS.textPrimary}>
            أعياد ميلاد هذا الشهر
          </AppText>
        </View>
        <AppBadge
          label={`${birthdayList.length}`}
          variant={birthdayList.length > 0 ? "accent" : "primary"}
        />
      </View>

      {birthdayList.length > 0 ? (
        <View style={styles.list}>
          {birthdayList.map((item) => {
            const age = getAge(item.birthdate);
            const daysUntil = getDaysUntilBirthday(item.birthdate);
            const dateDisplay = formatBirthdayDisplay(item.birthdate);
            const isToday = daysUntil === 0;

            return (
              <AppCard
                key={String(item.id)}
                style={[styles.card, isToday && styles.cardToday]}
              >
                <View style={styles.cardMain}>
                  <View
                    style={[styles.avatarBox, isToday && styles.avatarBoxToday]}
                  >
                    <Ionicons
                      name={isToday ? "sparkles" : "balloon-outline"}
                      size={20}
                      color={isToday ? COLORS.accent : COLORS.primary}
                    />
                  </View>

                  <View style={styles.infoCol}>
                    <View style={styles.nameRow}>
                      <AppText
                        weight="bold"
                        size={15}
                        color={COLORS.textPrimary}
                      >
                        {item.name}
                      </AppText>
                      {age > 0 ? (
                        <AppText size={12} color={COLORS.textMuted}>
                          ({age} سنة)
                        </AppText>
                      ) : null}
                    </View>

                    <AppText size={12} color={COLORS.textSecondary}>
                      {item.subtitle}
                    </AppText>
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <View style={styles.dateTag}>
                    <Ionicons
                      name="calendar-outline"
                      size={14}
                      color={isToday ? COLORS.accent : COLORS.textMuted}
                    />
                    <AppText
                      size={12}
                      weight={isToday ? "bold" : "semiBold"}
                      color={isToday ? COLORS.accentDark : COLORS.textSecondary}
                    >
                      {dateDisplay}
                    </AppText>
                  </View>

                  {/* Actions */}
                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.callBtn]}
                      onPress={() => handleCall(item.phone)}
                    >
                      <Ionicons
                        name="call"
                        size={14}
                        color={COLORS.textLight}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.actionBtn, styles.whatsappBtn]}
                      onPress={() => handleWhatsApp(item.phone)}
                    >
                      <Ionicons
                        name="logo-whatsapp"
                        size={14}
                        color={COLORS.textLight}
                      />
                      <AppText size={11} weight="bold" color={COLORS.textLight}>
                        تهنئة
                      </AppText>
                    </TouchableOpacity>
                  </View>
                </View>
              </AppCard>
            );
          })}
        </View>
      ) : (
        <AppCard style={styles.emptyCard}>
          <Ionicons
            name="calendar-clear-outline"
            size={36}
            color={COLORS.borderDark}
          />
          <AppText
            size={13}
            color={COLORS.textSecondary}
            style={styles.emptyText}
          >
            {mode === "servant"
              ? "لا توجد أعياد ميلاد قادمة في مجموعتك هذا الشهر."
              : "لا توجد أعياد ميلاد مسجلة هذا الشهر."}
          </AppText>
        </AppCard>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  list: {
    gap: 10,
  },
  card: {
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardToday: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentLight + "15",
  },
  cardMain: {
    flexDirection: "row-reverse",
    alignItems: "center",
    marginBottom: 10,
    gap: 10,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primaryBackground,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarBoxToday: {
    backgroundColor: COLORS.accentLight,
  },
  infoCol: {
    flex: 1,
    alignItems: "flex-end",
  },
  nameRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
  },
  cardFooter: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: COLORS.border + "40",
    paddingTop: 8,
  },
  dateTag: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
  },
  actionsRow: {
    flexDirection: "row-reverse",
    gap: 8,
  },
  actionBtn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  callBtn: {
    backgroundColor: COLORS.primary,
  },
  whatsappBtn: {
    backgroundColor: "#25D366",
  },
  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
    borderRadius: 14,
  },
  emptyText: {
    marginTop: 8,
  },
});
