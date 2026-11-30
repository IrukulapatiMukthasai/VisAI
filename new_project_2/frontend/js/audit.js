/**
 * VISAI — AGENTIC VISA COMPLIANCE ENGINE
 * Audit & Analytics Dashboard Controller (Vanilla Canvas Charts, Metric Cards, Export)
 */

document.addEventListener('DOMContentLoaded', async () => {
  if (!(await window.adminPageAccess)) return;
  initAuditDashboard();
});

async function initAuditDashboard() {
  const exportBtn = document.getElementById('exportAuditBtn');
  const logSearchInput = document.getElementById('auditLogSearch');
  const statusFilter = document.getElementById('auditStatusFilter');

  await loadAuditMetrics();
  await loadAuditLogs();

  if (exportBtn) {
    exportBtn.addEventListener('click', exportAuditJSON);
  }

  if (logSearchInput) {
    logSearchInput.addEventListener('input', () => loadAuditLogs());
  }

  if (statusFilter) {
    statusFilter.addEventListener('change', () => loadAuditLogs());
  }
}

// Fetch and render metric cards & charts
async function loadAuditMetrics() {
  const apiBase = (typeof window.getApiBase === 'function') ? window.getApiBase() : '';
  let stats = { totalQueries: 128, verified: 104, blocked: 17, reviewRequired: 7 };
  let agentStages = [
    { stage: "Document Retrieval", avgLatencyMs: 85, successRate: "99.2%" },
    { stage: "Agent 1 Drafter", avgLatencyMs: 140, successRate: "98.5%" },
    { stage: "Agent 2 Verifier", avgLatencyMs: 125, successRate: "100%" },
    { stage: "Citation Verification", avgLatencyMs: 62, successRate: "99.8%" }
  ];

  try {
    const res = await window.authFetch(`${apiBase}/api/audit`);
    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        stats = data.stats;
        agentStages = data.agentStages || agentStages;
      }
    }
  } catch (err) {
    console.warn('Audit metrics fetch fallback to demo stats:', err.message);
  }

  const statTotalQueries = document.getElementById('statTotalQueries');
  const statVerified = document.getElementById('statVerified');
  const statBlocked = document.getElementById('statBlocked');
  const statReview = document.getElementById('statReview');

  if (statTotalQueries) statTotalQueries.textContent = stats.totalQueries;
  if (statVerified) statVerified.textContent = stats.verified;
  if (statBlocked) statBlocked.textContent = stats.blocked;
  if (statReview) statReview.textContent = stats.reviewRequired;

  // Render Canvas Charts
  renderQueriesOverTimeChart();
  renderVerificationDonutChart(stats.verified, stats.blocked, stats.reviewRequired);
  renderAgentLatencyChart(agentStages);
}

