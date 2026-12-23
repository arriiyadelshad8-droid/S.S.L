/* ==========================================================================
   S.S.L — لایه داده (ذخیره‌سازی محلی چندمدرسه‌ای)
   همه اطلاعات هر مدرسه (کلاس‌ها، دبیران، برنامه، حضور و غیاب، زنگ‌ها و ...)
   در localStorage همین دستگاه ذخیره می‌شود.
   ========================================================================== */

const STORE_KEY = 'SSL_SCHOOL_SUITE_V3';
const SESSION_KEY = 'SSL_SESSION_V3';
const STORE_VERSION = 3;

const DAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه'];
const ALL_WEEK_DAYS = [...DAYS, 'جمعه'];
const DEFAULT_DAYS = DAYS.slice(0, 5);
const WEEKDAY_BY_JS = { 6: 'شنبه', 0: 'یکشنبه', 1: 'دوشنبه', 2: 'سه‌شنبه', 3: 'چهارشنبه', 4: 'پنجشنبه', 5: 'جمعه' };
const FA_WEEKDAY_BY_JS = { 6: 'شنبه', 0: 'یکشنبه', 1: 'دوشنبه', 2: 'سه‌شنبه', 3: 'چهارشنبه', 4: 'پنجشنبه', 5: 'جمعه' };

const SCHOOL_TYPES = [
  'متوسطه اول (دولتی)',
  'متوسطه دوم (دولتی)',
  'سمپاد (استعدادهای درخشان)',
  'غیردولتی / غیرانتفاعی',
  'فنی و حرفه‌ای',
  'کاردانش',
  'هنرستان'
];

const GRADES_LOWER = ['هفتم', 'هشتم', 'نهم'];
const GRADES_UPPER = ['دهم', 'یازدهم', 'دوازدهم'];
const BRANCHES = ['ریاضی و فیزیک', 'علوم تجربی', 'علوم انسانی', 'فنی و حرفه‌ای', 'کاردانش'];
const SECTIONS = ['الف', 'ب', 'ج', 'د', 'ه', 'و'];

const STAFF_ROLES = [
  { value: 'مدیر مدرسه', kind: 'manager' },
  { value: 'معاون آموزشی', kind: 'deputy' },
  { value: 'معاون پرورشی', kind: 'deputy' },
  { value: 'معاون اجرایی', kind: 'deputy' },
  { value: 'ناظم / معاون انضباطی', kind: 'deputy' },
  { value: 'معاون فناوری و هوشمندسازی', kind: 'deputy' },
  { value: 'معاون پژوهشی و المپیاد', kind: 'deputy' },
  { value: 'دبیر', kind: 'teacher' },
  { value: 'مربی تربیت بدنی', kind: 'teacher' },
  { value: 'مشاور تحصیلی و تربیتی', kind: 'teacher' },
  { value: 'کتابدار', kind: 'staff' },
  { value: 'سرپرست آزمایشگاه و کارگاه', kind: 'staff' },
  { value: 'دفتریار / امور دفتری', kind: 'staff' },
  { value: 'سرایدار / خدمتگزار', kind: 'staff' },
  { value: 'مربی امور تربیتی', kind: 'teacher' }
];

const SUBJECT_SUGGESTIONS = [
  'ریاضی', 'هندسه', 'فیزیک', 'شیمی', 'زیست‌شناسی', 'علوم تجربی',
  'فارسی', 'نگارش', 'عربی', 'زبان انگلیسی', 'دین و زندگی', 'قرآن',
  'تاریخ', 'جغرافیا', 'جامعه‌شناسی', 'زمین‌شناسی', 'ریاضیات گسسته',
  'آمار و احتمال', 'تربیت بدنی', 'کارگاه و آزمایشگاه', 'کار و فناوری',
  'تفکر و سبک زندگی', 'مطالعات اجتماعی', 'هنر'
];

/* ------------------------------ ابزارهای عمومی ------------------------------ */

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
function fa(value) {
  return String(value ?? '').replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

function en(value) {
  return String(value ?? '').replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)));
}

function digitsOnly(value, max = 20) {
  return en(value).replace(/\D/g, '').slice(0, max);
}

function hashPin(pin, salt) {
  const text = `${salt}|${pin}|ssl`;
  let h1 = 0x811c9dc5;
  let h2 = 0x1b873593;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0;
    h2 = (h2 << 13) | (h2 >>> 19);
  }
  return (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0'));
}

