/* ==========================================================================
   S.S.L — داشبورد دبیران و کادر آموزشی
   ========================================================================== */

function staffClasses(school, staff) {
  const map = new Map();
  classesOfTeacher(school, staff.id).forEach((c) => map.set(c.id, c));
  school.classes.forEach((c) => { if (c.homeroomId === staff.id) map.set(c.id, c); });
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'fa'));
}

function staffTabs(school, staff) {
  const hasClasses = staffClasses(school, staff).length > 0;
  const tabs = [{ id: 'now', label: 'این زنگ چی دارم؟', ico: 'clock' }];
  if (hasClasses) tabs.push({ id: 'attendance', label: 'حضور و غیاب', ico: 'clipboard' });
  tabs.push({ id: 'alerts', label: 'اعلان‌ها و اطلاعیه‌ها', ico: 'bell' });
  tabs.push({ id: 'requests', label: 'درخواست‌ها', ico: 'megaphone' });
  tabs.push({ id: 'profile', label: 'کارت من', ico: 'teacher' });
  return tabs;
}

function renderStaffSpace() {
  const school = Session.currentSchool();
  const user = Session.currentUser();
  if (!school || !user) { Session.clear(); UI.view = 'landing'; return renderLanding(); }
  const tabs = staffTabs(school, user);
  if (!tabs.some((t) => t.id === UI.staffTab)) UI.staffTab = tabs[0].id;
  const bellsToday = bellsForStaff(school, user).filter((b) => b.date === todayISO()).length;

  const body = {
    now: staffNow,
    attendance: staffAttendance,
    alerts: staffAlerts,
    requests: staffRequests,
    profile: staffProfile
  }[UI.staffTab] || staffNow;

  return `${renderAppBar(school, user, `<span class="badge badge-success">${icon('userCheck')} ${esc(user.status === 'approved' ? 'حساب تاییدشده' : user.status)}</span>`)}
    <div class="nav-tabs no-print"><div class="container"><div class="nav-scroll">
      ${tabs.map((t) => `
        <button class="tab ${UI.staffTab === t.id ? 'active' : ''}" data-action="staffTab" data-tab="${t.id}">
          ${icon(t.ico)} ${esc(t.label)} ${t.id === 'alerts' && bellsToday ? `<span class="tab-count">${fa(bellsToday)}</span>` : ''}
        </button>`).join('')}
    </div></div></div>
    <main class="page"><div class="container">${body(school, user)}</div></main>`;
}

/* ----------------------------- این زنگ چی دارم؟ ---------------------------- */

function periodState(p, current, next) {
  if (current && p.n === current.n) return { cls: 'now', label: 'همین حالا' };
  if (next && p.n === next.n) return { cls: 'next', label: 'زنگ بعدی' };
  const now = nowMin();
  if (now >= timeToMin(p.end)) return { cls: 'past', label: 'گذشته' };
  return { cls: '', label: 'بعداً' };
}