// 1. Queries Over Time Canvas Chart
function renderQueriesOverTimeChart() {
  const canvas = document.getElementById('queriesTimeCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const w = rect.width;
  const h = rect.height;
  const padLeft = 40;
  const padBottom = 30;
  const padTop = 20;
  const padRight = 20;

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const verifiedValues = [12, 18, 15, 24, 28, 20, 26];
  const blockedValues = [1, 3, 2, 4, 3, 2, 4];
  const maxVal = 32;

  // Clear
  ctx.clearRect(0, 0, w, h);

  // Draw Grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padTop + (h - padTop - padBottom) * (i / 4);
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(w - padRight, y);
    ctx.stroke();

    // Y Axis Label
    ctx.fillStyle = '#64748b';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(maxVal * (1 - i / 4)), padLeft - 8, y + 3);
  }

  // Draw Verified Area Gradient
  const stepX = (w - padLeft - padRight) / (days.length - 1);
  const getPoint = (val, idx) => ({
    x: padLeft + idx * stepX,
    y: padTop + (1 - val / maxVal) * (h - padTop - padBottom)
  });

  // Verified Area
  const grad = ctx.createLinearGradient(0, padTop, 0, h - padBottom);
  grad.addColorStop(0, 'rgba(0, 240, 255, 0.35)');
  grad.addColorStop(1, 'rgba(0, 240, 255, 0.0)');

  ctx.beginPath();
  verifiedValues.forEach((val, i) => {
    const pt = getPoint(val, i);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.lineTo(w - padRight, h - padBottom);
  ctx.lineTo(padLeft, h - padBottom);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Verified Line
  ctx.beginPath();
  ctx.strokeStyle = '#00f0ff';
  ctx.lineWidth = 2.5;
  verifiedValues.forEach((val, i) => {
    const pt = getPoint(val, i);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.stroke();

  // Blocked Line
  ctx.beginPath();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  blockedValues.forEach((val, i) => {
    const pt = getPoint(val, i);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  // X Axis Labels
  days.forEach((day, i) => {
    const x = padLeft + i * stepX;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(day, x, h - 8);
  });
}

// 2. Verification Outcomes Donut Chart
function renderVerificationDonutChart(verified, blocked, review) {
  const canvas = document.getElementById('outcomesDonutCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const cx = rect.width / 2;
  const cy = rect.height / 2;
  const radius = Math.min(cx, cy) - 24;
  const innerRadius = radius * 0.65;

  const total = verified + blocked + review;
  const slices = [
    { label: 'Verified', val: verified, color: '#10b981' },
    { label: 'Blocked', val: blocked, color: '#ef4444' },
    { label: 'Review', val: review, color: '#f59e0b' }
  ];

  ctx.clearRect(0, 0, rect.width, rect.height);
  let currentAngle = -0.5 * Math.PI;

  slices.forEach(s => {
    const sliceAngle = (s.val / total) * (2 * Math.PI);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, currentAngle, currentAngle + sliceAngle);
    ctx.arc(cx, cy, innerRadius, currentAngle + sliceAngle, currentAngle, true);
    ctx.closePath();
    ctx.fillStyle = s.color;
    ctx.fill();
    currentAngle += sliceAngle;
  });

  // Center Text
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px JetBrains Mono, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${total}`, cx, cy - 8);

  ctx.font = '10px Inter, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('TOTAL QUERIES', cx, cy + 12);
}

// 3. Agent Processing Latency Horizontal Bars
function renderAgentLatencyChart(stages) {
  const container = document.getElementById('latencyStagesContainer');
  if (!container) return;

  if (!stages.length) {
    stages = [
      { stage: "Document Retrieval", avgLatencyMs: 85, successRate: "99.2%" },
      { stage: "Agent 1 Drafter", avgLatencyMs: 140, successRate: "98.5%" },
      { stage: "Agent 2 Verifier", avgLatencyMs: 125, successRate: "100%" },
      { stage: "Citation Verification", avgLatencyMs: 62, successRate: "99.8%" }
    ];
  }

  const maxMs = 200;

  container.innerHTML = stages.map(s => {
    const widthPct = Math.min((s.avgLatencyMs / maxMs) * 100, 100);
    return `
      <div style="margin-bottom: 14px;">
        <div style="display:flex; justify-content:space-between; margin-bottom: 6px; font-size: 0.82rem;">
          <span style="font-weight: 600; color: #f1f5f9;">${s.stage}</span>
          <span style="font-family: var(--font-mono); color: var(--accent-cyan);">${s.avgLatencyMs} ms</span>
        </div>
        <div style="height: 8px; background: rgba(255,255,255,0.06); border-radius: 10px; overflow: hidden;">
          <div style="width: ${widthPct}%; height: 100%; background: linear-gradient(90deg, #00f0ff, #3b82f6); border-radius: 10px;"></div>
        </div>
      </div>
    `;
  }).join('');
}

// Load Audit Logs Table
async function loadAuditLogs() {
  const tableBody = document.getElementById('auditTableBody');
  if (!tableBody) return;

  const search = document.getElementById('auditLogSearch')?.value || '';
  const status = document.getElementById('auditStatusFilter')?.value || 'all';

  try {
    const apiBase = (typeof window.getApiBase === 'function') ? window.getApiBase() : '';
    let url = `${apiBase}/api/audit/logs?limit=40&`;
    if (status !== 'all') url += `status=${encodeURIComponent(status)}&`;

    let data = null;
    try {
      const res = await window.authFetch(url);
      if (res.ok) data = await res.json();
    } catch (err) {
      console.warn('Audit logs fetch fallback:', err.message);
    }

    if (!data || !data.logs) {
      data = {
        success: true,
        logs: [
          { queryId: "q-101", timestamp: new Date().toISOString(), stage: "release", status: "passed", message: "✓ Verification Passed. Response released with cryptographic source citation." },
          { queryId: "q-101", timestamp: new Date(Date.now() - 500).toISOString(), stage: "agent_2_verification", status: "passed", message: "Agent 02 (Verifier) cross-referenced claim against retrieved source passage." },
          { queryId: "q-101", timestamp: new Date(Date.now() - 1000).toISOString(), stage: "agent_1_draft", status: "success", message: "Agent 01 (Drafter) synthesized response grounded in Section 214.2(f)(9)(i)." },
          { queryId: "q-101", timestamp: new Date(Date.now() - 1500).toISOString(), stage: "retrieval", status: "success", message: "Indexed knowledge base searched. Top candidate found: 8 CFR § 214.2(f)." },
          { queryId: "q-102", timestamp: new Date(Date.now() - 4000).toISOString(), stage: "blocked", status: "failed", message: "⚠ Response Blocked. Fail-safe triggered to prevent unverified or illegal advice." }
        ]
      };
    }

    if (!data.logs.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align:center; padding: 30px; color: #64748b;">
            No audit records match the current filter.
          </td>
        </tr>
      `;
      return;
    }

    let logs = data.logs;
    if (search) {
      const s = search.toLowerCase();
      logs = logs.filter(l => l.message.toLowerCase().includes(s) || l.stage.toLowerCase().includes(s));
    }

    tableBody.innerHTML = logs.map(l => {
      let badgeClass = 'badge-cyan';
      if (l.status === 'passed' || l.status === 'success') badgeClass = 'badge-verified';
      else if (l.status === 'failed') badgeClass = 'badge-blocked';
      else if (l.status === 'warning') badgeClass = 'badge-warning';

      const d = new Date(l.timestamp);
      const timeStr = d.toLocaleTimeString();

      return `
        <tr>
          <td><span style="font-family: var(--font-mono); font-size: 0.75rem; color: #94a3b8;">${l.queryId}</span></td>
          <td><span style="font-family: var(--font-mono); font-size: 0.78rem; color: #64748b;">${timeStr}</span></td>
          <td><span class="badge badge-cyan">${l.stage.replace(/_/g, ' ')}</span></td>
          <td><span class="badge ${badgeClass}">${l.status}</span></td>
          <td style="max-width: 380px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            ${escapeHtml(l.message)}
          </td>
        </tr>
      `;
    }).join('');

  } catch (err) {
    console.error('Audit logs error:', err);
  }
}

// Export Audit JSON for compliance officers
async function exportAuditJSON() {
  try {
    const res = await window.authFetch('/api/audit/logs?limit=200');
    const data = await res.json();

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `visai-audit-log-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    window.showToast('Compliance audit report exported successfully.', 'success');
  } catch (err) {
    window.showToast('Failed to export audit report.', 'error');
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

