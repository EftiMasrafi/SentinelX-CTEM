(() => {
  'use strict';

  const iconPaths = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
    scan: '<circle cx="11" cy="11" r="7"/><path d="m16.2 16.2 4.3 4.3M8.5 11h5M11 8.5v5"/>',
    checklist: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.4 1.4L7 5M3.5 12l1.4 1.4L7 11M3.5 18l1.4 1.4L7 17"/>',
    chart: '<path d="M3 3v18h18M7 14l4-4 4 3 6-7"/><path d="M17 6h4v4"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4L5.3 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1L9 7.3h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z" transform="translate(1 -1) scale(.92)"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4 4"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
    play: '<path d="m8 5 11 7-11 7V5Z"/>',
    arrow: '<path d="M7 17 17 7M7 7h10v10"/>',
    download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v4h16v-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 3 20 6v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-5"/>',
    server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    trend: '<path d="m3 17 6-6 4 4 8-9M15 6h6v6"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
    lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.8 15h8.4"/>'
  };
  const icon = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${iconPaths[name] || iconPaths.grid}</svg>`;

  const seedFindings = [
    { id:'SX-2481', title:'Missing Content-Security-Policy header', category:'Security misconfiguration', asset:'shop.lab.local', type:'Web application', severity:'High', cvss:8.1, status:'Open', age:'2d ago', recommendation:'Define a restrictive Content-Security-Policy and validate required sources in the authorized lab.' },
    { id:'SX-2476', title:'Outdated TLS protocol enabled', category:'Cryptographic weakness', asset:'api.lab.local', type:'API endpoint', severity:'High', cvss:7.4, status:'In progress', age:'3d ago', recommendation:'Disable legacy TLS versions and retain only currently approved cipher suites.' },
    { id:'SX-2468', title:'Reflected cross-site scripting', category:'Injection', asset:'dvwa.lab.local', type:'Web application', severity:'Critical', cvss:9.1, status:'Open', age:'4d ago', recommendation:'Contextually encode untrusted output and add a regression test for the affected route.' },
    { id:'SX-2462', title:'Exposed service banner disclosure', category:'Information exposure', asset:'192.168.56.12', type:'Network service', severity:'Medium', cvss:5.3, status:'Open', age:'5d ago', recommendation:'Reduce unnecessary service banner details and confirm the service configuration.' },
    { id:'SX-2454', title:'Cookie missing Secure attribute', category:'Session management', asset:'shop.lab.local', type:'Web application', severity:'Medium', cvss:5.0, status:'In progress', age:'6d ago', recommendation:'Set Secure and HttpOnly flags on session cookies; verify over HTTPS in the lab.' },
    { id:'SX-2449', title:'Directory listing enabled', category:'Security misconfiguration', asset:'docs.lab.local', type:'Web application', severity:'Medium', cvss:4.8, status:'Fixed', age:'8d ago', recommendation:'Disable auto-indexing on the affected static content path.' },
    { id:'SX-2435', title:'SSH password authentication enabled', category:'Configuration', asset:'192.168.56.18', type:'Network service', severity:'Low', cvss:3.7, status:'Verified', age:'11d ago', recommendation:'Prefer key-based authentication for the authorized lab host.' },
    { id:'SX-2427', title:'Verbose error response', category:'Information exposure', asset:'api.lab.local', type:'API endpoint', severity:'Low', cvss:3.1, status:'Verified', age:'13d ago', recommendation:'Return generic client errors and keep diagnostic details in server-side logs.' }
  ];
  const assets = [
    { name:'shop.lab.local', kind:'Web application', environment:'Juice Shop · sandbox', findings:2, risk:82, lastSeen:'12 min ago' },
    { name:'dvwa.lab.local', kind:'Web application', environment:'DVWA · sandbox', findings:1, risk:76, lastSeen:'18 min ago' },
    { name:'api.lab.local', kind:'API endpoint', environment:'Demo API · sandbox', findings:2, risk:64, lastSeen:'18 min ago' },
    { name:'192.168.56.12', kind:'Network host', environment:'Lab subnet · simulated', findings:1, risk:43, lastSeen:'22 min ago' },
    { name:'192.168.56.18', kind:'Network host', environment:'Lab subnet · simulated', findings:1, risk:27, lastSeen:'1 day ago' },
    { name:'docs.lab.local', kind:'Web application', environment:'Docs demo · sandbox', findings:1, risk:18, lastSeen:'1 day ago' }
  ];
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem('sentinelx-demo-status') || '{}') || {}; } catch { stored = {}; }
  const findings = seedFindings.map(f => ({...f, status: stored[f.id] || f.status}));
  let activePage = 'overview';
  let severityFilter = 'All';
  let globalQuery = '';
  let lastAssessment = 'Today, 09:41';
  let modalOpener = null;
  const pageNames = {overview:'Overview',assets:'Assets',findings:'Findings',remediation:'Remediation',analytics:'Analytics',reports:'Reports',settings:'Settings'};
  const content = document.getElementById('page-content');
  const topContext = document.getElementById('top-context');

  function statusSlug(status) { return status.toLowerCase().replaceAll(' ', '-'); }
  function openFindings() { return findings.filter(f => !['Fixed','Verified'].includes(f.status)); }
  function severityClass(s) { return s.toLowerCase(); }
  function severityTag(s) { return `<span class="severity-tag ${severityClass(s)}"><i></i>${s}</span>`; }
  function statusPill(s) { return `<span class="status-pill ${statusSlug(s)}">${s}</span>`; }
  function countSeverity(severity) { return openFindings().filter(f => f.severity === severity).length; }
  function formatCurrentTime() { return new Intl.DateTimeFormat('en', {hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()); }
  function heading(kicker,title,subtitle,actions='') { return `<div class="page-heading"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${subtitle}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ''}</div>`; }
  function scopeBanner() { return `<div class="scope-banner"><i class="status-dot"></i><span><strong>Authorized lab scope</strong> · Juice Shop, DVWA and simulated lab subnet</span><span class="banner-note">SIMULATED DATA ONLY</span></div>`; }
  function metric(title,value,unit,note,trend,iconName,trendClass='') { return `<article class="metric-card"><div class="metric-top"><span>${title}</span><span class="metric-icon">${icon(iconName)}</span></div><div class="metric-value-row"><strong class="metric-value">${value}</strong>${unit ? `<span class="metric-unit">${unit}</span>` : ''}</div><div class="metric-note"><span class="metric-trend ${trendClass}">${trend}</span><span>${note}</span></div></article>`; }

  function trendChart() {
    const values = [42,39,40,34,36,30,28,30,24,26,20,19,16];
    const width=620, height=150, left=24, right=610, top=13, bottom=119;
    const points=values.map((v,i)=>[left+i*(right-left)/(values.length-1),bottom-(v/50)*(bottom-top)]);
    const line=points.map((p,i)=>`${i?'L':'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const area=`${line} L${right} ${bottom} L${left} ${bottom} Z`;
    const last=points.at(-1);
    return `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Illustrative unresolved vulnerability trend decreasing from 42 to 16 over twelve weeks"><defs><linearGradient id="trendGradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#B8F36B" stop-opacity=".17"/><stop offset="1" stop-color="#B8F36B" stop-opacity="0"/></linearGradient></defs><line class="chart-gridline" x1="${left}" y1="20" x2="${right}" y2="20"/><line class="chart-gridline" x1="${left}" y1="70" x2="${right}" y2="70"/><line class="chart-gridline" x1="${left}" y1="119" x2="${right}" y2="119"/><path class="chart-area" d="${area}"/><path class="chart-line" d="${line}"/><circle class="chart-point" cx="${last[0]}" cy="${last[1]}" r="4"/><text class="chart-text" x="${left}" y="140">W−12</text><text class="chart-text" x="${left+190}" y="140">W−8</text><text class="chart-text" x="${left+387}" y="140">W−4</text><text class="chart-text" x="${right-21}" y="140">NOW</text></svg>`;
  }

  function findingRows(list) {
    if (!list.length) return `<tr><td colspan="6"><div class="empty-state"><span class="empty-icon">${icon('check')}</span>No findings match these filters.</div></td></tr>`;
    return list.map(f => `<tr>
      <td><div class="finding-cell"><i class="severity-marker ${severityClass(f.severity)}"></i><span class="finding-copy"><strong>${f.title}</strong><small>${f.id} · ${f.category}</small></span></div></td>
      <td><span class="asset-primary">${f.asset}</span><br><span class="asset-secondary">${f.type}</span></td>
      <td><span class="cvss ${severityClass(f.severity)}">${f.cvss.toFixed(1)}</span></td>
      <td>${severityTag(f.severity)}</td>
      <td><select class="status-select" data-status-id="${f.id}" aria-label="Change remediation status for ${f.id}">${['Open','In progress','Fixed','Verified'].map(s=>`<option ${s===f.status?'selected':''}>${s}</option>`).join('')}</select></td>
      <td class="asset-secondary">${f.age}</td>
    </tr>`).join('');
  }
  function findingsTable(list, opts={}) {
    return `<section class="panel table-panel"><div class="panel-head"><div class="panel-heading"><span class="panel-index">02 /</span><div><h2>${opts.title || 'Priority findings'}</h2><p>${opts.sub || 'Ranked by risk score · update status inline'}</p></div></div><div class="table-toolbar">${opts.filters ? ['All','Critical','High','Medium','Low'].map(s=>`<button class="filter-chip ${severityFilter===s?'active':''}" data-severity="${s}">${s}</button>`).join('') : `<button class="panel-action" data-page="findings">View all findings →</button>`}</div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>Finding</th><th>Asset</th><th>CVSS</th><th>Severity</th><th>Remediation status</th><th>Discovered</th></tr></thead><tbody>${findingRows(list)}</tbody></table></div>${opts.footer ? `<div class="table-footer"><span>Showing ${list.length} synthetic records · Local demo data</span><button data-page="findings">OPEN FINDINGS →</button></div>` : ''}</section>`;
  }

  function overviewView() {
    const unresolved=openFindings();
    const recent=[...findings].sort((a,b)=>b.cvss-a.cvss).slice(0,5);
    const actions=`<button class="button button-secondary" data-action="export-csv">${icon('download')} Export data</button><button class="button button-primary" data-action="open-scan">${icon('play')} Run lab assessment</button>`;
    return `${heading('MONITOR / 01','Exposure overview','A clear view of what needs attention across your authorized lab.',actions)}${scopeBanner()}
      <div class="metric-grid">
        ${metric('Assets in scope','06','ASSETS','Authorized lab inventory','↗ 2 added this month','layers')}
        ${metric('Unresolved findings',String(unresolved.length).padStart(2,'0'),'OPEN','Across 6 synthetic lab assets',`${countSeverity('Critical')} critical · ${countSeverity('High')} high`,'scan','warning')}
        ${metric('Risk reduction','68','%','Compared with baseline exposure','↓ 12% this period','trend')}
        ${metric('Mean time to remediate','2.4','DAYS','Discovery to verified closure','↓ 18% vs. prior period','clock')}
      </div>
      <div class="dashboard-grid">
        <section class="panel"><div class="panel-head"><div class="panel-heading"><span class="panel-index">01 /</span><div><h2>Unresolved exposure</h2><p>Illustrative backlog · 12-week comparison</p></div></div><button class="panel-action" data-page="analytics">VIEW ANALYTICS →</button></div><div class="panel-body"><div class="trend-summary"><strong>16</strong><span>↓ 62%</span><small>versus baseline raw-scanner workflow</small></div>${trendChart()}</div></section>
        <section class="panel"><div class="panel-head"><div class="panel-heading"><span class="panel-index">02 /</span><div><h2>Severity distribution</h2><p>Open and in-progress findings</p></div></div><span class="light-label">CVSS</span></div><div class="distribution-layout"><div class="donut-wrap"><div class="donut"></div><div class="donut-center"><strong>${unresolved.length}</strong><small>OPEN</small></div></div><div class="legend"><div class="legend-row"><i class="legend-dot red"></i><span>Critical</span><strong>${countSeverity('Critical')}</strong></div><div class="legend-row"><i class="legend-dot amber"></i><span>High</span><strong>${countSeverity('High')}</strong></div><div class="legend-row"><i class="legend-dot blue"></i><span>Medium</span><strong>${countSeverity('Medium')}</strong></div><div class="legend-row"><i class="legend-dot gray"></i><span>Low</span><strong>${countSeverity('Low')}</strong></div></div></div></section>
      </div>
      ${findingsTable(recent,{footer:true})}
      <div class="scan-activity"><i></i> Last simulated assessment: ${lastAssessment} <span>·</span> No targets contacted</div>`;
  }

  function assetsView() {
    const actions=`<button class="button button-secondary" data-action="export-csv">${icon('download')} Export inventory</button><button class="button button-primary" data-action="open-scan">${icon('play')} Run lab assessment</button>`;
    const rows=assets.map(a=>`<tr><td><div class="finding-cell"><span class="asset-icon">${icon(a.kind.includes('Network')?'server':a.kind.includes('API')?'database':'globe')}</span><span class="finding-copy"><strong class="asset-primary">${a.name}</strong><small>${a.kind}</small></span></div></td><td>${a.environment}</td><td><span class="health"><i></i> In scope</span></td><td><span class="cvss ${a.risk>75?'high':a.risk>45?'medium':'low'}">${String(a.findings).padStart(2,'0')} findings</span></td><td class="asset-risk"><span class="risk-track"><i class="risk-fill ${a.risk>75?'high':a.risk<30?'low':''}" style="width:${a.risk}%"></i></span><span class="asset-secondary">${a.risk}</span></td><td class="asset-secondary">${a.lastSeen}</td></tr>`).join('');
    return `${heading('INVENTORY / 02','Authorized assets','A lab-only inventory of the targets represented in this prototype.',actions)}${scopeBanner()}<section class="panel"><div class="panel-head"><div class="panel-heading"><span class="panel-index">01 /</span><div><h2>Asset inventory</h2><p>6 assets · illustrative Juice Shop, DVWA and isolated lab hosts</p></div></div><span class="results-count">ALLOWLIST PREVIEW</span></div><div class="table-scroll"><table class="data-table"><thead><tr><th>Asset</th><th>Environment</th><th>Scope</th><th>Findings</th><th>Risk score</th><th>Last activity</th></tr></thead><tbody>${rows}</tbody></table></div><div class="table-footer"><span>Scope enforcement is not implemented in this frontend-only prototype.</span><span>DEMO INVENTORY</span></div></section><div class="subhead-row"><h2>Asset coverage</h2><span class="light-label">SIMULATED ONLY</span></div><div class="workflow-grid"><article class="workflow-card"><div class="workflow-head"><strong>Web apps</strong><span>03</span></div><div class="workflow-line"><i style="width:84%"></i></div><p>Illustrative web application targets in the local lab inventory.</p></article><article class="workflow-card"><div class="workflow-head"><strong>API endpoints</strong><span>01</span></div><div class="workflow-line"><i style="width:61%"></i></div><p>Example endpoint represented by synthetic findings.</p></article><article class="workflow-card"><div class="workflow-head"><strong>Network hosts</strong><span>02</span></div><div class="workflow-line"><i style="width:43%"></i></div><p>Private-range examples only; no network activity performed.</p></article><article class="workflow-card"><div class="workflow-head"><strong>Out of scope</strong><span>00</span></div><div class="workflow-line"><i style="width:0%"></i></div><p>This prototype has no target entry or live scanning controls.</p></article></div>`;
  }

  function filteredFindings() {
    let list=findings.filter(f=>severityFilter==='All'||f.severity===severityFilter);
    if(globalQuery){const q=globalQuery.toLowerCase();list=list.filter(f=>[f.id,f.title,f.asset,f.category,f.type,f.status].some(v=>v.toLowerCase().includes(q)));}
    return [...list].sort((a,b)=>b.cvss-a.cvss);
  }
  function findingsView() {
    const actions=`<button class="button button-secondary" data-action="export-csv">${icon('download')} Export CSV</button><button class="button button-primary" data-action="open-scan">${icon('play')} Simulate assessment</button>`;
    const list=filteredFindings();
    return `${heading('ASSESSMENT / 03','Findings','Normalized synthetic alerts, prioritized by illustrative CVSS severity.',actions)}${scopeBanner()}<div class="toolbar-panel"><div class="toolbar-left"><span class="toolbar-caption">SEVERITY</span>${['All','Critical','High','Medium','Low'].map(s=>`<button class="filter-chip ${severityFilter===s?'active':''}" data-severity="${s}">${s}</button>`).join('')}</div><div class="toolbar-right"><span class="results-count">${list.length} RECORDS · SYNTHETIC</span></div></div>${findingsTable(list,{title:'All findings',sub:'Change status inline · saved in this browser only',filters:true})}<div class="scan-activity"><i></i> Local demo dataset · status updates persist on this device only</div>`;
  }

  function remediationView() {
    const actions=`<button class="button button-secondary" data-page="findings">${icon('checklist')} Manage findings</button>`;
    const counts=['Open','In progress','Fixed','Verified'].map(s=>findings.filter(f=>f.status===s).length);
    const steps=[['01','Open','Prioritize and assign fixes',counts[0]],['02','In progress','Track engineering work',counts[1]],['03','Fixed','Await verification rescan',counts[2]],['04','Verified','Close with evidence',counts[3]]];
    const unresolved=[...findings].filter(f=>!['Fixed','Verified'].includes(f.status)).sort((a,b)=>b.cvss-a.cvss);
    return `${heading('CLOSE THE LOOP / 04','Remediation','Track fixes from triage to verified closure — locally in this prototype.',actions)}${scopeBanner()}<div class="workflow-grid">${steps.map((s,i)=>`<article class="workflow-card"><div class="workflow-head"><strong>${s[0]} / ${s[1]}</strong><span>${String(s[3]).padStart(2,'0')} ITEMS</span></div><div class="workflow-line"><i style="width:${Math.max(12,100-i*23)}%"></i></div><p>${s[2]}</p></article>`).join('')}</div><div class="subhead-row"><h2>Recommended next actions</h2><span class="light-label">SYNTHETIC PLAYBOOKS</span></div><div class="report-grid">${unresolved.slice(0,3).map(f=>`<article class="report-card"><div class="report-icon">${icon(f.severity==='Critical'?'shield':'checklist')}</div><h3>${f.title}</h3><p>${f.recommendation}</p><div class="report-meta"><span>${f.id} · CVSS ${f.cvss.toFixed(1)}</span>${severityTag(f.severity)}</div><div style="margin-top:14px"><select class="status-select" data-status-id="${f.id}" aria-label="Change status for ${f.id}">${['Open','In progress','Fixed','Verified'].map(s=>`<option ${s===f.status?'selected':''}>${s}</option>`).join('')}</select></div></article>`).join('')}</div><div class="subhead-row"><h2>Open remediation queue</h2><button data-page="findings">View findings →</button></div>${findingsTable(unresolved,{title:'Prioritized queue',sub:'Highest risk first · update status inline'})}`;
  }

  function analyticsView() {
    const actions=`<button class="button button-secondary" data-action="export-csv">${icon('download')} Export metrics</button>`;
    return `${heading('MEASURE / 05','Effectiveness analytics','An illustrative view of exposure reduction and remediation outcomes.',actions)}${scopeBanner()}<div class="efficiency-grid"><article class="efficiency-card"><div class="efficiency-label">False-positive reduction</div><div class="efficiency-value">24<span class="metric-unit">%</span></div><div class="efficiency-note">Raw alerts filtered by controlled validation · illustrative</div><div class="efficiency-bar"><i style="width:24%"></i></div></article><article class="efficiency-card"><div class="efficiency-label">Mean time to remediate</div><div class="efficiency-value">2.4<span class="metric-unit"> days</span></div><div class="efficiency-note">Discovery to verified closure · synthetic data</div><div class="efficiency-bar"><i style="width:70%"></i></div></article><article class="efficiency-card"><div class="efficiency-label">Incomplete fix rate</div><div class="efficiency-value">8.3<span class="metric-unit">%</span></div><div class="efficiency-note">Remediations failing verification rescan · illustrative</div><div class="efficiency-bar"><i style="width:8.3%"></i></div></article><article class="efficiency-card"><div class="efficiency-label">Unresolved backlog</div><div class="efficiency-value">−62<span class="metric-unit">%</span></div><div class="efficiency-note">Compared with baseline workflow · illustrative</div><div class="efficiency-bar"><i style="width:62%"></i></div></article></div><div class="dashboard-grid"><section class="panel"><div class="panel-head"><div class="panel-heading"><span class="panel-index">01 /</span><div><h2>Exposure over time</h2><p>Open high-risk finding count · synthetic 12-week series</p></div></div><span class="light-label">BASELINE VS. LOOP</span></div><div class="panel-body"><div class="trend-summary"><strong>16</strong><span>↓ 62%</span><small>illustrative reduction since baseline</small></div>${trendChart()}</div></section><section class="panel"><div class="panel-head"><div class="panel-heading"><span class="panel-index">02 /</span><div><h2>Remediation lifecycle</h2><p>Current synthetic finding states</p></div></div></div><div class="panel-body" style="padding-top:18px"><div class="compare-rows">${['Open','In progress','Fixed','Verified'].map((s,i)=>{const n=findings.filter(f=>f.status===s).length;return `<div class="compare-row"><span>${s}</span><span class="compare-track"><i style="width:${findings.length?n/findings.length*100:0}%"></i></span><strong>${String(n).padStart(2,'0')}</strong></div>`;}).join('')}</div><p style="margin:22px 0 0;color:#778178;font-size:9px;line-height:1.6">Metrics above are illustrative product-demo values, not measured results from a real assessment.</p></div></section></div><div class="compare-grid"><article class="compare-card"><h3>Exposure backlog comparison</h3><p>Example baseline raw-scanner workflow vs. closed-loop process</p><div class="compare-rows"><div class="compare-row raw"><span>Baseline</span><span class="compare-track"><i style="width:100%"></i></span><strong>42</strong></div><div class="compare-row"><span>SentinelX loop</span><span class="compare-track"><i style="width:38%"></i></span><strong>16</strong></div></div></article><article class="compare-card"><h3>Fix verification</h3><p>Illustrative outcome distribution for the prototype workflow</p><div class="compare-rows"><div class="compare-row"><span>Verified</span><span class="compare-track"><i style="width:76%"></i></span><strong>76%</strong></div><div class="compare-row raw"><span>Needs rework</span><span class="compare-track"><i style="width:8%"></i></span><strong>8%</strong></div></div></article></div>`;
  }

  function reportsView() {
    const actions=`<button class="button button-secondary" data-action="print-report">${icon('file')} Print report</button><button class="button button-primary" data-action="export-csv">${icon('download')} Download CSV</button>`;
    return `${heading('COMMUNICATE / 06','Reports','A transparent, consolidated view of synthetic lab findings.',actions)}${scopeBanner()}<div class="report-grid"><article class="report-card"><div class="report-icon">${icon('file')}</div><h3>Executive exposure summary</h3><p>Risk posture, unresolved exposure, and remediation progress in a concise overview.</p><div class="report-meta"><span>PDF-READY · PRINT</span><button class="panel-action" data-action="print-report">OPEN REPORT ↗</button></div></article><article class="report-card"><div class="report-icon">${icon('scan')}</div><h3>Technical findings register</h3><p>Finding identifiers, synthetic CVSS scores, assets, remediation state, and playbook notes.</p><div class="report-meta"><span>${findings.length} RECORDS</span><button class="panel-action" data-action="export-csv">EXPORT CSV ↗</button></div></article><article class="report-card"><div class="report-icon">${icon('trend')}</div><h3>Remediation effectiveness</h3><p>Illustrative before/after exposure comparison and CTEM outcome indicators.</p><div class="report-meta"><span>DEMO METRICS</span><button class="panel-action" data-page="analytics">VIEW ANALYTICS ↗</button></div></article></div><div class="report-preview"><div class="report-preview-head"><strong>SENTINELX · LAB EXPOSURE REPORT</strong><span>PREVIEW ONLY / 2026</span></div><p>This report contains synthetic demonstration data. No network targets were contacted and no live assessment was conducted. Status changes reflect this browser's local demo state only.</p></div><div class="subhead-row"><h2>Included findings</h2><span class="light-label">${findings.length} SYNTHETIC RECORDS</span></div>${findingsTable([...findings].sort((a,b)=>b.cvss-a.cvss),{title:'Consolidated finding register',sub:'Browser print or download as CSV'})}`;
  }

  function settingsView() {
    return `${heading('CONTROL PLANE / 07','Workspace settings','Prototype boundaries and illustrative authorization scope.',`<button class="button button-secondary" data-action="open-scan">${icon('lab')} Demo assessment</button>`)}${scopeBanner()}<div class="settings-grid"><section class="settings-card"><div class="settings-card-head"><h2>Safety and scope</h2><p>What this frontend does — and does not — represent.</p></div><div class="settings-row"><span><strong>Execution mode</strong><small>No scanners are connected in this prototype.</small></span><span class="settings-value">LOCAL UI ONLY</span></div><div class="settings-row"><span><strong>Network access</strong><small>No target hosts are contacted.</small></span><span class="settings-value">DISABLED</span></div><div class="settings-row"><span><strong>Scope enforcement</strong><small>Illustrative labels only; no production allowlist.</small></span><span class="settings-value">NOT IMPLEMENTED</span></div><div class="settings-row"><span><strong>Status persistence</strong><small>Browser local storage on this device only.</small></span><span class="settings-value">LOCAL</span></div></section><section class="settings-card"><div class="settings-card-head"><h2>Illustrative lab inventory</h2><p>Examples shown as static synthetic records.</p></div><div class="scope-list">${assets.map(a=>`<div class="scope-row"><span class="scope-target"><i></i>${a.name}</span><small>${a.kind}</small></div>`).join('')}</div><div class="scope-note">These entries are examples, not verified assets or permissions. Do not use this interface to assess systems you do not own or have explicit authorization to test.</div></section></div><div class="subhead-row"><h2>Prototype boundaries</h2><span class="light-label">TRANSPARENT BY DESIGN</span></div><div class="workflow-grid"><article class="workflow-card"><div class="workflow-head"><strong>Frontend only</strong><span>01</span></div><div class="workflow-line"><i style="width:100%"></i></div><p>No Django backend, accounts, database, or server-side records.</p></article><article class="workflow-card"><div class="workflow-head"><strong>Synthetic findings</strong><span>02</span></div><div class="workflow-line"><i style="width:100%"></i></div><p>All assets, scores, dates and metrics are for demonstration only.</p></article><article class="workflow-card"><div class="workflow-head"><strong>No scanner adapters</strong><span>03</span></div><div class="workflow-line"><i style="width:0%"></i></div><p>Nmap and OWASP ZAP are not invoked or connected.</p></article><article class="workflow-card"><div class="workflow-head"><strong>No live verification</strong><span>04</span></div><div class="workflow-line"><i style="width:0%"></i></div><p>Remediation states are local UI changes, not verified fixes.</p></article></div>`;
  }

  const views={overview:overviewView,assets:assetsView,findings:findingsView,remediation:remediationView,analytics:analyticsView,reports:reportsView,settings:settingsView};
  function render() {
    content.innerHTML=(views[activePage]||overviewView)();
    topContext.textContent=(pageNames[activePage]||'Overview').toUpperCase();
    document.querySelectorAll('.nav-item[data-page]').forEach(el=>{
      const current=el.dataset.page===activePage;
      el.classList.toggle('active',current);
      if(current)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
    });
    document.getElementById('open-count').textContent=String(openFindings().length).padStart(2,'0');
    document.title=`${pageNames[activePage]||'Overview'} · SentinelX`;
    document.getElementById('global-search').value=globalQuery;
  }
  function go(page) { if(!views[page])return; activePage=page; render(); closeNav(); content.focus({preventScroll:true}); window.scrollTo({top:0,behavior:'smooth'}); }
  function saveStatus(id,status) {
    const item=findings.find(f=>f.id===id); if(!item)return;
    item.status=status;
    const data=Object.fromEntries(findings.map(f=>[f.id,f.status]));
    try{localStorage.setItem('sentinelx-demo-status',JSON.stringify(data));}catch{}
    render(); toast(`${id} moved to ${status}.`,'This change is local to this browser; no rescan was performed.');
  }
  function toast(message,detail='',kind='') {
    const stack=document.getElementById('toast-stack'); const el=document.createElement('div');el.className=`toast ${kind}`;el.innerHTML=`<i></i><span>${message}${detail?`<small>${detail}</small>`:''}</span>`;stack.appendChild(el);window.setTimeout(()=>el.remove(),4400);
  }
  function showModal(opener=document.activeElement){const overlay=document.getElementById('overlay');modalOpener=opener;overlay.hidden=false;document.getElementById('confirm-scan').focus();}
  function hideModal(){document.getElementById('overlay').hidden=true;const opener=modalOpener;modalOpener=null;if(opener?.isConnected)opener.focus();}
  function closeNav(){document.getElementById('sidebar').classList.remove('open');document.getElementById('mobile-menu').setAttribute('aria-expanded','false');document.querySelector('.mobile-backdrop')?.classList.remove('visible');}
  function openNav(){document.getElementById('sidebar').classList.add('open');document.getElementById('mobile-menu').setAttribute('aria-expanded','true');let b=document.querySelector('.mobile-backdrop');if(!b){b=document.createElement('div');b.className='mobile-backdrop';b.addEventListener('click',closeNav);document.body.appendChild(b);}b.classList.add('visible');}
  function exportCsv(){
    const headers=['Finding ID','Title','Category','Asset','Asset type','Severity','CVSS','Status','Discovered','Recommendation'];
    const rows=findings.map(f=>[f.id,f.title,f.category,f.asset,f.type,f.severity,f.cvss.toFixed(1),f.status,f.age,f.recommendation]);
    const quote=v=>`"${String(v).replaceAll('"','""')}"`;
    const csv=[headers,...rows].map(row=>row.map(quote).join(',')).join('\r\n');
    const blob=new Blob([new Uint8Array([0xEF,0xBB,0xBF]),csv],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='sentinelx-synthetic-findings.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);toast('Synthetic findings exported.','The CSV is clearly marked as demo data.');
  }
  function simulateAssessment(){hideModal();lastAssessment=`Today, ${formatCurrentTime()}`;toast('Demo assessment simulated.','No scanners ran and no targets were contacted.');if(activePage==='overview'){render();content.focus({preventScroll:true});}}

  document.addEventListener('click',e=>{
    const page=e.target.closest('[data-page]');if(page){e.preventDefault();go(page.dataset.page);return;}
    const sev=e.target.closest('[data-severity]');if(sev){severityFilter=sev.dataset.severity;render();return;}
    const action=e.target.closest('[data-action]')?.dataset.action;
    if(action==='open-scan')showModal(e.target.closest('[data-action]'));else if(action==='export-csv')exportCsv();else if(action==='print-report'){toast('Print view opened.','Save as PDF from your browser print dialog.');window.print();}else if(action==='notifications')toast('No new notifications.','This demo workspace has no live alert stream.');
  });
  document.addEventListener('change',e=>{if(e.target.matches('[data-status-id]'))saveStatus(e.target.dataset.statusId,e.target.value);});
  const search=document.getElementById('global-search');
  search.addEventListener('input',()=>{globalQuery=search.value.trim();if(activePage!=='findings'&&globalQuery){activePage='findings';render();search.focus({preventScroll:true});}else if(activePage==='findings'){const pos=window.scrollY;render();search.focus({preventScroll:true});window.scrollTo(0,pos);}});
  search.addEventListener('keydown',e=>{if(e.key==='Escape'){search.value='';globalQuery='';render();}if(e.key==='Enter'&&search.value.trim())go('findings');});
  document.addEventListener('keydown',e=>{
    const overlay=document.getElementById('overlay');
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(overlay.hidden)search.focus();}
    if(!overlay.hidden&&e.key==='Tab'){
      const focusable=[...overlay.querySelectorAll('button:not([disabled]),[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')];
      const first=focusable[0],last=focusable.at(-1);
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      else if(!overlay.contains(document.activeElement)){e.preventDefault();first.focus();}
    }
    if(e.key==='Escape'&&!overlay.hidden)hideModal();
  });
  document.getElementById('mobile-menu').addEventListener('click',()=>document.getElementById('sidebar').classList.contains('open')?closeNav():openNav());
  document.getElementById('modal-close').addEventListener('click',hideModal);
  document.getElementById('cancel-scan').addEventListener('click',hideModal);
  document.getElementById('confirm-scan').addEventListener('click',simulateAssessment);
  document.getElementById('overlay').addEventListener('click',e=>{if(e.target.id==='overlay')hideModal();});
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
  render();
})();
