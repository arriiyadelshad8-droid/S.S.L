/* ==========================================================================
   S.S.L — راه‌اندازی برنامه، مسیریابی و رویدادها
   ========================================================================== */

const UI = {
  view: 'landing',
  loginKind: 'manager',
  loginSchoolId: null,
  loginStaffId: null,
  wizard: { step: 1, data: null },
  managerTab: 'overview',
  staffTab: 'now',
  attClassId: null,
  attPeriod: null,
  bellClassIds: null,
  ttMode: 'class',
  ttDay: null,
  ttPeriod: null,
  ttClassId: null,
  ttStaffId: null,
  ttSubjectDraft: '',
  staffClassId: null,
  staffPeriod: null,
  staffDay: null,
  classStudentId: null,
  reportRange: 'today',
  reportClass: 'all',
  reportStaff: 'all',
  lastBellCheck: Date.now()
};

const App = {
  render() {
    const root = document.getElementById('app');
    if (!root) return;
    let html = '';
    if (UI.view === 'manager' && Session.isValid() && capsFor(Session.currentSchool(), Session.currentUser()).isManagement) {
      html = renderManager();
    } else if (UI.view === 'staff' && Session.isValid()) {
      html = renderStaffSpace();
    } else if (UI.view === 'login') {
      html = renderLogin();
    } else if (UI.view === 'wizard') {
      html = renderWizard();
    } else if (UI.view === 'teacherRequest') {
      html = renderTeacherRequest();
    } else {
      html = renderLanding();
    }
    root.innerHTML = html;
  },

  go(view) {
    UI.view = view;
    closeModal();
    if (view === 'landing') clearToasts();
    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  refresh() {
    this.render();
  },

  enterDashboard() {
    clearToasts();
    const school = Session.currentSchool();
    const user = Session.currentUser();
    if (!school || !user) { this.go('landing'); return; }
    if (capsFor(school, user).isManagement) {
      UI.view = 'manager';
      UI.managerTab = 'overview';
    } else {
      UI.view = 'staff';
      UI.staffTab = 'now';
      UI.staffDay = todayName();
    }
    UI.lastBellCheck = Date.now();
    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

function requireSchool() {
  const school = Session.currentSchool();
  if (!school) { toast('مدرسه پیدا نشد. دوباره وارد شوید.', 'error'); return null; }
  return school;
}

function requireUser() {
  const user = Session.currentUser();
  if (!user) { toast('نشست شما منقضی شده است. دوباره وارد شوید.', 'error'); return null; }
  return user;
}

function refreshAttSummary(scope) {
  const root = scope ? scope.closest('form') || document : document;
  const summary = root.querySelector('[data-att-summary]');
  if (!summary) return;
  let p = 0; let e = 0; let u = 0;
  root.querySelectorAll('[data-roster] .roster-row').forEach((row) => {
    const status = row.dataset.status || 'present';
    if (status === 'present') p++;
    else if (status === 'excused') e++;
    else u++;
  });
  const set = (key, val) => {
    const el = summary.querySelector(`[data-c-${key}]`);
    if (el) el.textContent = fa(val);
  };
  set('present', p);
  set('excused', e);
  set('unexcused', u);
}

function collectRoster(root) {
  const rows = root.querySelectorAll('[data-roster] .roster-row');
  return [...rows].map((row) => {
    const nameEl = row.querySelector('.roster-name span:last-child');
    return {
      studentId: row.dataset.student,
      fullName: nameEl ? nameEl.textContent.trim() : '',
      status: row.dataset.status || 'present'
    };
  });
}

function upsertAttendance(school, payload, actor) {
  const existing = attendanceFor(school, payload.date, payload.classId, payload.period);
  const now = new Date().toISOString();
  if (existing) {
    existing.records = payload.records;
    existing.subject = payload.subject;
    existing.updatedBy = actor.fullName;
    existing.submittedAt = now;
    if (!existing.staffName) existing.staffName = actor.fullName;
    if (!existing.staffId) existing.staffId = actor.id;
    existing.day = payload.day || existing.day;
    return existing;
  }
  const log = {
    id: uid('att'),
    date: payload.date,
    day: payload.day,
    period: Number(payload.period),
    classId: payload.classId,
    staffId: payload.staffId || actor.id,
    staffName: payload.staffName || actor.fullName,
    subject: payload.subject || 'درس',
    submittedAt: now,
    updatedBy: actor.fullName,
    records: payload.records
  };
  school.attendance.unshift(log);
  return log;
}

/* -------------------------------- اقدام‌ها -------------------------------- */

function refreshBellCount() {
  const el = document.querySelector('[data-bell-count]');
  if (!el) return;
  const boxes = [...document.querySelectorAll('.bell-class-cb')];
  const checked = boxes.filter((cb) => cb.checked).length;
  el.textContent = checked === 0
    ? 'هیچ کلاسی انتخاب نشده است.'
    : checked === boxes.length
      ? `همه ${fa(boxes.length)} کلاس انتخاب شده است.`
      : `${fa(checked)} از ${fa(boxes.length)} کلاس انتخاب شده است.`;
}

const ACTIONS = {
  closeModal() { closeModal(); },
  confirmYes() { runPendingConfirm(); },
  goHome() { Session.clear(); clearToasts(); UI.view = 'landing'; App.go('landing'); },

  openLogin(btn) {
    UI.loginKind = btn.dataset.kind === 'staff' ? 'staff' : 'manager';
    UI.loginStaffId = null;
    const schools = DB.schools();
    if (!UI.loginSchoolId && schools.length) UI.loginSchoolId = schools[0].id;
    App.go('login');
  },

  setLoginKind(btn) {
    UI.loginKind = btn.dataset.kind === 'staff' ? 'staff' : 'manager';
    UI.loginStaffId = null;
    App.render();
  },

  startWizard() {
    UI.wizard = { step: 1, data: null };
    wizardData();
    App.go('wizard');
  },

  wizardBack() {
    if (UI.wizard.step > 1) UI.wizard.step--;
    App.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  teacherRequest() {
    App.go('teacherRequest');
  },

  logout() {
    Session.clear();
    clearToasts();
    UI.view = 'landing';
    UI.loginStaffId = null;
    UI.managerTab = 'overview';
    UI.staffTab = 'now';
    closeModal();
    App.render();
    toast('از حساب خارج شدید.', 'info');
  },

  managerTab(btn) {
    UI.managerTab = btn.dataset.tab;
    App.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  staffTab(btn) {
    UI.staffTab = btn.dataset.tab;
    App.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  selectAttClass(btn) {
    UI.attClassId = btn.dataset.id;
    App.render();
  },

  selectStudentClass(btn) {
    UI.classStudentId = btn.dataset.id;
    App.render();
  },

  setAttStatus(btn) {
    const row = btn.closest('.roster-row');
    if (!row) return;
    const status = btn.dataset.status;
    row.dataset.status = status;
    row.querySelectorAll('.status-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.status === status);
    });
    refreshAttSummary(row);
  },

  allPresent(btn) {
    const form = btn.closest('form') || document;
    form.querySelectorAll('[data-roster] .roster-row').forEach((row) => {
      row.dataset.status = 'present';
      row.querySelectorAll('.status-btn').forEach((b) => b.classList.toggle('active', b.dataset.status === 'present'));
    });
    refreshAttSummary(form);
    toast('همه دانش‌آموزان «حاضر» شدند. برای ذخیره، دکمه ثبت را بزنید.', 'info');
  },

  viewAttLog(btn) {
    const school = requireSchool();
    if (school) openAttLogModal(school, btn.dataset.id);
  }
};

Object.assign(ACTIONS, {
  ringBell(btn) {
    const school = requireSchool();
    const user = requireUser();
    if (!school || !user) return;
    if (!capsFor(school, user).ringBell) {
      toast('فقط مدیر مدرسه یا ناظم می‌تواند زنگ تفریح را اعلام کند.', 'error');
      return;
    }
    const selected = [...document.querySelectorAll('.bell-class-cb:checked')].map((cb) => cb.value);
    if (!selected.length) { toast('حداقل یک کلاس را انتخاب کنید.', 'error'); return; }
    const type = (document.getElementById('bell-type') || {}).value || 'تفریح';
    const note = ((document.getElementById('bell-note') || {}).value || '').trim();
    const soundEl = document.getElementById('bell-sound');
    const soundOn = !soundEl || soundEl.checked;
    const bell = {
      id: uid('bell'),
      at: new Date().toISOString(),
      date: todayISO(),
      time: clockNow(),
      type,
      allClasses: selected.length === school.classes.length,
      classIds: selected,
      note,
      byName: user.fullName
    };
    school.bells.unshift(bell);
    UI.bellClassIds = selected;
    DB.save();
    if (soundOn) playBellSound();
    btn.classList.add('ringing');
    setTimeout(() => btn.classList.remove('ringing'), 3000);
    toast(`زنگ ${type} برای ${fa(selected.length)} کلاس اعلام شد.`, 'success');
    setTimeout(() => App.render(), 400);
  },

  toggleAllBellClasses() {
    const boxes = [...document.querySelectorAll('.bell-class-cb')];
    const allChecked = boxes.every((cb) => cb.checked);
    boxes.forEach((cb) => {
      cb.checked = !allChecked;
      const chip = cb.closest('.chip');
      if (chip) chip.classList.toggle('is-checked', cb.checked);
    });
    UI.bellClassIds = boxes.filter((cb) => cb.checked).map((cb) => cb.value);
    refreshBellCount();
  },

  generateStaffPin() {
    const input = document.querySelector('input[name="pin"]');
    if (input) {
      input.value = String(Math.floor(1000 + Math.random() * 9000));
      input.type = 'text';
      toast('کد دسترسی تصادفی ساخته شد.', 'info');
    }
  },

  approveStaff(btn) {
    const school = requireSchool();
    if (!school) return;
    const staff = staffById(school, btn.dataset.id);
    if (!staff) return;
    staff.status = 'approved';
    staff.approvedAt = new Date().toISOString();
    DB.save();
    toast(`حساب ${staff.fullName} تایید شد و اکنون می‌تواند وارد شود.`, 'success');
    App.render();
  },

  rejectStaff(btn) {
    const school = requireSchool();
    if (!school) return;
    const staff = staffById(school, btn.dataset.id);
    if (!staff) return;
    confirmAction({
      title: 'رد درخواست ورود',
      message: `درخواست ورود <b>${esc(staff.fullName)}</b> رد شود؟ بعداً می‌توانید دوباره آن را تایید کنید.`,
      confirmLabel: 'رد درخواست',
      danger: true,
      onConfirm: () => {
        staff.status = 'rejected';
        DB.save();
        toast('درخواست رد شد.', 'info');
        App.render();
      }
    });
  },

  resetStaffPin(btn) {
    const school = requireSchool();
    if (!school) return;
    const staff = staffById(school, btn.dataset.id);
    if (!staff) return;
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    staff.pinHash = hashPin(pin, school.id);
    DB.save();
    showPinModal({ name: staff.fullName, pin, title: 'کد دسترسی جدید' });
    App.render();
  },

  deleteStaff(btn) {
    const school = requireSchool();
    if (!school) return;
    const staff = staffById(school, btn.dataset.id);
    if (!staff) return;
    confirmAction({
      title: 'حذف کاربر',
      message: `حساب <b>${esc(staff.fullName)}</b> (${esc(staff.role)}) حذف شود؟ برنامه هفتگی او نیز پاک می‌شود.`,
      confirmLabel: 'حذف',
      danger: true,
      onConfirm: () => {
        school.staff = school.staff.filter((s) => s.id !== staff.id);
        school.timetable = (school.timetable || []).filter((e) => e.staffId !== staff.id);
        school.classes.forEach((c) => { if (c.homeroomId === staff.id) c.homeroomId = ''; });
        school.requests = (school.requests || []).filter((r) => r.staffId !== staff.id);
        DB.save();
        toast('کاربر حذف شد.', 'info');
        App.render();
      }
    });
  },

  delTimetable(btn) {
    const school = requireSchool();
    if (!school) return;
    school.timetable = school.timetable.filter((e) => e.id !== btn.dataset.id);
    DB.save();
    toast('درس از برنامه حذف شد.', 'info');
    App.render();
  }
});

Object.assign(ACTIONS, {
  editClass(btn) {
    const school = requireSchool();
    if (school) openClassEdit(school, btn.dataset.id);
  },

  deleteClass(btn) {
    const school = requireSchool();
    if (!school) return;
    const cls = classById(school, btn.dataset.id);
    if (!cls) return;
    confirmAction({
      title: 'حذف کلاس',
      message: `کلاس <b>${esc(cls.name)}</b> با همه دانش‌آموزان و برنامه‌های آن حذف شود؟ این کار قابل بازگشت نیست.`,
      confirmLabel: 'حذف کلاس',
      danger: true,
      onConfirm: () => {
        school.classes = school.classes.filter((c) => c.id !== cls.id);
        delete school.students[cls.id];
        school.timetable = (school.timetable || []).filter((e) => e.classId !== cls.id);
        school.attendance = (school.attendance || []).filter((l) => l.classId !== cls.id);
        if (UI.classStudentId === cls.id) UI.classStudentId = school.classes[0] ? school.classes[0].id : null;
        if (UI.attClassId === cls.id) UI.attClassId = null;
        if (UI.ttClassId === cls.id) UI.ttClassId = null;
        DB.save();
        toast('کلاس حذف شد.', 'info');
        App.render();
      }
    });
  },

  editStudent(btn) {
    const school = requireSchool();
    if (school) openStudentEdit(school, btn.dataset.class, btn.dataset.id);
  },

  deleteStudent(btn) {
    const school = requireSchool();
    if (!school) return;
    const classId = btn.dataset.class;
    const student = (school.students[classId] || []).find((s) => s.id === btn.dataset.id);
    if (!student) return;
    confirmAction({
      title: 'حذف دانش‌آموز',
      message: `دانش‌آموز <b>${esc(student.fullName)}</b> از این کلاس حذف شود؟`,
      confirmLabel: 'حذف',
      danger: true,
      onConfirm: () => {
        school.students[classId] = school.students[classId].filter((s) => s.id !== student.id);
        school.students[classId].forEach((s, i) => { s.rowNum = i + 1; });
        DB.save();
        toast('دانش‌آموز حذف شد.', 'info');
        App.render();
      }
    });
  },

  bulkStudents(btn) {
    const school = requireSchool();
    if (school) openBulkStudents(school, btn.dataset.id);
  },

  sortStudents(btn) {
    const school = requireSchool();
    if (!school) return;
    const classId = btn.dataset.id;
    school.students[classId] = sortByLastName(school.students[classId] || []);
    school.students[classId].forEach((s, i) => { s.rowNum = i + 1; });
    DB.save();
    toast('لیست بر اساس حرف اول فامیلی مرتب شد.', 'success');
    App.render();
  }
});

Object.assign(ACTIONS, {
  copyParentMessage(btn) {
    const name = btn.dataset.name;
    const className = btn.dataset.class;
    const text = `اولیای محترم ${name}، سلام. با احترام، ایشان امروز در کلاس ${className} غیبت غیرموجه داشته‌اند. لطفاً برای پیگیری با دفتر مدرسه تماس بگیرید.`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => toast('متن پیام کپی شد.', 'success')).catch(() => {});
    }
    openModal({
      title: 'متن پیام برای اولیا',
      body: `<p class="hint mb-2">این متن را کپی کنید و برای ولی دانش‌آموز بفرستید.</p><textarea class="textarea" readonly style="min-height:120px">${esc(text)}</textarea>`,
      footer: `<button class="btn btn-primary" data-action="closeModal">بستن</button>`
    });
  },

  deleteAnnouncement(btn) {
    const school = requireSchool();
    if (!school) return;
    confirmAction({
      title: 'حذف اطلاعیه',
      message: 'این اطلاعیه حذف شود؟',
      confirmLabel: 'حذف',
      danger: true,
      onConfirm: () => {
        school.announcements = school.announcements.filter((a) => a.id !== btn.dataset.id);
        DB.save();
        toast('اطلاعیه حذف شد.', 'info');
        App.render();
      }
    });
  },

  decideRequest(btn) {
    const school = requireSchool();
    const user = requireUser();
    if (!school || !user) return;
    const req = (school.requests || []).find((r) => r.id === btn.dataset.id);
    if (!req) return;
    req.status = btn.dataset.status === 'approved' ? 'approved' : 'rejected';
    req.decidedAt = new Date().toISOString();
    req.decidedBy = user.fullName;
    DB.save();
    toast(req.status === 'approved' ? 'درخواست تایید شد.' : 'درخواست رد شد.', 'info');
    App.render();
  },

  exportCsv() {
    const school = requireSchool();
    if (!school) return;
    const logs = reportFilteredLogs(school);
    const rows = [['تاریخ', 'روز', 'زنگ', 'کلاس', 'درس', 'دبیر', 'حاضر', 'غیبت موجه', 'غیبت غیرموجه']];
    logs.forEach((log) => {
      const s = attendanceStats(log);
      rows.push([log.date, log.day, log.period, classNameById(school, log.classId), log.subject, log.staffName, s.present, s.excused, s.unexcused]);
    });
    const csv = '\uFEFF' + rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SSL-attendance-${todayISO()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('فایل اکسل گزارش آماده شد.', 'success');
  },

  exportBackup() { exportBackup(); toast('فایل پشتیبان دریافت شد.', 'success'); },
  triggerImport() {
    const input = document.getElementById('backup-input');
    if (input) input.click();
  },
  print() { window.print(); },
  installApp() {
    if (window.deferredPWAPrompt) {
      window.deferredPWAPrompt.prompt();
      window.deferredPWAPrompt = null;
      return;
    }
    openModal({
      title: 'نصب S.S.L روی دستگاه',
      body: `<div class="hint" style="line-height:2.1">
        <b>ویندوز و مک (کروم / اج):</b> روی آیکون نصب در نوار آدرس مرورگر بزنید یا از منوی سه‌نقطه گزینه Install app را انتخاب کنید.<br><br>
        <b>اندروید:</b> منوی مرورگر ← Add to Home screen.<br><br>
        <b>آیفون و آیپد:</b> دکمه اشتراک‌گذاری ← Add to Home Screen.<br><br>
        این برنامه پس از نصب، در حالت آفلاین هم باز می‌شود و اطلاعات شما روی دستگاه باقی می‌ماند.
      </div>`,
      footer: `<button class="btn btn-primary" data-action="closeModal">متوجه شدم</button>`
    });
  },
  enableSound() {
    ensureAudioContext();
    playBellSound();
    toast('صدا فعال شد. زنگ‌های بعدی با صدا اعلام می‌شوند.', 'success');
  },
  dismissBellOverlay() {
    const overlay = document.getElementById('bell-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
      overlay.innerHTML = '';
    }
  }
});

/* ------------------------------ تغییر انتخاب‌ها ----------------------------- */

const CHANGES = {
  loginSchool(el) {
    UI.loginSchoolId = el.value;
    UI.loginStaffId = null;
    App.render();
  },
  newStaffRole(el) {
    const role = String(el.value || '');
    const subject = el.closest('form')?.querySelector('input[name="subject"]');
    if (!subject) return;
    const hints = {
      'دبیر': 'مثلاً: ریاضی',
      'مربی تربیت بدنی': 'مثلاً: تربیت بدنی',
      'مشاور تحصیلی و تربیتی': 'مثلاً: مشاوره',
      'کتابدار': 'مثلاً: کتابداری',
      'سرپرست آزمایشگاه و کارگاه': 'مثلاً: علوم آزمایشگاهی'
    };
    subject.placeholder = hints[role] || 'اختیاری — تخصص یا حوزه کاری';
  },

  bellChip(el) {
    const chip = el.closest('.chip');
    if (chip) chip.classList.toggle('is-checked', el.checked);
    UI.bellClassIds = [...document.querySelectorAll('.bell-class-cb:checked')].map((cb) => cb.value);
    refreshBellCount();
  },

  wizardCount(el) {
    const grade = el.dataset.grade;
    const count = Math.max(0, Math.min(6, Number(el.value) || 0));
    const row = el.closest('.grade-row');
    const preview = row ? row.querySelector('[data-section-preview]') : null;
    if (preview) {
      preview.textContent = count
        ? `شعبه‌ها: ${SECTIONS.slice(0, count).map((s) => `${grade}/${s}`).join(' ، ')}`
        : '—';
    }
  },

  wizardMeta(el) {
    const form = el.closest('form');
    if (!form) return;
    const start = timeToMin((form.querySelector('[name="startTime"]') || {}).value || '07:30');
    const pm = Number((form.querySelector('[name="periodMinutes"]') || {}).value) || 90;
    const bm = Number((form.querySelector('[name="breakMinutes"]') || {}).value) || 0;
    const count = Math.max(1, Math.min(9, Number((form.querySelector('[name="defaultPeriods"]') || {}).value) || 4));
    const preview = form.querySelector('.period-preview');
    if (!preview) return;
    const pills = [];
    for (let i = 0; i < count; i++) {
      const from = start + i * (pm + bm);
      pills.push(`<span class="period-pill">زنگ ${fa(i + 1)}: ${fa(minToTime(from))}–${fa(minToTime(from + pm))}</span>`);
    }
    preview.innerHTML = pills.join('');
  },
  wizardLevel(el) {
    const form = el.closest('form');
    if (form) captureWizard3(form);
    UI.wizard.data.level = el.value;
    App.render();
  },

  attClass(el) { UI.attClassId = el.value; App.render(); },
  attPeriod(el) { UI.attPeriod = Number(el.value); App.render(); },
  staffClass(el) { UI.staffClassId = el.value; App.render(); },
  staffPeriod(el) { UI.staffPeriod = Number(el.value); App.render(); },
  staffDay(el) { UI.staffDay = el.value; App.render(); },
  reportRange(el) { UI.reportRange = el.value; App.render(); },
  reportClass(el) { UI.reportClass = el.value; App.render(); },
  reportStaff(el) { UI.reportStaff = el.value; App.render(); },

  ttMode(el) { UI.ttMode = el.value; App.render(); },
  ttClass(el) { UI.ttClassId = el.value; App.render(); },
  ttStaff(el) { UI.ttStaffId = el.value; App.render(); },
  ttDay(el) {
    const form = el.closest('form');
    if (form) { const s = form.querySelector('input[name="subject"]'); if (s) UI.ttSubjectDraft = s.value; }
    UI.ttDay = el.value;
    UI.ttPeriod = null;
    App.render();
  },
  ttPeriod(el) {
    const form = el.closest('form');
    if (form) { const s = form.querySelector('input[name="subject"]'); if (s) UI.ttSubjectDraft = s.value; }
    UI.ttPeriod = Number(el.value);
    App.render();
  },

  staffRole(el) {
    const school = requireSchool();
    if (!school) return;
    const staff = staffById(school, el.dataset.id);
    if (!staff) return;
    staff.role = el.value;
    staff.kind = roleKindOf(el.value);
    DB.save();
    toast('نقش کاربر تغییر کرد.', 'success');
    App.render();
  },
  staffSubject(el) {
    const school = requireSchool();
    if (!school) return;
    const staff = staffById(school, el.dataset.id);
    if (!staff) return;
    staff.subject = el.value.trim();
    DB.save();
    toast('درس تخصصی ذخیره شد.', 'success');
  },

  settingsDay(el) {
    const input = el.closest('.grade-row').querySelector('input[type="number"]');
    if (input) input.disabled = !el.checked;
  },

  importBackup(el) {
    const file = el.files && el.files[0];
    if (!file) return;
    importBackup(file).then((count) => {
      toast(`پشتیبان با ${fa(count)} مدرسه بازگردانی شد.`, 'success');
      Session.clear();
      UI.view = 'landing';
      App.render();
    }).catch((err) => toast(err.message || 'بازگردانی ناموفق بود.', 'error'));
    el.value = '';
  }
};

const INPUTS = {
  filterStaff(el) {
    const term = String(el.value || '').trim();
    document.querySelectorAll('[data-staff-row]').forEach((row) => {
      const name = row.dataset.name || '';
      row.style.display = !term || name.includes(term) ? '' : 'none';
    });
  }
};

/* --------------------------------- فرم‌ها --------------------------------- */

function formData(form) {
  return new FormData(form);
}

function pinValid(pin) {
  return /^\d{4,8}$/.test(digitsOnly(pin, 8));
}

function captureWizard3(form) {
  const data = wizardData();
  const fd = formData(form);
  ['level', 'academicYear', 'shift', 'startTime', 'periodMinutes', 'breakMinutes', 'defaultPeriods', 'customNames']
    .forEach((key) => {
      const val = fd.get(key);
      if (val !== null) data[key] = val;
    });
  if (fd.get('branch') !== null) data.branch = fd.get('branch');
  [...GRADES_LOWER, ...GRADES_UPPER].forEach((g) => {
    data.counts[g] = Math.max(0, Math.min(6, Number(fd.get(`count_${g}`)) || 0));
  });
  data.days = fd.getAll('days');
  return data;
}

const FORMS = {
  login(form) {
    const fd = formData(form);
    const school = DB.getSchool(fd.get('schoolId'));
    const staff = school ? staffById(school, fd.get('staffId')) : null;
    if (!school) { toast('مدرسه انتخاب‌شده پیدا نشد.', 'error'); return; }
    if (!staff) { toast('کاربر انتخاب‌شده پیدا نشد.', 'error'); return; }
    if (!staff.isManager && staff.status !== 'approved') {
      toast('حساب شما هنوز توسط مدیر مدرسه تایید نشده است.', 'error');
      return;
    }
    if (!pinMatches(school, staff, fd.get('pin'))) {
      toast('کد دسترسی اشتباه است. دوباره تلاش کنید.', 'error');
      return;
    }
    ensureAudioContext();
    Session.start(school.id, staff.id);
    UI.loginSchoolId = school.id;
    form.reset();
    App.enterDashboard();
    toast(`خوش آمدید ${staff.fullName}`, 'success');
  },

  teacherRequest(form) {
    const fd = formData(form);
    const school = DB.getSchool(fd.get('schoolId'));
    if (!school) { toast('مدرسه را انتخاب کنید.', 'error'); return; }
    const fullName = String(fd.get('fullName') || '').trim();
    const subject = String(fd.get('subject') || '').trim();
    const pin = digitsOnly(fd.get('pin'), 8);
    if (fullName.length < 3) { toast('نام و نام خانوادگی را کامل وارد کنید.', 'error'); return; }
    if (!subject) { toast('درس تخصصی را وارد کنید.', 'error'); return; }
    if (!pinValid(pin)) { toast('کد دسترسی باید ۴ تا ۸ رقم باشد.', 'error'); return; }
    if (school.staff.some((s) => s.fullName.trim() === fullName)) {
      toast('نامی با همین عنوان در این مدرسه ثبت شده است. با مدیر هماهنگ کنید.', 'error');
      return;
    }
    school.staff.push(createStaff(school, {
      fullName,
      role: 'دبیر',
      subject,
      phone: fd.get('phone'),
      pin,
      status: 'pending',
      note: String(fd.get('note') || '').trim()
    }));
    DB.save();
    UI.loginKind = 'staff';
    UI.loginSchoolId = school.id;
    UI.loginStaffId = null;
    App.go('login');
    openModal({
      title: 'درخواست شما ثبت شد',
      body: `<div class="alert alert-success">${icon('checkCircle')}<div>درخواست دسترسی برای <b>${esc(fullName)}</b> در <b>${esc(school.name)}</b> ثبت شد. پس از تایید مدیر مدرسه، با نام خود و کد دسترسی وارد شوید.</div></div>`,
      footer: `<button class="btn btn-primary" data-action="closeModal">متوجه شدم</button>`
    });
  },

  wizard1(form) {
    const data = wizardData();
    const fd = formData(form);
    const name = String(fd.get('name') || '').trim();
    if (name.length < 3) { toast('نام مدرسه را کامل وارد کنید.', 'error'); return; }
    const code = digitsOnly(fd.get('code'), 8);
    if (code && code.length < 4) { toast('کد مدرسه باید حداقل ۴ رقم باشد.', 'error'); return; }
    if (code && DB.findSchoolByCode(code)) { toast('این کد مدرسه قبلاً ثبت شده است. کد دیگری بزنید.', 'error'); return; }
    Object.assign(data, {
      name,
      type: fd.get('type'),
      gender: fd.get('gender'),
      province: String(fd.get('province') || '').trim(),
      city: String(fd.get('city') || '').trim(),
      phone: digitsOnly(fd.get('phone'), 15),
      code,
      address: String(fd.get('address') || '').trim()
    });
    UI.wizard.step = 2;
    App.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  wizard2(form) {
    const data = wizardData();
    const fd = formData(form);
    const managerName = String(fd.get('managerName') || '').trim();
    const pin = digitsOnly(fd.get('pin'), 8);
    const pin2 = digitsOnly(fd.get('pin2'), 8);
    if (managerName.length < 3) { toast('نام مدیر را کامل وارد کنید.', 'error'); return; }
    if (!pinValid(pin)) { toast('کد دسترسی باید ۴ تا ۸ رقم باشد.', 'error'); return; }
    if (pin !== pin2) { toast('کد دسترسی و تکرار آن یکسان نیست.', 'error'); return; }
    Object.assign(data, {
      managerName,
      managerPhone: digitsOnly(fd.get('managerPhone'), 11),
      pin,
      pin2
    });
    UI.wizard.step = 3;
    App.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  wizard3(form) {
    const data = captureWizard3(form);
    if (!data.days.length) { toast('حداقل یک روز فعال انتخاب کنید.', 'error'); return; }
    const totalClasses = Object.values(data.counts).reduce((a, b) => a + Number(b || 0), 0);
    const custom = String(data.customNames || '').split(/[،,]/).map((s) => s.trim()).filter(Boolean);
    if (!totalClasses && !custom.length) { toast('حداقل یک کلاس برای مدرسه مشخص کنید.', 'error'); return; }
    if (!/^\d{1,2}:\d{2}$/.test(String(data.startTime))) { toast('ساعت شروع را درست وارد کنید.', 'error'); return; }
    UI.wizard.step = 4;
    App.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  wizard4(form) {
    const data = wizardData();
    try {
      const { school, manager } = createSchoolFromWizard(data);
      Session.start(school.id, manager.id);
      UI.managerTab = 'overview';
      UI.wizard = { step: 1, data: null };
      App.enterDashboard();
      toast(`مدرسه ${school.name} ثبت شد. خوش آمدید!`, 'success', 5000);
    } catch (err) {
      toast(err.message || 'ثبت مدرسه ناموفق بود.', 'error');
    }
  }
};

Object.assign(FORMS, {
  addStaff(form) {
    const school = requireSchool();
    if (!school) return;
    const fd = formData(form);
    const fullName = String(fd.get('fullName') || '').trim();
    const role = fd.get('role');
    const pin = digitsOnly(fd.get('pin'), 8);
    if (fullName.length < 3) { toast('نام دبیر را کامل وارد کنید.', 'error'); return; }
    if (!pinValid(pin)) { toast('کد دسترسی باید ۴ تا ۸ رقم باشد.', 'error'); return; }
    if (school.staff.some((s) => s.fullName.trim() === fullName)) {
      toast('کاربری با همین نام در این مدرسه وجود دارد.', 'error');
      return;
    }
    const staff = createStaff(school, {
      fullName,
      role,
      subject: String(fd.get('subject') || '').trim(),
      phone: fd.get('phone'),
      pin,
      status: 'approved'
    });
    school.staff.push(staff);
    DB.save();
    form.reset();
    App.render();
    showPinModal({ name: `${fullName} (${role})`, pin, title: 'حساب ساخته شد' });
    toast('کاربر جدید افزوده و تایید شد.', 'success');
  },

  addTimetable(form) {
    const school = requireSchool();
    if (!school) return;
    const fd = formData(form);
    const day = fd.get('day');
    const period = Number(fd.get('period'));
    const classId = fd.get('classId');
    const staffId = fd.get('staffId');
    const subject = String(fd.get('subject') || '').trim();
    const teacher = staffById(school, staffId);
    if (!teacher) { toast('دبیر را انتخاب کنید.', 'error'); return; }
    if (!subject) { toast('نام درس را وارد کنید.', 'error'); return; }
    if (teacherBusy(school, staffId, day, period)) {
      toast(`${teacher.fullName} در ${day} زنگ ${fa(period)} در کلاس دیگری است.`, 'error');
      return;
    }
    const addEntry = () => {
      school.timetable.push({ id: uid('tt'), day, period, classId, staffId, subject });
      DB.save();
      UI.ttSubjectDraft = '';
      App.render();
      toast('برنامه ذخیره شد و در داشبورد دبیر نمایش داده می‌شود.', 'success');
      if (teacher.subject && teacher.subject !== subject) {
        toast(`توجه: درس ${subject} با تخصص اصلی ${teacher.fullName} (${teacher.subject}) متفاوت است.`, 'info', 5000);
      }
    };
    const occupied = classBusy(school, classId, day, period);
    if (occupied) {
      confirmAction({
        title: 'جایگزینی درس این زنگ',
        message: `کلاس ${esc(classNameById(school, classId))} در ${day} زنگ ${fa(period)} درس «${esc(occupied.subject)}» با ${esc(staffNameById(school, occupied.staffId))} دارد. با ثبت برنامه جدید، درس قبلی جایگزین شود؟`,
        confirmLabel: 'جایگزینی',
        onConfirm: () => {
          school.timetable = school.timetable.filter((e) => e.id !== occupied.id);
          addEntry();
        }
      });
      return;
    }
    addEntry();
  },

  addClass(form) {
    const school = requireSchool();
    if (!school) return;
    const fd = formData(form);
    const grade = fd.get('grade');
    const section = fd.get('section');
    const name = String(fd.get('name') || '').trim() || `${grade}/${section}`;
    if (school.classes.some((c) => c.name.trim() === name)) {
      toast('کلاسی با این نام قبلاً ثبت شده است.', 'error');
      return;
    }
    const cls = createClass({
      grade,
      section,
      branch: fd.get('branch') || '',
      room: String(fd.get('room') || '').trim(),
      homeroomId: fd.get('homeroomId') || '',
      name
    });
    school.classes.push(cls);
    school.students[cls.id] = [];
    DB.save();
    UI.classStudentId = cls.id;
    UI.ttClassId = cls.id;
    form.reset();
    App.render();
    toast(`کلاس ${cls.name} به مدرسه اضافه شد.`, 'success');
  },

  addStudent(form) {
    const school = requireSchool();
    if (!school) return;
    const fd = formData(form);
    const classId = fd.get('classId');
    if (!classById(school, classId)) return;
    const fullName = String(fd.get('fullName') || '').trim();
    if (fullName.length < 2) { toast('نام دانش‌آموز را وارد کنید.', 'error'); return; }
    if (!school.students[classId]) school.students[classId] = [];
    const count = school.students[classId].length;
    school.students[classId].push({
      id: uid('std'),
      rowNum: count + 1,
      fullName,
      parentPhone: digitsOnly(fd.get('parentPhone'), 11)
    });
    DB.save();
    App.render();
    toast('دانش‌آموز اضافه شد.', 'success');
  },

  bulkStudents(form) {
    const school = requireSchool();
    if (!school) return;
    const fd = formData(form);
    const classId = fd.get('classId');
    if (!classById(school, classId)) return;
    const names = String(fd.get('names') || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    const blanks = Math.max(0, Math.min(60, Number(fd.get('blankCount')) || 0));
    if (!names.length && !blanks) { toast('نام‌ها یا تعداد ردیف خالی را وارد کنید.', 'error'); return; }
    if (!school.students[classId]) school.students[classId] = [];
    let next = school.students[classId].length;
    names.slice(0, 80).forEach((name) => {
      next++;
      school.students[classId].push({ id: uid('std'), rowNum: next, fullName: name, parentPhone: '' });
    });
    for (let i = 0; i < blanks; i++) {
      next++;
      school.students[classId].push({ id: uid('std'), rowNum: next, fullName: `دانش‌آموز ${fa(next)}`, parentPhone: '' });
    }
    DB.save();
    closeModal();
    App.render();
    toast(`${fa(names.length + blanks)} دانش‌آموز اضافه شد.`, 'success');
    if (blanks) toast('ردیف‌های خالی با نام موقت ساخته شدند؛ می‌توانید آن‌ها را ویرایش کنید.', 'info', 5000);
  },

  saveClass(form) {
    const school = requireSchool();
    if (!school) return;
    const fd = formData(form);
    const cls = classById(school, fd.get('classId'));
    if (!cls) return;
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('نام کلاس را وارد کنید.', 'error'); return; }
    if (school.classes.some((c) => c.id !== cls.id && c.name.trim() === name)) {
      toast('نام کلاس تکراری است.', 'error');
      return;
    }
    cls.name = name;
    cls.room = String(fd.get('room') || '').trim();
    cls.homeroomId = fd.get('homeroomId') || '';
    DB.save();
    closeModal();
    App.render();
    toast('اطلاعات کلاس ذخیره شد.', 'success');
  },

  saveStudent(form) {
    const school = requireSchool();
    if (!school) return;
    const fd = formData(form);
    const classId = fd.get('classId');
    const student = (school.students[classId] || []).find((s) => s.id === fd.get('studentId'));
    if (!student) return;
    const fullName = String(fd.get('fullName') || '').trim();
    if (fullName.length < 2) { toast('نام دانش‌آموز را وارد کنید.', 'error'); return; }
    student.fullName = fullName;
    student.parentPhone = digitsOnly(fd.get('parentPhone'), 11);
    DB.save();
    closeModal();
    App.render();
    toast('اطلاعات دانش‌آموز ذخیره شد.', 'success');
  }
});

Object.assign(FORMS, {
  managerAttendance(form) {
    const school = requireSchool();
    const user = requireUser();
    if (!school || !user) return;
    const fd = formData(form);
    const classId = fd.get('classId');
    const period = Number(fd.get('period'));
    const subject = String(fd.get('subject') || '').trim() || 'درس';
    const records = collectRoster(form);
    if (!records.length) { toast('لیست دانش‌آموزان خالی است.', 'error'); return; }
    upsertAttendance(school, {
      date: todayISO(),
      day: todayName(),
      period,
      classId,
      subject,
      records,
      staffId: user.id,
      staffName: user.fullName
    }, user);
    DB.save();
    App.render();
    toast('حضور و غیاب ذخیره شد.', 'success');
  },

  teacherAttendance(form) {
    const school = requireSchool();
    const user = requireUser();
    if (!school || !user) return;
    const fd = formData(form);
    const classId = fd.get('classId');
    if (!staffClasses(school, user).some((c) => c.id === classId)) {
      toast('شما به این کلاس دسترسی ندارید.', 'error');
      return;
    }
    const period = Number(fd.get('period'));
    const subject = String(fd.get('subject') || '').trim() || user.subject || 'درس';
    const records = collectRoster(form);
    if (!records.length) { toast('لیست دانش‌آموزان خالی است.', 'error'); return; }
    upsertAttendance(school, {
      date: todayISO(),
      day: todayName(),
      period,
      classId,
      subject,
      records,
      staffId: user.id,
      staffName: user.fullName
    }, user);
    DB.save();
    App.render();
    toast('لیست حضور و غیاب ثبت و برای مدیر ارسال شد.', 'success');
  },

  addAnnouncement(form) {
    const school = requireSchool();
    const user = requireUser();
    if (!school || !user) return;
    const fd = formData(form);
    const title = String(fd.get('title') || '').trim();
    const body = String(fd.get('body') || '').trim();
    if (!title || !body) { toast('عنوان و متن اطلاعیه را کامل کنید.', 'error'); return; }
    school.announcements.push({
      id: uid('ann'),
      title,
      body,
      audience: fd.get('audience') === 'all' ? 'all' : 'staff',
      createdAt: new Date().toISOString(),
      authorName: user.fullName
    });
    DB.save();
    form.reset();
    App.render();
    toast('اطلاعیه منتشر شد.', 'success');
  },

  addRequest(form) {
    const school = requireSchool();
    const user = requireUser();
    if (!school || !user) return;
    const fd = formData(form);
    const text = String(fd.get('text') || '').trim();
    if (text.length < 3) { toast('توضیح درخواست را بنویسید.', 'error'); return; }
    school.requests.push({
      id: uid('req'),
      staffId: user.id,
      staffName: user.fullName,
      type: fd.get('type') || 'سایر',
      text,
      status: 'pending',
      createdAt: new Date().toISOString()
    });
    DB.save();
    form.reset();
    App.render();
    toast('درخواست برای مدیر ارسال شد.', 'success');
  }
});

Object.assign(FORMS, {
  saveSchoolInfo(form) {
    const school = requireSchool();
    if (!school) return;
    const fd = formData(form);
    const name = String(fd.get('name') || '').trim();
    const code = digitsOnly(fd.get('code'), 8);
    if (name.length < 3) { toast('نام مدرسه را کامل کنید.', 'error'); return; }
    if (!code) { toast('کد مدرسه را وارد کنید.', 'error'); return; }
    const clash = DB.schools().find((s) => s.id !== school.id && s.code === code);
    if (clash) { toast('این کد برای مدرسه دیگری ثبت شده است.', 'error'); return; }
    school.name = name;
    school.code = code;
    school.type = fd.get('type');
    school.gender = fd.get('gender');
    school.province = String(fd.get('province') || '').trim();
    school.city = String(fd.get('city') || '').trim();
    school.phone = digitsOnly(fd.get('phone'), 15);
    school.address = String(fd.get('address') || '').trim();
    DB.save();
    App.render();
    toast('اطلاعات مدرسه ذخیره شد.', 'success');
  },

  saveBellSettings(form) {
    const school = requireSchool();
    if (!school) return;
    const fd = formData(form);
    const days = fd.getAll('days');
    if (!days.length) { toast('حداقل یک روز فعال انتخاب کنید.', 'error'); return; }
    const startTime = String(fd.get('startTime') || '');
    if (!/^\d{2}:\d{2}$/.test(startTime)) { toast('ساعت شروع را درست وارد کنید.', 'error'); return; }
    const periodMinutes = Math.max(20, Math.min(150, Number(fd.get('periodMinutes')) || 90));
    const breakMinutes = Math.max(0, Math.min(60, Number(fd.get('breakMinutes')) || 0));
    const dayPeriods = {};
    days.forEach((day) => {
      dayPeriods[day] = Math.max(1, Math.min(9, Number(fd.get(`dayCount_${day}`)) || 4));
    });
    const previous = school.settings;
    school.settings = Object.assign({}, previous, {
      days,
      startTime,
      periodMinutes,
      breakMinutes,
      defaultPeriods: dayPeriods[days[0]] || 4,
      maxStudents: Math.max(1, Math.min(60, Number(fd.get('maxStudents')) || 30)),
      academicYear: String(fd.get('academicYear') || previous.academicYear),
      shift: fd.get('shift') || previous.shift,
      dayPeriods: Object.assign({}, previous.dayPeriods, dayPeriods)
    });
    let removed = 0;
    school.timetable = (school.timetable || []).filter((entry) => {
      if (!days.includes(entry.day)) { removed++; return false; }
      const limit = dayPeriods[entry.day] || school.settings.defaultPeriods;
      if (Number(entry.period) > limit) { removed++; return false; }
      return true;
    });
    DB.save();
    App.render();
    toast('تنظیمات ساعت و زنگ‌ها ذخیره شد.', 'success');
    if (removed) toast(`${fa(removed)} درس خارج از ساعت جدید از برنامه حذف شد.`, 'info', 5000);
  },

  changeManagerPin(form) {
    const school = requireSchool();
    const user = requireUser();
    if (!school || !user) return;
    const fd = formData(form);
    const oldPin = digitsOnly(fd.get('oldPin'), 8);
    const newPin = digitsOnly(fd.get('newPin'), 8);
    const newPin2 = digitsOnly(fd.get('newPin2'), 8);
    if (!pinMatches(school, user, oldPin)) { toast('کد فعلی درست نیست.', 'error'); return; }
    if (!pinValid(newPin)) { toast('کد جدید باید ۴ تا ۸ رقم باشد.', 'error'); return; }
    if (newPin !== newPin2) { toast('کد جدید و تکرار آن یکسان نیست.', 'error'); return; }
    user.pinHash = hashPin(newPin, school.id);
    DB.save();
    form.reset();
    toast('کد دسترسی مدیر تغییر کرد.', 'success');
  },

  changeStaffPin(form) {
    const school = requireSchool();
    const user = requireUser();
    if (!school || !user) return;
    const fd = formData(form);
    const oldPin = digitsOnly(fd.get('oldPin'), 8);
    const newPin = digitsOnly(fd.get('newPin'), 8);
    const newPin2 = digitsOnly(fd.get('newPin2'), 8);
    if (!pinMatches(school, user, oldPin)) { toast('کد فعلی درست نیست.', 'error'); return; }
    if (!pinValid(newPin)) { toast('کد جدید باید ۴ تا ۸ رقم باشد.', 'error'); return; }
    if (newPin !== newPin2) { toast('کد جدید و تکرار آن یکسان نیست.', 'error'); return; }
    user.pinHash = hashPin(newPin, school.id);
    DB.save();
    form.reset();
    toast('کد دسترسی شما تغییر کرد.', 'success');
  }
});

/* ------------------------------ رویدادهای سراسری ----------------------------- */

document.addEventListener('click', (event) => {
  const actionEl = event.target.closest('[data-action]');
  if (actionEl) {
    const fn = ACTIONS[actionEl.dataset.action];
    if (fn) {
      event.preventDefault();
      fn(actionEl, event);
      return;
    }
  }
  if (event.target.matches('[data-modal-backdrop]')) closeModal();
  if (event.target.id === 'bell-overlay') ACTIONS.dismissBellOverlay();
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const modal = document.getElementById('modal-root');
  if (modal && !modal.classList.contains('hidden')) closeModal();
  const bell = document.getElementById('bell-overlay');
  if (bell && !bell.classList.contains('hidden')) ACTIONS.dismissBellOverlay();
});

document.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  const fn = FORMS[form.dataset.form];
  if (fn) fn(form);
});

document.addEventListener('change', (event) => {
  const el = event.target.closest('[data-change]');
  if (!el) return;
  const fn = CHANGES[el.dataset.change];
  if (fn) fn(el, event);
});

document.addEventListener('input', (event) => {
  const el = event.target.closest('[data-input]');
  if (!el) return;
  const fn = INPUTS[el.dataset.input];
  if (fn) fn(el, event);
});

/* -------------------------------- اعلان زنگ -------------------------------- */

function showBellOverlay(school, bell, user) {
  const overlay = document.getElementById('bell-overlay');
  if (!overlay) return;
  const classNames = bell.allClasses
    ? 'همه کلاس‌های مدرسه'
    : (bell.classIds || []).map((id) => classNameById(school, id)).join(' ، ');
  const mine = staffClasses(school, user).map((c) => c.name);
  overlay.innerHTML = `
    <div class="bell-overlay-card">
      <div class="bo-head">
        <div class="bo-ico">${icon('bellSolid')}</div>
        <div>
          <h4>${esc(bell.type)} — زنگ مدرسه</h4>
          <p>${esc(classNames)}</p>
        </div>
      </div>
      ${bell.note ? `<div class="bo-note">یادداشت مدیر: ${esc(bell.note)}</div>` : ''}
      <div class="bo-meta">
        اعلام‌کننده: ${esc(bell.byName)} • ساعت ${fa(bell.time)}
        ${mine.length ? `<br>کلاس‌های شما: ${mine.map((n) => esc(n)).join(' ، ')}` : ''}
      </div>
      <div class="bo-actions">
        <button class="btn btn-gold" data-action="dismissBellOverlay">${icon('check')} متوجه شدم</button>
      </div>
    </div>`;
  overlay.classList.remove('hidden');
}

function checkNewBells() {
  if (UI.view !== 'staff') return;
  const school = Session.currentSchool();
  const user = Session.currentUser();
  if (!school || !user) return;
  const newBells = bellsForStaff(school, user).filter((bell) =>
    bell.date === todayISO() && new Date(bell.at).getTime() > UI.lastBellCheck);
  if (!newBells.length) return;
  const bell = newBells.sort((a, b) => new Date(b.at) - new Date(a.at))[0];
  UI.lastBellCheck = Date.now();
  showBellOverlay(school, bell, user);
  playBellSound();
}

/* --------------------------------- PWA ---------------------------------- */

function setupServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const isSecure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!isSecure) return;
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

function setupInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    window.deferredPWAPrompt = event;
  });
}

/* ---------------------------- به‌روزرسانی زنگ ---------------------------- */

let periodWatchKey = '';
function checkPeriodChange() {
  const school = Session.currentSchool();
  if (!school) return;
  const current = currentPeriod(school);
  const key = `${todayISO()}|${todayName()}|${current ? current.n : '-'}`;
  if (!periodWatchKey) { periodWatchKey = key; return; }
  if (key === periodWatchKey) return;
  periodWatchKey = key;
  const onOverview = UI.view === 'manager' && UI.managerTab === 'overview';
  const onTeacherNow = UI.view === 'staff' && UI.staffTab === 'now';
  if (onOverview || onTeacherNow) App.render();
}

/* ---------------------------- زمان‌های زنده ---------------------------- */

function updateLiveTimes() {
  const clock = document.querySelector('[data-live-clock]');
  if (clock) clock.textContent = fa(clockNow());
  const now = nowMin();
  document.querySelectorAll('[data-countdown-end]').forEach((el) => {
    el.textContent = fa(Math.max(0, Number(el.dataset.countdownEnd) - now));
  });
  document.querySelectorAll('[data-countdown-start]').forEach((el) => {
    el.textContent = fa(Math.max(0, Number(el.dataset.countdownStart) - now));
  });
}

/* --------------------------------- شروع --------------------------------- */

window.addEventListener('DOMContentLoaded', () => {
  DB.load();
  Session.load();
  setupServiceWorker();
  setupInstallPrompt();

  window.addEventListener('storage', (event) => {
    if (event.key !== STORE_KEY) return;
    DB.load();
    if (Session.isValid()) {
      App.render();
      setTimeout(checkNewBells, 200);
    }
  });

  document.addEventListener('click', () => ensureAudioContext(), { once: true });

  if (Session.isValid()) {
    App.enterDashboard();
  } else {
    Session.clear();
    App.go('landing');
  }

  setInterval(checkNewBells, 5000);
  setInterval(checkPeriodChange, 15000);
  setInterval(updateLiveTimes, 15000);

  window.addEventListener('error', (event) => {
    console.error('S.S.L error:', event.error || event.message);
  });
  window.addEventListener('unhandledrejection', (event) => {
    console.error('S.S.L promise error:', event.reason);
  });
});

window.SSL = { UI, App, DB, Session, ACTIONS, FORMS, CHANGES, INPUTS };
