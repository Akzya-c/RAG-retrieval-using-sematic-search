// ============================================================
//  STATE
// ============================================================
let currentUser = null;       // { id, name, role, subject, designation }
let currentUnit = 1;
let hodTab = 'progress';
let hodStaffList = [];
let cachedStaffData = null;   // last loaded /me or /staff/:id payload

// ============================================================
//  TOAST / ALERT HELPERS  (replace blocking alert() with toasts)
// ============================================================
function toast(message, type = 'info') {
  let stack = document.getElementById('toastStack');
  if (!stack) {
    stack = document.createElement('div');
    stack.id = 'toastStack';
    stack.className = 'toast-stack';
    document.body.appendChild(stack);
  }
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

function esc(str) {
  if (!str) return '';
  return String(str).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
}

// ============================================================
//  BOOTSTRAP — restore session on page load
// ============================================================
window.addEventListener('DOMContentLoaded', async () => {
  const token = API.getToken();
  if (!token) { showLogin(); return; }

  try {
    const user = await API.get('/auth/me');
    currentUser = user;
    enterApp();
  } catch (err) {
    API.clearToken();
    showLogin();
  }

  document.getElementById('notifModal').addEventListener('click', function (e) {
    if (e.target === this) closeNotifModal();
  });
  document.addEventListener('click', function (e) {
    const panel = document.getElementById('notifPanel');
    const wrap = document.querySelector('.notification-wrap');
    if (panel && wrap && !wrap.contains(e.target)) panel.classList.remove('open');
  });
});

function showLogin() {
  document.getElementById('loginPage').style.display = 'block';
  document.getElementById('mainApp').style.display = 'none';
}

// ============================================================
//  LOGIN / LOGOUT
// ============================================================
async function login(role) {
  const errEl = document.getElementById('loginError');
  errEl.textContent = '';

  let userId, password;
  if (role === 'staff') {
    userId = document.getElementById('staffSelect').value;
    password = document.getElementById('staffPassword').value;
  } else {
    userId = document.getElementById('hodRoleSelect').value;
    password = document.getElementById('hodPassword').value;
  }

  if (!password) {
    errEl.textContent = 'Please enter your password.';
    return;
  }

  try {
    const result = await API.post('/auth/login', { userId, password });
    API.setToken(result.token);
    currentUser = result.user;
    enterApp();
  } catch (err) {
    errEl.textContent = err.message;
  }
}

async function logout() {
  try { await API.post('/auth/logout'); } catch (_) { /* ignore */ }
  API.clearToken();
  currentUser = null;
  document.getElementById('staffPassword').value = '';
  document.getElementById('hodPassword').value = '';
  document.getElementById('loginError').textContent = '';
  document.getElementById('notifPanel').classList.remove('open');
  showLogin();
}

function enterApp() {
  document.getElementById('loginPage').style.display = 'none';
  document.getElementById('mainApp').style.display = 'block';
  document.getElementById('userNameDisplay').textContent = currentUser.name;
  document.getElementById('roleLabel').textContent =
    currentUser.role === 'staff' ? 'Faculty' : currentUser.role === 'hod' ? 'Head of Department' : 'Principal';

  const isStaff = currentUser.role === 'staff';
  document.getElementById('staffView').style.display = isStaff ? 'block' : 'none';
  document.getElementById('hodView').style.display = isStaff ? 'none' : 'block';
  document.getElementById('sendNotifBtn').style.display = isStaff ? 'none' : 'block';

  if (isStaff) {
    document.getElementById('subjectSelect').innerHTML =
      `<option value="${esc(currentUser.subject)}">${esc(currentUser.subject)}</option>`;
    changeUnit(1);
  } else {
    loadHodStaffList();
  }

  loadNotifsUI();
}

// ============================================================
//  STAFF VIEW
// ============================================================
async function changeUnit(u) {
  currentUnit = u;
  document.querySelectorAll('#unitNav button').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.unit, 10) === u);
  });
  document.getElementById('unitLabel').textContent = `Unit ${u} (CO${u})`;
  await loadAndRenderOwnData();
}

async function loadAndRenderOwnData() {
  const container = document.getElementById('lessonPlanContainer');
  container.innerHTML = '<p class="loading-text">Loading lesson plan…</p>';
  try {
    const data = await API.get('/lesson-data/me');
    cachedStaffData = data;
    renderLessonPlan(data);
    updateProgressBars(data);
  } catch (err) {
    container.innerHTML = `<p class="loading-text">${esc(err.message)}</p>`;
    toast(err.message, 'error');
  }
}

