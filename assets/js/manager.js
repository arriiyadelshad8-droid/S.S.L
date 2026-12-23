/* ==========================================================================
   S.S.L — داشبورد مدیریت مدرسه (مدیر، معاونان و ناظم)
   ========================================================================== */

const MANAGER_TABS = [
  { id: 'overview', label: 'نمای کلی', ico: 'school' },
  { id: 'attendance', label: 'حضور و غیاب', ico: 'clipboard' },
  { id: 'bell', label: 'زنگ تفریح', ico: 'bell', cap: 'ringBell' },
  { id: 'staff', label: 'دبیران و نقش‌ها', ico: 'users', cap: 'manageStaff' },
  { id: 'timetable', label: 'برنامه هفتگی', ico: 'calendar', cap: 'manageTimetable' },
  { id: 'classes', label: 'کلاس‌ها و دانش‌آموزان', ico: 'book', cap: 'manageClasses' },
  { id: 'reports', label: 'گزارش‌ها', ico: 'chart', cap: 'viewReports' },
  { id: 'board', label: 'اطلاعیه‌ها و درخواست‌ها', ico: 'megaphone', cap: 'manageBoard' },
  { id: 'settings', label: 'تنظیمات مدرسه', ico: 'gear', cap: 'manageSchool' }
];

const ADDABLE_ROLES = ['دبیر', 'مربی تربیت بدنی', 'مشاور تحصیلی و تربیتی', 'مربی امور تربیتی', 'معاون آموزشی', 'معاون پرورشی', 'معاون اجرایی', 'ناظم / معاون انضباطی', 'معاون فناوری و هوشمندسازی', 'معاون پژوهشی و المپیاد', 'کتابدار', 'سرپرست آزمایشگاه و کارگاه', 'دفتریار / امور دفتری', 'سرایدار / خدمتگزار'];

function renderAppBar(school, user, extra = '') {
  const initials = String(user.fullName || 'ک').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('');
  return `
    <div class="app-bar">
      <div class="container app-bar-inner">
        <div class="brand">
          <div class="brand-mark">S.S.L</div>
          <div class="brand-text">
            <strong>${esc(school.name)}</strong>
            <span>کد مدرسه: ${fa(esc(school.code))} • ${esc(school.type)}</span>
          </div>
        </div>
        <div class="user-area">
          ${extra}
          <div class="user-chip">
            <span class="avatar">${esc(initials)}</span>
            <span><b>${esc(user.fullName)}</b><small>${esc(user.role)}</small></span>
          </div>
          <button class="btn btn-ghost btn-sm" data-action="logout" title="خروج از حساب">${icon('logout')} خروج</button>
        </div>
      </div>
    </div>`;
}

function managerTabBar(caps) {
  const tabs = MANAGER_TABS.filter((t) => !t.cap || caps[t.cap]);
  if (!tabs.some((t) => t.id === UI.managerTab)) UI.managerTab = tabs[0].id;
  return `
    <div class="nav-tabs no-print">
      <div class="container">
        <div class="nav-scroll">
          ${tabs.map((t) => `
            <button class="tab ${UI.managerTab === t.id ? 'active' : ''}" data-action="managerTab" data-tab="${t.id}">
              ${icon(t.ico)} ${esc(t.label)}
            </button>`).join('')}
        </div>
      </div>
    </div>`;
}

function renderManager() {
  const school = Session.currentSchool();
  const user = Session.currentUser();
  if (!school || !user) { Session.clear(); UI.view = 'landing'; return renderLanding(); }
  const caps = capsFor(school, user);
  const tabs = MANAGER_TABS.filter((t) => !t.cap || caps[t.cap]);
  if (!tabs.some((t) => t.id === UI.managerTab)) UI.managerTab = tabs[0].id;

  const body = {
    overview: managerOverview,
    attendance: managerAttendance,
    bell: managerBell,
    staff: managerStaff,
    timetable: managerTimetable,
    classes: managerClasses,
    reports: managerReports,
    board: managerBoard,
    settings: managerSettings
  }[UI.managerTab] || managerOverview;

  return `${renderAppBar(school, user)}${managerTabBar(caps)}
    <main class="page"><div class="container">${body(school, user, caps)}</div></main>`;
}

function pageHead(title, subtitle, ico, actions = '') {
  return `<div class="page-head">
    <div>
      <h1>${icon(ico)} ${esc(title)}</h1>
      <p>${subtitle}</p>
    </div>
    <div class="gap-row">
      <span class="date-chip">${icon('calendar')} ${esc(persianDate())}</span>
      ${actions}
    </div>
  </div>`;
}

/* -------------------------------- نمای کلی -------------------------------- */

function managerOverview(school, user, caps) {
  const logs = todayAttendance(school);
  let present = 0;
  let total = 0;
  logs.forEach((log) => {
    const s = attendanceStats(log);
    present += s.present;
    total += s.total;
  });
  const percent = total ? Math.round((present / total) * 100) : 0;
  const pending = pendingStaff(school);
  const bells = todayBells(school);
  const current = currentPeriod(school);
  const next = nextPeriod(school);
  const unexcusedToday = unexcusedStudents(school, todayISO());
  const announcements = [...(school.announcements || [])].slice(-3).reverse();
  const approvedStaffList = approvedStaff(school);
  const teacherCount = approvedTeachers(school).length;
  const isSchoolDay = (school.settings.days || []).includes(todayName());
  const dayEntries = isSchoolDay ? timetableFor(school, { day: todayName() }) : [];
  const todayEntries = current ? dayEntries.filter((e) => Number(e.period) === current.n) : [];

  return `
    ${pageHead('نمای کلی مدرسه', 'خلاصه وضعیت امروز مدرسه در یک نگاه', 'school')}
    <div class="dash-hero mb-3">
      <div>
        <h2>سلام ${esc(user.fullName)}</h2>
        <p>${esc(persianDate())} • ${esc(isSchoolDay ? 'روز آموزشی' : 'روز غیرآموزشی')} • ${esc(school.settings.shift || 'صبح')}</p>
        <div class="dash-meta">
          <span>${icon('book')} ${fa(school.classes.length)} کلاس</span>
          <span>${icon('users')} ${fa(approvedStaffList.length)} کادر</span>
          <span>${icon('bell')} ${fa(bells.length)} زنگ امروز</span>
          <span>${icon('warning')} ${fa(unexcusedToday.length)} غیبت غیرموجه</span>
        </div>
      </div>
      <div class="hero-clock">${icon('clock')} <span>ساعت</span> <b class="ltr" data-live-clock>${fa(clockNow())}</b></div>
    </div>

    <div class="grid g4 mb-3">
      ${statTile({ label: 'کلاس‌های مدرسه', value: fa(school.classes.length), hint: `${fa(totalStudents(school))} دانش‌آموز`, tone: 'brand', ico: 'book' })}
      ${statTile({ label: 'دبیران و کادر', value: fa(approvedStaffList.length), hint: `${fa(teacherCount)} دبیر`, tone: 'sky', ico: 'users' })}
      ${statTile({ label: 'حضور امروز', value: `${fa(percent)}٪`, hint: `${fa(total)} نفر ثبت‌شده`, tone: 'gold', ico: 'clipboard' })}
      ${statTile({ label: 'در انتظار تایید', value: fa(pending.length), hint: pending.length ? 'نیازمند بررسی مدیر' : 'همه تایید شده‌اند', tone: 'rose', ico: 'userCheck' })}
    </div>

    <div class="grid g2 mb-3">
      <div class="card card-pad">
        <div class="card-head">
          <div><h3>${icon('clock')} همین حالا در مدرسه</h3><p>زنگ جاری و برنامه کلاس‌ها</p></div>
          ${current ? badge(`${current.label} • ${current.range}`, 'success') : (next ? badge(`زنگ بعدی: ${next.label}`, 'warn') : badge('خارج از ساعت آموزشی', 'muted'))}
        </div>
        ${current ? `
          <div class="mini-list">
            ${todayEntries.length ? todayEntries.map((e) => `
              <div class="mini-row">
                <div class="m-main"><span class="dot"></span><b>${esc(classNameById(school, e.classId))}</b></div>
                <span class="m-sub">${esc(e.subject)} — ${esc(staffNameById(school, e.staffId))}</span>
              </div>`).join('') : '<p class="muted small">برای این زنگ برنامه‌ای ثبت نشده است.</p>'}
          </div>` : `
          <div class="empty" style="padding:1.2rem">
            <div class="empty-ico">${icon('clock')}</div>
            <h4>در حال حاضر زنگ درسی فعال نیست</h4>
            <p>${next
              ? `زنگ بعدی: ${esc(next.label)} از ساعت ${fa(next.start)}`
              : (dayEntries.length ? 'زنگ‌های امروز به پایان رسیده است.' : (isSchoolDay ? 'برای امروز برنامه‌ای ثبت نشده است.' : 'امروز روز آموزشی نیست.'))}</p>
          </div>`}
        <div class="quick-actions mt-3">
          ${caps.ringBell ? `<button class="quick-action" data-action="managerTab" data-tab="bell"><span class="q-ico">${icon('bell')}</span> اعلام زنگ تفریح</button>` : ''}
          ${caps.manageStaff ? `<button class="quick-action" data-action="managerTab" data-tab="staff"><span class="q-ico">${icon('users')}</span> افزودن دبیر</button>` : ''}
          ${caps.manageTimetable ? `<button class="quick-action" data-action="managerTab" data-tab="timetable"><span class="q-ico">${icon('calendar')}</span> چیدن برنامه</button>` : ''}
          <button class="quick-action" data-action="managerTab" data-tab="attendance"><span class="q-ico">${icon('clipboard')}</span> حضور و غیاب</button>
        </div>
      </div>

      <div class="card card-pad">
        <div class="card-head">
          <div><h3>${icon('userCheck')} تایید دبیران</h3><p>تا زمانی که شما تایید نکنید، دبیر نمی‌تواند وارد شود</p></div>
          ${pending.length ? badge(`${fa(pending.length)} درخواست`, 'warn') : badge('بدون درخواست', 'success')}
        </div>
        ${pending.length ? `
          <div class="mini-list">
            ${pending.slice(0, 5).map((s) => `
              <div class="mini-row">
                <div class="m-main">
                  <span class="dot gold"></span>
                  <span><b>${esc(s.fullName)}</b><span class="m-sub"> ${esc(s.role)}${s.subject ? ` • ${esc(s.subject)}` : ''}</span></span>
                </div>
                <div class="gap-row">
                  <button class="btn btn-soft btn-sm" data-action="approveStaff" data-id="${s.id}">${icon('check')} تایید</button>
                  <button class="btn btn-danger btn-sm" data-action="rejectStaff" data-id="${s.id}">رد</button>
                </div>
              </div>`).join('')}
          </div>` : emptyState('userCheck', 'همه حساب‌ها تایید شده‌اند', 'درخواست جدیدی برای تایید وجود ندارد.')}
        ${caps.manageStaff ? `<button class="btn btn-ghost btn-sm mt-3" data-action="managerTab" data-tab="staff">مدیریت دبیران و نقش‌ها ${icon('arrowLeft')}</button>` : ''}
      </div>
    </div>

    <div class="grid g3">
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('bell')} زنگ‌های امروز</h3><p>آخرین اعلان‌های زنگ تفریح</p></div></div>
        ${bells.length ? `<div class="bell-log">
          ${bells.slice(0, 4).map((b) => `
            <div class="bell-log-row">
              <span class="bl-time ltr">${fa(b.time)}</span>
              <div><b>${esc(b.type)}</b><div class="bl-note">${esc(b.allClasses ? 'همه کلاس‌ها' : (b.classIds || []).map((id) => classNameById(school, id)).join(' ، '))}</div></div>
            </div>`).join('')}
        </div>` : emptyState('bell', 'امروز زنگی اعلام نشده', 'از تب «زنگ تفریح» می‌توانید زنگ بزنید.')}
      </div>

      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('megaphone')} اطلاعیه‌ها</h3><p>آخرین اطلاعیه‌های مدرسه</p></div></div>
        ${announcements.length ? announcements.map((a) => `
          <div class="announce">
            <div class="announce-head"><h4>${esc(a.title)}</h4><span class="badge badge-muted">${esc(a.audience === 'staff' ? 'دبیران' : 'همه')}</span></div>
            <p>${esc(a.body)}</p>
          </div>`).join('') : emptyState('megaphone', 'اطلاعیه‌ای ثبت نشده', 'از تب اطلاعیه‌ها اضافه کنید.')}
      </div>

      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('warning')} غیبت‌های غیرموجه امروز</h3><p>برای پیگیری با اولیا</p></div></div>
        ${unexcusedToday.length ? `<div class="mini-list">
          ${unexcusedToday.slice(0, 6).map((r) => `
            <div class="mini-row">
              <div class="m-main"><span class="dot rose"></span><span><b>${esc(r.studentName)}</b><span class="m-sub"> ${esc(r.className)} • ${esc(r.subject)}</span></span></div>
            </div>`).join('')}
          ${unexcusedToday.length > 6 ? `<p class="hint">و ${fa(unexcusedToday.length - 6)} مورد دیگر…</p>` : ''}
        </div>` : emptyState('checkCircle', 'غیبت غیرموجهی ثبت نشده', 'وضعیت خوب است.')}
        <button class="btn btn-ghost btn-sm mt-3" data-action="managerTab" data-tab="reports">گزارش کامل ${icon('arrowLeft')}</button>
      </div>
    </div>`;
}