function staffNow(school, user) {
  const day = todayName();
  const activeDays = school.settings.days || DEFAULT_DAYS;
  const isSchoolDay = activeDays.includes(day);
  const periods = isSchoolDay ? periodsForDay(school, day) : [];
  const current = currentPeriod(school);
  const next = nextPeriod(school);
  const todayEntries = teacherSchedule(school, user.id, day);
  const currentEntry = current ? todayEntries.find((e) => Number(e.period) === current.n) : null;
  const nextEntry = next ? todayEntries.find((e) => Number(e.period) === next.n) : null;
  const upcoming = todayEntries
    .filter((e) => !current || Number(e.period) > current.n)
    .sort((a, b) => Number(a.period) - Number(b.period));
  const filteredDay = UI.staffDay || day;
  const weekEntries = teacherSchedule(school, user.id, filteredDay);
  const totalWeekHours = (school.timetable || []).filter((e) => e.staffId === user.id).length;
  const classesCount = new Set((school.timetable || []).filter((e) => e.staffId === user.id).map((e) => e.classId)).size;
  let upcomingDay = '';
  let upcomingEntry = null;
  const todayIdx = activeDays.indexOf(day);
  for (let i = 1; i <= activeDays.length; i++) {
    const d = activeDays[(Math.max(0, todayIdx) + i) % activeDays.length];
    const list = teacherSchedule(school, user.id, d);
    if (list.length) { upcomingDay = d; upcomingEntry = list[0]; break; }
  }
  const nextLessonText = upcomingEntry
    ? `${upcomingDay} • ${makePeriodLabel(school, upcomingDay, upcomingEntry.period)} — کلاس ${classNameById(school, upcomingEntry.classId)} (${upcomingEntry.subject})`
    : '';
  const now = nowMin();
  const beforeSchool = !current && periods.length > 0 && now < timeToMin(periods[0].start);
  const afterSchool = !current && periods.length > 0 && now >= timeToMin(periods[periods.length - 1].end);
  const idleEyebrow = !isSchoolDay ? 'امروز روز آموزشی نیست'
    : beforeSchool ? 'پیش از شروع کلاس‌ها'
    : afterSchool ? 'پس از پایان کلاس‌ها'
    : todayEntries.length ? 'این زنگ کلاس ندارید' : 'برنامه امروز شما';
  const idleTitle = !isSchoolDay ? 'روز تعطیل / غیرآموزشی'
    : beforeSchool ? 'کلاس‌ها هنوز شروع نشده'
    : afterSchool ? 'کلاس‌های امروز تمام شد'
    : todayEntries.length ? 'وقت استراحت شماست' : 'امروز کلاس ندارید';

  let hero = '';
  if (currentEntry && current) {
    const remain = Math.max(0, timeToMin(current.end) - now);
    hero = `<div class="now-card">
      ${icon('bell', 'now-watermark')}
      <span class="now-eyebrow">${icon('clock')} همین حالا در کلاس هستید</span>
      <div class="now-title">کلاس ${esc(classNameById(school, currentEntry.classId))}</div>
      <div class="now-sub">درس ${esc(currentEntry.subject)} • ${esc(current.label)}</div>
      <div class="now-meta">
        <span class="m">${icon('clock')} <b class="ltr">${fa(current.start)} – ${fa(current.end)}</b></span>
        <span class="m">${icon('bell')} <b data-countdown-end="${timeToMin(current.end)}">${fa(remain)}</b> دقیقه باقی‌مانده</span>
        <span class="m">${icon('book')} ${esc(currentEntry.subject)}</span>
      </div>
    </div>`;
  } else if (nextEntry && next) {
    hero = `<div class="now-card next">
      ${icon('clock', 'now-watermark')}
      <span class="now-eyebrow">${icon('clock')} زنگ بعدی شما</span>
      <div class="now-title">کلاس ${esc(classNameById(school, nextEntry.classId))}</div>
      <div class="now-sub">درس ${esc(nextEntry.subject)} • ${esc(next.label)} • شروع ${fa(next.start)}</div>
      <div class="now-meta">
        <span class="m">${icon('clock')} <b class="ltr">${fa(next.start)} – ${fa(next.end)}</b></span>
        <span class="m">${icon('clock')} تا شروع <b data-countdown-start="${timeToMin(next.start)}">${fa(Math.max(0, timeToMin(next.start) - nowMin()))}</b> دقیقه</span>
        <span class="m">${icon('book')} ${esc(classNameById(school, nextEntry.classId))}</span>
      </div>
    </div>`;
  } else {
    hero = `<div class="now-card idle">
      ${icon('teacher', 'now-watermark')}
      <span class="now-eyebrow">${icon('info')} ${esc(idleEyebrow)}</span>
      <div class="now-title">${esc(idleTitle)}</div>
      <div class="now-sub">${upcoming.length && next
        ? `زنگ بعدی شما: ${esc(makePeriodLabel(school, day, upcoming[0].period))} — کلاس ${esc(classNameById(school, upcoming[0].classId))} (${esc(upcoming[0].subject)})`
        : (todayEntries.length
          ? 'برای امروز کلاس دیگری ندارید.'
          : (nextLessonText ? `اولین برنامه بعدی شما: ${esc(nextLessonText)}` : 'برنامه‌ای برای شما ثبت نشده است.'))}</div>
      <div class="now-meta">
        <span class="m">${icon('calendar')} امروز <b>${esc(day)}</b></span>
        <span class="m">${icon('book')} کلاس‌های شما: <b>${fa(classesCount)}</b></span>
        <span class="m">${icon('clock')} ساعت هفتگی: <b>${fa(totalWeekHours)}</b> زنگ</span>
      </div>
    </div>`;
  }

  return `${pageHead('این زنگ چی دارم؟', `سلام ${esc(user.fullName)}؛ برنامه امروز و هفته شما`, 'clock',
    `<button class="btn btn-ghost btn-sm" data-action="print">${icon('download')} چاپ برنامه</button>`)}
    ${hero}
    <div class="grid g2 mt-3">
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('calendar')} برنامه امروز (${esc(day)})</h3><p>${fa(todayEntries.length)} زنگ کلاس</p></div>${current ? badge(`زنگ جاری: ${current.label}`, 'success') : badge('خارج از زنگ', 'muted')}</div>
        ${!isSchoolDay ? emptyState('calendar', 'امروز روز آموزشی نیست', 'روزهای فعال مدرسه: ' + activeDays.join(' ، '))
          : (periods.length ? `<div class="day-list">
            ${periods.map((p) => {
              const entry = todayEntries.find((e) => Number(e.period) === p.n);
              const state = periodState(p, current, next);
              return `<div class="day-item ${state.cls}">
                <div class="day-time"><b>${p.label}</b><span class="ltr">${fa(p.start)}</span></div>
                <div class="day-main">
                  ${entry ? `<b>${esc(classNameById(school, entry.classId))}</b><span>درس ${esc(entry.subject)}</span>` : '<b>کلاس ندارید</b><span>این زنگ آزاد هستید</span>'}
                </div>
                <span class="day-state ${state.cls}">${state.label}</span>
              </div>`;
            }).join('')}
          </div>` : emptyState('calendar', 'برای امروز برنامه‌ای ثبت نشده'))}
      </div>

      <div class="card card-pad">
        <div class="card-head">
          <div><h3>${icon('calendar')} برنامه هفتگی</h3><p>کلاس، درس و ساعت هر زنگ</p></div>
          <select class="select no-print" style="max-width:150px" data-change="staffDay">
            ${activeDays.map((d) => `<option value="${esc(d)}" ${filteredDay === d ? 'selected' : ''}>${d}</option>`).join('')}
          </select>
        </div>
        ${weekEntries.length ? `<div class="auto-grid" style="grid-template-columns:repeat(auto-fill,minmax(160px,1fr))">
          ${weekEntries.map((e) => {
            const p = periodsForDay(school, filteredDay).find((x) => x.n === Number(e.period));
            return `<div class="class-tile">
              <div class="ct-top"><h4>${esc(classNameById(school, e.classId))}</h4><span class="badge badge-info">${esc(p ? p.label : `زنگ ${fa(e.period)}`)}</span></div>
              <div class="ct-meta">${icon('book')} ${esc(e.subject)}</div>
              <div class="ct-meta ltr">${fa(p ? p.range : '')}</div>
            </div>`;
          }).join('')}
        </div>` : emptyState('calendar', 'برنامه‌ای برای این روز نیست', 'اگر باید کلاس داشته باشید، با مدیر مدرسه هماهنگ کنید.')}
        <div class="alert alert-info mt-3">${icon('info')}<div>برنامه شما فقط توسط مدیر یا معاون آموزشی تنظیم می‌شود.</div></div>
      </div>
    </div>`;
}

