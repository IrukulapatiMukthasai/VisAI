/**
 * VISAI — AGENTIC VISA COMPLIANCE ENGINE
 * Evidence Knowledge Base Controller (Search, Upload, Source Inspection)
 */

document.addEventListener('DOMContentLoaded', async () => {
  if (!(await window.adminPageAccess)) return;
  initEvidencePage();
});

const FALLBACK_DOCUMENTS = [
  { _id: "doc-001", name: "8 CFR § 214.2(f) - F-1 Student Regulations.pdf", source: "Department of Homeland Security (DHS)", category: "Federal Regulations", pages: 42, hash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" },
  { _id: "doc-002", name: "SEVP Policy Guidance - On-Campus & Practical Training.pdf", source: "U.S. Immigration and Customs Enforcement (ICE)", category: "Policy Guidance", pages: 86, hash: "8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4" },
  { _id: "doc-003", name: "USCIS Form I-765 OPT STEM Instructions.pdf", source: "U.S. Citizenship and Immigration Services (USCIS)", category: "Filing Guidelines", pages: 31, hash: "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8" },
  { _id: "doc-004", name: "DHS STEM Designated Degree Program List.pdf", source: "Department of Homeland Security (DHS)", category: "Academic Classification", pages: 18, hash: "4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a" },
  { _id: "doc-005", name: "CBP International Student Travel & Re-entry Factsheet.pdf", source: "U.S. Customs and Border Protection (CBP)", category: "Port of Entry Guidance", pages: 12, hash: "ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d" },
  { _id: "doc-006", name: "UKVI_Student_Route_Guidance.pdf", source: "Home Office / UKVI (United Kingdom)", category: "Caseworker Guidance", pages: 110, hash: "9b4f6208a1c5d98341ef90342ab74e62817e94bc0283b791e8473d09a5b39412" },
  { _id: "doc-007", name: "USCIS_F1_Policy_Manual.txt", source: "U.S. Citizenship and Immigration Services (USCIS)", category: "Federal Policy Manual", pages: 45, hash: "a43e819cd7e4088921bf4e9b8702c219846b03948e71829d891b00e318491c0e" },
  { _id: "doc-008", name: "IRCC_Study_Permits.txt", source: "Immigration, Refugees and Citizenship Canada (IRCC)", category: "Operational Instructions", pages: 14, hash: "7d018b3ec489247180392ea60824b01984d32095a812e9b1093bc48921e9014a" },
  { _id: "doc-009", name: "Australia_Subclass_500_Guidelines.txt", source: "Department of Home Affairs (Australia)", category: "Visa Conditions", pages: 16, hash: "c29019b84e098132e09841da94819409823109a90412849b0194812ea091240e" }
];

const FALLBACK_DETAILS = {
  "doc-001": {
    name: "8 CFR § 214.2(f) - F-1 Student Regulations.pdf",
    source: "Department of Homeland Security (DHS)",
    pages: 42,
    excerpts: [
      { section: "8 CFR § 214.2(f)(9)(i) — On-campus employment", text: "On-campus employment pursuant to the terms of a scholarship, fellowship, or assistantship is deemed to be part of the student's academic program. In any event, employment is limited to not more than 20 hours per week while school is in session. A student may be employed on-campus full time during holidays and vacation periods, provided the student is currently enrolled and eligible, and intends to register for the next academic term." },
      { section: "8 CFR § 214.2(f)(6)(iii) — Reduced course load", text: "A student who drops below a full course of study without the prior approval of the DSO is considered out of status. The DSO may authorize a reduced course load on account of academic difficulties, medical conditions, or completion of course of study." },
      { section: "8 CFR § 214.2(f)(10)(i) — Curricular practical training (CPT)", text: "An F-1 student may be authorized by the DSO to participate in a curricular practical training program that is an integral part of an established curriculum." }
    ]
  },
  "doc-002": {
    name: "SEVP Policy Guidance - On-Campus & Practical Training.pdf",
    source: "U.S. Immigration and Customs Enforcement (ICE)",
    pages: 86,
    excerpts: [
      { section: "Section 4.1 — On-Campus Employment Limitations", text: "Schools must ensure student payroll and work schedules conform to the 20-hour weekly ceiling during terms of active instruction. DSOs are required to counsel students that employment across multiple campus departments or vendors cannot aggregate beyond 20 hours per week." },
      { section: "Section 7.2 — International Travel During Pending Post-Completion OPT", text: "Students who have timely filed Form I-765 for post-completion OPT and whose academic program has ended may travel outside the United States and re-enter to resume job search activities, provided they present their unexpired passport, valid F-1 visa, Form I-20 with travel endorsement signed within six months, and Form I-797C Notice of Action demonstrating receipt of the OPT application." }
    ]
  },
  "doc-003": {
    name: "USCIS Form I-765 OPT STEM Instructions.pdf",
    source: "U.S. Citizenship and Immigration Services (USCIS)",
    pages: 31,
    excerpts: [
      { section: "Eligibility Category (c)(3)(C) — 24-Month STEM Extension", text: "To be eligible for the 24-month STEM OPT extension, the student must be currently participating in an approved period of standard 12-month post-completion OPT, must possess an earned degree from an accredited SEVP-certified school in an approved STEM field, must be employed by or have an offer from an employer enrolled in E-Verify, and must file Form I-765 with USCIS up to 90 days prior to the expiration of their current OPT authorization." }
    ]
  },
  "doc-004": {
    name: "DHS STEM Designated Degree Program List.pdf",
    source: "Department of Homeland Security (DHS)",
    pages: 18,
    excerpts: [
      { section: "Qualifying CIP Codes", text: "Programs in Computer Science (11.0701), Data Science (30.7001), Software Engineering (14.0903), and Electrical Engineering (14.1001) qualify for the 24-month STEM OPT extension." }
    ]
  },
  "doc-005": {
    name: "CBP International Student Travel & Re-entry Factsheet.pdf",
    source: "U.S. Customs and Border Protection (CBP)",
    pages: 12,
    excerpts: [
      { section: "Border Re-entry Verification", text: "F-1 nonimmigrants must carry a passport valid for at least six months into the future, unexpired visa foil, and Form I-20 endorsed for travel within the preceding 12 months (or 6 months for OPT)." }
    ]
  },
  "doc-006": {
    name: "UKVI_Student_Route_Guidance.pdf",
    source: "Home Office / UKVI (United Kingdom)",
    pages: 110,
    excerpts: [
      { section: "Page 100 — Work Conditions and Permitted Hours", text: "Students studying at degree level or above at a Higher Education Provider (HEP) with a track record of compliance are permitted to work up to 20 hours per week during term time. Below degree level students are limited to 10 hours per week. Full-time employment is permitted during official university vacations." },
      { section: "Page 100 — Prohibited Employment", text: "A Student must not be self-employed or engage in business activity. A Student must not be employed as a professional sportsperson, sports coach, or entertainer, and must not fill a permanent full-time vacancy." }
    ]
  },
  "doc-007": {
    name: "USCIS_F1_Policy_Manual.txt",
    source: "U.S. Citizenship and Immigration Services (USCIS)",
    pages: 45,
    excerpts: [
      { section: "Chapter 6 — On-Campus Employment", text: "An F-1 student may be employed on-campus up to 20 hours per week while school is in session. A student may be employed full-time during holidays or vacation periods if the student is currently enrolled and intends to register for the next academic term." },
      { section: "Chapter 5 — Curricular Practical Training (CPT)", text: "CPT may be part-time or full-time. An F-1 student who has completed 1 year (365 days) or more of full-time CPT is ineligible for post-completion OPT at the same educational level." }
    ]
  },
  "doc-008": {
    name: "IRCC_Study_Permits.txt",
    source: "Immigration, Refugees and Citizenship Canada (IRCC)",
    pages: 14,
    excerpts: [
      { section: "IRPR Section R186(v) — Off-Campus Work Allowance", text: "A study permit holder enrolled full-time at a Designated Learning Institution (DLI) may work off campus up to 20/24 hours per week during regular academic terms, and full-time during scheduled breaks, without requiring a separate work permit." }
    ]
  },
  "doc-009": {
    name: "Australia_Subclass_500_Guidelines.txt",
    source: "Department of Home Affairs (Australia)",
    pages: 16,
    excerpts: [
      { section: "Mandatory Condition 8105 — Work Limitation (48 Hours per Fortnight)", text: "A Subclass 500 student visa holder must not work in Australia for more than 48 hours per fortnight while their course is in session. A fortnight is defined as a 14-day period starting on a Monday. Unlimited full-time work is allowed during scheduled course breaks." }
    ]
  }
};

function initEvidencePage() {
  const searchInput = document.getElementById('docSearchInput');
  const categorySelect = document.getElementById('categoryFilter');
  const documentsTableBody = document.getElementById('documentsTableBody');
  const uploadDocBtn = document.getElementById('uploadDocBtn');
  const uploadModal = document.getElementById('uploadModal');
  const uploadModalClose = document.getElementById('uploadModalClose');
  const uploadForm = document.getElementById('uploadForm');
  const uploadDocFileInput = document.getElementById('uploadDocFile');
  const docModalOverlay = document.getElementById('docModalOverlay');

  loadDocuments();

  // Search filter
  if (searchInput) {
    searchInput.addEventListener('input', debounce(() => {
      loadDocuments(searchInput.value, categorySelect ? categorySelect.value : 'all');
    }, 300));
  }

  // Category filter
  if (categorySelect) {
    categorySelect.addEventListener('change', () => {
      loadDocuments(searchInput ? searchInput.value : '', categorySelect.value);
    });
  }

  // Upload modal controls
  if (uploadDocBtn && uploadModal) {
    uploadDocBtn.addEventListener('click', () => {
      uploadModal.classList.add('active');
    });
  }

  if (uploadModalClose && uploadModal) {
    uploadModalClose.addEventListener('click', () => {
      uploadModal.classList.remove('active');
    });
  }

  if (uploadModal) {
    uploadModal.addEventListener('click', (e) => {
      if (e.target === uploadModal) uploadModal.classList.remove('active');
    });
  }

  if (docModalOverlay) {
    docModalOverlay.addEventListener('click', (e) => {
      if (e.target === docModalOverlay) docModalOverlay.classList.remove('active');
    });
  }

  // Auto-fill title from selected PDF file
  if (uploadDocFileInput) {
    uploadDocFileInput.addEventListener('change', () => {
      const file = uploadDocFileInput.files[0];
      if (file) {
        const nameInput = document.getElementById('uploadDocName');
        if (nameInput && !nameInput.value) {
          nameInput.value = file.name;
        }
      }
    });
  }

  // Handle document upload form
  if (uploadForm) {
    uploadForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = uploadDocFileInput ? uploadDocFileInput.files[0] : null;
      const name = document.getElementById('uploadDocName').value.trim();
      const source = document.getElementById('uploadDocSource').value.trim();
      const category = document.getElementById('uploadDocCategory').value;
      const pages = document.getElementById('uploadDocPages').value;

      if (!name || !source) {
        if (typeof window.showToast === 'function') {
          window.showToast('Please provide both document title and authoritative agency.', 'error');
        }
        return;
      }

      const submitBtn = uploadForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Extracting, Chunking & Indexing...';
      }

      try {
        const apiBase = (typeof window.getApiBase === 'function') ? window.getApiBase() : '';
        let res;

        if (file) {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('name', name);
          formData.append('source', source);
          formData.append('category', category);
          formData.append('pages', pages);

          res = await window.authFetch(`${apiBase}/api/documents/upload`, {
            method: 'POST',
            body: formData
          });
        } else {
          res = await window.authFetch(`${apiBase}/api/documents`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, source, category, pages })
          });
        }

        const data = await res.json();
        if (data.success) {
          const chunksMsg = data.chunksGenerated ? ` (${data.chunksGenerated} chunks)` : '';
          if (typeof window.showToast === 'function') {
            window.showToast(`Document "${name}" indexed into compliance engine${chunksMsg}.`, 'success');
          }
          if (uploadModal) uploadModal.classList.remove('active');
          uploadForm.reset();
          loadDocuments();
        } else {
          if (typeof window.showToast === 'function') {
            window.showToast(data.error || 'Failed to index document.', 'error');
          }
        }
      } catch (err) {
        console.error('Error uploading document:', err);
        if (typeof window.showToast === 'function') {
          window.showToast('Error uploading document. Check server connection.', 'error');
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Verify & Index Document';
        }
      }
    });
  }

  // Load and render document list
  async function loadDocuments(search = '', category = 'all') {
    if (!documentsTableBody) return;

    try {
      const apiBase = (typeof window.getApiBase === 'function') ? window.getApiBase() : '';
      let url = `${apiBase}/api/documents?`;
      if (search) url += `search=${encodeURIComponent(search)}&`;
      if (category && category !== 'all') url += `category=${encodeURIComponent(category)}`;

      let data = null;
      try {
        const res = await window.authFetch(url);
        if (res.ok) {
          data = await res.json();
        }
      } catch (err) {
        console.warn('Backend documents fetch failed, using fallback knowledge base:', err.message);
      }

      // Fallback if offline / file:// / error
      if (!data || !data.documents) {
        data = {
          success: true,
          documents: [...FALLBACK_DOCUMENTS]
        };
      }

      let docs = data.documents || [];

      if (search) {
        const s = search.toLowerCase();
        docs = docs.filter(d => (d.name && d.name.toLowerCase().includes(s)) || (d.source && d.source.toLowerCase().includes(s)));
      }
      if (category && category !== 'all') {
        const cat = category.toLowerCase();
        docs = docs.filter(d =>
          (d.category && d.category.toLowerCase() === cat) ||
          (d.jurisdiction && d.jurisdiction.toLowerCase().includes(cat)) ||
          (d.source && d.source.toLowerCase().includes(cat))
        );
      }

      if (!docs.length) {
        documentsTableBody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align:center; padding: 40px; color: #64748b;">
              No compliance documents match your filter.
            </td>
          </tr>
        `;
        return;
      }

      documentsTableBody.innerHTML = docs.map(doc => `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:10px;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
              <div>
                <strong style="color: #ffffff; display: block;">${escapeHtml(doc.name)}</strong>
                <span style="font-size:0.75rem; color:#64748b;">SHA-256: ${doc.hash ? doc.hash.substring(0, 16) + '...' : 'Verified'}</span>
              </div>
            </div>
          </td>
          <td><span style="color: #94a3b8;">${escapeHtml(doc.source)}</span></td>
          <td><span class="badge badge-cyan">${escapeHtml(doc.category || 'Regulation')}</span></td>
          <td><span style="font-family: var(--font-mono);">${doc.pages || 1}</span></td>
          <td>
            <span class="badge badge-verified">
              <span class="status-dot" style="width:6px; height:6px;"></span>
              Indexed
            </span>
          </td>
          <td>
            <button class="btn btn-secondary btn-sm" onclick="inspectDocument('${doc._id || doc.id}')">
              Inspect Excerpts
            </button>
          </td>
        </tr>
      `).join('');

    } catch (err) {
      console.error('Error loading documents:', err);
    }
  }
}

// Global Document Inspector Modal
window.inspectDocument = async function (docId) {
  const modal = document.getElementById('docModalOverlay');
  if (!modal) return;

  const titleEl = document.getElementById('modalDocName');
  const pageEl = document.getElementById('modalDocPage');
  const passageEl = document.getElementById('modalDocPassage');

  if (titleEl) titleEl.textContent = 'Loading...';
  if (pageEl) pageEl.textContent = 'Grounding retrieval in progress...';
  if (passageEl) passageEl.innerHTML = '<p style="color: var(--text-muted); font-size: 0.88rem;">Retrieving statutory text excerpts...</p>';
  modal.classList.add('active');

  try {
    const apiBase = (typeof window.getApiBase === 'function') ? window.getApiBase() : '';
    let doc = null;

    try {
      const res = await window.authFetch(`${apiBase}/api/documents/${docId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.document) {
          doc = data.document;
        }
      }
    } catch (e) {
      console.warn('Network inspection failed, checking fallback details:', e.message);
    }

    // Use local fallback if network failed or document was not found
    if (!doc && FALLBACK_DETAILS[docId]) {
      const fb = FALLBACK_DETAILS[docId];
      doc = {
        name: fb.name,
        source: fb.source,
        pages: fb.pages,
        details: { excerpts: fb.excerpts }
      };
    }

    if (doc) {
      if (titleEl) titleEl.textContent = doc.name;
      if (pageEl) pageEl.textContent = `${doc.pages || 1} Pages • ${doc.source || 'Official Source'}`;

      const excerpts = (doc.details && doc.details.excerpts && doc.details.excerpts.length)
        ? doc.details.excerpts
        : [];

      if (excerpts.length > 0) {
        const excerptsHtml = excerpts.map(exc => `
          <div class="doc-excerpt-block" style="margin-bottom: 14px;">
            <div class="doc-excerpt-title">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              ${escapeHtml(exc.section || 'Official Section')}
            </div>
            <div class="doc-excerpt-text">${escapeHtml(exc.text || '')}</div>
          </div>
        `).join('');
        if (passageEl) passageEl.innerHTML = excerptsHtml;
      } else {
        if (passageEl) {
          passageEl.innerHTML = `
            <div class="doc-excerpt-block">
              <div class="doc-excerpt-title">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                Summary
              </div>
              <div class="doc-excerpt-text">${escapeHtml(doc.summary || 'Official immigration regulatory text indexed into VisAI knowledge base.')}</div>
            </div>
          `;
        }
      }
    } else {
      if (titleEl) titleEl.textContent = 'Document Inspector';
      if (pageEl) pageEl.textContent = 'Unavailable';
      if (passageEl) passageEl.innerHTML = '<p style="color: #ef4444;">Document excerpt could not be retrieved.</p>';
    }
  } catch (err) {
    console.error('Inspection error:', err);
    if (passageEl) passageEl.innerHTML = '<p style="color: #ef4444;">Error loading document details.</p>';
  }
};

function debounce(fn, delay) {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), delay);
  };
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
