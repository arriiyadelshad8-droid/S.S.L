/* ==========================================================================
   S.S.L — صفحه اصلی، ورود، ثبت مدرسه و درخواست حساب دبیر
   ========================================================================== */

const STRUCTURE_FACTS = [
  { value: '۳ + ۳', label: 'پایه تحصیلی: متوسطه اول (هفتم تا نهم) و متوسطه دوم (دهم تا دوازدهم)' },
  { value: '۵ روز', label: 'هفته آموزشی: شنبه تا چهارشنبه (برخی مدارس پنجشنبه نیز فعال‌اند)' },
  { value: '۴ × ۹۰', label: 'زنگ درسی ۹۰ دقیقه‌ای با ۱۵ دقیقه استراحت؛ کاملاً قابل تنظیم' },
  { value: '۲۴ تا ۳۰', label: 'دانش‌آموز در هر کلاس (میانگین رایج مدارس متوسطه)' },
  { value: '۶ تا ۱۵', label: 'کلاس در هر مدرسه، معمولاً ۲ تا ۴ شعبه از هر پایه' },
  { value: '۲۰ تا ۳۵', label: 'دبیر برای مدرسه‌ای با حدود ۳۰۰ دانش‌آموز' },
  { value: '۱۸ تا ۲۴', label: 'ساعت تدریس هفتگی هر دبیر' },
  { value: '۱۰+ نقش', label: 'مدیر، معاون‌ها، ناظم، مشاور، مربی، کتابدار، آزمایشگاه، دفتریار و سرایدار' }
];

