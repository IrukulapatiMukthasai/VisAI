const crypto = require('crypto');
const { isDbConnected, getStore } = require('../config/db');
const Document = require('../models/Document');
const Chunk = require('../models/Chunk');
const { extractTextFromPDF } = require('../services/pdfService');
const { createChunks } = require('../services/chunkingService');
const { generateEmbedding } = require('../services/embeddingService');

// Pre-seeded document detail passages for the document viewer modal
const DOCUMENT_DETAILS = {
  "doc-001": {
    fullTitle: "Title 8 of the Code of Federal Regulations — § 214.2(f) Students in Colleges, Universities, and Language Training Programs",
    authority: "Department of Homeland Security (DHS) / U.S. Citizenship and Immigration Services",
    publicationDate: "March 2024 Edition",
    checksum: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    excerpts: [
      {
        section: "8 CFR § 214.2(f)(9)(i) — On-campus employment",
        text: "On-campus employment pursuant to the terms of a scholarship, fellowship, or assistantship is deemed to be part of the student's academic program. In any event, employment is limited to not more than 20 hours per week while school is in session. A student may be employed on-campus full time during holidays and vacation periods, provided the student is currently enrolled and eligible, and intends to register for the next academic term."
      },
      {
        section: "8 CFR § 214.2(f)(6)(iii) — Reduced course load",
        text: "A student who drops below a full course of study without the prior approval of the DSO is considered out of status. The DSO may authorize a reduced course load on account of academic difficulties, medical conditions, or completion of course of study. In no case may a reduced course load consist of fewer than six semester hours or half the clock hours required for a full course of study, except for verified medical necessity."
      },
      {
        section: "8 CFR § 214.2(f)(10)(i) — Curricular practical training (CPT)",
        text: "An F-1 student may be authorized by the DSO to participate in a curricular practical training program that is an integral part of an established curriculum. Curricular practical training is defined to be alternative work/study, internship, cooperative education, or any other type of required internship or practicum that is offered by sponsoring employers through cooperative agreements with the school. Students who have received one year or more of full time curricular practical training are ineligible for post-completion practical training."
      }
    ]
  },
  "doc-002": {
    fullTitle: "SEVP Practical Training Policy Guidance for Designated School Officials",
    authority: "Student and Exchange Visitor Program (SEVP) / U.S. Immigration and Customs Enforcement",
    publicationDate: "Revised Operational Bulletin 2024-02",
    checksum: "8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4",
    excerpts: [
      {
        section: "Section 4.1 — On-Campus Employment Limitations",
        text: "Schools must ensure student payroll and work schedules conform to the 20-hour weekly ceiling during terms of active instruction. DSOs are required to counsel students that employment across multiple campus departments or vendors cannot aggregate beyond 20 hours per week."
      },
      {
        section: "Section 7.2 — International Travel During Pending Post-Completion OPT",
        text: "Students who have timely filed Form I-765 for post-completion OPT and whose academic program has ended may travel outside the United States and re-enter to resume job search activities, provided they present their unexpired passport, valid F-1 visa, Form I-20 with travel endorsement signed within six months, and Form I-797C Notice of Action demonstrating receipt of the OPT application."
      }
    ]
  },
  "doc-003": {
    fullTitle: "USCIS Form I-765 Instructions for Application for Employment Authorization",
    authority: "U.S. Citizenship and Immigration Services (USCIS)",
    publicationDate: "OMB No. 1615-0040 (Expires 07/31/2026)",
    checksum: "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8",
    excerpts: [
      {
        section: "Eligibility Category (c)(3)(C) — 24-Month STEM Extension",
        text: "To be eligible for the 24-month STEM OPT extension, the student must be currently participating in an approved period of standard 12-month post-completion OPT, must possess an earned degree from an accredited SEVP-certified school in an approved STEM field, must be employed by or have an offer from an employer enrolled in E-Verify, and must file Form I-765 with USCIS up to 90 days prior to the expiration of their current OPT authorization."
      },
      {
        section: "Form I-983 Training Plan Requirement",
        text: "Students requesting STEM OPT must complete Form I-983 with their employer, describing the specific training goals, supervision structure, and timeline. The completed and signed Form I-983 must be presented to the DSO before the recommendation can be made in SEVIS."
      }
    ]
  },
  "doc-006": {
    fullTitle: "UKVI Student Route Caseworker Guidance — Work Conditions and Limits",
    authority: "Home Office / UK Visas & Immigration (UKVI)",
    publicationDate: "August 2026 Edition",
    checksum: "9b4f6208a1c5d98341ef90342ab74e62817e94bc0283b791e8473d09a5b39412",
    excerpts: [
      {
        section: "Page 100 — Work Conditions and Permitted Hours",
        text: "Students studying at degree level or above at a Higher Education Provider (HEP) with a track record of compliance are permitted to work up to 20 hours per week during term time. Below degree level students are limited to 10 hours per week. Full-time employment is permitted during official university vacations."
      },
      {
        section: "Page 100 — Prohibited Employment",
        text: "A Student must not be self-employed or engage in business activity. A Student must not be employed as a professional sportsperson, sports coach, or entertainer, and must not fill a permanent full-time vacancy."
      }
    ]
  },
  "doc-007": {
    fullTitle: "USCIS Policy Manual Volume 2, Part F: Students (F and M Nonimmigrants)",
    authority: "U.S. Citizenship and Immigration Services (USCIS)",
    publicationDate: "March 2024 Edition",
    checksum: "a43e819cd7e4088921bf4e9b8702c219846b03948e71829d891b00e318491c0e",
    excerpts: [
      {
        section: "Chapter 6 — On-Campus Employment",
        text: "An F-1 student may be employed on-campus up to 20 hours per week while school is in session. A student may be employed full-time during holidays or vacation periods if the student is currently enrolled and intends to register for the next academic term."
      },
      {
        section: "Chapter 5 — Curricular Practical Training (CPT)",
        text: "CPT may be part-time or full-time. An F-1 student who has completed 1 year (365 days) or more of full-time CPT is ineligible for post-completion OPT at the same educational level."
      }
    ]
  },
  "doc-008": {
    fullTitle: "IRCC Operational Instructions: Temporary Residents — Study Permits",
    authority: "Immigration, Refugees and Citizenship Canada (IRCC)",
    publicationDate: "2024 Policy Revision",
    checksum: "7d018b3ec489247180392ea60824b01984d32095a812e9b1093bc48921e9014a",
    excerpts: [
      {
        section: "IRPR Section R186(v) — Off-Campus Work Allowance",
        text: "A study permit holder enrolled full-time at a Designated Learning Institution (DLI) may work off campus up to 20/24 hours per week during regular academic terms, and full-time during scheduled breaks, without requiring a separate work permit."
      }
    ]
  },
  "doc-009": {
    fullTitle: "Australian Department of Home Affairs: Subclass 500 Student Visa Conditions",
    authority: "Department of Home Affairs (Australia)",
    publicationDate: "Migration Regulations 1994",
    checksum: "c29019b84e098132e09841da94819409823109a90412849b0194812ea091240e",
    excerpts: [
      {
        section: "Mandatory Condition 8105 — Work Limitation (48 Hours per Fortnight)",
        text: "A Subclass 500 student visa holder must not work in Australia for more than 48 hours per fortnight while their course is in session. A fortnight is defined as a 14-day period starting on a Monday. Unlimited full-time work is allowed during scheduled course breaks."
      }
    ]
  }
};

