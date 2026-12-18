/**
 * Readiness Assessment & Preparation Checklist Engine
 *
 * Clearly separates:
 *  - Document Facts (extracted from tender PDF + page reference)
 *  - User-Provided Information (saved Business Profile)
 *  - Assessment Inferences (heuristic or AI-generated comparison; never guarantees legal eligibility)
 */

export const CATEGORY_META = [
  { key: 'eligibility', label: 'Eligibility Requirements', short: 'Eligibility' },
  { key: 'financial', label: 'Financial Requirements', short: 'Financial' },
  { key: 'technical', label: 'Technical Requirements', short: 'Technical' },
  { key: 'certificates', label: 'Mandatory Certificates', short: 'Certificates' },
  { key: 'experience', label: 'Previous Work Experience', short: 'Experience' },
  { key: 'submission', label: 'Submission Requirements', short: 'Submission' },
];

export const STATUS_META = {
  GREEN: {
    code: 'GREEN',
    label: 'Evidence Found',
    description: 'Supporting details are present in your Business Profile.',
  },
  RED: {
    code: 'RED',
    label: 'Evidence Missing',
    description: 'Required proof appears missing or below the stated threshold.',
  },
  AMBER: {
    code: 'AMBER',
    label: 'Needs Verification',
    description: 'Partial match or tender-specific declaration needs manual review.',
  },
};

function parseTurnoverLakhsFromText(text) {
  if (!text) return null;
  const croreMatch = text.match(/(?:inr|rs\.?|₹)\s*([\d.,]+)\s*(?:crore|cr)\b/i);
  if (croreMatch) {
    const val = parseFloat(croreMatch[1].replace(/,/g, ''));
    return Number.isFinite(val) ? val * 100 : null;
  }
  const lakhMatch = text.match(/(?:inr|rs\.?|₹)\s*([\d.,]+)\s*(?:lakh|lakhs|lac|lacs)\b/i);
  if (lakhMatch) {
    const val = parseFloat(lakhMatch[1].replace(/,/g, ''));
    return Number.isFinite(val) ? val : null;
  }
  return null;
}

function parseYearsFromText(text) {
  if (!text) return null;
  const m = text.match(/(\d+)\s*\+?\s*years?/i);
  return m ? parseInt(m[1], 10) : null;
}