function renderLanding() {
  return `
    <div class="hero">
      <div class="hero-bg"></div>
      <nav class="site-nav">
        <div class="container">
          <div class="brand">
            <div class="brand-mark">S.S.L</div>
            <div class="brand-text">
              <strong>سامانه هوشمند مدارس متوسطه</strong>
              <span>مدیریت نقش‌ها، برنامه هفتگی، حضور و غیاب و زنگ مدرسه</span>
            </div>
          </div>
          <div class="site-nav-actions">
            <button class="btn btn-ghost btn-sm" data-action="openLogin" data-kind="staff">${icon('teacher')} ورود دبیران</button>
            <button class="btn btn-primary btn-sm" data-action="openLogin" data-kind="manager">${icon('shield')} ورود مدیر</button>
          </div>
        </div>
      </nav>

      <div class="hero-content">
        <div class="container">
          <div class="hero-inner">
            <span class="hero-badge">${icon('sparkles')} ویژه مدارس متوسطه اول و دوم ایران</span>
            <h1>مدیریت مدرسه، به سادگی <span class="accent">یک زنگ تفریح</span></h1>
            <p class="hero-lead">
              S.S.L همه کارهای روزمره مدرسه را یک‌جا جمع کرده است: تعیین نقش و درس دبیران،
              چیدن برنامه هفتگی، حضور و غیاب کلاسی، اعلام زنگ تفریح برای کلاس‌های مشخص،
              و داشبورد «این زنگ چی دارم؟» برای دبیران. تمام اطلاعات هر مدرسه روی همین دستگاه ذخیره می‌شود.
            </p>
            <div class="hero-cta">
              <button class="btn btn-primary btn-lg" data-action="startWizard">${icon('school')} ثبت مدرسه جدید</button>
              <button class="btn btn-gold btn-lg" data-action="openLogin" data-kind="manager">${icon('shield')} ورود مدیر مدرسه</button>
            </div>
            <div class="hero-stats">
              <div class="hero-stat">${icon('users')} <span>هر تعداد <b>کلاس و دانش‌آموز</b></span></div>
              <div class="hero-stat">${icon('calendar')} <span>برنامه هفتگی <b>هر روز</b></span></div>
              <div class="hero-stat">${icon('bell')} <span>زنگ تفریح <b>انتخابی</b></span></div>
            </div>
          </div>
        </div>
      </div>
      <div class="hero-scroll">${icon('arrowLeft')} راهنمای شروع در پایین صفحه</div>
    </div>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow">امکانات سامانه</span>
          <h2>هر چیزی که یک مدرسه متوسطه نیاز دارد</h2>
          <p>طراحی‌شده برای مدیر، ناظم و دبیران؛ بدون نیاز به آموزش رایانه.</p>
        </div>
        <div class="grid g3">
          <div class="feature">
            <div class="f-ico">${icon('users')}</div>
            <h3>نقش‌ها و درس دبیران</h3>
            <p>مدیر برای هر دبیر نقش (دبیر، معاون، ناظم، مشاور و…) و درس تخصصی تعیین می‌کند. حساب دبیر فقط پس از تایید مدیر فعال می‌شود.</p>
          </div>
          <div class="feature gold">
            <div class="f-ico">${icon('calendar')}</div>
            <h3>برنامه هفتگی هوشمند</h3>
            <p>مشخص کنید در هر زنگ، کدام دبیر در کدام کلاس چه درسی دارد. سامانه تداخل برنامه را شناسایی می‌کند.</p>
          </div>
          <div class="feature sky">
            <div class="f-ico">${icon('bell')}</div>
            <h3>زنگ تفریح کلاس‌محور</h3>
            <p>فقط مدیر و ناظم زنگ می‌زنند و دقیقاً انتخاب می‌کنند زنگ برای کدام کلاس‌ها باشد. دبیر فقط اعلان و صدا را می‌بیند.</p>
          </div>
          <div class="feature">
            <div class="f-ico">${icon('clipboard')}</div>
            <h3>حضور و غیاب کلاسی</h3>
            <p>دبیر هر زنگ وضعیت حاضر، غیبت موجه و غیرموجه را ثبت می‌کند؛ مدیر و ناظم گزارش لحظه‌ای می‌بینند.</p>
          </div>
          <div class="feature gold">
            <div class="f-ico">${icon('clock')}</div>
            <h3>این زنگ چی دارم؟</h3>
            <p>دبیر با یک نگاه می‌بیند همین حالا کدام کلاس، کدام درس و چه ساعتی است؛ زنگ بعدی هم نمایش داده می‌شود.</p>
          </div>
          <div class="feature sky">
            <div class="f-ico">${icon('shield')}</div>
            <h3>اطلاعات محفوظ و آفلاین</h3>
            <p>داده‌های هر مدرسه جداگانه ذخیره می‌شود. امکان تهیه فایل پشتیبان و بازگردانی آن وجود دارد.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section section-alt">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow">ساختار واقعی مدرسه</span>
          <h2>مدرسه متوسطه ایران چه شکلی است؟</h2>
          <p>اعداد زیر بر اساس ساختار رایج مدارس متوسطه تنظیم شده و همه آن‌ها در بخش تنظیمات مدرسه قابل تغییر است.</p>
        </div>
        <div class="card structure-card">
          <div class="structure-grid">
            ${STRUCTURE_FACTS.map((f) => `
              <div class="structure-item">
                <b>${f.value}</b>
                <span>${f.label}</span>
              </div>`).join('')}
          </div>
          <p class="source-note">
            نکته: تعداد کلاس، دانش‌آموز و دبیر در مدارس مختلف متفاوت است. S.S.L هیچ عددی را اجباری نمی‌کند؛
            مدیر می‌تواند همه موارد را مطابق مدرسه خود تنظیم کند.
          </p>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow">راهنمای شروع</span>
          <h2>در سه قدم ساده مدرسه را راه‌اندازی کنید</h2>
        </div>
        <div class="grid g3">
          <div class="feature">
            <div class="f-ico">${icon('school')}</div>
            <h3>۱. مدرسه را ثبت کنید</h3>
            <p>نام مدرسه، نام مدیر، تعداد کلاس‌ها و ساعت زنگ‌ها را وارد کنید. کمتر از دو دقیقه زمان می‌برد.</p>
          </div>
          <div class="feature gold">
            <div class="f-ico">${icon('users')}</div>
            <h3>۲. دبیران را اضافه کنید</h3>
            <p>برای هر دبیر نقش، درس و کد دسترسی تعیین کنید. دبیران فقط با تایید شما وارد می‌شوند.</p>
          </div>
          <div class="feature sky">
            <div class="f-ico">${icon('calendar')}</div>
            <h3>۳. برنامه را بچینید</h3>
            <p>برای هر زنگ کلاس و دبیر را مشخص کنید؛ داشبورد دبیران بلافاصله به‌روز می‌شود.</p>
          </div>
        </div>
        <div class="hero-cta" style="justify-content:center; margin-top:2rem">
          <button class="btn btn-primary btn-lg" data-action="startWizard">${icon('plus')} شروع ثبت مدرسه</button>
        </div>
      </div>
    </section>

    <footer class="site-footer">
      <div class="container">
        <span>S.S.L — سامانه هوشمند مدیریت مدارس متوسطه ایران</span>
        <span>${icon('shield')} داده‌ها به‌صورت محلی و اختصاصی برای هر مدرسه ذخیره می‌شود.</span>
      </div>
    </footer>
    ${renderPwaFab()}`;
}