function renderLessonPlan(data) {
  const container = document.getElementById('lessonPlanContainer');
  const unit = data.units[currentUnit];
  if (!unit) { container.innerHTML = '<p class="loading-text">No data found for this unit.</p>'; return; }

  let html = `<div class="unit-table-wrap"><h3>Unit ${currentUnit} (CO${currentUnit}) — Complete Lesson Plan</h3>`;

  // THEORY
  html += `<h4>Theory (9 Hours)</h4><table><thead><tr>
              <th>Planned Date</th><th>Topic</th><th>Execution Date</th><th>Deviation Reason</th><th>Resources</th><th>Status</th>
            </tr></thead><tbody>`;
  unit.theoryRows.forEach(row => {
    const hasDev = row.executionDate && row.date !== row.executionDate;
    const hasReason = row.deviationReason && row.deviationReason.trim() !== '';
    let rowClass = 'row-ok';
    if (hasDev && !hasReason) rowClass = 'row-deviation';
    else if (hasDev && hasReason) rowClass = 'row-deviation-resolved';
    const disabledAttr = (!row.completed && hasDev && !hasReason) ? 'disabled' : '';

    html += `<tr class="${rowClass}">
                <td><input class="table-input date-input" type="date" value="${row.date}" onchange="updateTheory('${row.id}','date',this.value)"></td>
                <td><input class="table-input" type="text" value="${esc(row.topic)}" onchange="updateTheory('${row.id}','topic',this.value)"></td>
                <td><input class="table-input date-input" type="date" value="${row.executionDate || ''}" onchange="updateTheory('${row.id}','executionDate',this.value)"></td>
                <td><input class="table-input" type="text" placeholder="Required if date differs" value="${esc(row.deviationReason)}" onchange="updateTheory('${row.id}','deviationReason',this.value)"></td>
                <td><input class="table-input" type="text" placeholder="Resources" value="${esc(row.resources)}" onchange="updateTheory('${row.id}','resources',this.value)"></td>
                <td><button class="tick-btn ${row.completed ? 'completed' : ''}" onclick="toggleTheory('${row.id}')" ${disabledAttr}>${row.completed ? 'Completed' : 'Mark Complete'}</button></td>
              </tr>`;
  });
  html += `</tbody></table>`;

  // PEDAGOGY
  html += `<h4>Pedagogy</h4><table><thead><tr>
              <th>Method</th><th>Proof Image</th><th>Notes</th>
            </tr></thead><tbody>`;
  unit.pedagogyRows.forEach(row => {
    const imgHtml = row.proofImage
      ? `<br><img src="${esc(row.proofImage)}" class="pedagogy-img" onclick="window.open(this.src)">`
      : '';
    html += `<tr class="row-pedagogy">
                <td><input class="table-input" type="text" value="${esc(row.method)}" onchange="updatePedagogy('${row.id}','method',this.value)"></td>
                <td>
                  <input type="file" accept="image/*" onchange="uploadPedagogy('${row.id}',this)">
                  ${imgHtml}
                </td>
                <td><textarea class="table-input" rows="2" onchange="updatePedagogy('${row.id}','notes',this.value)">${esc(row.notes)}</textarea></td>
              </tr>`;
  });
  html += `</tbody></table>`;

  // LAB
  html += `<h4>Laboratory Exercises</h4><table><thead><tr>
              <th>Exercise</th><th>Date</th><th>Status</th>
            </tr></thead><tbody>`;
  unit.labRows.forEach(row => {
    html += `<tr class="row-lab">
                <td><input class="table-input" type="text" value="${esc(row.exercise)}" onchange="updateLab('${row.id}','exercise',this.value)"></td>
                <td><input class="table-input date-input" type="date" value="${row.date}" onchange="updateLab('${row.id}','date',this.value)"></td>
                <td><button class="tick-btn ${row.completed ? 'completed' : ''}" onclick="toggleLab('${row.id}')">${row.completed ? 'Completed' : 'Mark Complete'}</button></td>
              </tr>`;
  });
  html += `</tbody></table></div>`;

  container.innerHTML = html;
}

function updateProgressBars(data) {
  const unit = data.units[currentUnit];
  const unitPct = unit ? unit.progress.pct : 0;
  document.getElementById('unitBar').style.width = unitPct + '%';
  document.getElementById('unitPercent').textContent = unitPct + '%';
  setBarColor('unitBar', unitPct);

  const overallPct = data.overallProgress.pct;
  document.getElementById('overallBar').style.width = overallPct + '%';
  document.getElementById('overallPercent').textContent = overallPct + '%';
  setBarColor('overallBar', overallPct);
}