function evaluateSingleRequirement(req, profile, aiOverride) {
  const inferenceSource = aiOverride ? 'Live AI Inference' : 'Heuristic Assessment';

  if (aiOverride && ['GREEN', 'RED', 'AMBER'].includes(aiOverride.status)) {
    return {
      ...req,
      status: aiOverride.status,
      userEvidence: aiOverride.userEvidence || 'Compared against saved Business Profile.',
      inference: aiOverride.inference || 'Evaluated by AI readiness model.',
      inferenceSource,
      missingDocument: aiOverride.missingDocument || null,
    };
  }

  const key = req.matchKey || 'general';
  const combinedText = `${req.title} ${req.detail}`.toLowerCase();
  const profileCerts = (profile.certificates || []).map((c) => c.toLowerCase());
  const profileCaps = (profile.technicalCapabilities || '').toLowerCase();
  const profileExp = (profile.previousExperience || '').toLowerCase();

  // 1. GST check
  if (key === 'gst' || /\bgst\b|\bgstin\b/.test(combinedText)) {
    if (profile.gstRegistered === 'Yes' && profile.gstNumber?.trim()) {
      return {
        ...req,
        status: 'GREEN',
        userEvidence: `GST Registered: Yes (${profile.gstNumber.trim()})`,
        inference: 'Business profile reports an active GSTIN. Keep GST certificate PDF ready for upload.',
        inferenceSource,
        missingDocument: null,
      };
    }
    if (profile.gstRegistered === 'Yes') {
      return {
        ...req,
        status: 'AMBER',
        userEvidence: 'GST Registered: Yes (GSTIN number not entered in profile)',
        inference: 'Profile states GST registration exists, but GSTIN number is blank. Verify and attach certificate.',
        inferenceSource,
        missingDocument: 'GST Registration Certificate (verify GSTIN)',
      };
    }
    return {
      ...req,
      status: 'RED',
      userEvidence: `GST Registered: ${profile.gstRegistered || 'Not provided'}`,
      inference: 'Tender requires valid GST registration, which is currently marked missing in your profile.',
      inferenceSource,
      missingDocument: 'Valid GST Registration Certificate',
    };
  }

  // 2. Udyam / MSE / EMD Exemption
  if (key === 'udyam' || key === 'emd' || /\budyam\b|\bmse\b|\bemd\b/.test(combinedText)) {
    if (profile.udyamRegistered === 'Yes' && profile.udyamNumber?.trim()) {
      return {
        ...req,
        status: 'GREEN',
        userEvidence: `Udyam Registered: Yes (${profile.udyamNumber.trim()})`,
        inference:
          'Profile includes an Udyam registration number, which commonly supports MSE EMD exemption. Confirm tender-specific exemption scope and ePBG terms.',
        inferenceSource,
        missingDocument: null,
      };
    }
    if (profile.udyamRegistered === 'Yes') {
      return {
        ...req,
        status: 'AMBER',
        userEvidence: 'Udyam Registered: Yes (Udyam Number not entered)',
        inference: 'Add your Udyam registration number (UDYAM-XX-00-0000000) and verify EMD exemption applicability.',
        inferenceSource,
        missingDocument: 'Udyam Registration Certificate',
      };
    }
    return {
      ...req,
      status: 'AMBER',
      userEvidence: 'Udyam Registered: No',
      inference:
        'Without Udyam MSE registration, you may need to deposit full EMD as specified in the tender document.',
      inferenceSource,
      missingDocument: 'EMD Payment / DD / BG or Udyam Certificate',
    };
  }

  // 3. Turnover / Financial
  if (key === 'turnover' || req.category === 'financial') {
    const requiredLakhs = parseTurnoverLakhsFromText(`${req.title} ${req.detail}`);
    const userLakhs = Number(profile.annualTurnoverLakhs);

    if (!Number.isFinite(userLakhs) || userLakhs <= 0) {
      return {
        ...req,
        status: 'RED',
        userEvidence: 'Annual Turnover: Not provided in Business Profile',
        inference: 'Enter your 3-year average annual turnover in Lakhs to verify against the tender threshold.',
        inferenceSource,
        missingDocument: 'CA-Certified Annual Turnover Certificate (with UDIN)',
      };
    }

    if (requiredLakhs !== null) {
      if (userLakhs >= requiredLakhs) {
        return {
          ...req,
          status: 'GREEN',
          userEvidence: `Reported Annual Turnover: INR ${userLakhs} Lakhs (Tender threshold: INR ${requiredLakhs} Lakhs)`,
          inference:
            'Reported turnover meets or exceeds the extracted figure. Verify 3-year average calculation with your CA certificate.',
          inferenceSource,
          missingDocument: null,
        };
      }
      return {
        ...req,
        status: 'RED',
        userEvidence: `Reported Annual Turnover: INR ${userLakhs} Lakhs (Below INR ${requiredLakhs} Lakhs)`,
        inference:
          'Reported turnover appears lower than the extracted tender requirement. Check if MSE/Startup turnover relaxation applies in the tender document.',
        inferenceSource,
        missingDocument: 'Turnover Relaxation Eligibility Proof or Consortium/OEM Support',
      };
    }

    return {
      ...req,
      status: 'AMBER',
      userEvidence: `Reported Annual Turnover: INR ${userLakhs} Lakhs`,
      inference: 'Turnover is recorded, but exact threshold could not be parsed numerically. Verify manually against the clause.',
      inferenceSource,
      missingDocument: 'Audited Balance Sheet & CA Turnover Certificate',
    };
  }

  // 4. Experience
  if (key === 'experience' || req.category === 'experience') {
    const reqYears = parseYearsFromText(`${req.title} ${req.detail}`);
    const userYears = Number(profile.yearsExperience);

    if (!profileExp.trim() && (!Number.isFinite(userYears) || userYears <= 0)) {
      return {
        ...req,
        status: 'RED',
        userEvidence: 'Previous Work Experience: Empty in Business Profile',
        inference: 'No past supply orders or years of experience recorded in your profile.',
        inferenceSource,
        missingDocument: 'Past Purchase Orders & CRAC / Completion Certificates',
      };
    }

    if (reqYears !== null && Number.isFinite(userYears)) {
      if (userYears >= reqYears && profileExp.trim().length > 20) {
        return {
          ...req,
          status: 'GREEN',
          userEvidence: `${userYears} years recorded — "${profile.previousExperience.slice(0, 110)}${
            profile.previousExperience.length > 110 ? '...' : ''
          }"`,
          inference:
            'Years of experience meet the stated duration. Ensure CRAC / completion certificates match the exact product category.',
          inferenceSource,
          missingDocument: null,
        };
      }
      if (userYears < reqYears) {
        return {
          ...req,
          status: 'RED',
          userEvidence: `${userYears} years recorded (Tender states ${reqYears} years)`,
          inference:
            'Recorded experience is below the stated years. Check if MSE past-performance relaxation is permitted in this tender.',
          inferenceSource,
          missingDocument: 'Prior Supply Orders / MSE Experience Exemption Check',
        };
      }
    }

    return {
      ...req,
      status: 'AMBER',
      userEvidence: profileExp.trim()
        ? `Experience noted (${userYears || '?'} yrs): "${profile.previousExperience.slice(0, 100)}..."`
        : `${userYears} years recorded (order details missing)`,
      inference: 'Verify that past supply order values and CRAC certificates satisfy this clause.',
      inferenceSource,
      missingDocument: 'CRAC / Satisfactory Performance Certificates',
    };
  }

  // 5. Mandatory Certificates
  if (key === 'certificates' || req.category === 'certificates') {
    const certTokens = ['iso', 'bis', 'nabl', 'maf', 'oem', 'ce', 'rohs', 'crs', 'nsic'];
    const mentionedInReq = certTokens.filter((t) => combinedText.includes(t));
    const matchedCerts = mentionedInReq.filter((t) => profileCerts.some((pc) => pc.includes(t)));

    if (profileCerts.length === 0) {
      return {
        ...req,
        status: 'RED',
        userEvidence: 'Available Certificates: None listed in Business Profile',
        inference: 'Tender asks for specific certifications/test reports, and none are listed in your profile.',
        inferenceSource,
        missingDocument: req.title,
      };
    }

    if (mentionedInReq.length > 0 && matchedCerts.length === mentionedInReq.length) {
      return {
        ...req,
        status: 'GREEN',
        userEvidence: `Profile lists: ${profile.certificates.join(', ')}`,
        inference: 'Matching certificate keywords found in your profile. Confirm validity dates and tender-specific MAF if applicable.',
        inferenceSource,
        missingDocument: null,
      };
    }

    if (matchedCerts.length > 0) {
      const missingTokens = mentionedInReq.filter((t) => !matchedCerts.includes(t)).map((t) => t.toUpperCase());
      return {
        ...req,
        status: 'AMBER',
        userEvidence: `Matched: ${matchedCerts.map((t) => t.toUpperCase()).join(', ')} | Profile certs: ${profile.certificates.join(', ')}`,
        inference: `Some certifications match, but ${missingTokens.join(', ')} were not explicitly matched in your profile.`,
        inferenceSource,
        missingDocument: `${missingTokens.join(' / ')} Certificate or Test Report`,
      };
    }

    return {
      ...req,
      status: 'RED',
      userEvidence: `Profile lists: ${profile.certificates.join(', ')}`,
      inference: 'None of the certificates listed in this clause matched your saved certificate list.',
      inferenceSource,
      missingDocument: req.title,
    };
  }

  // 6. Technical Capabilities
  if (key === 'technical_capability' || req.category === 'technical') {
    if (!profileCaps.trim()) {
      return {
        ...req,
        status: 'RED',
        userEvidence: 'Technical Capabilities: Not provided in Business Profile',
        inference: 'Add your product lines, technical specs, and service/warranty capabilities to evaluate technical alignment.',
        inferenceSource,
        missingDocument: 'Technical Compliance Sheet & Product Datasheet',
      };
    }

    const keywords = combinedText
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !['with', 'from', 'that', 'this', 'must', 'have', 'minimum', 'years'].includes(w));
    const overlap = keywords.filter((kw) => profileCaps.includes(kw));

    if (overlap.length >= 2) {
      return {
        ...req,
        status: 'GREEN',
        userEvidence: `Technical Capabilities include matching terms (${[...new Set(overlap)].slice(0, 4).join(', ')})`,
        inference: 'Your technical capabilities align with key product terms. Verify exact ratings, warranty period, and delivery schedule.',
        inferenceSource,
        missingDocument: null,
      };
    }

    return {
      ...req,
      status: 'AMBER',
      userEvidence: `Profile capabilities: "${profile.technicalCapabilities.slice(0, 110)}${
        profile.technicalCapabilities.length > 110 ? '...' : ''
      }"`,
      inference: 'Manual technical datasheet comparison is needed against the exact BOQ/specification parameters.',
      inferenceSource,
      missingDocument: 'Signed Technical Specification Compliance Statement',
    };
  }

  // 7. Submission / Declarations / General Eligibility
  if (key === 'business_type' && profile.businessType && profile.businessName) {
    return {
      ...req,
      status: 'GREEN',
      userEvidence: `${profile.businessName} (${profile.businessType})`,
      inference: 'Business entity type is recorded. Keep entity incorporation/registration proof and self-declarations ready.',
      inferenceSource,
      missingDocument: null,
    };
  }

  return {
    ...req,
    status: 'AMBER',
    userEvidence: profile.businessName
      ? `Entity: ${profile.businessName} (${profile.businessType || 'Type not set'})`
      : 'Business Profile incomplete',
    inference:
      'Tender-specific declaration, bid packet format, or compliance annexure requires manual preparation and signature on letterhead.',
    inferenceSource,
    missingDocument: req.category === 'submission' ? `${req.title} (Signed Upload)` : null,
  };
}

