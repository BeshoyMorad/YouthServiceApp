import { $, main } from "./shared/dom.js";
import { C } from "./core/index.js";
import { absentView } from "./pages/servants/absent.js";
import { accountView } from "./pages/settings/account.js";
import { activitiesView } from "./pages/activities/list.js";
import { activityForm } from "./pages/activities/form.js";
import { activityView } from "./pages/activities/details.js";
import { alertsView } from "./pages/alerts/page.js";
import { attendanceView } from "./pages/attendance/page.js";
import { cardsView } from "./pages/cards.js";
import { checkView } from "./pages/activities/check.js";
import { chrome } from "./layout/chrome.js";
import { cleanup, dirty, setCleanup } from "./shared/state.js";
import { exportView } from "./pages/export/page.js";
import { homeView } from "./pages/home.js";
import { loginView } from "./pages/login.js";
import { moreView } from "./pages/settings/more.js";
import { participantView } from "./pages/activities/payment.js";
import { reportView } from "./pages/servants/report-form.js";
import { reportsView } from "./pages/servants/reports.js";
import { route } from "./shared/nav.js";
import { scanView } from "./pages/scan.js";
import { syncView } from "./pages/settings/sync.js";
import { userForm } from "./pages/users/form.js";
import { usersView } from "./pages/users/list.js";
import { youthForm } from "./pages/youth/form.js";
import { youthListView } from "./pages/youth/list.js";
import { youthView } from "./pages/youth/profile.js";

export function renderPage() {
  cleanup?.();
  setCleanup(null);
  const s = C.state,
    [, page = "home", arg] = location.hash.split("/");
  const logged = !!(s.me && s.token && !s.needLogin);
  document.body.classList.toggle("logged", logged);
  $("#nav").hidden = $("#top").hidden = !logged;
  if (!logged) return loginView();
  const id = arg && decodeURIComponent(arg);
  chrome(page, id);
  (
    ({
      home: homeView,
      youth: () => (id ? youthView(id) : youthListView()),
      new: () => youthForm(),
      edit: () => youthForm(id),
      attendance: attendanceView,
      scan: scanView,
      cards: cardsView,
      alerts: alertsView,
      users: usersView,
      user: () => userForm(id),
      more: moreView,
      sync: syncView,
      account: accountView,
      report: () => reportView(id),
      reports: reportsView,
      absent: absentView,
      activities: activitiesView,
      activity: () => activityView(id),
      actform: () => activityForm(id),
      check: () => checkView(id),
      participant: () => participantView(id),
      export: () => exportView(id),
    })[page] || homeView
  )();
}

/* تحديث الشاشة بعد تغير البيانات من غير ما نمسح حاجة المستخدم بيكتبها */
export function refresh() {
  const s = C.state,
    [, page = "home", arg] = location.hash.split("/");
  if (s.needLogin && !$(".login")) return route();
  if (!s.me || $(".login")) return;
  chrome(page, arg);
  if (
    dirty ||
    $("#dialog").open ||
    [
      "scan",
      "new",
      "edit",
      "user",
      "report",
      "cards",
      "actform",
      "check",
      "export",
    ].includes(page)
  )
    return;
  if (
    main.contains(document.activeElement) &&
    document.activeElement.matches(
      "input:not([type=date]):not([type=checkbox]), textarea, select",
    )
  )
    return;
  const y = scrollY;
  route();
  scrollTo(0, y);
}
