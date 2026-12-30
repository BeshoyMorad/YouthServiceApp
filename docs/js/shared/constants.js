export const RANKS = ["غير مرشوم", "إبصالتس", "أغنسطس"];

export const FIELDS = [
  ["liturgy", "قداس"],
  ["meeting", "اجتماع"],
  ["communion", "تناول"],
];

export const ABSENT_WEEKS = 3;

export const VISITS = {
  home: "زيارة منزلية",
  phone: "مكالمة",
  walk: "تمشية (عمل فردي)",
};

export const STAGES = [
  "حضانة",
  ...["أولى", "تانية", "تالتة", "رابعة", "خامسة", "سادسة"].map(
    (n) => n + " ابتدائي",
  ),
  ...["أولى", "تانية", "تالتة"].map((n) => n + " إعدادي"),
  ...["أولى", "تانية", "تالتة"].map((n) => n + " ثانوي"),
  "شباب",
];