function renderPwaFab() {
  return `<button class="pwa-fab no-print" data-action="installApp" title="نصب روی دستگاه" aria-label="نصب اپلیکیشن روی دستگاه">
    ${icon('download')} <span>نصب اپلیکیشن</span>
  </button>`;
}

function schoolOptions(selectedId) {
  const schools = DB.schools();
  if (!schools.length) return '<option value="">مدرسه‌ای ثبت نشده است</option>';
  return schools.map((s) => `
    <option value="${esc(s.id)}" ${selectedId === s.id ? 'selected' : ''}>
      ${esc(s.name)} — کد ${fa(esc(s.code))}
    </option>`).join('');
}

function loginUserOptions(school, kind, selectedId) {
  if (!school) return '<option value="">ابتدا مدرسه را انتخاب کنید</option>';
  const list = (school.staff || []).filter((s) => {
    if (kind === 'manager') return s.isManager || s.kind === 'deputy';
    return !s.isManager;
  });
  if (!list.length) return '<option value="">کاربری برای این بخش ثبت نشده است</option>';
  return list.map((s) => {
    const pending = !s.isManager && s.status !== 'approved';
    return `<option value="${esc(s.id)}" ${selectedId === s.id ? 'selected' : ''} ${pending ? 'disabled' : ''}>
      ${esc(s.fullName)} — ${esc(s.role)}${pending ? ' (در انتظار تایید مدیر)' : ''}
    </option>`;
  }).join('');
}

function renderLogin() {
  const schools = DB.schools();
  const kind = UI.loginKind;
  if (!UI.loginSchoolId && schools.length) UI.loginSchoolId = schools[0].id;
  const school = DB.getSchool(UI.loginSchoolId) || schools[0] || null;
  const list = school ? (school.staff || []).filter((s) => kind === 'manager'
    ? (s.isManager || s.kind === 'deputy')
    : (!s.isManager)) : [];
  if (!UI.loginStaffId || !list.some((s) => s.id === UI.loginStaffId)) {
    UI.loginStaffId = list.length ? list[0].id : '';
  }
  const hasSchools = schools.length > 0;

  return `
    <div class="auth-shell">
      <div class="app-bar">
        <div class="container app-bar-inner">
          <div class="brand">
            <div class="brand-mark">S.S.L</div>
            <div class="brand-text"><strong>ورود به سامانه</strong><span>سامانه مدیریت مدارس متوسطه</span></div>
          </div>
          <div class="user-area">
            <button class="btn btn-ghost btn-sm" data-action="goHome">${icon('arrowRight')} صفحه اصلی</button>
          </div>
        </div>
      </div>
      <div class="auth-main">
        <div class="card auth-card">
          <h1>${icon('school', 'ico-lg')} خوش آمدید</h1>
          <p>نقش خود را انتخاب کنید تا کاربران مرتبط نمایش داده شوند.</p>

          <div class="role-pick">
            <button class="role-option ${kind === 'manager' ? 'active' : ''}" data-action="setLoginKind" data-kind="manager">
              <span class="r-ico">${icon('shield')}</span>
              <span><b>مدیریت مدرسه</b><small>مدیر، معاونان و ناظم</small></span>
            </button>
            <button class="role-option ${kind === 'staff' ? 'active' : ''}" data-action="setLoginKind" data-kind="staff">
              <span class="r-ico">${icon('teacher')}</span>
              <span><b>دبیر و کادر آموزشی</b><small>دبیران، مشاور، مربی و کتابدار</small></span>
            </button>
          </div>

          ${!hasSchools ? `
            <div class="alert alert-warn">
              ${icon('info')}
              <div>هنوز هیچ مدرسه‌ای روی این دستگاه ثبت نشده است. ابتدا مدرسه را ثبت کنید.
                <div class="mt-2 gap-row">
                  <button class="btn btn-primary btn-sm" data-action="startWizard">${icon('plus')} ثبت مدرسه جدید</button>
                </div>
              </div>
            </div>` : `
          <form class="auth-form" data-form="login">
            <div class="field">
              <label for="login-school">مدرسه <span class="req">*</span></label>
              <select id="login-school" name="schoolId" class="select" data-change="loginSchool" required>
                ${schoolOptions(school ? school.id : '')}
              </select>
            </div>
            <div class="field">
              <label for="login-user">نام کاربر <span class="req">*</span></label>
              <select id="login-user" name="staffId" class="select" required>
                ${loginUserOptions(school, kind, UI.loginStaffId)}
              </select>
              ${kind === 'staff' ? '<p class="hint">اگر نام شما در لیست نیست، ابتدا درخواست حساب دبیر ثبت کنید و منتظر تایید مدیر بمانید.</p>' : ''}
            </div>
            <div class="field">
              <label for="login-pin">کد دسترسی (PIN) <span class="req">*</span></label>
              <input id="login-pin" name="pin" type="password" inputmode="numeric" maxlength="8"
                class="input ltr" placeholder="••••" autocomplete="current-password" required />
              <p class="hint">کد دسترسی را از مدیر مدرسه بگیرید. مدیر می‌تواند آن را در بخش «دبیران و نقش‌ها» تغییر دهد.</p>
            </div>
            <button type="submit" class="btn btn-primary btn-lg btn-block">${icon('logout')} ورود به داشبورد</button>
          </form>`}

          <div class="auth-links">
            <button class="link-btn" data-action="startWizard">ثبت مدرسه جدید</button>
            <button class="link-btn" data-action="teacherRequest">درخواست حساب دبیر</button>
          </div>

          <p class="auth-foot">اطلاعات ورود و همه داده‌های مدرسه فقط روی همین مرورگر ذخیره می‌شود.</p>
        </div>
      </div>
    </div>`;
}