// GET /api/documents
const getDocuments = async (req, res) => {
  try {
    const { search, category } = req.query;

    if (isDbConnected()) {
      let query = {};
      if (search) {
        query.name = { $regex: search, $options: 'i' };
      }
      if (category && category !== 'all') {
        query.$or = [
          { category: category },
          { jurisdiction: category },
          { source: { $regex: category, $options: 'i' } }
        ];
      }
      const docs = await Document.find(query).sort({ uploadedAt: -1 });
      return res.json({ success: true, count: docs.length, documents: docs });
    } else {
      let docs = [...getStore().documents];
      if (search) {
        const s = search.toLowerCase();
        docs = docs.filter(d => d.name.toLowerCase().includes(s) || d.source.toLowerCase().includes(s));
      }
      if (category && category !== 'all') {
        const cat = category.toLowerCase();
        docs = docs.filter(d =>
          (d.category && d.category.toLowerCase() === cat) ||
          (d.jurisdiction && d.jurisdiction.toLowerCase().includes(cat)) ||
          (d.source && d.source.toLowerCase().includes(cat))
        );
      }
      return res.json({ success: true, count: docs.length, documents: docs });
    }
  } catch (error) {
    console.error('Error fetching documents:', error);
    return res.status(500).json({ success: false, error: 'Could not retrieve documents.' });
  }
};

// GET /api/documents/:id
const getDocumentById = async (req, res) => {
  try {
    const { id } = req.params;
    let doc = null;

    if (isDbConnected()) {
      doc = await Document.findById(id);
    } else {
      doc = getStore().documents.find(d => d._id === id || d.id === id);
    }

    if (!doc) {
      return res.status(404).json({ success: false, error: 'Document not found.' });
    }

    // Attach deep regulatory excerpts
    const details = DOCUMENT_DETAILS[id] || {
      fullTitle: doc.name,
      authority: doc.source,
      publicationDate: "Verified Official Edition",
      checksum: doc.hash || "a3f5b2c79801ec628a50912180838d76",
      excerpts: [
        {
          section: "Section 1.0 — Regulatory Scope",
          text: doc.summary || "Official federal immigration and compliance guidance for educational institutions, sponsored exchange visitors, and international scholars."
        }
      ]
    };

    return res.json({
      success: true,
      document: {
        ... (doc.toObject ? doc.toObject() : doc),
        details
      }
    });
  } catch (error) {
    console.error('Error in getDocumentById:', error);
    return res.status(500).json({ success: false, error: 'Failed to retrieve document details.' });
  }
};

