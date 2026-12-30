// السبت
export const go = (hash) => {
  location.hash = hash;
};

/* الشاشات بتعيد الرسم من غير ما تستورد الـ router */
let renderer = () => {};
export const setRenderer = (fn) => (renderer = fn);
export const route = () => renderer();