function setBarColor(id, pct) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('green', 'yellow', 'red', 'purple');
  if (pct >= 70) el.classList.add('green');
  else if (pct >= 40) el.classList.add('yellow');
  else el.classList.add('red');
}

// ---- update/toggle handlers (staff) ----
async function updateTheory(id, field, value) {
  try {
    await API.put(`/lesson-data/theory/${encodeURIComponent(id)}`, { field, value });
    await loadAndRenderOwnData();
  } catch (err) { toast(err.message, 'error'); await loadAndRenderOwnData(); }
}

async function toggleTheory(id) {
  try {
    await API.post(`/lesson-data/theory/${encodeURIComponent(id)}/toggle-complete`);
    await loadAndRenderOwnData();
  } catch (err) { toast(err.message, 'error'); }
}

async function updatePedagogy(id, field, value) {
  try {
    await API.put(`/lesson-data/pedagogy/${encodeURIComponent(id)}`, { field, value });
  } catch (err) { toast(err.message, 'error'); }
}

async function uploadPedagogy(id, inputEl) {
  const file = inputEl.files[0];
  if (!file) return;
  const formData = new FormData();
  formData.append('image', file);
  try {
    await API.postForm(`/uploads/pedagogy/${encodeURIComponent(id)}`, formData);
    await loadAndRenderOwnData();
  } catch (err) { toast(err.message, 'error'); }
}

async function updateLab(id, field, value) {
  try {
    await API.put(`/lesson-data/lab/${encodeURIComponent(id)}`, { field, value });
  } catch (err) { toast(err.message, 'error'); }
}

async function toggleLab(id) {
  try {
    await API.post(`/lesson-data/lab/${encodeURIComponent(id)}/toggle-complete`);
    await loadAndRenderOwnData();
  } catch (err) { toast(err.message, 'error'); }
}