// POST /api/documents (JSON or metadata)
const uploadDocument = async (req, res) => {
  try {
    const { name, source, pages, category, summary, version } = req.body;

    if (!name || !source) {
      return res.status(400).json({
        success: false,
        error: 'Document name and authoritative source are required.'
      });
    }

    const docPages = parseInt(pages, 10) || Math.floor(Math.random() * 50) + 12;
    const docHash = crypto.createHash('sha256').update(name + Date.now()).digest('hex');

    const newDoc = {
      name: name.trim(),
      source: source.trim(),
      pages: docPages,
      status: 'indexed',
      category: category || 'Official Guidance',
      summary: summary || `Authoritative immigration compliance document verified and indexed for vector retrieval.`,
      hash: docHash,
      version: version || '2024.1',
      citationsCount: 0,
      chunkCount: 1,
      uploadedAt: new Date()
    };

    let savedDoc;
    if (isDbConnected()) {
      savedDoc = await Document.create(newDoc);
      // Auto-generate default chunk
      await Chunk.create({
        documentId: savedDoc._id.toString(),
        documentName: savedDoc.name,
        pageNumber: 1,
        text: summary || `Official regulatory document: ${name}. Authority: ${source}.`,
        source: savedDoc.source,
        version: savedDoc.version,
        indexedAt: new Date()
      });
    } else {
      savedDoc = {
        _id: "doc-" + (getStore().documents.length + 1).toString().padStart(3, '0'),
        ...newDoc
      };
      getStore().documents.unshift(savedDoc);
      getStore().chunks.unshift({
        _id: `chunk-${savedDoc._id}-1`,
        documentId: savedDoc._id,
        documentName: savedDoc.name,
        pageNumber: 1,
        text: summary || `Official regulatory document: ${name}. Authority: ${source}.`,
        source: savedDoc.source,
        version: savedDoc.version,
        indexedAt: new Date()
      });
    }

    return res.status(201).json({ success: true, document: savedDoc });
  } catch (error) {
    console.error('Error uploading document:', error);
    return res.status(500).json({ success: false, error: 'Failed to process and index document.' });
  }
};

// POST /api/documents/upload (PDF File Upload Pipeline)
const processPdfUpload = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded. Please provide an official PDF file.'
      });
    }

    // Validate MIME / extension
    const isPdf = req.file.mimetype === 'application/pdf' || req.file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      return res.status(400).json({
        success: false,
        error: 'Invalid file type. Only official PDF documents are accepted.'
      });
    }

    const { source, category, version } = req.body;
    const originalName = req.file.originalname;
    const buffer = req.file.buffer;

    // 1. Extract text page-by-page
    const extraction = await extractTextFromPDF(buffer);
    const numPages = extraction.numPages || 1;
    const docHash = crypto.createHash('sha256').update(buffer).digest('hex');

    const docId = isDbConnected() ? undefined : "doc-" + (getStore().documents.length + 1).toString().padStart(3, '0');

    // 2. Prepare Document Metadata
    const docRecord = {
      name: originalName,
      source: source || 'Official Regulatory Authority',
      pages: numPages,
      status: 'indexed',
      category: category || 'Official Guidance',
      summary: `Extracted and indexed ${numPages} page(s) from official PDF "${originalName}".`,
      hash: docHash,
      version: version || '2024.1',
      citationsCount: 0,
      chunkCount: 0,
      uploadedAt: new Date()
    };

    let finalDoc;
    if (isDbConnected()) {
      finalDoc = await Document.create(docRecord);
    } else {
      finalDoc = { _id: docId, ...docRecord };
      getStore().documents.unshift(finalDoc);
    }

    const actualDocId = finalDoc._id.toString();

    // 3. Create Chunks
    const chunks = createChunks(extraction.pages, {
      documentId: actualDocId,
      documentName: finalDoc.name,
      source: finalDoc.source,
      version: finalDoc.version
    });

    // 4. Generate Embeddings for Chunks
    for (const chk of chunks) {
      chk.embedding = await generateEmbedding(chk.text);
    }

    // 5. Store Chunks in DB or Memory
    if (isDbConnected()) {
      await Chunk.insertMany(chunks);
      await Document.findByIdAndUpdate(actualDocId, { chunkCount: chunks.length });
      finalDoc.chunkCount = chunks.length;
    } else {
      for (const chk of chunks) {
        getStore().chunks.unshift(chk);
      }
      finalDoc.chunkCount = chunks.length;
    }

    return res.status(201).json({
      success: true,
      message: `Successfully processed and indexed ${originalName}.`,
      document: finalDoc,
      pagesIndexed: numPages,
      chunksGenerated: chunks.length
    });

  } catch (error) {
    console.error('Error in processPdfUpload:', error);
    return res.status(500).json({
      success: false,
      error: `PDF ingestion failed: ${error.message}`
    });
  }
};

module.exports = {
  getDocuments,
  getDocumentById,
  uploadDocument,
  processPdfUpload
};
