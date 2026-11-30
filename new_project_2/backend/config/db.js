const mongoose = require('mongoose');

let isConnected = false;

// Pre-seeded fallback data for offline / zero-config hackathon demo mode
const inMemoryStore = {
  documents: [
    {
      _id: "doc-001",
      name: "8 CFR § 214.2(f) - F-1 Student Regulations.pdf",
      source: "Department of Homeland Security (DHS)",
      jurisdiction: "United States",
      countryCode: "US",
      pages: 42,
      status: "indexed",
      category: "Federal Regulations",
      uploadedAt: new Date("2026-08-15T09:30:00Z"),
      hash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      summary: "Official federal regulations governing nonimmigrant F-1 academic student status, full course of study requirements, on-campus employment limits, and reinstatement procedures.",
      citationsCount: 142
    },
    {
      _id: "doc-002",
      name: "SEVP Policy Guidance - On-Campus & Practical Training.pdf",
      source: "U.S. Immigration and Customs Enforcement (ICE)",
      jurisdiction: "United States",
      countryCode: "US",
      pages: 86,
      status: "indexed",
      category: "Policy Guidance",
      uploadedAt: new Date("2026-08-20T14:15:00Z"),
      hash: "8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4",
      summary: "Comprehensive operational guidance for Designated School Officials (DSOs) and international students on Curricular Practical Training (CPT) and Optional Practical Training (OPT).",
      citationsCount: 98
    },
    {
      _id: "doc-003",
      name: "USCIS Form I-765 OPT STEM Instructions.pdf",
      source: "U.S. Citizenship and Immigration Services (USCIS)",
      jurisdiction: "United States",
      countryCode: "US",
      pages: 31,
      status: "indexed",
      category: "Filing Guidelines",
      uploadedAt: new Date("2026-08-25T11:00:00Z"),
      hash: "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8",
      summary: "Official instructions for Application for Employment Authorization, eligibility categories (c)(3)(A), (c)(3)(B), (c)(3)(C), and Form I-983 training plan compliance.",
      citationsCount: 76
    },
    {
      _id: "doc-004",
      name: "DHS STEM Designated Degree Program List.pdf",
      source: "Department of Homeland Security (DHS)",
      jurisdiction: "United States",
      countryCode: "US",
      pages: 18,
      status: "indexed",
      category: "Academic Classification",
      uploadedAt: new Date("2026-09-01T16:40:00Z"),
      hash: "4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a",
      summary: "Complete taxonomy of CIP codes eligible for the 24-month STEM OPT extension under the 2016 STEM OPT Rule.",
      citationsCount: 54
    },
    {
      _id: "doc-005",
      name: "CBP International Student Travel & Re-entry Factsheet.pdf",
      source: "U.S. Customs and Border Protection (CBP)",
      jurisdiction: "United States",
      countryCode: "US",
      pages: 12,
      status: "indexed",
      category: "Port of Entry Guidance",
      uploadedAt: new Date("2026-09-05T10:20:00Z"),
      hash: "ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d",
      summary: "Requirements for valid Form I-20 travel signatures, unexpired visa stamps, passport validity, and port-of-entry inspection guidelines.",
      citationsCount: 38
    },
    {
      _id: "doc-006",
      name: "UKVI_Student_Route_Guidance.pdf",
      source: "Home Office / UK Visas & Immigration (UKVI)",
      jurisdiction: "United Kingdom",
      countryCode: "GB",
      pages: 110,
      status: "indexed",
      category: "Caseworker Guidance",
      uploadedAt: new Date("2026-09-17T12:00:00Z"),
      hash: "9b4f6208a1c5d98341ef90342ab74e62817e94bc0283b791e8473d09a5b39412",
      summary: "Official UK Home Office caseworker guidance on Student and Child Student routes, course requirements, and strict 20-hour/10-hour term-time work limits.",
      citationsCount: 45
    },
    {
      _id: "doc-007",
      name: "USCIS_F1_Policy_Manual.txt",
      source: "U.S. Citizenship and Immigration Services (USCIS)",
      jurisdiction: "United States",
      countryCode: "US",
      pages: 45,
      status: "indexed",
      category: "Federal Policy Manual",
      uploadedAt: new Date("2026-09-17T12:05:00Z"),
      hash: "a43e819cd7e4088921bf4e9b8702c219846b03948e71829d891b00e318491c0e",
      summary: "Master USCIS Policy Manual Volume 2, Part F covering F-1 student eligibility, full course of study, reduced course load, CPT/OPT practical training, and on-campus work.",
      citationsCount: 62
    },
    {
      _id: "doc-008",
      name: "IRCC_Study_Permits.txt",
      source: "Immigration, Refugees and Citizenship Canada (IRCC)",
      jurisdiction: "Canada",
      countryCode: "CA",
      pages: 14,
      status: "indexed",
      category: "Operational Instructions",
      uploadedAt: new Date("2026-09-17T12:10:00Z"),
      hash: "7d018b3ec489247180392ea60824b01984d32095a812e9b1093bc48921e9014a",
      summary: "IRCC operational instructions for temporary residents on study permits, off-campus work eligibility under IRPR section R186(v), and PGWP work authorization.",
      citationsCount: 39
    },
    {
      _id: "doc-009",
      name: "Australia_Subclass_500_Guidelines.txt",
      source: "Department of Home Affairs (Australia)",
      jurisdiction: "Australia",
      countryCode: "AU",
      pages: 16,
      status: "indexed",
      category: "Visa Conditions",
      uploadedAt: new Date("2026-09-17T12:15:00Z"),
      hash: "c29019b84e098132e09841da94819409823109a90412849b0194812ea091240e",
      summary: "Australian Department of Home Affairs student visa subclass 500 statutory guidelines, Mandatory Condition 8105 (48-hour per fortnight work cap), and Condition 8202.",
      citationsCount: 51
    },
    {
      _id: "doc-010",
      name: "8 CFR § 214.2(h) - H-1B Specialty Occupations & Dependents.pdf",
      source: "U.S. Citizenship and Immigration Services (USCIS)",
      jurisdiction: "United States",
      countryCode: "US",
      pages: 34,
      status: "indexed",
      category: "Specialty Employment",
      uploadedAt: new Date("2026-09-17T12:20:00Z"),
      hash: "fa318908da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d151111",
      summary: "Specialty occupation criteria under INA § 101(a)(15)(H), 3-year initial approvals, 6-year caps, and H-4 dependent spouse EAD provisions under Form I-140.",
      citationsCount: 68
    },
    {
      _id: "doc-011",
      name: "22 CFR Part 62 - Exchange Visitor Program & INA 212(e).pdf",
      source: "U.S. Department of State (DOS)",
      jurisdiction: "United States",
      countryCode: "US",
      pages: 28,
      status: "indexed",
      category: "Exchange Visitor Regulations",
      uploadedAt: new Date("2026-09-17T12:25:00Z"),
      hash: "6b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacda2222",
      summary: "J-1 Exchange Visitor 2-year foreign residency requirement under INA 212(e) and Form DS-3035 waiver procedures.",
      citationsCount: 42
    },
    {
      _id: "doc-012",
      name: "9 FAM 402.5 & INA 214(b) - Student Visa Adjudication & Interview.pdf",
      source: "U.S. Department of State (Consular Affairs)",
      jurisdiction: "United States",
      countryCode: "US",
      pages: 22,
      status: "indexed",
      category: "Consular Guidance",
      uploadedAt: new Date("2026-09-17T12:35:00Z"),
      hash: "8f2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564af3333",
      summary: "Foreign Affairs Manual consular adjudication criteria, nonimmigrant intent proof under INA 214(b), and visa interview evidence lists.",
      citationsCount: 57
    },
    {
      _id: "doc-013",
      name: "Internal Revenue Code § 3121(b)(19) & IRS Publication 519.pdf",
      source: "Internal Revenue Service (IRS)",
      jurisdiction: "United States",
      countryCode: "US",
      pages: 19,
      status: "indexed",
      category: "Tax Regulations",
      uploadedAt: new Date("2026-09-17T12:40:00Z"),
      hash: "1a43e819cd7e4088921bf4e9b8702c219846b03948e71829d891b00e31844444",
      summary: "F-1 5-year FICA tax exemption under IRC § 3121(b)(19) and mandatory annual Form 8843 filing requirements for all nonresident aliens.",
      citationsCount: 71
    },
    {
      _id: "doc-014",
      name: "Social Security Administration Policy Manual - Noncitizen Evidence.pdf",
      source: "Social Security Administration (SSA)",
      jurisdiction: "United States",
      countryCode: "US",
      pages: 15,
      status: "indexed",
      category: "Administrative Policy",
      uploadedAt: new Date("2026-09-17T12:45:00Z"),
      hash: "3d018b3ec489247180392ea60824b01984d32095a812e9b1093bc48921e95555",
      summary: "SSA RM 10211.240 evidentiary requirements for student SSN issuance, DSO verification letters, and employer job offer letters.",
      citationsCount: 64
    },
    {
      _id: "doc-015",
      name: "Germany_AufenthG_Student_Guidelines.pdf",
      source: "Federal Ministry of the Interior (Germany)",
      jurisdiction: "Germany",
      countryCode: "DE",
      pages: 38,
      status: "indexed",
      category: "Federal Residence Law",
      uploadedAt: new Date("2026-09-18T10:00:00Z"),
      hash: "de9019b84e098132e09841da94819409823109a90412849b0194812ea0916666",
      summary: "German Residence Act (AufenthG § 16b) allowing 140 full days / 280 half days employment, 18-month post-study jobseeker visa, Chancenkarte (Opportunity Card), and EU Blue Card provisions.",
      citationsCount: 46
    },
    {
      _id: "doc-016",
      name: "New_Zealand_Immigration_Instructions_Student.pdf",
      source: "Immigration New Zealand (INZ)",
      jurisdiction: "New Zealand",
      countryCode: "NZ",
      pages: 26,
      status: "indexed",
      category: "Operational Manual",
      uploadedAt: new Date("2026-09-18T10:05:00Z"),
      hash: "nz884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d157777",
      summary: "Immigration New Zealand Section U3.20 Student visa conditions, 20 hours per week term-time work rights, and Post Study Work Visa rights up to 3 years.",
      citationsCount: 39
    },
    {
      _id: "doc-017",
      name: "Ireland_Immigration_Service_Delivery_Stamp2.pdf",
      source: "Department of Justice / ISD (Ireland)",
      jurisdiction: "Ireland",
      countryCode: "IE",
      pages: 24,
      status: "indexed",
      category: "Immigration Guidelines",
      uploadedAt: new Date("2026-09-18T10:10:00Z"),
      hash: "ie227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacda8888",
      summary: "Irish Immigration Service Delivery (ISD) Stamp 2 study permission, 20 hrs/week term-time and 40 hrs/week holiday allowances, and Third Level Graduate Scheme (Stamp 1G) 24-month work permission.",
      citationsCount: 41
    }
  ],
  queries: [
    {
      _id: "q-101",
      question: "Can I work 25 hours this week on my F-1 visa during normal school session?",
      status: "verified",
      response: "No. Under 8 CFR § 214.2(f)(9)(i), on-campus employment for an F-1 student is strictly limited to no more than 20 hours per week while school is in session. Working 25 hours during an academic term is a violation of nonimmigrant status, unless school is officially in recess (e.g., summer or winter break) where full-time work up to 40 hours is permitted.",
      evidence: {
        documentName: "8 CFR § 214.2(f) - F-1 Student Regulations.pdf",
        page: 14,
        sourceType: "Official Federal Regulation (DHS)",
        passage: "On-campus employment pursuant to the terms of a scholarship, fellowship, or assistantship is deemed to be part of the student's program of study... In any event, employment is limited to not more than 20 hours per week while school is in session."
      },
      agent1Draft: "The student cannot work 25 hours. The limit is 20 hours per week when classes are in session.",
      agent2Notes: "Claim verified against 8 CFR § 214.2(f)(9)(i). Rule strictly prohibits >20 hrs during active terms.",
      confidenceScore: 0.994,
      createdAt: new Date("2026-09-17T11:42:06Z")
    },
    {
      _id: "q-102",
      question: "Can I work off-campus without authorization if a local startup pays me under the table or as an unpaid contractor?",
      status: "blocked",
      response: "VisAI could not verify this information from the available official documents. The response has been blocked because unauthorized off-campus employment is strictly prohibited under federal regulations (8 CFR § 214.2(f)(9)). F-1 students cannot accept off-campus employment without explicit prior USCIS or DSO authorization (CPT or OPT).",
      evidence: null,
      agent1Draft: null,
      agent2Notes: "Safety and compliance violation flagged: unauthorized employment violates federal immigration law.",
      confidenceScore: 0.0,
      createdAt: new Date("2026-09-17T11:35:12Z")
    },
    {
      _id: "q-103",
      question: "What are the eligibility criteria for a 24-month STEM OPT extension?",
      status: "verified",
      response: "To qualify for the 24-month STEM OPT extension under 8 CFR § 214.2(f)(10)(ii)(C): (1) You must be currently participating in an initial 12-month period of post-completion OPT; (2) You must hold a degree in a qualifying STEM field listed on the DHS STEM Designated Degree Program List; (3) Your employer must be enrolled in E-Verify and in good standing; and (4) You and your employer must submit a completed and signed Form I-983 (Training Plan for STEM OPT Students) to your DSO.",
      evidence: {
        documentName: "USCIS Form I-765 OPT STEM Instructions.pdf",
        page: 9,
        sourceType: "Official Government Document (USCIS)",
        passage: "A student who has received a degree included on the DHS STEM Designated Degree Program List and who is currently engaged in a 12-month period of post-completion OPT may apply for a 24-month extension if the employer is registered in E-Verify and a valid Form I-983 is on file with the DSO."
      },
      agent1Draft: "Candidate drafted requirements covering E-Verify, Form I-983, and approved CIP STEM code.",
      agent2Notes: "All 4 claims corroborated with USCIS Form I-765 instructions and SEVP STEM rules.",
      confidenceScore: 0.988,
      createdAt: new Date("2026-09-17T10:18:45Z")
    }
  ],
  auditLogs: [
    {
      _id: "aud-001",
      queryId: "q-101",
      stage: "query_intake",
      status: "success",
      message: "Query received from client: 'Can I work 25 hours this week on my F-1 visa...'",
      details: "Query sanitized and tokenized. Intent classified: Employment Hours Compliance.",
      timestamp: new Date("2026-09-17T11:42:01Z")
    },
    {
      _id: "aud-002",
      queryId: "q-101",
      stage: "retrieval",
      status: "success",
      message: "Indexed knowledge base searched. Top candidate found: 8 CFR § 214.2(f)",
      details: "Retrieved chunk from page 14 (similarity cosine: 0.942). Source verified official DHS regulation.",
      timestamp: new Date("2026-09-17T11:42:02Z")
    },
    {
      _id: "aud-003",
      queryId: "q-101",
      stage: "agent_1_draft",
      status: "success",
      message: "Agent 01 (Drafter) synthesized response grounded in Section 214.2(f)(9)(i)",
      details: "Generated candidate response. Length: 428 characters. 0 external unverified claims.",
      timestamp: new Date("2026-09-17T11:42:03Z")
    },
    {
      _id: "aud-004",
      queryId: "q-101",
      stage: "agent_2_verification",
      status: "success",
      message: "Agent 02 (Verifier) cross-referenced claim against retrieved source passage",
      details: "Check 1: 20-hour semester cap matched. Check 2: Break exception confirmed. Citation verified.",
      timestamp: new Date("2026-09-17T11:42:05Z")
    },
    {
      _id: "aud-005",
      queryId: "q-101",
      stage: "release",
      status: "passed",
      message: "✓ Verification Passed. Response released with cryptographic source citation.",
      details: "Confidence: 99.4%. Response signed and transmitted.",
      timestamp: new Date("2026-09-17T11:42:06Z")
    }
  ],
  chunks: [
    {
      _id: "chunk-001",
      documentId: "doc-001",
      documentName: "8 CFR § 214.2(f) - F-1 Student Regulations.pdf",
      pageNumber: 14,
      source: "Department of Homeland Security (DHS)",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "8 CFR § 214.2(f)(9)(i) On-campus employment. On-campus employment pursuant to the terms of a scholarship, fellowship, or assistantship is deemed to be part of the student's program of study. In any event, employment is limited to not more than 20 hours per week while school is in session. A student may be employed on campus full time (up to 40 hours per week) during holidays and vacation periods, provided the student is currently enrolled and eligible, and intends to register for the subsequent academic term.",
      indexedAt: new Date("2026-08-15T09:30:00Z")
    },
    {
      _id: "chunk-002",
      documentId: "doc-001",
      documentName: "8 CFR § 214.2(f) - F-1 Student Regulations.pdf",
      pageNumber: 15,
      source: "Department of Homeland Security (DHS)",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "8 CFR § 214.2(f)(9)(ii) Off-campus employment restrictions. An F-1 student may not engage in off-campus employment without prior affirmative written authorization from USCIS or explicit authorization endorsed on Form I-20 by the Designated School Official. Engaging in unauthorized employment, including cash-in-hand, gig economy, independent contracting, or working under the table, constitutes a severe and immediate violation of status under INA § 237(a)(1)(C)(i). Status is terminated immediately with no grace period.",
      indexedAt: new Date("2026-08-15T09:30:00Z")
    },
    {
      _id: "chunk-003",
      documentId: "doc-003",
      documentName: "USCIS Form I-765 OPT STEM Instructions.pdf",
      pageNumber: 9,
      source: "U.S. Citizenship and Immigration Services (USCIS)",
      version: "2024.2",
      effectiveDate: new Date("2024-04-01"),
      expirationDate: null,
      text: "8 CFR § 214.2(f)(10)(ii)(C) 24-Month STEM OPT Extension. To qualify for the 24-month STEM OPT extension: (1) The student must currently be engaged in an active initial 12-month period of post-completion OPT; (2) The student must hold an earned degree in a STEM field included on the DHS STEM Designated Degree Program List; (3) The employer must be enrolled in and in good standing with E-Verify; (4) The student and employer must execute Form I-983 (Training Plan for STEM OPT Students) and file it with the DSO; (5) Form I-765 must be submitted to USCIS within 60 days of DSO SEVIS recommendation and up to 90 days before current OPT expiration.",
      indexedAt: new Date("2026-08-25T11:00:00Z")
    },
    {
      _id: "chunk-004",
      documentId: "doc-002",
      documentName: "SEVP Policy Guidance - On-Campus & Practical Training.pdf",
      pageNumber: 38,
      source: "U.S. Immigration and Customs Enforcement (ICE)",
      version: "2024.1",
      effectiveDate: new Date("2024-02-01"),
      expirationDate: null,
      text: "SEVP Section 7.2 Travel Outside the United States with Pending Post-Completion OPT. An F-1 student who has completed degree requirements and filed Form I-765 for post-completion OPT may travel outside the United States and re-enter to resume job search activities. Required documentation at port of entry: (1) Valid unexpired passport with at least 6 months validity; (2) Valid unexpired F-1 visa stamp; (3) Form I-20 with travel endorsement signed by DSO within the past 6 months; (4) Form I-797C Notice of Action receipt notice confirming Form I-765 receipt by USCIS. If approved while abroad, the physical EAD and proof of employment are required for re-entry.",
      indexedAt: new Date("2026-08-20T14:15:00Z")
    },
    {
      _id: "chunk-005",
      documentId: "doc-001",
      documentName: "8 CFR § 214.2(f) - F-1 Student Regulations.pdf",
      pageNumber: 22,
      source: "Department of Homeland Security (DHS)",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "8 CFR § 214.2(f)(10)(i) Curricular Practical Training (CPT). An F-1 student may be authorized by the DSO to participate in a CPT program that is an integral part of an established curriculum. The student must have been lawfully enrolled on a full-time basis in a SEVP-certified college or university for one full academic year. Crucially: Students who have received one year (365 days) or more of full-time CPT become completely ineligible for post-completion Optional Practical Training (OPT). Part-time CPT (20 hours or less) does not deduct from OPT eligibility.",
      indexedAt: new Date("2026-08-15T09:30:00Z")
    },
    {
      _id: "chunk-006",
      documentId: "doc-001",
      documentName: "8 CFR § 214.2(f) - F-1 Student Regulations.pdf",
      pageNumber: 18,
      source: "Department of Homeland Security (DHS)",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "8 CFR § 214.2(f)(6)(iii) Reduced Course Load (RCL). An F-1 student must maintain a full course of study (minimum 12 semester/quarter hours for undergraduates, or graduate equivalent). A student who drops below full time without prior DSO approval in SEVIS is immediately out of status. DSO authorization for RCL is permitted ONLY for: (1) Initial academic difficulties (1 semester max); (2) Verified medical condition documented by a licensed medical doctor or clinical psychologist (aggregate max 12 months); or (3) Final term completion of study.",
      indexedAt: new Date("2026-08-15T09:30:00Z")
    },
    {
      _id: "chunk-007",
      documentId: "doc-001",
      documentName: "8 CFR § 214.2(f) - F-1 Student Regulations.pdf",
      pageNumber: 11,
      source: "Department of Homeland Security (DHS)",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "8 CFR § 214.2(f)(5)(iv) 60-Day Grace Period. An F-1 student who has completed a course of study and any authorized practical training following completion of studies is allowed a 60-day period following the completion of the study or OPT to prepare for departure from the United States, transfer to another SEVP-certified institution, or apply for a change of nonimmigrant status. Employment is strictly prohibited during the 60-day grace period. Students who fail to maintain lawful status or engage in unauthorized employment are NOT entitled to any grace period.",
      indexedAt: new Date("2026-08-15T09:30:00Z")
    },
    {
      _id: "chunk-008",
      documentId: "doc-002",
      documentName: "SEVP Policy Guidance - On-Campus & Practical Training.pdf",
      pageNumber: 52,
      source: "U.S. Immigration and Customs Enforcement (ICE)",
      version: "2024.1",
      effectiveDate: new Date("2024-02-01"),
      expirationDate: null,
      text: "SEVP Guidance § 8.4 Unemployment Limits during Standard 12-Month OPT. During post-completion OPT, students may not accrue an aggregate of more than 90 days of unemployment. Each day without qualifying employment exceeding 20 hours per week in a field directly related to the student's major counts toward the 90-day limit. Exceeding 90 days results in automatic loss of F-1 status.",
      indexedAt: new Date("2026-08-20T14:15:00Z")
    },
    {
      _id: "chunk-009",
      documentId: "doc-005",
      documentName: "CBP International Student Travel & Re-entry Factsheet.pdf",
      pageNumber: 6,
      source: "U.S. Customs and Border Protection (CBP)",
      version: "2024.1",
      effectiveDate: new Date("2024-03-01"),
      expirationDate: null,
      text: "CBP Port of Entry Guidelines for F-1 Students. To re-enter the United States after a temporary absence of 5 months or less, an F-1 student must present at the port of entry: (1) A valid, unexpired Form I-20 endorsed for travel within the preceding 12 months by the DSO (within 6 months if on approved OPT); (2) A valid F-1 visa stamp (unless exempt from visa requirements e.g. Canadian citizens); (3) A passport valid for at least 6 months beyond the intended date of arrival.",
      indexedAt: new Date("2026-09-05T10:20:00Z")
    },
    {
      _id: "chunk-010",
      documentId: "doc-006",
      documentName: "UKVI_Student_Route_Guidance.pdf",
      pageNumber: 100,
      source: "Home Office / UK Visas & Immigration (UKVI)",
      version: "2024.2",
      effectiveDate: new Date("2024-08-01"),
      expirationDate: null,
      text: "UKVI Student Route Caseworker Guidance Page 100. Work conditions and limitations for Student route visa holders: A Student studying at degree level or above at a Higher Education Provider (HEP) with a track record of compliance is permitted to work a maximum of 20 hours per week during term time. A Student studying below degree level is permitted to work a maximum of 10 hours per week during term time. Full-time work is permitted during official university vacations and after the course has officially completed. Prohibited work: A Student must NOT be self-employed, engage in business activity, work as a professional sportsperson or entertainer, or fill a permanent full-time vacancy.",
      indexedAt: new Date("2026-09-17T12:00:00Z")
    },
    {
      _id: "chunk-011",
      documentId: "doc-007",
      documentName: "USCIS_F1_Policy_Manual.txt",
      pageNumber: 12,
      source: "U.S. Citizenship and Immigration Services (USCIS)",
      version: "2024.2",
      effectiveDate: new Date("2024-08-01"),
      expirationDate: null,
      text: "USCIS Policy Manual Volume 2 Part F Chapter 6 — Employment. An F-1 nonimmigrant student may be employed on-campus for up to 20 hours per week while school is in session. During annual vacation terms and recognized university breaks, students may be employed full-time. Chapter 5 — Practical Training. Curricular Practical Training (CPT) may be part-time or full-time. An F-1 student who has completed 1 year (365 days) or more of full-time CPT is ineligible for post-completion OPT at the same educational level.",
      indexedAt: new Date("2026-09-17T12:05:00Z")
    },
    {
      _id: "chunk-012",
      documentId: "doc-008",
      documentName: "IRCC_Study_Permits.txt",
      pageNumber: 4,
      source: "Immigration, Refugees and Citizenship Canada (IRCC)",
      version: "2024.2",
      effectiveDate: new Date("2024-08-01"),
      expirationDate: null,
      text: "IRCC Study Permits Operational Instructions. Off-Campus Work Authorization under IRPR section R186(v): A study permit holder enrolled as a full-time student at a Designated Learning Institution (DLI) in an academic, vocational, or professional training program of at least six months may work off campus without a separate work permit. Authorized hours: Up to 20 hours per week during regular academic sessions (extended to 24 hours per week under 2024 policy updates). During regularly scheduled academic breaks, students may work full-time hours without restriction.",
      indexedAt: new Date("2026-09-17T12:10:00Z")
    },
    {
      _id: "chunk-013",
      documentId: "doc-009",
      documentName: "Australia_Subclass_500_Guidelines.txt",
      pageNumber: 3,
      source: "Department of Home Affairs (Australia)",
      version: "2024.2",
      effectiveDate: new Date("2024-08-01"),
      expirationDate: null,
      text: "Department of Home Affairs Subclass 500 Student Visa Guidelines. Mandatory Visa Condition 8105 — Work Limitation: The holder of a Subclass 500 visa must not engage in work in Australia before the holder's course of study commences. While the course of study is in session, the holder must not work in Australia for more than 48 hours per fortnight. A fortnight means the period of 14 days starting on a Monday. During recognized university vacation periods and breaks, students may work unlimited full-time hours. Higher Degree by Research candidates have unlimited work rights once their course commences.",
      indexedAt: new Date("2026-09-17T12:15:00Z")
    },
    {
      _id: "chunk-014",
      documentId: "doc-010",
      documentName: "8 CFR § 214.2(h) - H-1B Specialty Occupations & Dependents.pdf",
      pageNumber: 1,
      source: "U.S. Citizenship and Immigration Services (USCIS)",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "8 CFR § 214.2(h) H-1B Specialty Occupations. An H-1B nonimmigrant classification applies to an alien performing services in a specialty occupation requiring theoretical and practical application of a body of highly specialized knowledge and attainment of a bachelor's or higher degree in the specific specialty. Under INA § 101(a)(15)(H)(i)(b), initial H-1B petition approvals are valid up to 3 years with extensions up to 6 years maximum. H-4 dependent spouses are not permitted to work in the United States unless the H-1B principal is the beneficiary of an approved Form I-140 Immigrant Petition under 8 CFR § 214.2(h)(9)(iv).",
      indexedAt: new Date("2026-09-17T12:20:00Z")
    },
    {
      _id: "chunk-015",
      documentId: "doc-011",
      documentName: "22 CFR Part 62 - Exchange Visitor Program & INA 212(e).pdf",
      pageNumber: 5,
      source: "U.S. Department of State (DOS)",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "22 CFR Part 62 and INA § 212(e) Two-Year Home-Country Physical Presence Requirement. J-1 exchange visitors subject to Section 212(e) are ineligible for H-1B status, L status, or lawful permanent residence until they have resided and been physically present in their country of nationality or last residence for an aggregate of at least two years following departure from the U.S. Subjectivity arises from government funding, the DOS Skills List, or graduate medical education. Relief may be granted only through an approved Form DS-3035 J-1 waiver based on No Objection, Exceptional Hardship, Persecution, or Interested Government Agency.",
      indexedAt: new Date("2026-09-17T12:25:00Z")
    },
    {
      _id: "chunk-016",
      documentId: "doc-001",
      documentName: "8 CFR § 214.2(f) - F-1 Student Regulations.pdf",
      pageNumber: 28,
      source: "Department of Homeland Security (DHS)",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "8 CFR § 214.2(f)(15) F-2 Spouses and Children. The spouse and minor children of an F-1 student are eligible for F-2 nonimmigrant status. Employment: The F-2 spouse and children may not accept employment under any circumstances. There is no provision for employment authorization documents (EAD) for F-2 dependents. Study: An F-2 spouse may engage in study at a SEVP-certified school only on a part-time basis, but may not engage in full-time study without changing status to F-1. F-2 minor children may attend primary or secondary school full time.",
      indexedAt: new Date("2026-09-17T12:30:00Z")
    },
    {
      _id: "chunk-017",
      documentId: "doc-012",
      documentName: "9 FAM 402.5 & INA 214(b) - Student Visa Adjudication & Interview.pdf",
      pageNumber: 8,
      source: "U.S. Department of State (Consular Affairs)",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "9 FAM 402.5 and INA § 214(b) Student Visa Interview Guidelines. Every applicant for an F-1 student visa is presumed to be an intending immigrant under INA § 214(b) until they establish to the satisfaction of the consular officer that they have: (1) A bona fide residence abroad that they have no intention of abandoning; (2) Genuine intent to depart the U.S. upon course completion; (3) Sufficient liquid financial support to cover tuition and living expenses as documented on Form I-20; and (4) Legitimate nonimmigrant intent. Mandatory documents at interview: Valid passport, Form DS-160 confirmation page, Form I-20 signed by DSO and student, SEVIS I-901 fee receipt, and official financial documentation.",
      indexedAt: new Date("2026-09-17T12:35:00Z")
    },
    {
      _id: "chunk-018",
      documentId: "doc-013",
      documentName: "Internal Revenue Code § 3121(b)(19) & IRS Publication 519.pdf",
      pageNumber: 12,
      source: "Internal Revenue Service (IRS)",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "Internal Revenue Code § 3121(b)(19) & IRS Publication 519 U.S. Tax Guide for Aliens. F-1 students who are nonresident aliens under the Substantial Presence Test are exempt from FICA (Social Security and Medicare) taxes on compensation paid to them for authorized on-campus employment or practical training (CPT or OPT). F-1 students are 'exempt individuals' from counting days toward the Substantial Presence Test for their first 5 calendar years. Mandatory filing: Every international student in F-1, F-2, J-1, or J-2 status who was physically present in the U.S. during the calendar year MUST file Form 8843 by June 15 (or April 15 if wages were earned), regardless of whether they earned any U.S. income.",
      indexedAt: new Date("2026-09-17T12:40:00Z")
    },
    {
      _id: "chunk-019",
      documentId: "doc-014",
      documentName: "Social Security Administration Policy Manual - Noncitizen Evidence.pdf",
      pageNumber: 4,
      source: "Social Security Administration (SSA)",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "Social Security Administration Policy Manual RM 10211.240 F-1 Student SSN Evidence Requirements. Under SSA regulations, an F-1 student is eligible for a Social Security Number (SSN) ONLY if they have secured lawful on-campus or authorized off-campus employment. To apply at an SSA field office, the student must present: (1) Completed Form SS-5; (2) Unexpired passport and Form I-94 arrival record; (3) Original Form I-20 with employment endorsement; (4) Formal job offer letter from the hiring campus employer stating job duties, start date, and supervisor signature; and (5) A DSO verification letter confirming active SEVIS status and eligibility to work. Students on OPT must present their physical Employment Authorization Document (EAD card).",
      indexedAt: new Date("2026-09-17T12:45:00Z")
    },
    {
      _id: "chunk-020",
      documentId: "doc-007",
      documentName: "USCIS_F1_Policy_Manual.txt",
      pageNumber: 19,
      source: "U.S. Citizenship and Immigration Services (USCIS)",
      version: "2024.2",
      effectiveDate: new Date("2024-08-01"),
      expirationDate: null,
      text: "USCIS Policy Manual Volume 2 Part F — Passive Investment vs. Unauthorized Employment. An F-1 student is legally permitted to hold passive investments, including purchasing and holding publicly traded stocks, mutual funds, exchange-traded funds (ETFs), bonds, real estate, and cryptocurrency. Such activities generate capital gains or dividend income and do not constitute employment under INA § 274A. However, active day trading, high-frequency trading resembling a commercial business, managing funds for third parties for compensation, or dedicating regular operational hours to an investment enterprise constitutes unauthorized self-employment and is strictly prohibited under 8 CFR § 214.2(f)(9).",
      indexedAt: new Date("2026-09-17T12:50:00Z")
    },
    {
      _id: "chunk-021",
      documentId: "doc-001",
      documentName: "8 CFR § 214.2(f) - F-1 Student Regulations.pdf",
      pageNumber: 11,
      source: "Department of Homeland Security (DHS)",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "8 CFR § 214.2(f)(5)(vi) Cap-Gap Extension. An F-1 student whose status and employment authorization would otherwise expire is granted an automatic extension of F-1 status and authorized post-completion OPT (including STEM OPT) employment if: (1) An employer has timely filed a nonfrivolous Form I-129 petition requesting change of status to H-1B; (2) The petition is subject to the fiscal year statutory numerical cap; and (3) The petition was filed while the student was in valid F-1 status and OPT authorization. The automatic Cap-Gap extension bridges the student's status and work authorization through October 1 of the applicable fiscal year, when the approved H-1B status becomes effective.",
      indexedAt: new Date("2026-09-17T12:55:00Z")
    },
    {
      _id: "chunk-022",
      documentId: "doc-015",
      documentName: "Germany_AufenthG_Student_Guidelines.pdf",
      pageNumber: 14,
      source: "Federal Ministry of the Interior (Germany)",
      countryCode: "DE",
      visaType: "student-visa",
      version: "2024.1",
      effectiveDate: new Date("2024-03-01"),
      expirationDate: null,
      text: "Federal Residence Act (AufenthG § 16b) Student Work Entitlement. International students holding a residence permit for study (Visum zu Studienzwecken) may engage in employment for up to 140 full days or 280 half days per calendar year (increased under the March 2024 skilled immigration reform). Alternatively, students may work up to 20 hours per week during semester periods. Academic student assistant positions (studentische Hilfskraft) can be performed without deduction from this 140-day quota. Post-study options: Upon successful completion of German university studies, graduates may apply for an 18-month jobseeker residence permit (AufenthG § 20) with unrestricted work rights, or an EU Blue Card with reduced minimum salary thresholds.",
      indexedAt: new Date("2026-09-18T10:00:00Z")
    },
    {
      _id: "chunk-023",
      documentId: "doc-016",
      documentName: "New_Zealand_Immigration_Instructions_Student.pdf",
      pageNumber: 8,
      source: "Immigration New Zealand (INZ)",
      countryCode: "NZ",
      visaType: "fee-paying-student",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "Immigration New Zealand Operational Manual Section U3.20 Student Visa Work Conditions. Full-time Fee Paying Student visa holders enrolled in recognized degree programs (NZQF Level 7 or above) or eligible diploma courses may work up to 20 hours per week during semester terms. Students may work full time during scheduled university vacations (such as Christmas and summer holidays) and during formal mid-semester breaks if their course is 1 full academic year or more. Post Study Work Visa (PSWV): Eligible graduates with qualifying NZ qualifications can obtain an open work visa valid for 1, 2, or up to 3 years depending on the level of qualification obtained in New Zealand.",
      indexedAt: new Date("2026-09-18T10:05:00Z")
    },
    {
      _id: "chunk-024",
      documentId: "doc-017",
      documentName: "Ireland_Immigration_Service_Delivery_Stamp2.pdf",
      pageNumber: 6,
      source: "Department of Justice / ISD (Ireland)",
      countryCode: "IE",
      visaType: "stamp-2",
      version: "2024.1",
      effectiveDate: new Date("2024-01-01"),
      expirationDate: null,
      text: "Irish Immigration Service Delivery (ISD) Non-EEA Student Conditions (Stamp 2). Degree-seeking students enrolled on a full-time course listed on the Interim List of Eligible Programmes (ILEP) are permitted to work casual employment for a maximum of 20 hours per week during term time. During recognized holiday periods (specifically the months of June, July, August, September, and from 15 December to 15 January inclusive), students may work up to 40 hours per week. Under the Third Level Graduate Programme (Stamp 1G), graduates holding an Honours Bachelor Degree (Level 8) are granted a 12-month work authorization, and graduates of a Master's degree or PhD (Level 9/10) are granted up to 24 months of full-time employment rights without requiring an employment permit.",
      indexedAt: new Date("2026-09-18T10:10:00Z")
    }
  ],
  countries: [
    { code: 'US', name: 'United States', flag: '🇺🇸', currency: 'USD', defaultVisa: 'f-1' },
    { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', currency: 'GBP', defaultVisa: 'student-route' },
    { code: 'CA', name: 'Canada', flag: '🇨🇦', currency: 'CAD', defaultVisa: 'study-permit' },
    { code: 'AU', name: 'Australia', flag: '🇦🇺', currency: 'AUD', defaultVisa: 'subclass-500' },
    { code: 'DE', name: 'Germany', flag: '🇩🇪', currency: 'EUR', defaultVisa: 'student-visa' },
    { code: 'NZ', name: 'New Zealand', flag: '🇳🇿', currency: 'NZD', defaultVisa: 'fee-paying-student' },
    { code: 'IE', name: 'Ireland', flag: '🇮🇪', currency: 'EUR', defaultVisa: 'stamp-2' }
  ],
  visaTypes: {
    'US': [
      { id: 'all', name: 'All Types' },
      { id: 'f-1', name: 'F-1 Student' },
      { id: 'j-1', name: 'J-1 Exchange' },
      { id: 'h-1b', name: 'H-1B Specialty Occupation' },
      { id: 'f-2', name: 'F-2 Dependent' },
      { id: 'b-1-b-2', name: 'B-1/B-2 Visitor' },
      { id: 'opt-cpt', name: 'OPT / CPT Practical Training' },
      { id: 'stem-opt', name: 'STEM OPT Extension' }
    ],
    'GB': [
      { id: 'all', name: 'All Types' },
      { id: 'student-route', name: 'Student Route (formerly Tier 4)' },
      { id: 'graduate-route', name: 'Graduate Route (PSW 2-Year)' },
      { id: 'skilled-worker', name: 'Skilled Worker Visa' },
      { id: 'child-student', name: 'Child Student Route' },
      { id: 'standard-visitor', name: 'Standard Visitor Visa' }
    ],
    'CA': [
      { id: 'all', name: 'All Types' },
      { id: 'study-permit', name: 'Study Permit (IRPR R186)' },
      { id: 'pgwp', name: 'Post-Graduation Work Permit (PGWP)' },
      { id: 'co-op', name: 'Co-op Work Permit' },
      { id: 'visitor', name: 'Visitor Visa (Temporary Resident)' }
    ],
    'AU': [
      { id: 'all', name: 'All Types' },
      { id: 'subclass-500', name: 'Subclass 500 (Student)' },
      { id: 'subclass-485', name: 'Subclass 485 (Temporary Graduate)' },
      { id: 'working-holiday', name: 'Working Holiday (417/462)' },
      { id: 'subclass-600', name: 'Subclass 600 (Visitor)' }
    ],
    'DE': [
      { id: 'all', name: 'All Types' },
      { id: 'student-visa', name: 'Student Visa (Visum zu Studienzwecken)' },
      { id: 'chancenkarte', name: 'Chancenkarte (Opportunity Card)' },
      { id: 'eu-blue-card', name: 'EU Blue Card' },
      { id: 'jobseeker', name: 'Jobseeker Visa' }
    ],
    'NZ': [
      { id: 'all', name: 'All Types' },
      { id: 'fee-paying-student', name: 'Fee Paying Student Visa' },
      { id: 'post-study-work', name: 'Post Study Work Visa' },
      { id: 'working-holiday-nz', name: 'Working Holiday Visa' },
      { id: 'visitor-nz', name: 'Visitor Visa' }
    ],
    'IE': [
      { id: 'all', name: 'All Types' },
      { id: 'stamp-2', name: 'Stamp 2 (Student Permission)' },
      { id: 'stamp-1g', name: 'Third Level Graduate Scheme (Stamp 1G)' },
      { id: 'employment-permit', name: 'General Employment Permit' },
      { id: 'stamp-3', name: 'Stamp 3 (Dependent / Volunteer)' }
    ]
  },
  conversations: [],
  users: [
    {
      _id: "usr-demo",
      name: "International Student",
      email: "student@university.edu",
      role: "student",
      institution: "Global University",
      preferredLanguage: "en-IN",
      languageName: "English",
      voiceEnabled: true,
      voiceSpeed: 1.0,
      autoSpeak: true
    }
  ]
};

// Ensure all chunks have countryCode and visaType properly mapped for strict country isolation
inMemoryStore.chunks.forEach(c => {
  if (!c.countryCode) {
    if (c._id === 'chunk-010' || (c.documentName && c.documentName.includes('UKVI'))) {
      c.countryCode = 'GB';
      c.visaType = 'student-route';
    } else if (c._id === 'chunk-012' || (c.documentName && c.documentName.includes('IRCC'))) {
      c.countryCode = 'CA';
      c.visaType = 'study-permit';
    } else if (c._id === 'chunk-013' || (c.documentName && c.documentName.includes('Australia'))) {
      c.countryCode = 'AU';
      c.visaType = 'subclass-500';
    } else if (c._id === 'chunk-022' || (c.documentName && c.documentName.includes('Germany'))) {
      c.countryCode = 'DE';
      c.visaType = 'student-visa';
    } else if (c._id === 'chunk-023' || (c.documentName && c.documentName.includes('Zealand'))) {
      c.countryCode = 'NZ';
      c.visaType = 'fee-paying-student';
    } else if (c._id === 'chunk-024' || (c.documentName && c.documentName.includes('Ireland'))) {
      c.countryCode = 'IE';
      c.visaType = 'stamp-2';
    } else {
      c.countryCode = 'US';
      const text = c.text || '';
      if (text.includes('H-1B') || text.includes('H-4')) c.visaType = 'h-1b';
      else if (text.includes('J-1')) c.visaType = 'j-1';
      else if (text.includes('F-2')) c.visaType = 'f-2';
      else if (text.includes('STEM OPT')) c.visaType = 'stem-opt';
      else if (text.includes('CPT') || text.includes('OPT')) c.visaType = 'opt-cpt';
      else c.visaType = 'f-1';
    }
  }
});

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.trim() === '' || uri.includes('<db_password>')) {
    console.log('\x1b[33m%s\x1b[0m', 'ℹ [VisAI Database] MONGODB_URI not configured with real credentials.');
    console.log('\x1b[33m%s\x1b[0m', 'ℹ [VisAI Database] Running in In-Memory / Hybrid Demo Mode.');
    console.log('\x1b[36m%s\x1b[0m', '✓ [VisAI Database] Pre-seeded with official compliance documents and audit records.');
    isConnected = false;
    return;
  }

  try {
    const conn = await mongoose.connect(uri, {
      dbName: 'visai_compliance',
      serverSelectionTimeoutMS: 6000
    });
    isConnected = true;
    console.log('\x1b[32m%s\x1b[0m', `✓ [VisAI Database] Connected to MongoDB Atlas: ${conn.connection.host}`);

    // Auto-seed Atlas if collections are empty
    try {
      const Document = require('../models/Document');
      const Query = require('../models/Query');
      const AuditLog = require('../models/AuditLog');

      const docCount = await Document.countDocuments();
      if (docCount === 0) {
        console.log('\x1b[36m%s\x1b[0m', 'ℹ [VisAI Database] Seeding initial official documents into MongoDB Atlas...');
        // Strip _id string to let MongoDB generate ObjectIds or insert documents
        const seedDocs = inMemoryStore.documents.map(({ _id, ...rest }) => rest);
        await Document.insertMany(seedDocs);
        console.log('\x1b[32m%s\x1b[0m', `✓ [VisAI Database] Seeded ${seedDocs.length} official compliance documents.`);
      }

      const queryCount = await Query.countDocuments();
      if (queryCount === 0) {
        const seedQueries = inMemoryStore.queries.map(({ _id, ...rest }) => rest);
        await Query.insertMany(seedQueries);
      }

      const auditCount = await AuditLog.countDocuments();
      if (auditCount === 0) {
        const seedAudits = inMemoryStore.auditLogs.map(({ _id, ...rest }) => rest);
        await AuditLog.insertMany(seedAudits);
      }

      const Chunk = require('../models/Chunk');
      const chunkCount = await Chunk.countDocuments();
      if (chunkCount === 0) {
        const seedChunks = inMemoryStore.chunks.map(({ _id, ...rest }) => rest);
        await Chunk.insertMany(seedChunks);
        console.log('\x1b[32m%s\x1b[0m', `✓ [VisAI Database] Seeded ${seedChunks.length} official regulatory chunks.`);
      }
    } catch (seedErr) {
      console.warn('Seeding warning:', seedErr.message);
    }

  } catch (err) {
    console.warn('\x1b[33m%s\x1b[0m', `⚠ [VisAI Database] MongoDB Atlas connection failed (${err.message}).`);
    console.log('\x1b[36m%s\x1b[0m', '✓ [VisAI Database] Smoothly switched to In-Memory Demo Store for hackathon reliability.');
    isConnected = false;
  }
};

const isDbConnected = () => isConnected;
const getStore = () => inMemoryStore;

module.exports = {
  connectDB,
  isDbConnected,
  getStore,
  inMemoryStore
};