function renderTeacherRequest() {
  const schools = DB.schools();
  return `
    <div class="auth-shell">
      <div class="app-bar">
        <div class="container app-bar-inner">
          <div class="brand">
            <div class="brand-mark">S.S.L</div>
            <div class="brand-text"><strong>درخواست حساب دبیر</strong><span>پس از تایید مدیر فعال می‌شود</span></div>
          </div>
          <div class="user-area">
            <button class="btn btn-ghost btn-sm" data-action="openLogin" data-kind="staff">${icon('arrowRight')} بازگشت به ورود</button>
          </div>
        </div>
      </div>
      <div class="auth-main">
        <div class="card auth-card">
          <h1>${icon('userCheck', 'ico-lg')} درخواست دسترسی دبیر</h1>
          <p>مشخصات خود را وارد کنید. مدیر مدرسه درخواست شما را در پنل «دبیران و نقش‌ها» بررسی و تایید می‌کند.</p>
          ${schools.length ? `
          <form class="auth-form mt-3" data-form="teacherRequest">
            <div class="field">
              <label>مدرسه <span class="req">*</span></label>
              <select name="schoolId" class="select" required>${schoolOptions(UI.loginSchoolId)}</select>
            </div>
            <div class="field">
              <label>نام و نام خانوادگی <span class="req">*</span></label>
              <input name="fullName" class="input" placeholder="مثلاً: رضا محمدی" required maxlength="60" />
            </div>
            <div class="field">
              <label>درس تخصصی <span class="req">*</span></label>
              <input name="subject" class="input" list="subject-list" placeholder="مثلاً: ریاضی" required maxlength="40" />
              <datalist id="subject-list">${SUBJECT_SUGGESTIONS.map((s) => `<option value="${esc(s)}"></option>`).join('')}</datalist>
            </div>
            <div class="form-grid">
              <div class="field">
                <label>شماره همراه</label>
                <input name="phone" class="input ltr" inputmode="numeric" maxlength="11" placeholder="09121234567" />
              </div>
              <div class="field">
                <label>کد دسترسی دلخواه (۴ تا ۸ رقم) <span class="req">*</span></label>
                <input name="pin" class="input ltr" type="password" inputmode="numeric" maxlength="8" required placeholder="••••" />
              </div>
            </div>
            <div class="field">
              <label>توضیح برای مدیر (اختیاری)</label>
              <textarea name="note" class="textarea" maxlength="200" placeholder="مثلاً: دبیر ریاضی پایه نهم هستم."></textarea>
            </div>
            <div class="alert alert-info">${icon('info')}<div>پس از ارسال، حساب شما در وضعیت «در انتظار تایید» قرار می‌گیرد و تا تایید مدیر امکان ورود ندارید.</div></div>
            <button class="btn btn-primary btn-lg btn-block" type="submit">${icon('userCheck')} ارسال درخواست</button>
          </form>` : `
            <div class="alert alert-warn mt-3">${icon('warning')}<div>هنوز مدرسه‌ای ثبت نشده است. ابتدا مدیر مدرسه باید مدرسه را ثبت کند.</div></div>
            <button class="btn btn-primary btn-block mt-3" data-action="startWizard">${icon('plus')} ثبت مدرسه</button>`}
        </div>
      </div>
    </div>`;
}