/* ------------------------------- حضور و غیاب ------------------------------- */

function attendanceDraftFor(school, classId, period, dateISO) {
  const log = attendanceFor(school, dateISO, classId, period);
  const roster = studentsOf(school, classId);
  const map = {};
  roster.forEach((st) => { map[st.id] = 'present'; });
  if (log) {
    log.records.forEach((r) => {
      if (r.studentId) map[r.studentId] = r.status;
      else {
        const found = roster.find((st) => st.fullName === r.fullName);
        if (found) map[found.id] = r.status;
      }
    });
  }
  return { log, roster, map };
}

function buildRosterHtml(school, classId, period, dateISO) {
  const { log, roster, map } = attendanceDraftFor(school, classId, period, dateISO);
  if (!roster.length) {
    return {
      html: emptyState('users', 'دانش‌آموزی ثبت نشده', 'از تب «کلاس‌ها و دانش‌آموزان» لیست کلاس را وارد کنید.'),
      stats: attendanceStats(null),
      log
    };
  }
  const html = `<div class="roster" data-roster data-class="${esc(classId)}" data-period="${esc(period)}">
    ${roster.map((st, i) => {
      const status = map[st.id] || 'present';
      return `<div class="roster-row" data-student="${esc(st.id)}" data-status="${status}">
        <div class="roster-name">
          <span class="roster-idx">${fa(i + 1)}</span>
          <span>${esc(st.fullName)}</span>
        </div>
        <div class="status-group">
          <button type="button" class="status-btn present ${status === 'present' ? 'active' : ''}" data-action="setAttStatus" data-status="present">${icon('check')} حاضر</button>
          <button type="button" class="status-btn excused ${status === 'excused' ? 'active' : ''}" data-action="setAttStatus" data-status="excused">موجه</button>
          <button type="button" class="status-btn unexcused ${status === 'unexcused' ? 'active' : ''}" data-action="setAttStatus" data-status="unexcused">غیرموجه</button>
        </div>
      </div>`;
    }).join('')}
  </div>`;
  return {
    html,
    stats: attendanceStats({ records: roster.map((st) => ({ status: map[st.id] || 'present' })) }),
    log
  };
}

