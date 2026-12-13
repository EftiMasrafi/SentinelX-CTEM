(() => {
  'use strict';
  const config = window.SENTINELX_CONFIG || { mode: 'demo' };
  if (config.mode !== 'local-api') return;

  const api = config.apiBase || '/api';
  const content = document.getElementById('page-content');
  const overlay = document.getElementById('overlay');
  let data = { targets: [], findings: [], scans: [], metrics: {} };
  let activePage = 'overview';
  let severityFilter = 'All';
  let query = '';
  let csrfToken = '';

  const escapeHtml = value => {
    const node = document.createElement('span');
    node.textContent = value == null ? '' : String(value);
    return node.innerHTML;
  };
  const fmt = value => value == null ? 'â€”' : String(value);
  const dateLabel = value => {
    if (!value) return 'â€”';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'â€”' : date.toLocaleString();
  };
  const severityClass = value => ({Critical:'critical',High:'high',Medium:'medium',Low:'low',Informational:'low'})[value] || 'low';
  const apiMessage = body => body && body.error ? body.error : 'Request failed. Check the local API and Celery/Redis services.';

  function notice(message, detail = '', error = false) {
    const stack = document.getElementById('toast-stack');
    const el = document.createElement('div');
    el.className = `toast${error ? ' error' : ''}`;
    const title = document.createElement('span');
    title.textContent = message;
    if (detail) {
      const small = document.createElement('small');
      small.textContent = detail;
      title.appendChild(small);
    }
    el.appendChild(title);
    stack.appendChild(el);
    window.setTimeout(() => el.remove(), 6000);
  }

  let authUser = null;

  async function request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.body) headers.set('Content-Type', 'application/json');
    if (options.method && options.method !== 'GET' && csrfToken) headers.set('X-CSRFToken', csrfToken);
    const response = await fetch(`${api}${path}`, { ...options, headers, credentials: 'same-origin' });
    const contentType = response.headers.get('content-type') || '';
    const body = contentType.includes('application/json') ? await response.json() : null;
    if (!response.ok) throw new Error(apiMessage(body));
    return body;
  }

  async function refresh() {
    try {
      const [targetPayload, scanPayload, findingPayload, authPayload] = await Promise.all([
        request('/targets/'),
        request('/scans/'),
        request('/findings/'),
        request('/auth/me/').catch(() => ({authenticated:false}))
      ]);
      authUser = authPayload.authenticated ? authPayload.username : null;

      const targets = targetPayload.targets || [];
      const scans = scanPayload.scans || [];

      const findings = (findingPayload.findings || []).map(item => ({
        ...item,
        asset: item.target || item.target_slug || 'Unknown target',
        cvss: item.cvss_score,
        first_seen_at: item.first_seen_at || item.last_seen_at,
        category: item.category || 'General',
        status: item.status || 'Open'
      }));

      data = {
        targets,
        scans,
        findings,
        metrics: {
          unresolved_backlog: findings.filter(f => f.status !== 'Verified').length,
          verified_findings: findings.filter(f => f.status === 'Verified').length,
          completed_scans: scans.filter(s => s.status === 'completed').length
        }
      };

      render();
      return true;
    } catch (error) {
      if (content) content.innerHTML = `<section class="panel"><div class="panel-body"><h2>Local API is unavailable</h2><p>Check the Docker Compose stack and API endpoints, then retry.</p><p class="scope-note">${escapeHtml(error.message)}</p><button class="button button-primary" data-action="refresh">Retry connection</button></div></section>`;
      return false;
    }
  }

  function heading(kicker, title, subtitle, actions = '') {
    return `<div class="page-heading"><div><div class="eyebrow">${escapeHtml(kicker)}</div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(subtitle)}</p></div><div class="heading-actions">${actions}</div></div>`;
  }
  function scopeBanner() {
    return '<div class="scope-banner"><i class="status-dot"></i><span><strong>LOCAL LAB SCOPE</strong> Â· Seeded Juice Shop and DVWA containers only</span><span class="banner-note">NO EXTERNAL TARGETS</span></div>';
  }
  function metric(title, value, unit, note, iconName) {
    return `<article class="metric-card"><div class="metric-top"><span>${escapeHtml(title)}</span><span class="metric-icon"><span data-icon="${escapeHtml(iconName)}"></span></span></div><div class="metric-value-row"><strong class="metric-value">${escapeHtml(fmt(value))}</strong>${unit ? `<span class="metric-unit">${escapeHtml(unit)}</span>` : ''}</div><div class="metric-note"><span>${escapeHtml(note)}</span></div></article>`;
  }
  function actionButton(text, action, secondary = false) {
    return `<button class="button ${secondary ? 'button-secondary' : 'button-primary'}" data-action="${action}">${escapeHtml(text)}</button>`;
  }
  function findingsRows(rows) {
    if (!rows.length) return '<tr><td colspan="7"><div class="empty-state">No live findings match this filter.</div></td></tr>';
    return rows.map(item => `<tr>
      <td><div class="finding-cell"><i class="severity-marker ${severityClass(item.severity)}"></i><span class="finding-copy"><strong>${escapeHtml(item.title)}</strong><small>#${escapeHtml(item.id)} Â· ${escapeHtml(item.source.toUpperCase())} Â· ${escapeHtml(item.category)}</small></span></div></td>
      <td><span class="asset-primary">${escapeHtml(item.asset)}</span>${item.url ? `<br><span class="asset-secondary">${escapeHtml(item.url)}</span>` : ''}</td>
      <td><span class="cvss ${severityClass(item.severity)}">${item.cvss == null ? 'â€”' : escapeHtml(Number(item.cvss).toFixed(1))}</span><small class="asset-secondary">${item.cvss == null ? 'estimated by risk' : 'source score'}</small></td>
      <td><span class="severity-tag ${severityClass(item.severity)}"><i></i>${escapeHtml(item.severity)}</span></td>
      <td><select class="status-select" data-status-id="${escapeHtml(item.id)}" aria-label="Change remediation status for finding ${escapeHtml(item.id)}">${['Open','In Progress','Fixed','Verified'].map(status => `<option ${status === item.status ? 'selected' : ''}>${status}</option>`).join('')}</select></td>
      <td class="asset-secondary">${escapeHtml(dateLabel(item.first_seen_at))}</td>
      <td><button class="panel-action" data-action="review-fp" data-finding-id="${escapeHtml(item.id)}">Review FP</button></td>
    </tr>`).join('');
  }
  function findingTable(rows, title = 'Live findings') {
    return `<section class="panel table-panel"><div class="panel-head"><div class="panel-heading"><span class="panel-index">01 /</span><div><h2>${escapeHtml(title)}</h2><p>Scanner evidence from authorized local lab runs</p></div></div><button class="panel-action" data-action="refresh">REFRESH â†»</button></div><div class="table-scroll"><table class="data-table"><thead><tr><th>Finding</th><th>Target</th><th>CVSS / priority</th><th>Risk</th><th>Remediation</th><th>First seen</th><th>Review</th></tr></thead><tbody>${findingsRows(rows)}</tbody></table></div></section>`;
  }
  function filteredFindings() {
    const q = query.toLowerCase();
    return (data.findings || []).filter(item => (severityFilter === 'All' || item.severity === severityFilter) && (!q || [item.title,item.asset,item.category,item.source,item.status,item.id].some(value => String(value).toLowerCase().includes(q))));
  }
  function scanRows() {
    const rows = data.scans || [];
    if (!rows.length) return '<div class="panel-body"><p>No scans yet. Start with a passive baseline against a seeded target.</p></div>';
    return `<div class="table-scroll"><table class="data-table"><thead><tr><th>ID</th><th>Target</th><th>Profile</th><th>Tools</th><th>Status</th><th>Started</th></tr></thead><tbody>${rows.slice(0,8).map(scan => `<tr><td>#${escapeHtml(scan.id)}</td><td>${escapeHtml(scan.target)}</td><td>${escapeHtml(scan.profile)}</td><td>${escapeHtml((scan.scanners || []).join(', '))}</td><td>${escapeHtml(scan.status)}${scan.error ? `<br><small>${escapeHtml(scan.error)}</small>` : ''}</td><td>${escapeHtml(dateLabel(scan.created_at))}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function overview() {
    const metrics = data.metrics || {};
    const unresolved = metrics.unresolved_backlog || 0;
    return `${heading('LOCAL / 01','Exposure overview','Real records from the local Compose lab. No public or third-party targets.',actionButton('Run authorized lab scan','open-scan') + actionButton('Export CSV','export-csv',true))}${scopeBanner()}
      <div class="metric-grid">${metric('Seeded targets',(data.targets || []).length,'LABS','Only Juice Shop and DVWA','layers')}${metric('Unresolved findings',unresolved,'OPEN','Stored local scanner observations','scan')}${metric('Verified findings',metrics.verified_findings,'','Requires a successful post-fix rescan','check')}${metric('Completed scans',metrics.completed_scans,'','Nmap / ZAP task history','clock')}</div>
      <section class="panel"><div class="panel-head"><div class="panel-heading"><span class="panel-index">01 /</span><div><h2>Recent scans</h2><p>Celery queue and scanner result status</p></div></div><button class="panel-action" data-action="refresh">REFRESH â†»</button></div>${scanRows()}</section>
      ${findingTable(filteredFindings().slice(0,6),'Priority findings')}<p class="scan-activity">CVSS is shown only when a scanner supplied a score; severity-only ranking is an estimate. Validate findings manually.</p>`;
  }
  function assetsPage() {
    const targets = data.targets || [];
    const registration = authUser
      ? `<article class="settings-card">
          <div class="settings-card-head"><h2>Register live website</h2><p>Only websites you own or have explicit authorization to assess. Allowed ports: 80, 443, 8080, 8443.</p></div>
          <form id="live-target-form">
            <label class="scan-field">Website origin<input name="url" type="url" placeholder="https://your-authorized-domain.com" required></label>
            <label class="scan-field">Authorization evidence / reference<input name="authorization_note" minlength="8" maxlength="500" placeholder="Written approval reference or scope details" required></label>
            <label class="consent-line"><input name="authorization_confirmed" type="checkbox" required> I own this website or have explicit permission to assess this exact origin.</label>
            <button class="button button-primary" type="submit">Register authorized website</button>
          </form>
          <div class="scope-note">Never register a third-party website without authorization.</div>
        </article>`
      : `<article class="settings-card"><div class="settings-card-head"><h2>Register live website</h2><p>Staff login is required before registering an authorized website.</p></div><button class="button button-primary" data-page="settings">Go to staff login</button></article>`;

    return `${heading('INVENTORY / 02','Registered targets','Manage seeded lab targets and explicitly authorized live website scopes.',actionButton('Run scan','open-scan'))}${scopeBanner()}
      <section class="settings-grid">${registration}</section>
      <section class="panel table-panel"><div class="panel-head"><div class="panel-heading"><span class="panel-index">01 /</span><div><h2>Registered targets</h2><p>Lab environments and authorized live website scopes</p></div></div><span class="results-count">${targets.length} TARGETS</span></div>
      <div class="table-scroll"><table class="data-table"><thead><tr><th>Name</th><th>Kind</th><th>Scope</th><th>Findings</th><th>Local practice</th></tr></thead><tbody>${targets.map(target => `<tr><td><strong>${escapeHtml(target.name)}</strong><br><small>${escapeHtml(target.slug)}</small></td><td>${escapeHtml(target.kind)}</td><td><span class="health"><i></i> ${target.target_type === 'live' ? 'Authorized live scope' : 'Seeded local lab'}</span></td><td>${escapeHtml(target.findings)}</td><td>${target.local_url ? `<a href="${escapeHtml(target.local_url)}" target="_blank" rel="noopener noreferrer">Open local target â†—</a>` : 'â€”'}</td></tr>`).join('')}</tbody></table></div></section>`;
  }
  function findingsPage() {
    const rows = filteredFindings();
    return `${heading('ASSESSMENT / 03','Findings','Search and track normalized Nmap and OWASP ZAP observations.',actionButton('Run authorized scan','open-scan'))}${scopeBanner()}<div class="toolbar-panel"><div class="toolbar-left"><span class="toolbar-caption">SEVERITY</span>${['All','Critical','High','Medium','Low','Informational'].map(value => `<button class="filter-chip ${severityFilter === value ? 'active' : ''}" data-severity="${escapeHtml(value)}">${escapeHtml(value)}</button>`).join('')}</div><div class="toolbar-right"><span class="results-count">${rows.length} LIVE RECORDS</span></div></div>${findingTable(rows,'All live findings')}`;
  }
  function remediationPage() {
    const statuses = ['Open','In Progress','Fixed','Verified'];
    const rows = statuses.map(status => {
      const count = (data.findings || []).filter(f => f.status === status).length;
      return `<article class="workflow-card"><div class="workflow-head"><strong>${escapeHtml(status)}</strong><span>${count} ITEMS</span></div><div class="workflow-line"><i style="width:${Math.min(100,count * 15)}%"></i></div><p>${status === 'Verified' ? 'Requires a completed post-fix scan by the same scanner with no matching fingerprint.' : 'Use the finding row to advance the audited workflow.'}</p></article>`;
    }).join('');
    return `${heading('CLOSE THE LOOP / 04','Remediation','Transitions are recorded; Verified requires evidence from a later matching rescan.',actionButton('View findings','findings'))}${scopeBanner()}<div class="workflow-grid">${rows}</div>${findingTable(filteredFindings(),'Remediation queue')}`;
  }
  function analyticsPage() {
    const m = data.metrics || {};
    const waiting = 'Insufficient observations';
    return `${heading('MEASURE / 05','Effectiveness analytics','Values are calculated from stored scans and analyst status events, not demo numbers.',actionButton('Refresh metrics','refresh'))}${scopeBanner()}<div class="efficiency-grid"><article class="efficiency-card"><div class="efficiency-label">False-positive backlog reduction</div><div class="efficiency-value">${m.false_positive_reduction_pct == null ? 'â€”' : `${escapeHtml(m.false_positive_reduction_pct)}%`}</div><div class="efficiency-note">${m.false_positive_reduction_pct == null ? waiting : `${escapeHtml(m.false_positives_removed)} confirmed alerts removed from active backlog Â· ${escapeHtml(m.false_positive_reviewed)} reviewed`}</div></article><article class="efficiency-card"><div class="efficiency-label">Mean time to remediate</div><div class="efficiency-value">${m.mean_time_to_remediate_days == null ? 'â€”' : `${escapeHtml(m.mean_time_to_remediate_days)} days`}</div><div class="efficiency-note">${m.mean_time_to_remediate_days == null ? waiting : `${escapeHtml(m.verified_findings)} verified findings`}</div></article><article class="efficiency-card"><div class="efficiency-label">Incomplete-fix rate</div><div class="efficiency-value">${m.incomplete_fix_rate == null ? 'â€”' : `${escapeHtml(m.incomplete_fix_rate)}%`}</div><div class="efficiency-note">Reappeared after Fixed / findings reaching Fixed</div></article><article class="efficiency-card"><div class="efficiency-label">Unresolved backlog</div><div class="efficiency-value">${escapeHtml(fmt(m.unresolved_backlog))}</div><div class="efficiency-note">Not verified and not triaged false positive</div></article></div><section class="panel"><div class="panel-body"><p>${escapeHtml(m.measurement_note || waiting)}</p></div></section>`;
  }
  function reportsPage() {
    return `${heading('COMMUNICATE / 06','Reports','Download evidence from local lab scans.',actionButton('Download PDF','report-pdf') + actionButton('Download CSV','export-csv',true))}${scopeBanner()}<div class="report-grid"><article class="report-card"><div class="report-icon">PDF</div><h3>Local lab findings report</h3><p>Includes target scope, scanner provenance, finding details, status, and CVSS availability caveats.</p><div class="report-meta"><button class="panel-action" data-action="report-pdf">DOWNLOAD PDF â†—</button></div></article><article class="report-card"><div class="report-icon">CSV</div><h3>Finding register</h3><p>CSV export for sorting or coursework analysis. Keep the lab-only scope note with the export.</p><div class="report-meta"><button class="panel-action" data-action="export-csv">DOWNLOAD CSV â†—</button></div></article></div>${findingTable(filteredFindings(),'Included finding evidence')}`;
  }
  function settingsPage() {
    const targets = (data.targets || []).map(t =>
      `<div class="scope-row"><span class="scope-target"><i></i>${escapeHtml(t.name)}</span><small>${escapeHtml(t.target_type || t.kind || t.slug)}</small></div>`
    ).join('');
    return `${heading('CONTROL PLANE / 07','Safety and settings','Staff authentication and explicitly authorized target registration.')}
      <section class="settings-grid">
        <article class="settings-card">
          <div class="settings-card-head"><h2>Staff session</h2><p>${authUser ? `Signed in as ${escapeHtml(authUser)}` : 'Staff login is required for Live target registration and scans.'}</p></div>
          ${authUser
            ? '<button class="button button-secondary" data-action="logout">Sign out</button>'
            : '<form id="staff-login-form"><label class="scan-field">Username<input name="username" autocomplete="username" required></label><label class="scan-field">Password<input name="password" type="password" autocomplete="current-password" required></label><button class="button button-primary" type="submit">Staff login</button></form>'}
        </article>
        <article class="settings-card">
          <div class="settings-card-head"><h2>Register live website</h2><p>Only domains you own or have explicit written authorization to assess. Allowed ports: 80, 443, 8080, 8443.</p></div>
          <form id="live-target-form">
            <label class="scan-field">Website origin<input name="url" type="url" placeholder="https://your-authorized-domain.com" required></label>
            <label class="scan-field">Authorization evidence / reference<input name="authorization_note" minlength="8" maxlength="500" placeholder="Written approval reference or scope details" required></label>
            <label class="consent-line"><input name="authorization_confirmed" type="checkbox" required> I own this website or have explicit permission to assess this exact origin.</label>
            <button class="button button-primary" type="submit">Register authorized website</button>
          </form>
          <div class="scope-note">Registration is not proof of legal permission. Never register a third-party site without authorization.</div>
        </article>
        <article class="settings-card"><div class="settings-card-head"><h2>Registered targets</h2><p>Targets returned by the backend.</p></div><div class="scope-list">${targets}</div></article>
      </section>`;
  }

  const pages = { overview, assets: assetsPage, findings: findingsPage, remediation: remediationPage, analytics: analyticsPage, reports: reportsPage, settings: settingsPage };
  function render() {
    if (!content) return;
    content.innerHTML = (pages[activePage] || overview)();
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      const selected = item.dataset.page === activePage;
      item.classList.toggle('active', selected);
      if (selected) item.setAttribute('aria-current','page'); else item.removeAttribute('aria-current');
    });
    const top = document.getElementById('top-context');
    if (top) top.textContent = activePage.toUpperCase();
    document.title = `${activePage[0].toUpperCase()}${activePage.slice(1)} Â· SentinelX Local Lab`;
    document.querySelectorAll('[data-icon]').forEach(el => {
      const path = {layers:'<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/>',scan:'<circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/>',check:'<path d="m5 12 4 4L19 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'}[el.dataset.icon];
      if(path) el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
    });
  }
  function go(page) {
    if (page === 'findings') activePage = 'findings';
    else if (pages[page]) activePage = page;
    document.getElementById('sidebar')?.classList.remove('open');
    render();
  }
  function openScan() {
    const modal = overlay.querySelector('.modal');
    modal.innerHTML = `<button class="modal-close" type="button" data-action="close-scan" aria-label="Close dialog">Ãƒâ€”</button><div class="modal-icon">Ã¢â€”Å½</div><div class="eyebrow">REGISTERED TARGETS ONLY</div><h2 id="modal-title">Run an authorized scan</h2><p class="modal-copy">Choose a registered lab or explicitly authorized Live target. Live scans are restricted by backend scope validation.</p><label class="scan-field">Target<select id="scan-target">${(data.targets || []).map(t => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`).join('')}</select></label><div class="scan-checks"><label><input id="scan-nmap" type="checkbox" checked> Nmap service inventory</label><label><input id="scan-zap" type="checkbox" checked> ZAP spider + passive baseline</label></div><label class="scan-field">ZAP mode<select id="scan-profile"><option value="passive">Passive baseline (recommended)</option><option value="active">Active scan (may alter target state)</option></select></label><label class="consent-line"><input id="scan-authorized" type="checkbox"> I own this target or have explicit permission to assess its registered scope.</label><label id="active-confirm-row" class="consent-line active-warning" hidden><input id="scan-active-confirm" type="checkbox"> I understand active ZAP checks send attack payloads and may change or disrupt the lab application.</label><div class="modal-actions"><button class="button button-secondary" data-action="close-scan">Cancel</button><button class="button button-primary" data-action="submit-scan">Queue scan</button></div>`;
    overlay.hidden = false;
    modal.querySelector('#scan-target')?.focus();
  }
  function closeScan() { overlay.hidden = true; }
  async function startScan() {
    const targetId = Number(document.getElementById('scan-target')?.value);
    const target = (data.targets || []).find(t => Number(t.id) === targetId);
    const scanners = [];
    if (document.getElementById('scan-nmap')?.checked) scanners.push('nmap');
    if (document.getElementById('scan-zap')?.checked) scanners.push('zap');
    const profile = document.getElementById('scan-profile')?.value === 'active' ? 'active' : 'baseline';
    const authorized = Boolean(document.getElementById('scan-authorized')?.checked);
    const activeConfirmation = Boolean(document.getElementById('scan-active-confirm')?.checked);
    if (!target) return notice('Invalid target', 'Select a registered target.', true);
    if (!authorized) return notice('Authorization required', 'Confirm that you have permission for this target.', true);
    if (!scanners.length) return notice('Choose a scanner', 'Select Nmap and/or ZAP.', true);
    if (profile === 'active' && (!scanners.includes('zap') || !activeConfirmation))
      return notice('Active scan confirmation required', 'Select ZAP and explicitly confirm active testing.', true);
    if (target.target_type === 'live' && !authUser)
      return notice('Staff login required', 'Sign in through Safety and settings before scanning Live targets.', true);
    try {
      const result = await request('/scans/', {
        method:'POST',
        body:JSON.stringify({target:target.slug, scanners, profile, authorized:true, active_confirmation:activeConfirmation})
      });
      closeScan();
      notice('Scan queued', `Scan #${result.scan.id} is queued for ${result.scan.target}.`);
      await refresh();
    } catch (error) { notice('Scan request rejected', error.message, true); }
  }

  async function updateFindingStatus(id, status) {
    const note = window.prompt(`Optional analyst note for ${status} on finding ${id}:`);
    if (note == null) { await refresh(); return; }
    try {
      await request(`/findings/${encodeURIComponent(id)}/status/`, {method:'POST', body:JSON.stringify({status,note})});
      notice('Remediation state updated',`Finding ${id} is now ${status}.`);
      await refresh();
    } catch (error) { notice('Status not changed',error.message,true); await refresh(); }
  }
  async function markFalsePositive(id) {
    const note = window.prompt('Evidence note (minimum 8 characters) for marking this local-lab alert as a false positive:');
    if (note == null) return;
    try {
      await request(`/findings/${encodeURIComponent(id)}/status/`, {method:'POST',body:JSON.stringify({is_false_positive:true,note})});
      notice('Finding reviewed','The evidence note was saved to the local record.');
      await refresh();
    } catch (error) { notice('Review not saved',error.message,true); }
  }
  function download(path) { window.location.assign(`${api}${path}`); }


  document.addEventListener('submit', async event => {
    if (event.target?.id === 'staff-login-form') {
      event.preventDefault();
      const form = event.target;
      const values = Object.fromEntries(new FormData(form).entries());
      try {
        await request('/auth/login/', {method:'POST', body:JSON.stringify(values)});
        notice('Signed in', 'Staff session established.');
        await refresh();
      } catch (error) { notice('Login failed', error.message, true); }
    }
    if (event.target?.id === 'live-target-form') {
      event.preventDefault();
      const form = event.target;
      const values = Object.fromEntries(new FormData(form).entries());
      values.authorization_confirmed = form.elements.authorization_confirmed.checked;
      if (!authUser) return notice('Staff login required', 'Sign in before registering a Live target.', true);
      if (!values.authorization_confirmed) return notice('Authorization required', 'Confirm explicit permission first.', true);
      try {
        const result = await request('/targets/', {method:'POST', body:JSON.stringify(values)});
        notice('Target registered', result.target?.name || 'Authorized target added.');
        await refresh();
      } catch (error) { notice('Registration rejected', error.message, true); }
    }
  });

  document.addEventListener('click', event => {
    const logoutButton = event.target.closest('[data-action="logout"]');
    if (logoutButton) {
      request('/auth/logout/', {method:'POST'}).then(async () => {
        authUser = null;
        notice('Signed out', 'Staff session ended.');
        await refresh();
      }).catch(error => notice('Logout failed', error.message, true));
      return;
    }

    const page = event.target.closest('[data-page]');
    const actionNode = event.target.closest('[data-action]');
    const severity = event.target.closest('[data-severity]');
    if (page) {
      event.preventDefault(); event.stopImmediatePropagation(); go(page.dataset.page); return;
    }
    if (severity) {
      event.preventDefault(); event.stopImmediatePropagation(); severityFilter = severity.dataset.severity; render(); return;
    }
    if (!actionNode) return;
    const action = actionNode.dataset.action;
    if (!['open-scan','close-scan','submit-scan','refresh','export-csv','report-pdf','review-fp','print-report'].includes(action)) return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (action === 'open-scan') openScan();
    else if (action === 'close-scan') closeScan();
    else if (action === 'submit-scan') startScan();
    else if (action === 'refresh') refresh();
    else if (action === 'export-csv') download('/reports/findings.csv');
    else if (action === 'report-pdf') download('/reports/summary.pdf');
    else if (action === 'review-fp') markFalsePositive(actionNode.dataset.findingId);
    else if (action === 'print-report') window.print();
  }, true);

  document.addEventListener('change', event => {
    const status = event.target.closest('[data-status-id]');
    if (status) {
      event.preventDefault(); event.stopImmediatePropagation(); updateFindingStatus(status.dataset.statusId,status.value); return;
    }
    if (event.target.id === 'scan-profile') {
      const active = event.target.value === 'active';
      const row = document.getElementById('active-confirm-row');
      if (row) row.hidden = !active;
    }
  }, true);
  document.addEventListener('input', event => {
    if (event.target.id === 'global-search') {
      event.stopImmediatePropagation(); query = event.target.value.trim();
      if (activePage !== 'findings') activePage = 'findings';
      render();
      const box = document.getElementById('global-search');
      if (box) { box.value = query; box.focus(); box.setSelectionRange(query.length,query.length); }
    }
  }, true);
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !overlay.hidden) closeScan(); }, true);
  overlay.addEventListener('click', event => { if (event.target === overlay) closeScan(); }, true);

  const topbar = document.querySelector('.topbar');
  if (topbar) topbar.insertAdjacentHTML('afterend','<div class="api-notice"><strong>LIVE LOCAL LAB</strong> Â· API mode enabled Â· seeded targets only Â· do not expose this stack</div>');
  const footer = document.querySelector('.site-footer');
  if (footer) footer.innerHTML = '<span>Â© 2026 SENTINELX</span><span>LOCAL COMPOSE LAB</span><span class="footer-status"><i></i> REAL SCANNERS Â· SEEDED TARGETS ONLY</span>';
  const workspace = document.querySelector('.workspace-switcher small');
  if (workspace) workspace.textContent = 'Local Compose Â· API mode';
  const consent = document.getElementById('scan-authorized');
  // Bootstrap CSRF state and immediately replace the synthetic view with database-backed data.
  request('/csrf/').then(result => { csrfToken = result.csrfToken; return refresh(); }).catch(error => {
    if (content) content.innerHTML = `<section class="panel"><div class="panel-body"><h2>Local API is unavailable</h2><p>Run <code>docker compose up --build</code> and retry after the services are healthy.</p><p class="scope-note">${escapeHtml(error.message)}</p><button class="button button-primary" data-action="refresh">Retry connection</button></div></section>`;
  });
  window.setInterval(() => {
    const form = document.getElementById('live-target-form');
    const editing = form && (form.contains(document.activeElement) || form.dataset.editing === 'true');
    if (!editing && (data.scans || []).some(scan => scan.status === 'queued' || scan.status === 'running')) refresh();
  }, 5000);
})();