/* ------------------------------ ویزارد مدرسه ------------------------------ */

function wizardData() {
  if (!UI.wizard.data) {
    UI.wizard.data = {
      code: '', name: '', type: 'متوسطه اول (دولتی)', gender: 'پسرانه', province: '', city: '', address: '', phone: '',
      level: 'متوسطه اول', branch: 'علوم تجربی',
      counts: { 'هفتم': 2, 'هشتم': 2, 'نهم': 2, 'دهم': 0, 'یازدهم': 0, 'دوازدهم': 0 },
      customNames: '',
      managerName: '', managerPhone: '', pin: '', pin2: '',
      academicYear: '۱۴۰۴ - ۱۴۰۵', shift: 'صبح', startTime: '07:30', periodMinutes: 90, breakMinutes: 15,
      days: [...DEFAULT_DAYS], defaultPeriods: 4
    };
  }
  return UI.wizard.data;
}

function renderWizard() {
  const data = wizardData();
  const step = UI.wizard.step;
  const steps = [
    { n: 1, label: 'اطلاعات مدرسه' },
    { n: 2, label: 'حساب مدیر' },
    { n: 3, label: 'کلاس‌ها و زنگ‌ها' },
    { n: 4, label: 'بازبینی و ثبت' }
  ];
  return `
    <div class="auth-shell">
      <div class="app-bar">
        <div class="container app-bar-inner">
          <div class="brand">
            <div class="brand-mark">S.S.L</div>
            <div class="brand-text"><strong>ثبت مدرسه جدید</strong><span>مرحله ${fa(step)} از ۴</span></div>
          </div>
          <div class="user-area">
            <button class="btn btn-ghost btn-sm" data-action="goHome">${icon('x')} انصراف</button>
          </div>
        </div>
      </div>
      <div class="auth-main">
        <div class="wizard-card">
          <div class="stepper">
            ${steps.map((s) => `
              <div class="step ${s.n === step ? 'active' : ''} ${s.n < step ? 'done' : ''}">
                <span class="num">${s.n < step ? '✓' : fa(s.n)}</span>
                <span>${s.label}</span>
              </div>`).join('')}
          </div>
          <div class="card card-pad">
            ${step === 1 ? wizardStep1(data) : ''}
            ${step === 2 ? wizardStep2(data) : ''}
            ${step === 3 ? wizardStep3(data) : ''}
            ${step === 4 ? wizardStep4(data) : ''}
          </div>
        </div>
      </div>
    </div>`;
}