function managerAttendance(school, user, caps) {
  if (!school.classes.length) {
    return `${pageHead('حضور و غیاب کلاسی', 'ثبت و بررسی وضعیت حضور دانش‌آموزان', 'clipboard')}
      ${emptyState('book', 'هنوز کلاسی ثبت نشده', 'ابتدا از تب «کلاس‌ها و دانش‌آموزان» کلاس بسازید.')}`;
  }
  if (!UI.attClassId || !classById(school, UI.attClassId)) UI.attClassId = school.classes[0].id;
  const periods = periodsForDay(school, todayName());
  if (!UI.attPeriod || !periods.some((p) => p.n === Number(UI.attPeriod))) {
    UI.attPeriod = (currentPeriod(school) || periods[0] || { n: 1 }).n;
  }
  const period = Number(UI.attPeriod);
  const cls = classById(school, UI.attClassId);
  const entry = findTimetable(school, todayName(), period, cls.id);
  const subjectDefault = entry ? entry.subject : '';
  const roster = buildRosterHtml(school, cls.id, period, todayISO());
  const logs = todayAttendance(school);

  return `${pageHead('حضور و غیاب کلاسی', 'وضعیت همه کلاس‌ها را ببینید و در صورت نیاز اصلاح کنید', 'clipboard',
    `<button class="btn btn-ghost btn-sm" data-action="allPresent" data-class="${cls.id}">${icon('check')} همه حاضر</button>`)}
    <div class="grid g2 mb-3">
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('book')} وضعیت کلاس‌ها در آخرین ثبت امروز</h3><p>برای مشاهده دانش‌آموزان روی هر کلاس بزنید</p></div>${badge(`${fa(logs.length)} لیست ثبت‌شده`, 'info')}</div>
        <div class="auto-grid">
          ${school.classes.map((c) => {
            const log = latestAttendance(school, todayISO(), c.id);
            const s = attendanceStats(log);
            const tone = log ? pctTone(s.percent) : 'muted';
            return `<button class="class-tile" style="text-align:right;cursor:pointer" data-action="selectAttClass" data-id="${c.id}">
              <div class="ct-top">
                <h4>${esc(c.name)}</h4>
                <span class="badge badge-${tone === 'muted' ? 'muted' : tone}">${log ? `${fa(s.percent)}٪ حضور` : 'ثبت نشده'}</span>
              </div>
              <div class="ct-meta">${esc(c.branch || c.grade || '')} • ${fa((school.students[c.id] || []).length)} دانش‌آموز</div>
              <div class="ct-meta">${log ? `${esc(log.subject)} • ${esc(log.staffName)}` : 'هنوز حضوری ثبت نشده است'}</div>
              ${log ? `<div class="progress ${tone === 'success' ? '' : tone}"><span style="width:${s.percent}%"></span></div>` : ''}
            </button>`;
          }).join('')}
        </div>
      </div>

      <div class="card card-pad">
        <div class="card-head">
          <div><h3>${icon('clipboard')} ثبت / اصلاح حضور و غیاب</h3><p>کلاس ${esc(cls.name)} • ${esc(persianDate())}</p></div>
          ${roster.log ? badge(`آخرین ثبت: ${esc(roster.log.staffName)}`, 'success') : badge('ثبت نشده', 'warn')}
        </div>
        <form data-form="managerAttendance">
          <input type="hidden" name="classId" value="${cls.id}" />
          <div class="form-grid">
            <div class="field">
              <label>کلاس</label>
              <select class="select" data-change="attClass">${school.classes.map((c) => `<option value="${c.id}" ${c.id === cls.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
            </div>
            <div class="field">
              <label>زنگ</label>
              <select class="select" name="period" data-change="attPeriod">${periods.map((p) => `<option value="${p.n}" ${p.n === period ? 'selected' : ''}>${p.label} (${p.range})</option>`).join('')}</select>
            </div>
            <div class="field">
              <label>درس</label>
              <input class="input" name="subject" value="${esc(subjectDefault)}" placeholder="مثلاً: ریاضی" maxlength="40" />
            </div>
            <div class="field">
              <label>دبیر زنگ</label>
              <input class="input" value="${esc(entry ? staffNameById(school, entry.staffId) : (roster.log ? roster.log.staffName : user.fullName))}" readonly />
            </div>
          </div>
          <div class="mt-3">${roster.html}</div>
          <div class="mt-3 gap-row" style="justify-content:space-between">
            <div class="att-summary" data-att-summary>
              <span class="s-present">● حاضر: <b data-c-present>${fa(roster.stats.present)}</b></span>
              <span class="s-excused">● موجه: <b data-c-excused>${fa(roster.stats.excused)}</b></span>
              <span class="s-unexcused">● غیرموجه: <b data-c-unexcused>${fa(roster.stats.unexcused)}</b></span>
            </div>
            <button class="btn btn-primary" type="submit">${icon('check')} ذخیره حضور و غیاب</button>
          </div>
          <p class="hint mt-2">این لیست برای همان زنگ ذخیره می‌شود و گزارش دبیر را به‌روز می‌کند.</p>
        </form>
      </div>
    </div>

    <div class="card card-pad">
      <div class="card-head"><div><h3>${icon('clipboard')} لیست‌های ثبت‌شده امروز</h3><p>گزارش دبیران و مدیر</p></div><button class="btn btn-ghost btn-sm" data-action="managerTab" data-tab="reports">${icon('chart')} گزارش کامل</button></div>
      ${logs.length ? `<div class="table-wrap"><table class="table">
        <thead><tr><th>کلاس</th><th>زنگ</th><th>درس</th><th>ثبت‌کننده</th><th>حاضر</th><th>موجه</th><th>غیرموجه</th><th>جزئیات</th></tr></thead>
        <tbody>
          ${logs.map((log) => {
            const s = attendanceStats(log);
            return `<tr>
              <td><b>${esc(classNameById(school, log.classId))}</b></td>
              <td>${esc(makePeriodLabel(school, log.day, log.period))}</td>
              <td>${esc(log.subject)}</td>
              <td>${esc(log.staffName)}</td>
              <td style="color:#6ee7b7">${fa(s.present)}</td>
              <td>${fa(s.excused)}</td>
              <td style="color:#fda4af">${fa(s.unexcused)}</td>
              <td><button class="btn btn-ghost btn-sm" data-action="viewAttLog" data-id="${log.id}">مشاهده</button></td>
            </tr>`;
          }).join('')}
        </tbody></table></div>` : emptyState('clipboard', 'امروز لیستی ثبت نشده', 'دبیران از پنل خود حضور و غیاب ثبت می‌کنند.')}
    </div>`;
}

/* ---------------------------------- زنگ ---------------------------------- */

const CLASSIC_BELL_SVG = `<svg class="bell-svg" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M30.2 8.5h3.6v5.2a17 17 0 0 1 11.3 15.9v9.9l4.4 6.2H14.5l4.4-6.2v-9.9A17 17 0 0 1 30.2 13.7V8.5Z" fill="#8a4b12" stroke="#5b2f07" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M19.7 41.1V30a12.3 12.3 0 0 1 24.6 0v11.1" fill="none" stroke="#f8d99b" stroke-width="2" opacity="0.6"/>
  <path d="M30.2 8.5h3.6v4.4h-3.6z" fill="#5b2f07"/>
  <rect x="27.4" y="3.2" width="9.2" height="5.6" rx="2.8" fill="#5b2f07"/>
  <path d="M14.5 45.7h35l-3.2 3.6H17.7z" fill="#5b2f07"/>
  <circle cx="32" cy="54.5" r="4.4" fill="#5b2f07"/>
  <path d="M4 26.5c2.6 1.6 4.6 4.4 5.4 7.4M60 26.5c-2.6 1.6-4.6 4.4-5.4 7.4" stroke="#5b2f07" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>
</svg>`;

function managerBell(school, user, caps) {
  if (!caps.ringBell) {
    return `${pageHead('زنگ تفریح', 'اعلام زنگ مدرسه', 'bell')}
      <div class="alert alert-danger">${icon('shield')}<div>فقط <b>مدیر مدرسه</b> و <b>ناظم / معاون انضباطی</b> اجازه اعلام زنگ تفریح را دارند.</div></div>`;
  }
  const bells = [...(school.bells || [])].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 20);
  const selected = Array.isArray(UI.bellClassIds)
    ? UI.bellClassIds.filter((id) => school.classes.some((c) => c.id === id))
    : school.classes.map((c) => c.id);
  return `
    ${pageHead('اعلام زنگ تفریح', 'زنگ را برای کلاس‌های مشخص به صدا درآورید؛ دبیران فقط اعلان و صدا را می‌بینند', 'bell',
      `<span class="badge badge-success">${icon('shield')} دسترسی: ${esc(user.role)}</span>`)}
    <div class="grid g2">
      <div class="card card-pad">
        <div class="card-head">
          <div><h3>${icon('bell')} انتخاب کلاس‌ها و نوع زنگ</h3><p>فقط کلاس‌های انتخاب‌شده اعلان می‌گیرند</p></div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="toggleAllBellClasses">انتخاب همه / هیچ‌کدام</button>
        </div>
        <p class="hint mb-2" data-bell-count>${selected.length === 0 ? 'هیچ کلاسی انتخاب نشده است.' : selected.length === school.classes.length ? `همه ${fa(school.classes.length)} کلاس انتخاب شده است.` : `${fa(selected.length)} از ${fa(school.classes.length)} کلاس انتخاب شده است.`}</p>
        <div class="chip-row mb-3">
          ${school.classes.map((c) => `
            <label class="chip ${selected.includes(c.id) ? 'is-checked' : ''}" data-bell-chip>
              <input type="checkbox" class="bell-class-cb" value="${c.id}" ${selected.includes(c.id) ? 'checked' : ''} data-change="bellChip" />
              <span>${esc(c.name)}</span>
            </label>`).join('') || '<p class="muted small">کلاسی ثبت نشده است.</p>'}
        </div>
        <div class="form-grid">
          <div class="field">
            <label>نوع زنگ</label>
            <select class="select" id="bell-type">
              <option value="تفریح">زنگ تفریح</option>
              <option value="پایان کلاس">پایان کلاس</option>
              <option value="پایان مدرسه">پایان مدرسه</option>
              <option value="اضطراری">اعلان اضطراری</option>
            </select>
          </div>
          <div class="field">
            <label>صدا</label>
            <label class="switch" style="margin-top:0.4rem">
              <input type="checkbox" id="bell-sound" checked />
              <span class="track"></span>
              <span>پخش صدای زنگ</span>
            </label>
          </div>
          <div class="field full">
            <label>یادداشت برای دبیران (اختیاری)</label>
            <input class="input" id="bell-note" placeholder="مثلاً: تفریح ۱۵ دقیقه‌ای؛ لطفاً کلاس را ترک نکنید." maxlength="100" />
          </div>
        </div>
        <div class="bell-stage mt-3">
          <button class="bell-button" id="ring-bell-btn" data-action="ringBell" type="button" title="به صدا درآوردن زنگ" ${school.classes.length ? '' : 'disabled'}>
            ${CLASSIC_BELL_SVG}
            <span class="bell-label">زنگ بزن</span>
          </button>
          <p class="bell-hint">با کلیک روی زنگ، اعلان همراه با صدای زنگ برای دبیران کلاس‌های انتخاب‌شده ارسال می‌شود.</p>
          ${!school.classes.length ? `<div class="alert alert-warn">${icon('warning')}<div>برای اعلام زنگ ابتدا کلاس ثبت کنید.</div></div>` : ''}
        </div>
      </div>

      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('clock')} تاریخچه زنگ‌ها</h3><p>آخرین اعلان‌های ثبت‌شده مدرسه</p></div>${badge(`${fa(todayBells(school).length)} زنگ امروز`, 'warn')}</div>
        ${bells.length ? `<div class="bell-log">
          ${bells.map((b) => `
            <div class="bell-log-row">
              <span class="bl-time ltr">${fa(b.time || '')}</span>
              <div style="flex:1">
                <b>${esc(b.type)}</b> <span class="badge badge-muted">${esc(b.date === todayISO() ? 'امروز' : persianShort(b.date))}</span>
                <div class="bl-note">${esc(b.allClasses ? 'همه کلاس‌ها' : (b.classIds || []).map((id) => classNameById(school, id)).join(' ، '))}</div>
                ${b.note ? `<div class="bl-note">یادداشت: ${esc(b.note)}</div>` : ''}
                <div class="bl-note">اعلام‌کننده: ${esc(b.byName)}</div>
              </div>
            </div>`).join('')}
        </div>` : emptyState('bell', 'هنوز زنگی اعلام نشده است', 'با دکمه زنگ شروع کنید.')}
        <div class="alert alert-info mt-3">${icon('info')}<div>دبیران در پنل خود فقط اعلان و صدای زنگ را می‌بینند و هیچ دکمه‌ای برای زدن زنگ ندارند.</div></div>
      </div>
    </div>`;
}

/* ----------------------------- دبیران و نقش‌ها ----------------------------- */

function managerStaff(school, user, caps) {
  const pending = pendingStaff(school);
  const staff = [...approvedStaff(school)].sort((a, b) => {
    if (a.isManager !== b.isManager) return a.isManager ? -1 : 1;
    return a.fullName.localeCompare(b.fullName, 'fa');
  });
  return `
    ${pageHead('دبیران و نقش‌ها', 'افزودن دبیر، تعیین نقش و درس، تایید ورود و مدیریت کد دسترسی', 'users',
      `<span class="badge badge-info">${fa(approvedTeachers(school).length)} دبیر • ${fa(approvedStaff(school).length)} کادر</span>`)}
    <div class="grid g2 mb-3">
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('plus')} افزودن دبیر یا کادر جدید</h3><p>این حساب مستقیماً تایید می‌شود و با کد دسترسی وارد می‌شود</p></div></div>
        <form data-form="addStaff">
          <div class="form-grid">
            <div class="field full">
              <label>نام و نام خانوادگی <span class="req">*</span></label>
              <input name="fullName" class="input" placeholder="مثلاً: رضا محمدی" required maxlength="60" />
            </div>
            <div class="field">
              <label>نقش سازمانی <span class="req">*</span></label>
              <select name="role" class="select" data-change="newStaffRole">
                ${ADDABLE_ROLES.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>درس تخصصی</label>
              <input name="subject" class="input" list="staff-subject-list" placeholder="مثلاً: ریاضی" maxlength="50" />
              <datalist id="staff-subject-list">${SUBJECT_SUGGESTIONS.map((s) => `<option value="${esc(s)}"></option>`).join('')}</datalist>
            </div>
            <div class="field">
              <label>شماره همراه</label>
              <input name="phone" class="input ltr" inputmode="numeric" maxlength="11" placeholder="09121234567" />
            </div>
            <div class="field">
              <label>کد دسترسی (۴ تا ۸ رقم) <span class="req">*</span></label>
              <div class="gap-row">
                <input name="pin" class="input ltr" type="text" inputmode="numeric" maxlength="8" required placeholder="مثلاً 1234" />
                <button type="button" class="btn btn-ghost btn-sm" data-action="generateStaffPin">تولید خودکار</button>
              </div>
            </div>
          </div>
          <div class="alert alert-info mt-3">${icon('key')}<div>کد دسترسی را به دبیر بدهید. هر زمان بخواهید می‌توانید در لیست پایین آن را تغییر دهید.</div></div>
          <button class="btn btn-primary btn-block mt-3" type="submit">${icon('userCheck')} افزودن و تایید حساب</button>
        </form>
      </div>

      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('userCheck')} درخواست‌های ورود</h3><p>دبیران خودشان درخواست می‌دهند و شما تایید می‌کنید</p></div>${pending.length ? badge(`${fa(pending.length)} در انتظار`, 'warn') : badge('بدون درخواست', 'success')}</div>
        ${pending.length ? pending.map((s) => `
          <div class="request-card">
            <div class="request-head">
              <div><b>${esc(s.fullName)}</b> <span class="badge badge-muted">${esc(s.role)}</span></div>
              ${statusBadge(s.status)}
            </div>
            <p>درس: ${esc(s.subject || '—')} ${s.phone ? `• همراه: ${fa(esc(s.phone))}` : ''}${s.note ? `<br>توضیح: ${esc(s.note)}` : ''}</p>
            <div class="gap-row mt-2">
              <button class="btn btn-soft btn-sm" data-action="approveStaff" data-id="${s.id}">${icon('check')} تایید ورود</button>
              <button class="btn btn-danger btn-sm" data-action="rejectStaff" data-id="${s.id}">${icon('x')} رد درخواست</button>
            </div>
          </div>`).join('') : emptyState('userCheck', 'درخواستی در انتظار نیست', 'دبیران می‌توانند از صفحه ورود، درخواست حساب ثبت کنند.')}
        <div class="panel mt-3">
          <b class="small">${icon('shield')} دسترسی نقش‌ها</b>
          <div class="hint mt-1" style="line-height:2">
            <b>مدیر مدرسه:</b> همه بخش‌ها، تایید دبیران و تنظیمات.<br>
            <b>ناظم / معاون انضباطی:</b> زنگ تفریح، حضور و غیاب و گزارش‌ها.<br>
            <b>معاون آموزشی:</b> برنامه هفتگی، حضور و غیاب و گزارش‌ها.<br>
            <b>دبیر و سایر کادر:</b> فقط داشبورد شخصی، برنامه و اعلان‌ها.
          </div>
        </div>
      </div>
    </div>

    <div class="card card-pad">
      <div class="card-head">
        <div><h3>${icon('users')} فهرست دبیران و کادر مدرسه</h3><p>نقش و درس را همین‌جا تغییر دهید؛ تغییرات فوری ذخیره می‌شود</p></div>
        <div class="gap-row">
          <input class="input" style="max-width:200px" placeholder="جستجوی نام…" data-input="filterStaff" />
        </div>
      </div>
      ${staff.length ? `<div id="staff-list">
        ${staff.map((s) => `
          <div class="staff-row" data-staff-row data-name="${esc(s.fullName)}">
            <div class="staff-id">
              <span class="staff-avatar">${esc(String(s.fullName).trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join(''))}</span>
              <span>
                <b>${esc(s.fullName)} ${s.isManager ? badge('مدیر', 'success') : ''}</b>
                <small>${esc(s.subject || 'بدون درس تخصصی')}${s.phone ? ` • ${fa(esc(s.phone))}` : ''}</small>
              </span>
            </div>
            <div class="gap-row">
              ${s.isManager
                ? `<span class="badge badge-success">${esc(s.role)}</span>`
                : `<select class="select" style="max-width:180px" data-change="staffRole" data-id="${s.id}">
                    ${ADDABLE_ROLES.map((r) => `<option value="${esc(r)}" ${s.role === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
                  </select>
                  <input class="input" style="max-width:150px" value="${esc(s.subject || '')}" placeholder="درس تخصصی" data-change="staffSubject" data-id="${s.id}" />`}
              ${statusBadge(s.status)}
              ${!s.isManager ? `
                <button class="btn btn-ghost btn-sm" data-action="resetStaffPin" data-id="${s.id}" title="کد دسترسی جدید">${icon('key')} کد</button>
                <button class="btn btn-danger btn-sm" data-action="deleteStaff" data-id="${s.id}" title="حذف">${icon('trash')}</button>` : ''}
            </div>
          </div>`).join('')}
      </div>` : emptyState('users', 'هنوز کادری اضافه نشده', 'از فرم بالا اولین دبیر را اضافه کنید.')}
    </div>`;
}