function pinMatches(school, staff, pin) {
  return staff && staff.pinHash && hashPin(digitsOnly(pin, 8), school.id) === staff.pinHash;
}

function localISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function todayISO() {
  return localISO(new Date());
}

function todayName() {
  return WEEKDAY_BY_JS[new Date().getDay()] || 'شنبه';
}

function weekdayOfISO(iso) {
  const d = new Date(`${iso}T12:00:00`);
  return WEEKDAY_BY_JS[d.getDay()] || 'شنبه';
}

function persianDate(iso = todayISO()) {
  try {
    const date = new Date(`${iso}T12:00:00`);
    const parts = new Intl.DateTimeFormat('fa-IR', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    }).formatToParts(date);
    const part = (type) => (parts.find((p) => p.type === type) || {}).value || '';
    return [part('weekday'), part('day'), part('month'), part('year')].filter(Boolean).join(' ');
  } catch (err) {
    return iso;
  }
}

function persianShort(iso = todayISO()) {
  try {
    const date = new Date(`${iso}T12:00:00`);
    const parts = new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric', month: 'long', day: 'numeric'
    }).formatToParts(date);
    const part = (type) => (parts.find((p) => p.type === type) || {}).value || '';
    return [part('day'), part('month'), part('year')].filter(Boolean).join(' ');
  } catch (err) {
    return iso;
  }
}

function timeToMin(time) {
  const [h, m] = String(time || '0:0').split(':').map((x) => parseInt(x, 10) || 0);
  return h * 60 + m;
}

function minToTime(total) {
  const t = Math.max(0, Math.min(24 * 60 - 1, total));
  const h = Math.floor(t / 60);
  const m = t % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function nowMin() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

function clockNow() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function prettyClock(time) {
  return fa(String(time || '').replace(':', ':'))
    .replace(/^(\d{1,2})/, (m) => String(m).padStart(2, '0'));
}

function shortName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/);
  return parts.length > 2 ? `${parts[0]} ${parts[parts.length - 1]}` : (fullName || '');
}

function lastNameOf(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : (parts[0] || '');
}

function roleKindOf(role) {
  const found = STAFF_ROLES.find((r) => r.value === role);
  if (found) return found.kind;
  if (String(role || '').includes('ناظم')) return 'deputy';
  if (String(role || '').includes('معاون')) return 'deputy';
  if (String(role || '').includes('دبیر') || String(role || '').includes('مربی') || String(role || '').includes('مشاور')) return 'teacher';
  return 'staff';
}

function capsFor(school, staff) {
  const role = String((staff && staff.role) || '');
  const isManager = !!(staff && staff.isManager);
  const isDeputy = role.includes('معاون');
  const isNazem = role.includes('ناظم');
  return {
    isManager,
    manageSchool: isManager,
    manageStaff: isManager,
    approveStaff: isManager,
    manageClasses: isManager,
    manageTimetable: isManager || role.includes('معاون آموزشی'),
    ringBell: isManager || isNazem,
    viewReports: isManager || isDeputy || isNazem,
    recordAttendance: isManager || isDeputy || isNazem,
    manageBoard: isManager || isDeputy || isNazem,
    isManagement: isManager || isDeputy || isNazem
  };
}

function roleLabelOf(role) {
  return role || 'دبیر';
}

function sortByLastName(list) {
  return [...list].sort((a, b) => lastNameOf(a.fullName).localeCompare(lastNameOf(b.fullName), 'fa'));
}

/* --------------------------- مدل و ذخیره‌سازی --------------------------- */

function defaultSettings(type = '') {
  const isUpper = /دوم|دبیرستان|سمپاد|فنی|کاردانش|هنرستان/.test(type);
  return {
    academicYear: '۱۴۰۴ - ۱۴۰۵',
    shift: 'صبح',
    days: [...DEFAULT_DAYS],
    startTime: '07:30',
    periodMinutes: 90,
    breakMinutes: 15,
    defaultPeriods: 4,
    dayPeriods: { 'شنبه': 4, 'یکشنبه': 4, 'دوشنبه': 4, 'سه‌شنبه': 4, 'چهارشنبه': 4, 'پنجشنبه': 3 },
    level: isUpper ? 'متوسطه دوم' : 'متوسطه اول',
    maxStudents: 30
  };
}