function wizardStep1(d) {
  return `
    <form data-form="wizard1">
      <div class="card-head"><div><h3>۱. اطلاعات مدرسه</h3><p>این اطلاعات در سربرگ داشبورد و کارت دبیران نمایش داده می‌شود.</p></div></div>
      <div class="form-grid">
        <div class="field full">
          <label>نام مدرسه <span class="req">*</span></label>
          <input name="name" class="input" value="${esc(d.name)}" placeholder="مثلاً: دبیرستان شهید بهشتی" required maxlength="70" />
        </div>
        <div class="field">
          <label>نوع مدرسه <span class="req">*</span></label>
          <select name="type" class="select">
            ${SCHOOL_TYPES.map((t) => `<option value="${esc(t)}" ${d.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>جنسیت دانش‌آموزان</label>
          <select name="gender" class="select">
            <option value="پسرانه" ${d.gender === 'پسرانه' ? 'selected' : ''}>پسرانه</option>
            <option value="دخترانه" ${d.gender === 'دخترانه' ? 'selected' : ''}>دخترانه</option>
          </select>
        </div>
        <div class="field">
          <label>استان</label>
          <input name="province" class="input" value="${esc(d.province)}" placeholder="مثلاً: تهران" maxlength="30" />
        </div>
        <div class="field">
          <label>شهر</label>
          <input name="city" class="input" value="${esc(d.city)}" placeholder="مثلاً: تهران" maxlength="30" />
        </div>
        <div class="field">
          <label>تلفن مدرسه</label>
          <input name="phone" class="input ltr" inputmode="numeric" value="${esc(d.phone)}" placeholder="02144556677" maxlength="15" />
        </div>
        <div class="field">
          <label>کد مدرسه (برای شناسایی مدرسه)</label>
          <input name="code" class="input ltr" inputmode="numeric" value="${esc(d.code || '')}" placeholder="۶ رقمی" maxlength="8" />
          <p class="hint">اگر خالی بماند، سامانه یک کد تصادفی می‌سازد.</p>
        </div>
        <div class="field full">
          <label>نشانی مدرسه</label>
          <input name="address" class="input" value="${esc(d.address)}" placeholder="خیابان، کوچه، پلاک" maxlength="120" />
        </div>
      </div>
      <div class="wizard-actions">
        <span></span>
        <button class="btn btn-primary btn-lg" type="submit">ادامه ${icon('arrowLeft')}</button>
      </div>
    </form>`;
}

function wizardStep2(d) {
  return `
    <form data-form="wizard2">
      <div class="card-head"><div><h3>۲. حساب مدیر مدرسه</h3><p>با این کد دسترسی وارد پنل مدیریت می‌شوید. آن را در جای امنی نگه دارید.</p></div></div>
      <div class="form-grid">
        <div class="field full">
          <label>نام و نام خانوادگی مدیر <span class="req">*</span></label>
          <input name="managerName" class="input" value="${esc(d.managerName)}" placeholder="مثلاً: مهدی کریمی" required maxlength="60" />
        </div>
        <div class="field">
          <label>کد دسترسی (۴ تا ۸ رقم) <span class="req">*</span></label>
          <input name="pin" class="input ltr" type="password" inputmode="numeric" required maxlength="8" placeholder="••••" />
        </div>
        <div class="field">
          <label>تکرار کد دسترسی <span class="req">*</span></label>
          <input name="pin2" class="input ltr" type="password" inputmode="numeric" required maxlength="8" placeholder="••••" />
        </div>
        <div class="field full">
          <label>شماره همراه مدیر</label>
          <input name="managerPhone" class="input ltr" inputmode="numeric" value="${esc(d.managerPhone)}" placeholder="09121234567" maxlength="11" />
        </div>
        <div class="field full">
          <p class="hint">توصیه: از کدهای ساده مثل ۱۲۳۴ فقط در نسخه آزمایشی استفاده کنید. کد را بعداً در تنظیمات مدرسه هم می‌توانید تغییر دهید.</p>
        </div>
      </div>
      <div class="wizard-actions">
        <button class="btn btn-ghost" type="button" data-action="wizardBack">${icon('arrowRight')} مرحله قبل</button>
        <button class="btn btn-primary btn-lg" type="submit">ادامه ${icon('arrowLeft')}</button>
      </div>
    </form>`;
}

function wizardStep3(d) {
  const grades = d.level === 'متوسطه دوم' ? GRADES_UPPER : GRADES_LOWER;
  const start = timeToMin(d.startTime || '07:30');
  const preview = [];
  const count = Math.max(1, Math.min(9, Number(d.defaultPeriods) || 4));
  for (let i = 0; i < count; i++) {
    const from = start + i * ((Number(d.periodMinutes) || 90) + (Number(d.breakMinutes) || 0));
    preview.push(`زنگ ${fa(i + 1)}: ${fa(minToTime(from))}–${fa(minToTime(from + (Number(d.periodMinutes) || 90)))}`);
  }
  return `
    <form data-form="wizard3">
      <div class="card-head"><div><h3>۳. کلاس‌ها و ساعت زنگ‌ها</h3><p>تعداد کلاس هر پایه را مشخص کنید؛ نام‌ها به‌صورت خودکار ساخته می‌شوند.</p></div></div>
      <div class="form-grid">
        <div class="field">
          <label>مقطع</label>
          <select name="level" class="select" data-change="wizardLevel">
            <option value="متوسطه اول" ${d.level === 'متوسطه اول' ? 'selected' : ''}>متوسطه اول (هفتم، هشتم، نهم)</option>
            <option value="متوسطه دوم" ${d.level === 'متوسطه دوم' ? 'selected' : ''}>متوسطه دوم (دهم، یازدهم، دوازدهم)</option>
          </select>
        </div>
        <div class="field">
          <label>رشته (برای متوسطه دوم)</label>
          <select name="branch" class="select" ${d.level === 'متوسطه دوم' ? '' : 'disabled'}>
            ${BRANCHES.map((b) => `<option value="${esc(b)}" ${d.branch === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>سال تحصیلی</label>
          <input name="academicYear" class="input" value="${esc(d.academicYear)}" maxlength="20" />
        </div>
        <div class="field">
          <label>نوبت مدرسه</label>
          <select name="shift" class="select">
            <option value="صبح" ${d.shift === 'صبح' ? 'selected' : ''}>صبح</option>
            <option value="بعدازظهر" ${d.shift === 'بعدازظهر' ? 'selected' : ''}>بعدازظهر</option>
            <option value="دونوبت" ${d.shift === 'دونوبت' ? 'selected' : ''}>دونوبت</option>
          </select>
        </div>
      </div>

      <div class="panel mt-3">
        <b class="small">تعداد کلاس در هر پایه</b>
        <p class="hint">اگر مدرسه شما از هر پایه ۳ کلاس دارد، عدد ۳ را وارد کنید. برای پایه‌ای که ندارید، صفر بگذارید.</p>
        ${grades.map((g) => `
          <div class="grade-row">
            <span class="grade-name">پایه ${g}</span>
            <input type="number" name="count_${g}" min="0" max="6" value="${Number(d.counts[g]) || 0}" class="input ltr" style="max-width:90px" data-change="wizardCount" data-grade="${g}" />
            <span class="hint" data-section-preview="${g}">${Number(d.counts[g]) ? `شعبه‌ها: ${SECTIONS.slice(0, Math.max(0, Math.min(6, Number(d.counts[g]) || 0))).map((s) => `${g}/${s}`).join(' ، ')}` : '—'}</span>
          </div>`).join('')}
        <div class="field mt-2">
          <label>کلاس‌های دلخواه (اختیاری)</label>
          <input name="customNames" class="input" value="${esc(d.customNames)}" placeholder="مثلاً: دهم/ریاضی۱ ، یازدهم/تجربی۲" maxlength="180" />
          <p class="hint">نام‌ها را با ویرگول جدا کنید. برای کلاس‌های هنرستان یا رشته‌های خاص مناسب است.</p>
        </div>
      </div>

      <div class="panel mt-3">
        <b class="small">ساعت زنگ‌ها</b>
        <div class="form-grid mt-2">
          <div class="field">
            <label>ساعت شروع مدرسه</label>
            <input type="time" name="startTime" class="input ltr" value="${esc(d.startTime)}" data-change="wizardMeta" />
          </div>
          <div class="field">
            <label>مدت هر زنگ (دقیقه)</label>
            <input type="number" name="periodMinutes" class="input ltr" min="20" max="150" value="${Number(d.periodMinutes) || 90}" data-change="wizardMeta" />
          </div>
          <div class="field">
            <label>استراحت بین زنگ‌ها (دقیقه)</label>
            <input type="number" name="breakMinutes" class="input ltr" min="0" max="60" value="${Number(d.breakMinutes) || 15}" data-change="wizardMeta" />
          </div>
          <div class="field">
            <label>تعداد زنگ در روز</label>
            <input type="number" name="defaultPeriods" class="input ltr" min="1" max="9" value="${Number(d.defaultPeriods) || 4}" data-change="wizardMeta" />
          </div>
        </div>
        <div class="period-preview">
          ${preview.map((p) => `<span class="period-pill">${p}</span>`).join('')}
        </div>
      </div>

      <div class="panel mt-3">
        <b class="small">روزهای فعال مدرسه</b>
        <div class="check-row mt-2">
          ${DAYS.map((day) => `
            <label class="check">
              <input type="checkbox" name="days" value="${esc(day)}" ${d.days.includes(day) ? 'checked' : ''} />
              <span>${day}</span>
            </label>`).join('')}
        </div>
        <p class="hint mt-1">پیش‌فرض: شنبه تا چهارشنبه. تعداد زنگ هر روز را بعداً در تنظیمات مدرسه می‌توانید جداگانه تغییر دهید.</p>
      </div>

      <div class="wizard-actions">
        <button class="btn btn-ghost" type="button" data-action="wizardBack">${icon('arrowRight')} مرحله قبل</button>
        <button class="btn btn-primary btn-lg" type="submit">ادامه ${icon('arrowLeft')}</button>
      </div>
    </form>`;
}

function wizardStep4(d) {
  const classes = generateClasses({
    counts: d.counts, level: d.level, branch: d.branch,
    customNames: String(d.customNames || '').split(/[،,]/).map((s) => s.trim()).filter(Boolean)
  });
  const periods = periodsForDay({ settings: {
    startTime: d.startTime, periodMinutes: d.periodMinutes,
    breakMinutes: d.breakMinutes, defaultPeriods: d.defaultPeriods, dayPeriods: {}
  } }, 'شنبه');
  return `
    <form data-form="wizard4">
      <div class="card-head"><div><h3>۴. بازبینی و ثبت نهایی</h3><p>اطلاعات را کنترل کنید؛ بعد از ثبت می‌توانید همه را در تنظیمات تغییر دهید.</p></div></div>
      <div class="summary-list">
        <div class="summary-row"><span>نام مدرسه</span><b>${esc(d.name)}</b></div>
        <div class="summary-row"><span>نوع و جنسیت</span><b>${esc(d.type)} • ${esc(d.gender)}</b></div>
        <div class="summary-row"><span>شهر / استان</span><b>${esc([d.city, d.province].filter(Boolean).join('، ') || '—')}</b></div>
        <div class="summary-row"><span>مدیر مدرسه</span><b>${esc(d.managerName)}</b></div>
        <div class="summary-row"><span>کلاس‌ها (${fa(classes.length)} کلاس)</span><b>${classes.map((c) => esc(c.name)).join(' ، ') || '—'}</b></div>
        <div class="summary-row"><span>ساعت شروع</span><b class="ltr">${fa(d.startTime)}</b></div>
        <div class="summary-row"><span>زنگ‌های روز</span><b>${periods.map((p) => `${p.label} (${p.range})`).join(' • ')}</b></div>
        <div class="summary-row"><span>روزهای فعال</span><b>${d.days.join(' ، ')}</b></div>
      </div>
      <div class="alert alert-info mt-3">${icon('info')}<div>با ثبت مدرسه، فقط حساب مدیر ساخته می‌شود و لیست دبیران و برنامه هفتگی خالی می‌ماند. خودتان دبیران را اضافه کرده و برنامه را بچینید.</div></div>
      <div class="wizard-actions">
        <button class="btn btn-ghost" type="button" data-action="wizardBack">${icon('arrowRight')} مرحله قبل</button>
        <button class="btn btn-primary btn-lg" type="submit">${icon('check')} ثبت مدرسه و ورود</button>
      </div>
    </form>`;
}

function createSchoolFromWizard(d) {
  const code = digitsOnly(d.code, 8) || String(Math.floor(100000 + Math.random() * 899999));
  if (DB.findSchoolByCode(code)) {
    throw new Error('این کد مدرسه قبلاً استفاده شده است. کد دیگری وارد کنید.');
  }
  const school = createSchool({
    name: d.name.trim(),
    code,
    type: d.type,
    gender: d.gender,
    province: d.province,
    city: d.city,
    address: d.address,
    phone: digitsOnly(d.phone, 15)
  });
  school.settings.academicYear = d.academicYear || '۱۴۰۴ - ۱۴۰۵';
  school.settings.shift = d.shift || 'صبح';
  school.settings.startTime = d.startTime || '07:30';
  school.settings.periodMinutes = Number(d.periodMinutes) || 90;
  school.settings.breakMinutes = Number(d.breakMinutes) || 15;
  school.settings.defaultPeriods = Number(d.defaultPeriods) || 4;
  school.settings.days = (d.days && d.days.length) ? [...d.days] : [...DEFAULT_DAYS];
  school.settings.level = d.level;
  const dayPeriods = {};
  school.settings.days.forEach((day) => { dayPeriods[day] = Number(d.defaultPeriods) || 4; });
  if (d.days.includes('پنجشنبه')) dayPeriods['پنجشنبه'] = Math.max(1, (Number(d.defaultPeriods) || 4) - 1);
  school.settings.dayPeriods = dayPeriods;
  school.classes = generateClasses({
    counts: d.counts, level: d.level, branch: d.branch,
    customNames: String(d.customNames || '').split(/[،,]/).map((s) => s.trim()).filter(Boolean)
  });
  if (!school.classes.length) {
    throw new Error('حداقل یک کلاس ثبت کنید تا مدرسه ساخته شود.');
  }
  const manager = createStaff(school, {
    fullName: d.managerName.trim(),
    role: 'مدیر مدرسه',
    isManager: true,
    phone: d.managerPhone,
    pin: d.pin,
    status: 'approved'
  });
  school.staff = [manager];
  DB.addSchool(school);
  return { school, manager };
}
