/* العرض = بيانات السيرفر + العمليات اللي لسه ما اترفعتش */
export function applyLocal(v, op, me) {
  const d = op.data;
  switch (op.type) {
    case "youth.add":
      v.youth[d.id] = { ...d, created_by: me.id, created_at: op.at };
      break;
    case "youth.update":
      if (v.youth[d.id]) v.youth[d.id] = { ...v.youth[d.id], ...d };
      break;
    case "youth.delete":
      if (v.youth[d.id]) v.youth[d.id] = { ...v.youth[d.id], deleted: true };
      break;
    case "attendance.set": {
      const id = d.youth_id + "_" + d.date;
      v.attendance[id] = {
        id,
        liturgy: false,
        meeting: false,
        communion: false,
        confession: false,
        behavior: "",
        ...v.attendance[id],
        ...d,
        by: me.id,
      };
      break;
    }
    case "points.add":
      v.points[d.id] = { ...d, by: me.id };
      break;
    case "visit.add":
      v.visits[d.id] = { ...d, by: me.id };
      break;
    case "points.delete":
      if (v.points[d.id]) v.points[d.id] = { ...v.points[d.id], deleted: true };
      break;
    case "visit.delete":
      if (v.visits[d.id]) v.visits[d.id] = { ...v.visits[d.id], deleted: true };
      break;
    case "report.save":
      v.reports[d.user_id + "_" + d.week_start] = {
        id: d.user_id + "_" + d.week_start,
        ...d,
      };
      break;
    case "special.set":
      v.special[d.id] = {
        special_case: false,
        lords_brother: false,
        ...v.special[d.id],
        ...d,
      };
      break;
    case "special.note":
      v.specialNotes[d.id] = { ...d, by: me.id };
      break;
    case "special.delete":
      if (v.specialNotes[d.id])
        v.specialNotes[d.id] = { ...v.specialNotes[d.id], deleted: true };
      break;
    case "activity.save":
      v.activities[d.id] = { created_by: me.id, ...v.activities[d.id], ...d };
      break;
    case "activity.delete":
      if (v.activities[d.id])
        v.activities[d.id] = { ...v.activities[d.id], deleted: true };
      break;
    case "participant.add":
      v.participants[d.id] = { ...d, added_by: me.id, deleted: false };
      break;
    case "participant.delete":
      if (v.participants[d.id])
        v.participants[d.id] = { ...v.participants[d.id], deleted: true };
      break;
    case "payment.add":
      v.payments[d.id] = { ...d, by: me.id, deleted: false };
      break;
    case "payment.delete":
      if (v.payments[d.id])
        v.payments[d.id] = { ...v.payments[d.id], deleted: true };
      break;
    case "user.save": {
      const { password, ...u } = d;
      const i = v.users.findIndex((x) => x.id === u.id);
      if (i < 0) v.users.push(u);
      else v.users[i] = { ...v.users[i], ...u };
      break;
    }
  }
}