/**
 * Generates the complete readiness report, missing documents, recommended actions, and preparation checklist.
 */
export function buildReadinessReport(tender, businessProfile, aiReadinessOverrides = null) {
  const requirements = tender?.requirements || [];
  const overrideMap = new Map();
  if (Array.isArray(aiReadinessOverrides?.assessments)) {
    for (const item of aiReadinessOverrides.assessments) {
      if (item?.requirementId) overrideMap.set(item.requirementId, item);
    }
  }

  const evaluated = requirements.map((req) =>
    evaluateSingleRequirement(req, businessProfile || {}, overrideMap.get(req.id))
  );

  const counts = { GREEN: 0, RED: 0, AMBER: 0 };
  for (const item of evaluated) {
    counts[item.status] = (counts[item.status] || 0) + 1;
  }

  const total = evaluated.length || 1;
  const weightedPoints = counts.GREEN * 1 + counts.AMBER * 0.5;
  const score = requirements.length === 0 ? 0 : Math.round((weightedPoints / total) * 100);

  let readinessBand = 'Needs Attention';
  let readinessTone = 'AMBER';
  if (requirements.length === 0) {
    readinessBand = 'No Requirements Extracted';
    readinessTone = 'AMBER';
  } else if (counts.RED === 0 && score >= 75) {
    readinessBand = 'Strong Preparation Readiness';
    readinessTone = 'GREEN';
  } else if (counts.RED >= 2 || score < 50) {
    readinessBand = 'Critical Gaps Identified';
    readinessTone = 'RED';
  }

  const missingDocuments = [];
  const seenDocs = new Set();
  for (const item of evaluated) {
    if (item.missingDocument && !seenDocs.has(item.missingDocument)) {
      seenDocs.add(item.missingDocument);
      missingDocuments.push({
        document: item.missingDocument,
        severity: item.status,
        category: item.category,
        pageRef: item.pageRef,
        requirementTitle: item.title,
      });
    }
  }

  // Recommended next actions
  const defaultActions = [];
  if (counts.RED > 0) {
    defaultActions.push(
      `Resolve ${counts.RED} missing evidence item(s) first — particularly mandatory registrations, turnover proofs, or certifications.`
    );
  }
  if (missingDocuments.length > 0) {
    defaultActions.push(
      `Compile and verify ${missingDocuments.length} pending document(s) (e.g., ${missingDocuments
        .slice(0, 2)
        .map((d) => d.document)
        .join(', ')}).`
    );
  }
  if (counts.AMBER > 0) {
    defaultActions.push(
      `Review ${counts.AMBER} "Needs Verification" clause(s) against the tender annexures before the submission deadline.`
    );
  }
  defaultActions.push(
    'Prepare signed declarations on company letterhead (Non-Blacklisting, Make in India Local Content, Technical Compliance) prior to portal upload.'
  );

  const recommendedActions =
    Array.isArray(aiReadinessOverrides?.recommendedActions) &&
    aiReadinessOverrides.recommendedActions.length > 0
      ? aiReadinessOverrides.recommendedActions
      : defaultActions;

  // Preparation checklist derived deterministically so checklistState persists cleanly by ID
  const checklist = evaluated.map((item, idx) => ({
    id: `chk_${idx + 1}`,
    requirementId: item.id,
    title:
      item.status === 'GREEN'
        ? `Verify & attach proof: ${item.title}`
        : item.missingDocument
        ? `Prepare ${item.missingDocument}`
        : `Verify compliance: ${item.title}`,
    category: item.category,
    status: item.status,
    pageRef: item.pageRef,
    priority: item.status === 'RED' ? 'High' : item.status === 'AMBER' ? 'Medium' : 'Standard',
  }));

  return {
    score,
    readinessBand,
    readinessTone,
    counts,
    totalRequirements: evaluated.length,
    evaluatedRequirements: evaluated,
    missingDocuments,
    recommendedActions,
    checklist,
    assessmentMode: aiReadinessOverrides ? 'live_ai' : 'heuristic',
  };
}