/* ------------------------------- برنامه هفتگی ------------------------------- */

function managerTimetable(school, user, caps) {
  if (!school.classes.length) {
    return `${pageHead('برنامه هفتگی', 'تعیین دبیر و درس هر کلاس در هر زنگ', 'calendar')}
      ${emptyState('book', 'ابتدا کلاس بسازید', 'برای چیدن برنامه، حداقل یک کلاس لازم است.')}`;
  }
  const days = school.settings.days || DEFAULT_DAYS;
  if (!UI.ttDay || !days.includes(UI.ttDay)) UI.ttDay = days.includes(todayName()) ? todayName() : days[0];
  const periods = periodsForDay(school, UI.ttDay);
  if (!UI.ttPeriod || !periods.some((p) => p.n === Number(UI.ttPeriod))) UI.ttPeriod = periods[0].n;
  if (!UI.ttClassId || !classById(school, UI.ttClassId)) UI.ttClassId = school.classes[0].id;
  const teachers = approvedTeachers(school);
  if (!UI.ttStaffId || !teachers.some((t) => t.id === UI.ttStaffId)) UI.ttStaffId = teachers[0] ? teachers[0].id : '';
  const mode = UI.ttMode || 'class';
  const maxPeriods = Math.max(...days.map((d) => periodsForDay(school, d).length), 1);

  const targetClass = classById(school, UI.ttClassId);
  const targetStaff = staffById(school, UI.ttStaffId);
  const entriesForCell = (day, n) => mode === 'class'
    ? timetableFor(school, { day, period: n, classId: targetClass.id })
    : timetableFor(school, { day, period: n, staffId: targetStaff ? targetStaff.id : '' });

  const hourCounts = teachers.map((t) => ({
    teacher: t,
    hours: (school.timetable || []).filter((e) => e.staffId === t.id).length,
    classes: new Set((school.timetable || []).filter((e) => e.staffId === t.id).map((e) => e.classId)).size
  })).sort((a, b) => b.hours - a.hours);

  return `
    ${pageHead('برنامه هفتگی', 'در هر زنگ مشخص کنید کدام دبیر در کدام کلاس چه درسی دارد', 'calendar',
      `<button class="btn btn-ghost btn-sm" data-action="print">${icon('download')} چاپ برنامه</button>`)}
    <div class="card card-pad mb-3 no-print">
      <div class="card-head"><div><h3>${icon('plus')} ثبت برنامه یک زنگ</h3><p>سامانه تداخل دبیر و کلاس را کنترل می‌کند</p></div></div>
      <form data-form="addTimetable">
        <div class="form-grid">
          <div class="field">
            <label>روز</label>
            <select class="select" name="day" data-change="ttDay">
              ${days.map((d) => `<option value="${esc(d)}" ${d === UI.ttDay ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>زنگ</label>
            <select class="select" name="period" data-change="ttPeriod">
              ${periods.map((p) => `<option value="${p.n}" ${p.n === Number(UI.ttPeriod) ? 'selected' : ''}>${p.label} (${p.range})</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>کلاس</label>
            <select class="select" name="classId">
              ${school.classes.map((c) => `<option value="${c.id}" ${c.id === UI.ttClassId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>دبیر</label>
            <select class="select" name="staffId">
              ${teachers.length ? teachers.map((t) => `<option value="${t.id}" ${t.id === UI.ttStaffId ? 'selected' : ''}>${esc(t.fullName)}${t.subject ? ` — ${esc(t.subject)}` : ''}</option>`).join('') : '<option value="">دبیری ثبت نشده است</option>'}
            </select>
          </div>
          <div class="field">
            <label>درس</label>
            <input name="subject" class="input" list="subject-list-tt" value="${esc(UI.ttSubjectDraft || '')}" placeholder="مثلاً: ریاضی" maxlength="40" required />
            <datalist id="subject-list-tt">${SUBJECT_SUGGESTIONS.map((s) => `<option value="${esc(s)}"></option>`).join('')}</datalist>
          </div>
          <div class="field" style="justify-content:flex-end">
            <button class="btn btn-primary" type="submit" ${teachers.length ? '' : 'disabled'}>${icon('check')} ثبت در برنامه</button>
          </div>
        </div>
      </form>
      <p class="hint mt-2">اگر برای این کلاس در این زنگ درسی ثبت شده باشد، پس از ثبت، جایگزینی آن را تایید می‌کنید.</p>
      ${teachers.length ? '' : `<div class="alert alert-warn mt-3">${icon('warning')}<div>ابتدا از تب «دبیران و نقش‌ها» دبیر اضافه کنید.</div></div>`}
    </div>

    <div class="card card-pad">
      <div class="card-head">
        <div><h3>${icon('calendar')} جدول هفتگی</h3><p>${mode === 'class' ? `برنامه کلاس ${esc(targetClass.name)}` : `برنامه ${esc(targetStaff ? targetStaff.fullName : 'دبیر')}`}</p></div>
        <div class="gap-row no-print tt-controls">
          <select class="select" style="max-width:150px" data-change="ttMode">
            <option value="class" ${mode === 'class' ? 'selected' : ''}>بر اساس کلاس</option>
            <option value="staff" ${mode === 'staff' ? 'selected' : ''}>بر اساس دبیر</option>
          </select>
          ${mode === 'class'
            ? `<select class="select" style="max-width:170px" data-change="ttClass">
                ${school.classes.map((c) => `<option value="${c.id}" ${c.id === targetClass.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
              </select>`
            : `<select class="select" style="max-width:200px" data-change="ttStaff">
                ${teachers.map((t) => `<option value="${t.id}" ${targetStaff && t.id === targetStaff.id ? 'selected' : ''}>${esc(t.fullName)}</option>`).join('')}
              </select>`}
        </div>
      </div>
      <div class="tt-scroll">
        <div class="tt-grid" style="--cols:${days.length}">
          <div class="tt-cell head">زنگ / روز</div>
          ${days.map((d) => `<div class="tt-cell head">${d}</div>`).join('')}
          ${Array.from({ length: maxPeriods }, (_, i) => i + 1).map((n) => {
            const p = periodsForDay(school, days[0]).find((x) => x.n === n) || { label: `زنگ ${fa(n)}`, range: '' };
            return `<div class="tt-cell period"><b>${p.label}</b><span class="ltr">${fa(p.range)}</span></div>
              ${days.map((d) => {
                const dayPeriods = periodsForDay(school, d);
                if (!dayPeriods.some((x) => x.n === n)) return '<div class="tt-cell"><div class="tt-empty">—</div></div>';
                const entries = entriesForCell(d, n);
                return `<div class="tt-cell">
                  ${entries.length ? entries.map((e) => `
                    <div class="tt-entry">
                      <b>${esc(mode === 'class' ? e.subject : classNameById(school, e.classId))}</b>
                      <span>${esc(mode === 'class' ? staffNameById(school, e.staffId) : e.subject)}</span>
                      <button class="tt-del no-print" data-action="delTimetable" data-id="${e.id}" title="حذف">✕</button>
                    </div>`).join('') : '<div class="tt-empty">خالی</div>'}
                </div>`;
              }).join('')}`;
          }).join('')}
        </div>
      </div>
      <p class="hint mt-2">برای حذف هر درس، روی علامت ✕ همان خانه بزنید. برنامه بلافاصله در داشبورد دبیران نمایش داده می‌شود.</p>
    </div>

    <div class="card card-pad mt-3">
      <div class="card-head"><div><h3>${icon('chart')} ساعت تدریس هفتگی دبیران</h3><p>برای کنترل موظفی و توزیع عادلانه (میانگین رایج: ۱۸ تا ۲۴ ساعت)</p></div></div>
      ${hourCounts.length ? `<div class="table-wrap"><table class="table">
        <thead><tr><th>دبیر</th><th>درس</th><th>ساعت در هفته</th><th>تعداد کلاس</th><th>وضعیت</th></tr></thead>
        <tbody>${hourCounts.map((h) => `
          <tr>
            <td><b>${esc(h.teacher.fullName)}</b></td>
            <td>${esc(h.teacher.subject || '—')}</td>
            <td>${fa(h.hours)} ساعت</td>
            <td>${fa(h.classes)}</td>
            <td>${h.hours === 0 ? badge('بدون برنامه', 'warn') : (h.hours > 24 ? badge('بیش از حد معمول', 'danger') : badge('متعادل', 'success'))}</td>
          </tr>`).join('')}</tbody>
      </table></div>` : emptyState('chart', 'آماری موجود نیست')}
    </div>`;
}

/* -------------------------- کلاس‌ها و دانش‌آموزان -------------------------- */

function managerClasses(school, user, caps) {
  if (!school.classes.length) UI.classStudentId = null;
  if (!UI.classStudentId || !classById(school, UI.classStudentId)) {
    UI.classStudentId = school.classes[0] ? school.classes[0].id : null;
  }
  const cls = UI.classStudentId ? classById(school, UI.classStudentId) : null;
  const roster = cls ? studentsOf(school, cls.id) : [];
  const homeroomOptions = (value) => `<option value="">— انتخاب مربی کلاس —</option>${approvedStaff(school).filter((s) => !s.isManager).map((s) => `<option value="${s.id}" ${value === s.id ? 'selected' : ''}>${esc(s.fullName)} (${esc(s.role)})</option>`).join('')}`;

  return `${pageHead('کلاس‌ها و دانش‌آموزان', 'همه کلاس‌های مدرسه و لیست دانش‌آموزان هر کلاس', 'book',
    `<span class="badge badge-info">${fa(school.classes.length)} کلاس • ${fa(totalStudents(school))} دانش‌آموز</span>`)}

    <div class="grid g2 mb-3">
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('plus')} افزودن کلاس جدید</h3><p>نام‌گذاری خودکار به شکل پایه/شعبه انجام می‌شود</p></div></div>
        <form data-form="addClass">
          <div class="form-grid">
            <div class="field">
              <label>پایه</label>
              <select class="select" name="grade">${[...GRADES_LOWER, ...GRADES_UPPER].map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join('')}</select>
            </div>
            <div class="field">
              <label>شعبه</label>
              <select class="select" name="section">${SECTIONS.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select>
            </div>
            <div class="field">
              <label>رشته (اختیاری)</label>
              <select class="select" name="branch"><option value="">—</option>${BRANCHES.map((b) => `<option value="${esc(b)}">${esc(b)}</option>`).join('')}</select>
            </div>
            <div class="field">
              <label>نام کلاس (اختیاری)</label>
              <input name="name" class="input" placeholder="پیش‌فرض: پایه/شعبه" maxlength="30" />
            </div>
            <div class="field">
              <label>اتاق / محل</label>
              <input name="room" class="input" placeholder="مثلاً: طبقه دوم، کلاس ۵" maxlength="40" />
            </div>
            <div class="field">
              <label>مربی کلاس</label>
              <select class="select" name="homeroomId">${homeroomOptions('')}</select>
            </div>
          </div>
          <button class="btn btn-primary btn-block mt-3" type="submit">${icon('plus')} افزودن کلاس به مدرسه</button>
        </form>
      </div>

      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('book')} کلاس‌های ثبت‌شده</h3><p>برای مدیریت دانش‌آموزان، روی «دانش‌آموزان» بزنید</p></div></div>
        ${school.classes.length ? `<div class="class-list-scroll auto-grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))">
          ${school.classes.map((c) => {
            const count = (school.students[c.id] || []).length;
            const homeroom = c.homeroomId ? staffNameById(school, c.homeroomId) : '—';
            return `<div class="class-card">
              <div class="cc-head"><h4>${esc(c.name)}</h4>${btnMini('editClass', c.id, 'edit')}</div>
              <div class="cc-meta"><span>${icon('users')} ${fa(count)} دانش‌آموز</span><span>${icon('school')} ${esc(c.room || '—')}</span></div>
              <div class="cc-meta"><span>مربی: ${esc(homeroom)}</span></div>
              <div class="cc-actions">
                <button class="btn btn-soft btn-sm" data-action="selectStudentClass" data-id="${c.id}">${icon('users')} دانش‌آموزان</button>
                <button class="btn btn-danger btn-sm" data-action="deleteClass" data-id="${c.id}">${icon('trash')}</button>
              </div>
            </div>`;
          }).join('')}
        </div>` : emptyState('book', 'هنوز کلاسی ندارید', 'با فرم سمت راست اولین کلاس را بسازید.')}
      </div>
    </div>

    ${cls ? `
    <div class="card card-pad">
      <div class="card-head">
        <div><h3>${icon('users')} دانش‌آموزان کلاس ${esc(cls.name)}</h3><p>${fa(roster.length)} نفر • ${esc(cls.branch || cls.grade)}</p></div>
        <div class="gap-row no-print">
          <button class="btn btn-ghost btn-sm" data-action="sortStudents" data-id="${cls.id}">${icon('search')} مرتب‌سازی بر اساس فامیل</button>
          <button class="btn btn-soft btn-sm" data-action="bulkStudents" data-id="${cls.id}">${icon('upload')} افزودن گروهی</button>
        </div>
      </div>
      <form class="inline-form mb-3 no-print" data-form="addStudent">
        <input type="hidden" name="classId" value="${cls.id}" />
        <div class="field" style="min-width:220px"><label>نام و نام خانوادگی دانش‌آموز</label><input name="fullName" class="input" placeholder="مثلاً: آریا دلشاد" required maxlength="60" /></div>
        <div class="field" style="min-width:170px"><label>شماره ولی (اختیاری)</label><input name="parentPhone" class="input ltr" inputmode="numeric" maxlength="11" placeholder="09121234567" /></div>
        <button class="btn btn-primary" type="submit">${icon('plus')} افزودن</button>
      </form>
      ${roster.length ? `<div class="table-wrap"><table class="table">
        <thead><tr><th>ردیف</th><th>نام و نام خانوادگی</th><th>شماره ولی</th><th>وضعیت امروز</th><th></th></tr></thead>
        <tbody>${roster.map((st, i) => {
          const log = latestAttendance(school, todayISO(), cls.id);
          const rec = log ? log.records.find((r) => r.studentId === st.id || r.fullName === st.fullName) : null;
          const label = !rec ? 'ثبت نشده' : (rec.status === 'present' ? 'حاضر' : rec.status === 'excused' ? 'موجه' : 'غیرموجه');
          const tone = !rec ? 'muted' : (rec.status === 'present' ? 'success' : rec.status === 'excused' ? 'muted' : 'danger');
          return `<tr>
            <td>${fa(i + 1)}</td>
            <td><b>${esc(st.fullName)}</b></td>
            <td class="ltr">${st.parentPhone ? fa(esc(st.parentPhone)) : '—'}</td>
            <td>${badge(label, tone)}</td>
            <td class="row-actions">
              <button class="btn btn-ghost btn-sm" data-action="editStudent" data-id="${st.id}" data-class="${cls.id}">${icon('edit')}</button>
              <button class="btn btn-danger btn-sm" data-action="deleteStudent" data-id="${st.id}" data-class="${cls.id}">${icon('trash')}</button>
            </td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>` : emptyState('users', 'این کلاس دانش‌آموز ندارد', 'با فرم بالا نام دانش‌آموزان را وارد کنید.')}
    </div>` : ''}`;
}

function btnMini(action, id, ico) {
  return `<button class="icon-btn" data-action="${action}" data-id="${id}" title="ویرایش">${icon(ico)}</button>`;
}

function openClassEdit(school, classId) {
  const cls = classById(school, classId);
  if (!cls) return;
  openModal({
    title: 'ویرایش کلاس',
    subtitle: 'نام، اتاق و مربی کلاس را تغییر دهید',
    body: `<form data-form="saveClass" id="edit-class-form">
      <input type="hidden" name="classId" value="${cls.id}" />
      <div class="form-grid">
        <div class="field full"><label>نام کلاس</label><input class="input" name="name" value="${esc(cls.name)}" required maxlength="30" /></div>
        <div class="field"><label>اتاق / محل</label><input class="input" name="room" value="${esc(cls.room || '')}" maxlength="40" /></div>
        <div class="field"><label>مربی کلاس</label>
          <select class="select" name="homeroomId"><option value="">— بدون مربی —</option>
            ${approvedStaff(school).filter((s) => !s.isManager).map((s) => `<option value="${s.id}" ${cls.homeroomId === s.id ? 'selected' : ''}>${esc(s.fullName)} (${esc(s.role)})</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="modal-foot" style="padding:1rem 0 0;border:none">
        <button type="button" class="btn btn-ghost" data-action="closeModal">انصراف</button>
        <button class="btn btn-primary" type="submit">${icon('check')} ذخیره تغییرات</button>
      </div>
    </form>`
  });
}

function openStudentEdit(school, classId, studentId) {
  const st = (school.students[classId] || []).find((s) => s.id === studentId);
  if (!st) return;
  openModal({
    title: 'ویرایش دانش‌آموز',
    body: `<form data-form="saveStudent">
      <input type="hidden" name="classId" value="${classId}" />
      <input type="hidden" name="studentId" value="${studentId}" />
      <div class="field"><label>نام و نام خانوادگی</label><input class="input" name="fullName" value="${esc(st.fullName)}" required maxlength="60" /></div>
      <div class="field mt-2"><label>شماره ولی</label><input class="input ltr" name="parentPhone" inputmode="numeric" maxlength="11" value="${esc(st.parentPhone || '')}" /></div>
      <div class="modal-foot" style="padding:1rem 0 0;border:none">
        <button type="button" class="btn btn-ghost" data-action="closeModal">انصراف</button>
        <button class="btn btn-primary" type="submit">${icon('check')} ذخیره</button>
      </div>
    </form>`
  });
}

function openBulkStudents(school, classId) {
  const cls = classById(school, classId);
  if (!cls) return;
  openModal({
    title: `افزودن گروهی دانش‌آموز به ${cls.name}`,
    subtitle: 'هر خط، نام یک دانش‌آموز',
    wide: true,
    body: `<form data-form="bulkStudents">
      <input type="hidden" name="classId" value="${classId}" />
      <div class="field">
        <label>فهرست نام‌ها (هر خط یک نفر)</label>
        <textarea name="names" class="textarea" style="min-height:180px" placeholder="آریا دلشاد&#10;پارسا بهرامی&#10;کیان رضایی"></textarea>
        <p class="hint">می‌توانید نام‌ها را از فایل اکسل یا دفتر کلاسی کپی و اینجا بچسبانید.</p>
      </div>
      <div class="field mt-2">
        <label>یا تعداد ردیف خالی (اختیاری)</label>
        <input type="number" name="blankCount" class="input ltr" min="0" max="60" placeholder="مثلاً 30" />
      </div>
      <div class="modal-foot" style="padding:1rem 0 0;border:none">
        <button type="button" class="btn btn-ghost" data-action="closeModal">انصراف</button>
        <button class="btn btn-primary" type="submit">${icon('plus')} افزودن</button>
      </div>
    </form>`
  });
}

/* --------------------------------- گزارش‌ها -------------------------------- */

function reportFilteredLogs(school) {
  let logs = [...(school.attendance || [])];
  const range = UI.reportRange || 'today';
  if (range === 'today') logs = logs.filter((l) => l.date === todayISO());
  if (range === '7') {
    const from = new Date();
    from.setDate(from.getDate() - 6);
    const fromISO = localISO(from);
    logs = logs.filter((l) => l.date >= fromISO);
  }
  if (UI.reportClass && UI.reportClass !== 'all') logs = logs.filter((l) => l.classId === UI.reportClass);
  if (UI.reportStaff && UI.reportStaff !== 'all') logs = logs.filter((l) => l.staffId === UI.reportStaff);
  return logs.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
}

function managerReports(school, user, caps) {
  const logs = reportFilteredLogs(school);
  const totals = { present: 0, excused: 0, unexcused: 0, total: 0 };
  logs.forEach((log) => {
    const s = attendanceStats(log);
    totals.present += s.present;
    totals.excused += s.excused;
    totals.unexcused += s.unexcused;
    totals.total += s.total;
  });
  const percent = totals.total ? Math.round((totals.present / totals.total) * 100) : 0;
  const absentMap = {};
  logs.forEach((log) => {
    log.records.forEach((r) => {
      if (r.status === 'unexcused') {
        const key = r.fullName;
        if (!absentMap[key]) absentMap[key] = { name: r.fullName, className: classNameById(school, log.classId), count: 0 };
        absentMap[key].count++;
      }
    });
  });
  const absentees = Object.values(absentMap).sort((a, b) => b.count - a.count);
  const rangeLabel = UI.reportRange === '7' ? '۷ روز گذشته' : UI.reportRange === 'all' ? 'همه تاریخ‌ها' : 'امروز';
  return `${pageHead('گزارش‌ها', 'حضور و غیاب، غیبت‌ها و عملکرد دبیران', 'chart',
    `<button class="btn btn-ghost btn-sm" data-action="exportCsv">${icon('download')} خروجی اکسل (CSV)</button>`)}
    <div class="card card-pad mb-3">
      <div class="form-grid three">
        <div class="field"><label>بازه زمانی</label>
          <select class="select" data-change="reportRange">
            <option value="today" ${UI.reportRange === 'today' ? 'selected' : ''}>امروز</option>
            <option value="7" ${UI.reportRange === '7' ? 'selected' : ''}>۷ روز گذشته</option>
            <option value="all" ${UI.reportRange === 'all' ? 'selected' : ''}>همه تاریخ‌ها</option>
          </select>
        </div>
        <div class="field"><label>کلاس</label>
          <select class="select" data-change="reportClass">
            <option value="all">همه کلاس‌ها</option>
            ${school.classes.map((c) => `<option value="${c.id}" ${UI.reportClass === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>دبیر</label>
          <select class="select" data-change="reportStaff">
            <option value="all">همه دبیران</option>
            ${approvedStaff(school).map((s) => `<option value="${s.id}" ${UI.reportStaff === s.id ? 'selected' : ''}>${esc(s.fullName)}</option>`).join('')}
          </select>
        </div>
      </div>
    </div>

    <div class="grid g4 mb-3">
      ${statTile({ label: 'لیست‌های ثبت‌شده', value: fa(logs.length), hint: rangeLabel, tone: 'sky', ico: 'clipboard' })}
      ${statTile({ label: 'درصد حضور', value: `${fa(percent)}٪`, hint: `${fa(totals.present)} حاضر از ${fa(totals.total)}`, tone: 'brand', ico: 'chart' })}
      ${statTile({ label: 'غیبت موجه', value: fa(totals.excused), hint: 'با مجوز', tone: 'gold', ico: 'checkCircle' })}
      ${statTile({ label: 'غیبت غیرموجه', value: fa(totals.unexcused), hint: 'نیازمند پیگیری', tone: 'rose', ico: 'warning' })}
    </div>

    <div class="report-grid">
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('clipboard')} ریز گزارش‌ها</h3><p>${fa(logs.length)} لیست در ${rangeLabel}</p></div></div>
        ${logs.length ? `<div class="table-wrap"><table class="table">
          <thead><tr><th>تاریخ</th><th>کلاس</th><th>زنگ</th><th>دبیر</th><th>حاضر</th><th>غیبت</th><th></th></tr></thead>
          <tbody>${logs.map((log) => {
            const s = attendanceStats(log);
            return `<tr>
              <td>${esc(persianShort(log.date))}</td>
              <td><b>${esc(classNameById(school, log.classId))}</b><div class="muted tiny">${esc(log.subject)}</div></td>
              <td>${fa(log.period)}</td>
              <td>${esc(log.staffName)}</td>
              <td style="color:#6ee7b7">${fa(s.present)}</td>
              <td style="color:#fda4af">${fa(s.excused + s.unexcused)}</td>
              <td><button class="btn btn-ghost btn-sm" data-action="viewAttLog" data-id="${log.id}">جزئیات</button></td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>` : emptyState('clipboard', 'گزارشی در این بازه نیست', 'بازه یا فیلتر را تغییر دهید.')}
      </div>

      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('warning')} دانش‌آموزان دارای غیبت غیرموجه</h3><p>${fa(absentees.length)} نفر در ${rangeLabel}</p></div></div>
        ${absentees.length ? `<div class="mini-list">
          ${absentees.map((a) => `
            <div class="mini-row">
              <div class="m-main"><span class="dot rose"></span><span><b>${esc(a.name)}</b><span class="m-sub"> کلاس ${esc(a.className)}</span></span></div>
              <div class="gap-row">
                <span class="badge badge-danger">${fa(a.count)} غیبت</span>
                <button class="btn btn-ghost btn-sm" data-action="copyParentMessage" data-name="${esc(a.name)}" data-class="${esc(a.className)}">${icon('phone')} متن پیام</button>
              </div>
            </div>`).join('')}
        </div>` : emptyState('checkCircle', 'غیبت غیرموجهی نیست', 'در این بازه همه وضعیت‌ها مناسب بوده است.')}
        <div class="panel mt-3">
          <b class="small">${icon('chart')} عملکرد دبیران</b>
          <div class="hint mt-1" style="line-height:2">
            ${approvedTeachers(school).slice(0, 8).map((t) => {
              const count = (school.attendance || []).filter((l) => l.staffId === t.id).length;
              return `${esc(t.fullName)}: ${fa(count)} لیست ثبت‌شده`;
            }).join('<br>') || 'دبیری ثبت نشده است.'}
          </div>
        </div>
      </div>
    </div>`;
}

function openAttLogModal(school, logId) {
  const log = (school.attendance || []).find((l) => l.id === logId);
  if (!log) return;
  const s = attendanceStats(log);
  openModal({
    title: `گزارش حضور و غیاب ${classNameById(school, log.classId)}`,
    subtitle: `${esc(log.date)} • ${esc(makePeriodLabel(school, log.day, log.period))} • ${esc(log.subject)} • ${esc(log.staffName)}`,
    wide: true,
    body: `
      <div class="att-summary mb-3">
        <span class="s-present">حاضر: ${fa(s.present)}</span>
        <span class="s-excused">موجه: ${fa(s.excused)}</span>
        <span class="s-unexcused">غیرموجه: ${fa(s.unexcused)}</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:0.4rem">
        ${log.records.map((r) => {
          const tone = r.status === 'present' ? 'success' : r.status === 'excused' ? 'muted' : 'danger';
          const label = r.status === 'present' ? 'حاضر' : r.status === 'excused' ? 'موجه' : 'غیرموجه';
          return badge(`${r.fullName} — ${label}`, tone);
        }).join('')}
      </div>
      <p class="hint mt-3">آخرین به‌روزرسانی توسط ${esc(log.updatedBy || log.staffName)}</p>`,
    footer: `<button class="btn btn-primary" data-action="closeModal">بستن</button>`
  });
}

/* ---------------------------- اطلاعیه‌ها و درخواست‌ها ---------------------------- */

function managerBoard(school, user, caps) {
  const announcements = [...(school.announcements || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const requests = [...(school.requests || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return `${pageHead('اطلاعیه‌ها و درخواست‌ها', 'اطلاع‌رسانی به دبیران و بررسی درخواست‌های آنان', 'megaphone')}
    <div class="grid g2 mb-3">
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('megaphone')} اطلاعیه جدید</h3><p>در داشبورد دبیران نمایش داده می‌شود</p></div></div>
        <form data-form="addAnnouncement">
          <div class="field"><label>عنوان <span class="req">*</span></label><input name="title" class="input" required maxlength="80" placeholder="مثلاً: جلسه شورای دبیران" /></div>
          <div class="field mt-2"><label>متن اطلاعیه <span class="req">*</span></label><textarea name="body" class="textarea" required maxlength="500" placeholder="جزئیات، زمان و مکان…"></textarea></div>
          <div class="field mt-2"><label>مخاطب</label>
            <select name="audience" class="select">
              <option value="staff">دبیران و کادر</option>
              <option value="all">همه (نمایش در داشبورد دبیران)</option>
            </select>
          </div>
          <button class="btn btn-primary btn-block mt-3" type="submit">${icon('megaphone')} انتشار اطلاعیه</button>
        </form>
      </div>
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('megaphone')} اطلاعیه‌های منتشرشده</h3><p>${fa(announcements.length)} اطلاعیه</p></div></div>
        ${announcements.length ? announcements.map((a) => `
          <div class="announce">
            <div class="announce-head">
              <h4>${esc(a.title)}</h4>
              <div class="gap-row">${badge(a.audience === 'staff' ? 'دبیران' : 'همه', 'info')}
                <button class="icon-btn" data-action="deleteAnnouncement" data-id="${a.id}" title="حذف">${icon('trash')}</button>
              </div>
            </div>
            <p>${esc(a.body)}</p>
            <div class="announce-meta">${esc(a.authorName)} • ${esc(persianDate(String(a.createdAt).slice(0, 10)))}</div>
          </div>`).join('') : emptyState('megaphone', 'اطلاعیه‌ای ثبت نشده')}
      </div>
    </div>

    <div class="card card-pad">
      <div class="card-head"><div><h3>${icon('userCheck')} درخواست‌های دبیران</h3><p>مرخصی، اصلاح برنامه و سایر درخواست‌ها</p></div>${badge(`${fa(requests.filter((r) => r.status === 'pending').length)} در انتظار`, 'warn')}</div>
      ${requests.length ? requests.map((r) => `
        <div class="request-card">
          <div class="request-head">
            <div><b>${esc(r.staffName)}</b> <span class="badge badge-muted">${esc(r.type)}</span></div>
            ${r.status === 'pending' ? badge('در انتظار بررسی', 'warn') : r.status === 'approved' ? badge('تایید شده', 'success') : badge('رد شده', 'danger')}
          </div>
          <p>${esc(r.text)}</p>
          <div class="announce-meta">ثبت: ${esc(persianDate(String(r.createdAt).slice(0, 10)))}${r.decisionNote ? ` • پاسخ مدیر: ${esc(r.decisionNote)}` : ''}</div>
          ${r.status === 'pending' ? `<div class="gap-row mt-2">
            <button class="btn btn-soft btn-sm" data-action="decideRequest" data-id="${r.id}" data-status="approved">${icon('check')} تایید</button>
            <button class="btn btn-danger btn-sm" data-action="decideRequest" data-id="${r.id}" data-status="rejected">${icon('x')} رد</button>
          </div>` : ''}
        </div>`).join('') : emptyState('userCheck', 'درخواستی ثبت نشده', 'دبیران می‌توانند از داشبورد خود درخواست بفرستند.')}
    </div>`;
}

/* ------------------------------- تنظیمات مدرسه ------------------------------ */

function managerSettings(school, user, caps) {
  const activeDays = school.settings.days || DEFAULT_DAYS;
  const previewDay = activeDays.includes(todayName()) ? todayName() : (activeDays[0] || 'شنبه');
  return `${pageHead('تنظیمات مدرسه', 'اطلاعات مدرسه، ساعت زنگ‌ها، کد دسترسی مدیر و پشتیبان‌گیری', 'gear')}
    <div class="grid g2 mb-3">
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('school')} اطلاعات مدرسه</h3><p>در سربرگ همه صفحات نمایش داده می‌شود</p></div></div>
        <form data-form="saveSchoolInfo">
          <div class="form-grid">
            <div class="field full"><label>نام مدرسه</label><input class="input" name="name" value="${esc(school.name)}" required maxlength="70" /></div>
            <div class="field"><label>نوع مدرسه</label><select class="select" name="type">${SCHOOL_TYPES.map((t) => `<option value="${esc(t)}" ${school.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
            <div class="field"><label>جنسیت</label><select class="select" name="gender"><option value="پسرانه" ${school.gender === 'پسرانه' ? 'selected' : ''}>پسرانه</option><option value="دخترانه" ${school.gender === 'دخترانه' ? 'selected' : ''}>دخترانه</option></select></div>
            <div class="field"><label>استان</label><input class="input" name="province" value="${esc(school.province || '')}" maxlength="30" /></div>
            <div class="field"><label>شهر</label><input class="input" name="city" value="${esc(school.city || '')}" maxlength="30" /></div>
            <div class="field"><label>تلفن</label><input class="input ltr" name="phone" inputmode="numeric" maxlength="15" value="${esc(school.phone || '')}" /></div>
            <div class="field"><label>کد مدرسه</label><input class="input ltr" name="code" inputmode="numeric" maxlength="8" value="${esc(school.code)}" /></div>
            <div class="field full"><label>نشانی</label><input class="input" name="address" value="${esc(school.address || '')}" maxlength="120" /></div>
          </div>
          <button class="btn btn-primary btn-block mt-3" type="submit">${icon('check')} ذخیره اطلاعات مدرسه</button>
        </form>
      </div>

      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('clock')} ساعت و تعداد زنگ‌ها</h3><p>برای هر روز جداگانه قابل تنظیم است</p></div></div>
        <form data-form="saveBellSettings">
          <div class="form-grid">
            <div class="field"><label>سال تحصیلی</label><input class="input" name="academicYear" value="${esc(school.settings.academicYear)}" maxlength="20" /></div>
            <div class="field"><label>نوبت</label><select class="select" name="shift">${['صبح', 'بعدازظهر', 'دونوبت'].map((s) => `<option value="${s}" ${school.settings.shift === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
            <div class="field"><label>ساعت شروع</label><input type="time" class="input ltr" name="startTime" value="${esc(school.settings.startTime)}" /></div>
            <div class="field"><label>مدت هر زنگ (دقیقه)</label><input type="number" class="input ltr" name="periodMinutes" min="20" max="150" value="${Number(school.settings.periodMinutes)}" /></div>
            <div class="field"><label>استراحت (دقیقه)</label><input type="number" class="input ltr" name="breakMinutes" min="0" max="60" value="${Number(school.settings.breakMinutes)}" /></div>
            <div class="field"><label>حداکثر دانش‌آموز هر کلاس</label><input type="number" class="input ltr" name="maxStudents" min="1" max="60" value="${Number(school.settings.maxStudents) || 30}" /></div>
          </div>
          <div class="panel mt-3">
            <b class="small">روزهای فعال و تعداد زنگ هر روز</b>
            ${DAYS.map((day) => `
              <div class="grade-row">
                <label class="check" style="min-width:90px"><input type="checkbox" name="days" value="${esc(day)}" data-change="settingsDay" ${activeDays.includes(day) ? 'checked' : ''} /> ${day}</label>
                <input type="number" class="input ltr" name="dayCount_${esc(day)}" min="1" max="9" value="${Number((school.settings.dayPeriods || {})[day]) || Number(school.settings.defaultPeriods) || 4}" style="max-width:80px" />
                <span class="hint">زنگ</span>
              </div>`).join('')}
          </div>
          <div class="period-preview mt-3">
            <span class="hint">پیش‌نمایش ${esc(previewDay)}:</span>
            ${periodsForDay(school, previewDay).map((p) => `<span class="period-pill">${p.label}: ${p.range}</span>`).join('')}
          </div>
          <button class="btn btn-primary btn-block mt-3" type="submit">${icon('check')} ذخیره ساعت و زنگ‌ها</button>
        </form>
      </div>
    </div>

    <div class="grid g2">
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('key')} کد دسترسی مدیر</h3><p>برای ورود به پنل مدیریت</p></div></div>
        <form data-form="changeManagerPin">
          <div class="field"><label>کد فعلی</label><input type="password" class="input ltr" name="oldPin" inputmode="numeric" maxlength="8" required /></div>
          <div class="field mt-2"><label>کد جدید (۴ تا ۸ رقم)</label><input type="password" class="input ltr" name="newPin" inputmode="numeric" maxlength="8" required /></div>
          <div class="field mt-2"><label>تکرار کد جدید</label><input type="password" class="input ltr" name="newPin2" inputmode="numeric" maxlength="8" required /></div>
          <button class="btn btn-primary btn-block mt-3" type="submit">${icon('check')} تغییر کد دسترسی</button>
        </form>
      </div>

      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('shield')} داده‌ها و پشتیبان‌گیری</h3><p>اطلاعات این مدرسه روی همین دستگاه ذخیره می‌شود</p></div></div>
        <div class="mini-list mb-3">
          <div class="mini-row"><span>مدرسه</span><b>${esc(school.name)} (کد ${fa(esc(school.code))})</b></div>
          <div class="mini-row"><span>آخرین ذخیره</span><b>${DB.data.updatedAt ? esc(persianDate(String(DB.data.updatedAt).slice(0, 10))) : '—'}</b></div>
          <div class="mini-row"><span>تعداد مدرسه روی دستگاه</span><b>${fa(DB.schools().length)}</b></div>
        </div>
        <div class="gap-row">
          <button class="btn btn-soft btn-sm" data-action="exportBackup">${icon('download')} دریافت فایل پشتیبان</button>
          <button class="btn btn-ghost btn-sm" data-action="triggerImport">${icon('upload')} بازگردانی پشتیبان</button>
          <input type="file" id="backup-input" accept="application/json" class="hidden" data-change="importBackup" />
        </div>
        <div class="alert alert-info mt-3">${icon('info')}<div>برای انتقال اطلاعات به دستگاه دیگر، فایل پشتیبان را بگیرید و در همان دستگاه بازگردانی کنید.</div></div>
        <button class="btn btn-ghost btn-block mt-3" data-action="logout">${icon('logout')} خروج از حساب کاربری</button>
      </div>
    </div>`;
}