// ============================================================
//  HOD / PRINCIPAL VIEW
// ============================================================
async function loadHodStaffList() {
  try {
    hodStaffList = await API.get('/lesson-data/staff-list');
    const sel = document.getElementById('hodStaffSelect');
    sel.innerHTML = '<option value="">— Choose a faculty member —</option>' +
      hodStaffList.map(s => `<option value="${s.id}">${esc(s.name)} — ${esc(s.subject)}</option>`).join('');

    const notifySel = document.getElementById('notifyStaffSelect');
    notifySel.innerHTML = '<option value="all">All Faculty</option>' +
      hodStaffList.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('');

    hodLoadStaff();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function hodLoadStaff() {
  if (hodTab === 'progress') loadHodProgress();
  else loadHodDeviation();
}

function switchHodTab(tab) {
  hodTab = tab;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.getElementById('hodProgressContainer').style.display = tab === 'progress' ? 'block' : 'none';
  document.getElementById('hodDeviationContainer').style.display = tab === 'deviation' ? 'block' : 'none';
  hodLoadStaff();
}

async function loadHodProgress() {
  const sel = document.getElementById('hodStaffSelect');
  const staffId = sel.value;
  const container = document.getElementById('hodProgressContainer');
  if (!staffId) {
    container.innerHTML = '<p class="loading-text">Select a faculty member to view progress.</p>';
    return;
  }
  container.innerHTML = '<p class="loading-text">Loading…</p>';
  try {
    const data = await API.get(`/lesson-data/staff/${staffId}`);
    const overall = data.overallProgress.pct;

    const unitStats = Object.keys(data.units).sort((a, b) => a - b).map(u => ({
      unit: u, ...data.units[u].progress
    }));

    let html = `<div class="unit-table-wrap" style="padding:0 0 16px 0;">
                  <h3>${esc(data.staff.name)} — ${esc(data.subject)}</h3>
                  <div style="padding:16px 22px;">
                    <div class="label-row"><span>Overall Progress</span><span>${overall}%</span></div>
                    <div class="bar-track"><div class="bar-fill ${overall >= 70 ? 'green' : overall >= 40 ? 'yellow' : 'red'}" style="width:${overall}%;">${overall}%</div></div>
                  </div>
                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:14px;padding:0 22px 16px;">
                    ${unitStats.map(s => `
                      <div style="background:var(--bg);border-radius:4px;padding:12px 16px;text-align:center;">
                        <div style="font-weight:700;font-size:1.1rem;color:var(--navy-dark);">CO${s.unit}</div>
                        <div class="bar-track" style="height:18px;margin:6px 0;"><div class="bar-fill ${s.pct >= 70 ? 'green' : s.pct >= 40 ? 'yellow' : 'red'}" style="width:${s.pct}%;height:18px;font-size:0.6rem;">${s.pct}%</div></div>
                        <div style="font-size:0.72rem;color:var(--muted);">${s.done}/${s.total}</div>
                      </div>
                    `).join('')}
                  </div>
                  <div style="padding:0 22px 8px;"><strong>Pedagogy Evidence</strong>
                    <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:8px;">`;
    Object.keys(data.units).forEach(u => {
      data.units[u].pedagogyRows.forEach(p => {
        if (p.proofImage) {
          html += `<div style="text-align:center;">
                      <img src="${esc(p.proofImage)}" class="pedagogy-img" style="max-width:76px;max-height:76px;" onclick="window.open(this.src)">
                      <br><small style="font-size:0.62rem;color:var(--muted);">CO${u}</small>
                    </div>`;
        }
      });
    });
    html += `</div></div></div>`;
    container.innerHTML = html;
  } catch (err) {
    container.innerHTML = `<p class="loading-text">${esc(err.message)}</p>`;
  }
}

async function loadHodDeviation() {
  const container = document.getElementById('hodDeviationContainer');
  container.innerHTML = '<p class="loading-text">Loading deviation report…</p>';
  try {
    const { deviations, summary } = await API.get('/lesson-data/deviations');

    let html = `<div class="deviation-report-wrap">
                  <h3>Deviation Report</h3>
                  <div class="dev-stat-cards">
                    <div class="dev-stat-card critical"><div class="num">${summary.unresolved}</div><div class="lbl">Unresolved</div></div>
                    <div class="dev-stat-card resolved"><div class="num">${summary.resolved}</div><div class="lbl">Resolved</div></div>
                    <div class="dev-stat-card ontrack"><div class="num">${summary.total}</div><div class="lbl">Total Deviations</div></div>
                  </div>
                  <div class="filter-bar">
                    <select id="devFilterStaff" onchange="applyDevFilter()"><option value="">All Faculty</option>
                      ${hodStaffList.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}
                    </select>
                    <input type="date" id="devFilterFrom" onchange="applyDevFilter()">
                    <input type="date" id="devFilterTo" onchange="applyDevFilter()">
                    <button class="btn btn-outline" onclick="exportDevCSV()">Export CSV</button>
                  </div>
                  <div id="devTableWrap" style="padding:0 22px 16px;overflow-x:auto;">`;
    html += renderDevTable(deviations);
    html += `</div></div>`;
    container.innerHTML = html;
  } catch (err) {
    container.innerHTML = `<p class="loading-text">${esc(err.message)}</p>`;
  }
}

function renderDevTable(deviations) {
  if (deviations.length === 0) {
    return `<p class="loading-text">No deviations found. All classes are on schedule.</p>`;
  }
  let html = `<table><thead><tr>
                <th>Faculty</th><th>Subject</th><th>Unit</th><th>Topic</th>
                <th>Planned</th><th>Executed</th><th>Reason</th><th>Status</th>
              </tr></thead><tbody>`;
  deviations.forEach(d => {
    const isResolved = d.reason && d.reason.trim() !== 'Not provided';
    const rowColor = isResolved ? 'row-deviation-resolved' : 'row-deviation';
    html += `<tr class="${rowColor}">
                <td>${esc(d.staff)}</td>
                <td>${esc(d.subject)}</td>
                <td>CO${d.unit}</td>
                <td>${esc(String(d.topic).substring(0, 40))}</td>
                <td>${d.planned}</td>
                <td>${d.executed}</td>
                <td>${esc(d.reason)}</td>
                <td>${d.completed ? 'Completed' : 'Pending'}</td>
              </tr>`;
  });
  html += `</tbody></table>`;
  return html;
}

async function applyDevFilter() {
  const staffFilter = document.getElementById('devFilterStaff').value;
  const from = document.getElementById('devFilterFrom').value;
  const to = document.getElementById('devFilterTo').value;
  const params = new URLSearchParams();
  if (staffFilter) params.set('staffId', staffFilter);
  if (from) params.set('from', from);
  if (to) params.set('to', to);

  try {
    const { deviations } = await API.get(`/lesson-data/deviations?${params.toString()}`);
    document.getElementById('devTableWrap').innerHTML = renderDevTable(deviations);
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function exportDevCSV() {
  try {
    const { deviations } = await API.get('/lesson-data/deviations');
    if (deviations.length === 0) { toast('No deviations to export.', 'info'); return; }
    const rows = deviations.map(d => ({
      Faculty: d.staff,
      Subject: d.subject,
      Unit: `CO${d.unit}`,
      Topic: d.topic,
      Planned: d.planned,
      Executed: d.executed,
      Reason: d.reason,
      Status: d.completed ? 'Completed' : 'Pending'
    }));
    let csv = Object.keys(rows[0]).join(',') + '\n';
    rows.forEach(r => { csv += Object.values(r).map(v => `"${String(v).replace(/"/g, '""')}"`).join(',') + '\n'; });
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `deviation_report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ============================================================
//  NOTIFICATIONS
// ============================================================
async function loadNotifsUI() {
  await renderNotifList();
  await updateBadge();
}

async function renderNotifList() {
  const list = document.getElementById('notifList');
  try {
    const filtered = await API.get('/notifications');
    if (filtered.length === 0) {
      list.innerHTML = '<div class="loading-text">No notifications</div>';
      return;
    }
    let html = '';
    filtered.forEach(n => {
      const cls = n.read ? '' : 'unread';
      let extra = '';
      if (n.type === 'meeting' && n.meetingTime) {
        extra += `<br><small>Scheduled: ${new Date(n.meetingTime).toLocaleString()}</small>`;
        if (n.meetingLink) extra += ` <a href="${esc(n.meetingLink)}" target="_blank">Join</a>`;
      }
      if (n.type === 'deadline' && n.deadlineDate) {
        extra += `<br><small>Deadline: ${n.deadlineDate}</small>`;
      }
      html += `<div class="notif-item ${cls}" onclick="markNotifRead(${n.id})">
                  <div class="msg"><strong>${esc(n.type.toUpperCase())}</strong> ${esc(n.message)}${extra}</div>
                  <div class="time">${new Date(n.date).toLocaleString()}</div>
                </div>`;
    });
    list.innerHTML = html;
  } catch (err) {
    list.innerHTML = `<div class="loading-text">${esc(err.message)}</div>`;
  }
}

async function markNotifRead(id) {
  try {
    await API.post(`/notifications/${id}/read`);
    await renderNotifList();
    await updateBadge();
  } catch (err) { toast(err.message, 'error'); }
}

async function markAllRead() {
  try {
    await API.post('/notifications/mark-all-read');
    await renderNotifList();
    await updateBadge();
  } catch (err) { toast(err.message, 'error'); }
}

async function updateBadge() {
  try {
    const notifs = await API.get('/notifications');
    const unread = notifs.filter(n => !n.read).length;
    const badge = document.getElementById('notifBadge');
    if (unread > 0) { badge.style.display = 'flex'; badge.textContent = unread; }
    else { badge.style.display = 'none'; }
  } catch (_) { /* ignore badge failures */ }
}

function toggleNotifPanel() {
  const panel = document.getElementById('notifPanel');
  panel.classList.toggle('open');
  if (panel.classList.contains('open')) renderNotifList();
}

function openNotifModal() { document.getElementById('notifModal').classList.add('open'); }

function closeNotifModal() {
  document.getElementById('notifModal').classList.remove('open');
  document.getElementById('notifMessage').value = '';
  document.getElementById('meetingTime').value = '';
  document.getElementById('meetingLink').value = '';
  document.getElementById('deadlineDate').value = '';
}

function toggleNotifFields() {
  const type = document.getElementById('notifyType').value;
  document.getElementById('meetingTime').style.display = type === 'meeting' ? 'block' : 'none';
  document.getElementById('meetingLink').style.display = type === 'meeting' ? 'block' : 'none';
  document.getElementById('deadlineDate').style.display = type === 'deadline' ? 'block' : 'none';
}

async function sendNotif() {
  const to = document.getElementById('notifyStaffSelect').value;
  const type = document.getElementById('notifyType').value;
  const message = document.getElementById('notifMessage').value.trim();
  if (!message) { toast('Please enter a message.', 'error'); return; }

  const payload = { to, type, message };
  if (type === 'meeting') {
    payload.meetingTime = document.getElementById('meetingTime').value;
    payload.meetingLink = document.getElementById('meetingLink').value;
  }
  if (type === 'deadline') {
    payload.deadlineDate = document.getElementById('deadlineDate').value;
  }

  try {
    await API.post('/notifications', payload);
    closeNotifModal();
    const recipientName = to === 'all' ? 'all faculty' : (hodStaffList.find(s => s.id === to) || {}).name || to;
    toast(`Notification sent to ${recipientName}.`, 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ============================================================
//  UNIT NAV WIRING
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('#unitNav button').forEach(btn => {
    btn.addEventListener('click', function () {
      changeUnit(parseInt(this.dataset.unit, 10));
    });
  });
});