function createSchool(input = {}) {
  const id = uid('sch');
  const name = input.name || 'مدرسه متوسطه';
  const type = input.type || SCHOOL_TYPES[0];
  return {
    id,
    name,
    code: input.code || String(Math.floor(100000 + Math.random() * 899999)),
    type,
    gender: input.gender || 'پسرانه',
    province: input.province || '',
    city: input.city || '',
    address: input.address || '',
    phone: input.phone || '',
    email: input.email || '',
    createdAt: new Date().toISOString(),
    settings: defaultSettings(type),
    classes: [],
    students: {},
    staff: [],
    timetable: [],
    attendance: [],
    bells: [],
    announcements: [],
    requests: [],
    followUps: {}
  };
}

function createStaff(school, input = {}) {
  const role = input.role || 'دبیر';
  return {
    id: uid('stf'),
    fullName: String(input.fullName || '').trim(),
    role,
    kind: roleKindOf(role),
    isManager: !!input.isManager,
    subject: input.subject || '',
    phone: digitsOnly(input.phone || '', 11),
    pinHash: input.pin ? hashPin(digitsOnly(input.pin, 8), school.id) : '',
    status: input.status || 'approved',
    note: input.note || '',
    createdAt: new Date().toISOString(),
    approvedAt: input.status === 'pending' ? null : new Date().toISOString()
  };
}

function createClass(input = {}) {
  return {
    id: uid('cls'),
    grade: input.grade || 'هفتم',
    section: input.section || 'الف',
    branch: input.branch || '',
    room: input.room || '',
    homeroomId: input.homeroomId || '',
    name: input.name || `${input.grade || 'هفتم'}/${input.section || 'الف'}`
  };
}

const DB = {
  data: { version: STORE_VERSION, schools: {}, updatedAt: null },

  load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) {
        this.data = { version: STORE_VERSION, schools: {}, updatedAt: null };
      } else {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.schools) {
          this.data = {
            version: STORE_VERSION,
            schools: parsed.schools || {},
            updatedAt: parsed.updatedAt || null
          };
        }
      }
    } catch (err) {
      console.warn('خطا در خواندن اطلاعات ذخیره‌شده', err);
    }
    this.data.schools = this.data.schools || {};
    let removedDemo = false;
    Object.entries(this.data.schools).forEach(([id, school]) => {
      const legacyDemo = school.isDemo === true || (
        school.code === '451234' && school.name === 'دبیرستان نمونه علامه حلی ۱'
      );
      if (legacyDemo) {
        delete this.data.schools[id];
        removedDemo = true;
      } else {
        this.ensureSchoolShape(school);
      }
    });
    if (removedDemo) this.save();
    return this.data;
  },

  ensureSchoolShape(school) {
    school.settings = Object.assign(defaultSettings(school.type), school.settings || {});
    school.settings.dayPeriods = Object.assign(
      { 'شنبه': 4, 'یکشنبه': 4, 'دوشنبه': 4, 'سه‌شنبه': 4, 'چهارشنبه': 4, 'پنجشنبه': 3 },
      school.settings.dayPeriods || {}
    );
    school.classes = school.classes || [];
    school.students = school.students || {};
    school.staff = school.staff || [];
    school.timetable = school.timetable || [];
    school.attendance = school.attendance || [];
    school.bells = school.bells || [];
    school.announcements = school.announcements || [];
    school.requests = school.requests || [];
    school.followUps = school.followUps || {};
  },

  save() {
    try {
      this.data.updatedAt = new Date().toISOString();
      localStorage.setItem(STORE_KEY, JSON.stringify(this.data));
      return true;
    } catch (err) {
      console.error(err);
      if (typeof toast === 'function') {
        toast('ذخیره‌سازی ناموفق بود. فضای حافظه مرورگر پر شده است.', 'error');
      }
      return false;
    }
  },

  schools() {
    return Object.values(this.data.schools).sort((a, b) => a.name.localeCompare(b.name, 'fa'));
  },

  getSchool(id) {
    return this.data.schools[id] || null;
  },

  addSchool(school) {
    this.data.schools[school.id] = school;
    this.save();
    return school;
  },

  findSchoolByCode(code) {
    const clean = digitsOnly(code, 10);
    return this.schools().find((s) => s.code === clean) || null;
  },

  removeSchool(id) {
    delete this.data.schools[id];
    this.save();
  }
};

/* ------------------------------ جلسه کاربری ------------------------------ */