/* ------------------------------- حضور و غیاب ------------------------------- */

function staffAttendance(school, user) {
  const myClasses = staffClasses(school, user);
  if (!myClasses.length) {
    return `${pageHead('حضور و غیاب', 'ثبت وضعیت دانش‌آموزان کلاس‌های شما', 'clipboard')}
      ${emptyState('calendar', 'هنوز کلاسی به شما تخصیص نیافته', 'برای ثبت حضور و غیاب، مدیر مدرسه باید در برنامه هفتگی کلاسی برای شما تعیین کند.')}`;
  }
  if (!UI.staffClassId || !myClasses.some((c) => c.id === UI.staffClassId)) UI.staffClassId = myClasses[0].id;
  const cls = classById(school, UI.staffClassId);
  const periods = periodsForDay(school, todayName());
  if (!UI.staffPeriod || !periods.some((p) => p.n === Number(UI.staffPeriod))) {
    UI.staffPeriod = (currentPeriod(school) || periods[0] || { n: 1 }).n;
  }
  const period = Number(UI.staffPeriod);
  const entry = findTimetable(school, todayName(), period, cls.id);
  const subject = entry ? entry.subject : (user.subject || '');
  const roster = buildRosterHtml(school, cls.id, period, todayISO());
  const mine = roster.log && roster.log.staffId === user.id;

  return `${pageHead('حضور و غیاب', 'کلاس و زنگ را انتخاب کنید و وضعیت هر دانش‌آموز را ثبت کنید', 'clipboard')}
    <div class="card card-pad">
      <div class="card-head">
        <div><h3>${icon('clipboard')} لیست کلاس ${esc(cls.name)}</h3><p>${esc(persianDate())} • ${esc(user.fullName)}</p></div>
        ${roster.log ? badge(mine ? 'ثبت‌شده توسط شما' : `ثبت‌شده توسط ${roster.log.staffName}`, 'success') : badge('هنوز ثبت نشده', 'warn')}
      </div>
      <form data-form="teacherAttendance">
        <input type="hidden" name="classId" value="${cls.id}" />
        <div class="form-grid">
          <div class="field">
            <label>کلاس</label>
            <select class="select" data-change="staffClass">
              ${myClasses.map((c) => `<option value="${c.id}" ${c.id === cls.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>زنگ</label>
            <select class="select" name="period" data-change="staffPeriod">
              ${periods.map((p) => `<option value="${p.n}" ${p.n === period ? 'selected' : ''}>${p.label} (${p.range})</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>درس</label>
            <input class="input" name="subject" value="${esc(subject)}" placeholder="نام درس" maxlength="40" />
          </div>
          <div class="field">
            <label>وضعیت ثبت</label>
            <input class="input" value="${roster.log ? 'قابل ویرایش است' : 'آماده ثبت'}" readonly />
          </div>
        </div>
        <div class="mt-3">${roster.html}</div>
        <div class="mt-3 gap-row" style="justify-content:space-between">
          <div class="att-summary" data-att-summary>
            <span class="s-present">● حاضر: <b data-c-present>${fa(roster.stats.present)}</b></span>
            <span class="s-excused">● موجه: <b data-c-excused>${fa(roster.stats.excused)}</b></span>
            <span class="s-unexcused">● غیرموجه: <b data-c-unexcused>${fa(roster.stats.unexcused)}</b></span>
          </div>
          <div class="gap-row">
            <button class="btn btn-ghost" type="button" data-action="allPresent" data-class="${cls.id}">${icon('check')} همه حاضر</button>
            <button class="btn btn-primary" type="submit">${icon('check')} ثبت نهایی و ارسال به مدیر</button>
          </div>
        </div>
        <p class="hint mt-2">پس از ثبت، لیست بلافاصله در گزارش‌های مدیر و ناظم دیده می‌شود. در صورت اشتباه می‌توانید دوباره ثبت کنید.</p>
      </form>
    </div>
    <div class="alert alert-info mt-3">${icon('shield')}<div>شما به عنوان دبیر تنها به حضور و غیاب و برنامه خود دسترسی دارید. اعلام زنگ تفریح فقط توسط مدیر یا ناظم انجام می‌شود.</div></div>`;
}

/* ------------------------- اعلان‌ها و اطلاعیه‌ها ------------------------- */

function staffAlerts(school, user) {
  const bells = bellsForStaff(school, user);
  const announcements = [...(school.announcements || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const myClasses = staffClasses(school, user);
  return `${pageHead('اعلان‌ها و اطلاعیه‌ها', 'زنگ‌های تفریح کلاس‌های شما و اطلاعیه‌های مدرسه', 'bell')}
    <div class="alert alert-info mb-3">${icon('bell')}<div>زنگ تفریح فقط توسط <b>مدیر</b> یا <b>ناظم</b> اعلام می‌شود. شما فقط اعلان و صدای زنگ را دریافت می‌کنید.
      ${myClasses.length ? `<br>کلاس‌های شما: ${myClasses.map((c) => esc(c.name)).join(' ، ')}` : ''}
    </div></div>
    <div class="grid g2">
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('bell')} زنگ‌های تفریح</h3><p>${fa(bells.length)} اعلان</p></div>
          <button class="btn btn-ghost btn-sm" data-action="enableSound">${icon('bell')} فعال‌سازی صدا</button>
        </div>
        ${bells.length ? `<div class="bell-log">
          ${bells.slice(0, 20).map((b) => `
            <div class="bell-log-row">
              <span class="bl-time ltr">${fa(b.time)}</span>
              <div>
                <b>${esc(b.type)}</b> ${badge(b.date === todayISO() ? 'امروز' : persianShort(b.date), b.date === todayISO() ? 'success' : 'muted')}
                <div class="bl-note">${esc(b.allClasses ? 'همه کلاس‌ها' : (b.classIds || []).map((id) => classNameById(school, id)).join(' ، '))}</div>
                ${b.note ? `<div class="bl-note">یادداشت: ${esc(b.note)}</div>` : ''}
              </div>
            </div>`).join('')}
        </div>` : emptyState('bell', 'هنوز زنگی اعلام نشده', 'اعلان‌های زنگ تفریح اینجا نمایش داده می‌شود.')}
      </div>
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('megaphone')} اطلاعیه‌های مدرسه</h3><p>${fa(announcements.length)} اطلاعیه</p></div></div>
        ${announcements.length ? announcements.map((a) => `
          <div class="announce">
            <div class="announce-head"><h4>${esc(a.title)}</h4>${badge(a.audience === 'staff' ? 'دبیران' : 'همه', 'info')}</div>
            <p>${esc(a.body)}</p>
            <div class="announce-meta">${esc(a.authorName)} • ${esc(persianDate(String(a.createdAt).slice(0, 10)))}</div>
          </div>`).join('') : emptyState('megaphone', 'اطلاعیه‌ای ثبت نشده')}
      </div>
    </div>`;
}

/* -------------------------------- درخواست‌ها ------------------------------- */

function staffRequests(school, user) {
  const mine = (school.requests || []).filter((r) => r.staffId === user.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return `${pageHead('درخواست‌ها', 'مرخصی، اصلاح برنامه یا هر درخواست دیگر را به مدیر بفرستید', 'megaphone')}
    <div class="grid g2">
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('plus')} درخواست جدید</h3><p>پاسخ مدیر در همین صفحه نمایش داده می‌شود</p></div></div>
        <form data-form="addRequest">
          <div class="field"><label>نوع درخواست</label>
            <select name="type" class="select">
              <option value="مرخصی">مرخصی</option>
              <option value="اصلاح برنامه">اصلاح برنامه</option>
              <option value="جانشین دبیر">جانشین دبیر</option>
              <option value="سایر">سایر</option>
            </select>
          </div>
          <div class="field mt-2"><label>توضیح <span class="req">*</span></label>
            <textarea name="text" class="textarea" required maxlength="400" placeholder="مثلاً: روز چهارشنبه به دلیل مراجعه به پزشک نیاز به مرخصی دارم."></textarea>
          </div>
          <button class="btn btn-primary btn-block mt-3" type="submit">${icon('megaphone')} ارسال درخواست به مدیر</button>
        </form>
      </div>
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('clipboard')} درخواست‌های من</h3><p>${fa(mine.length)} درخواست</p></div></div>
        ${mine.length ? mine.map((r) => `
          <div class="request-card">
            <div class="request-head">
              <div><b>${esc(r.type)}</b></div>
              ${r.status === 'pending' ? badge('در انتظار بررسی', 'warn') : r.status === 'approved' ? badge('تایید شده', 'success') : badge('رد شده', 'danger')}
            </div>
            <p>${esc(r.text)}</p>
            <div class="announce-meta">${esc(persianDate(String(r.createdAt).slice(0, 10)))}${r.decisionNote ? ` • پاسخ: ${esc(r.decisionNote)}` : ''}</div>
          </div>`).join('') : emptyState('megaphone', 'درخواستی ندارید', 'از فرم کنار درخواست جدید بفرستید.')}
      </div>
    </div>`;
}

/* --------------------------------- کارت من -------------------------------- */

function staffProfile(school, user) {
  const myClasses = staffClasses(school, user);
  const hours = (school.timetable || []).filter((e) => e.staffId === user.id).length;
  return `${pageHead('کارت من', 'اطلاعات حساب و دسترسی‌های شما', 'teacher')}
    <div class="grid g2">
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('teacher')} مشخصات</h3><p>${esc(school.name)}</p></div>${badge('تایید مدیر', 'success')}</div>
        <div class="mini-list">
          <div class="mini-row"><span>نام و نام خانوادگی</span><b>${esc(user.fullName)}</b></div>
          <div class="mini-row"><span>نقش</span><b>${esc(user.role)}</b></div>
          <div class="mini-row"><span>درس تخصصی</span><b>${esc(user.subject || '—')}</b></div>
          <div class="mini-row"><span>شماره همراه</span><b class="ltr">${user.phone ? fa(esc(user.phone)) : '—'}</b></div>
          <div class="mini-row"><span>کلاس‌های شما</span><b>${myClasses.length ? myClasses.map((c) => esc(c.name)).join(' ، ') : '—'}</b></div>
          <div class="mini-row"><span>ساعت هفتگی</span><b>${fa(hours)} زنگ</b></div>
        </div>
        <button class="btn btn-ghost btn-block mt-3" data-action="logout">${icon('logout')} خروج از حساب</button>
      </div>
      <div class="card card-pad">
        <div class="card-head"><div><h3>${icon('key')} تغییر کد دسترسی</h3><p>کد ورود خود را تغییر دهید</p></div></div>
        <form data-form="changeStaffPin">
          <div class="field"><label>کد فعلی</label><input type="password" class="input ltr" name="oldPin" inputmode="numeric" maxlength="8" required /></div>
          <div class="field mt-2"><label>کد جدید (۴ تا ۸ رقم)</label><input type="password" class="input ltr" name="newPin" inputmode="numeric" maxlength="8" required /></div>
          <div class="field mt-2"><label>تکرار کد جدید</label><input type="password" class="input ltr" name="newPin2" inputmode="numeric" maxlength="8" required /></div>
          <button class="btn btn-primary btn-block mt-3" type="submit">${icon('check')} تغییر کد</button>
        </form>
        <div class="alert alert-info mt-3">${icon('shield')}<div>اگر کد خود را فراموش کردید، از مدیر مدرسه بخواهید آن را در بخش «دبیران و نقش‌ها» بازنشانی کند.</div></div>
      </div>
    </div>`;
}

/* ------------------------------- صدای زنگ ------------------------------- */

let audioCtx = null;

function ensureAudioContext() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (err) {
    return null;
  }
}

function playBellSound() {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const strike = (start, freq, gainValue) => {
    [freq, freq * 2.01, freq * 2.98].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainValue / (idx + 1), start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.7);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.8);
    });
  };
  for (let i = 0; i < 3; i++) {
    strike(now + i * 0.55, 880, 0.16);
    strike(now + i * 0.55 + 0.16, 660, 0.12);
  }
}
