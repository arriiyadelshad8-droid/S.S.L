/* ==========================================================================
   S.S.L — ساخت کلاس‌ها برای ویزارد ثبت مدرسه
   ========================================================================== */

/**
 * ساخت کلاس‌ها بر اساس انتخاب پایه‌ها و تعداد شعبه در فرم ثبت مدرسه.
 * counts: { 'هفتم': 2, ... }
 */
function generateClasses({ counts = {}, level = 'متوسطه اول', branch = '', customNames = [] }) {
  const grades = level === 'متوسطه دوم' ? GRADES_UPPER : GRADES_LOWER;
  const classes = [];
  grades.forEach((grade) => {
    const count = Math.max(0, Math.min(SECTIONS.length, Number(counts[grade]) || 0));
    for (let i = 0; i < count; i++) {
      const section = SECTIONS[i];
      classes.push(createClass({
        grade,
        section,
        branch: level === 'متوسطه دوم' ? branch : '',
        room: `کلاس ${grade} ${section}`
      }));
    }
  });
  customNames.forEach((name) => {
    const clean = String(name || '').trim();
    if (!clean) return;
    if (classes.some((c) => c.name === clean)) return;
    classes.push(createClass({ name: clean, grade: clean.includes('/') ? clean.split('/')[0] : clean, section: clean.includes('/') ? clean.split('/')[1] : '' }));
  });
  return classes;
}