const Session = {
  data: null,

  load() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      this.data = raw ? JSON.parse(raw) : null;
    } catch (err) {
      this.data = null;
    }
    return this.data;
  },

  start(schoolId, staffId) {
    this.data = { schoolId, staffId, at: Date.now() };
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(this.data)); } catch (err) {}
    if (typeof UI !== 'undefined') {
      UI.bellClassIds = null;
      UI.managerTab = 'overview';
      UI.staffTab = 'now';
      UI.staffClassId = null;
      UI.ttClassId = null;
      UI.ttStaffId = null;
    }
  },

  clear() {
    this.data = null;
    try { localStorage.removeItem(SESSION_KEY); } catch (err) {}
  },

  currentSchool() {
    return this.data ? DB.getSchool(this.data.schoolId) : null;
  },

  currentUser() {
    const school = this.currentSchool();
    if (!school || !this.data) return null;
    const staff = school.staff.find((s) => s.id === this.data.staffId);
    if (!staff) return null;
    if (!staff.isManager && staff.status !== 'approved') return null;
    return staff;
  },

  isValid() {
    return !!this.currentUser();
  }
};

/* -------------------------- داده‌های مشترک مدرسه -------------------------- */

function schoolClasses(school) {
  return [...(school.classes || [])];
}

function classById(school, id) {
  return (school.classes || []).find((c) => c.id === id) || null;
}

function classNameById(school, id) {
  const cls = classById(school, id);
  return cls ? cls.name : '—';
}

function studentsOf(school, classId) {
  return sortByLastName((school.students && school.students[classId]) || []);
}

function studentsOfRaw(school, classId) {
  return (school.students && school.students[classId]) || [];
}

function totalStudents(school) {
  return Object.values(school.students || {}).reduce((sum, list) => sum + (list ? list.length : 0), 0);
}

function teachersOf(school) {
  return (school.staff || []).filter((s) => s.kind === 'teacher');
}

function approvedTeachers(school) {
  return teachersOf(school).filter((s) => s.status === 'approved');
}

function approvedStaff(school) {
  return (school.staff || []).filter((s) => s.status === 'approved');
}

function staffById(school, id) {
  return (school.staff || []).find((s) => s.id === id) || null;
}

function staffNameById(school, id) {
  const s = staffById(school, id);
  return s ? s.fullName : '—';
}

function pendingStaff(school) {
  return (school.staff || []).filter((s) => s.status === 'pending');
}

function periodsForDay(school, day) {
  const settings = school.settings || defaultSettings(school.type);
  let count = Number((settings.dayPeriods || {})[day]);
  if (!count || count < 1) count = Number(settings.defaultPeriods) || 4;
  count = Math.max(1, Math.min(9, count));
  const start = timeToMin(settings.startTime || '07:30');
  const duration = Math.max(20, Number(settings.periodMinutes) || 90);
  const rest = Math.max(0, Number(settings.breakMinutes) || 0);
  const list = [];
  for (let i = 0; i < count; i++) {
    const from = start + i * (duration + rest);
    const to = from + duration;
    list.push({
      n: i + 1,
      start: minToTime(from),
      end: minToTime(to),
      label: `زنگ ${fa(i + 1)}`,
      range: `${prettyClock(minToTime(from))} تا ${prettyClock(minToTime(to))}`
    });
  }
  return list;
}

function periodAt(school, day, minute) {
  const list = periodsForDay(school, day);
  return list.find((p) => minute >= timeToMin(p.start) && minute < timeToMin(p.end)) || null;
}

function currentPeriod(school) {
  const day = todayName();
  if (!(school.settings.days || []).includes(day)) return null;
  const p = periodAt(school, day, nowMin());
  return p ? { ...p, day } : null;
}

function nextPeriod(school) {
  const day = todayName();
  if (!(school.settings.days || []).includes(day)) return null;
  const minutes = nowMin();
  const p = periodsForDay(school, day).find((item) => timeToMin(item.start) > minutes);
  return p ? { ...p, day } : null;
}

function classesOfTeacher(school, staffId) {
  const ids = new Set();
  (school.timetable || []).forEach((entry) => {
    if (entry.staffId === staffId) ids.add(entry.classId);
  });
  return [...ids].map((id) => classById(school, id)).filter(Boolean);
}

function timetableFor(school, filter = {}) {
  return (school.timetable || []).filter((entry) => (
    (!filter.day || entry.day === filter.day) &&
    (!filter.period || Number(entry.period) === Number(filter.period)) &&
    (!filter.classId || entry.classId === filter.classId) &&
    (!filter.staffId || entry.staffId === filter.staffId)
  ));
}

function findTimetable(school, day, period, classId) {
  return (school.timetable || []).find((e) =>
    e.day === day && Number(e.period) === Number(period) && e.classId === classId) || null;
}

function teacherSchedule(school, staffId, day) {
  return timetableFor(school, { staffId, day })
    .sort((a, b) => Number(a.period) - Number(b.period));
}

function teacherBusy(school, staffId, day, period, exceptId) {
  return (school.timetable || []).find((e) =>
    e.staffId === staffId && e.day === day && Number(e.period) === Number(period) && e.id !== exceptId) || null;
}

function classBusy(school, classId, day, period, exceptId) {
  return (school.timetable || []).find((e) =>
    e.classId === classId && e.day === day && Number(e.period) === Number(period) && e.id !== exceptId) || null;
}

function attendanceFor(school, dateISO, classId, period) {
  return (school.attendance || []).find((log) =>
    log.date === dateISO && log.classId === classId &&
    (!period || Number(log.period) === Number(period))) || null;
}

function latestAttendance(school, dateISO, classId) {
  return (school.attendance || [])
    .filter((log) => (!dateISO || log.date === dateISO) && log.classId === classId)
    .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))[0] || null;
}

function attendanceStats(log) {
  const stats = { present: 0, excused: 0, unexcused: 0, total: 0 };
  (log && log.records ? log.records : []).forEach((r) => {
    stats.total++;
    if (r.status === 'excused') stats.excused++;
    else if (r.status === 'unexcused') stats.unexcused++;
    else stats.present++;
  });
  stats.percent = stats.total ? Math.round((stats.present / stats.total) * 100) : 0;
  return stats;
}

function bellsForStaff(school, staff) {
  const myClasses = new Set(classesOfTeacher(school, staff.id).map((c) => c.id));
  return (school.bells || []).filter((bell) => {
    if (bell.allClasses) return true;
    return (bell.classIds || []).some((id) => myClasses.has(id));
  }).sort((a, b) => new Date(b.at) - new Date(a.at));
}

function unexcusedStudents(school, dateISO) {
  const rows = [];
  (school.attendance || []).forEach((log) => {
    if (dateISO && log.date !== dateISO) return;
    log.records.forEach((r) => {
      if (r.status === 'unexcused') {
        rows.push({
          studentName: r.fullName,
          className: classNameById(school, log.classId),
          subject: log.subject,
          teacher: log.staffName,
          date: log.date,
          period: log.period
        });
      }
    });
  });
  return rows;
}

function todayBells(school) {
  return (school.bells || []).filter((b) => b.date === todayISO())
    .sort((a, b) => new Date(b.at) - new Date(a.at));
}

function todayAttendance(school) {
  return (school.attendance || []).filter((log) => log.date === todayISO());
}

function makePeriodLabel(school, day, periodNumber) {
  const p = periodsForDay(school, day).find((x) => x.n === Number(periodNumber));
  return p ? `${p.label} (${p.range})` : `زنگ ${fa(periodNumber)}`;
}

function parsePeriodNumber(label) {
  const text = String(label || '');
  const idx = ['اول', 'دوم', 'سوم', 'چهارم', 'پنجم', 'ششم', 'هفتم', 'هشتم', 'نهم']
    .findIndex((w) => text.includes(`زنگ ${w}`));
  return idx >= 0 ? idx + 1 : 1;
}

/* ------------------------------ پشتیبان‌گیری ------------------------------ */

function exportBackup() {
  const payload = {
    app: 'S.S.L',
    version: STORE_VERSION,
    exportedAt: new Date().toISOString(),
    schools: DB.data.schools
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SSL-backup-${todayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function importBackup(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed || !parsed.schools) throw new Error('ساختار فایل پشتیبان معتبر نیست.');
        Object.keys(parsed.schools).forEach((id) => {
          const school = parsed.schools[id];
          DB.ensureSchoolShape(school);
          DB.data.schools[id] = school;
        });
        DB.save();
        resolve(Object.keys(parsed.schools).length);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('خواندن فایل ممکن نشد.'));
    reader.readAsText(file);
  });
}

DB.load();
Session.load();
