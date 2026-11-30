/**
 * VisAI Automated Verification Suite
 * Tests Intent Detection, Conversational Gemini Agent, Vector RAG, Dual Agents,
 * Voice Commands, Language Switching, and Fail-Safe Safety Gates.
 */

const { detectIntent } = require('./backend/services/intentDetector');
const { processVoiceCommand } = require('./backend/services/voiceCommandProcessor');
const { retrieveRelevantChunks } = require('./backend/rag/retriever');
const { draftResponse } = require('./backend/agents/drafter');
const { verifyClaims } = require('./backend/agents/verifier');
const { getStore } = require('./backend/config/db');

async function runTests() {
  console.log('====================================================');
  console.log('  🛡️ VISAI SYSTEM VERIFICATION & COMPLIANCE SUITE  ');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, name) {
    if (condition) {
      console.log(`  ✓ [PASS] ${name}`);
      passed++;
    } else {
      console.error(`  ✗ [FAIL] ${name}`);
      failed++;
    }
  }

  // TEST 1: Intent Detection
  console.log('\n--- 1. Testing Intent Detection & Dual-Track Routing ---');
  const greetingIntent = detectIntent('Hello, how are you doing today?');
  assert(greetingIntent.intent === 'GENERAL_CONVERSATION', 'Greeting classified as GENERAL_CONVERSATION');

  const complianceIntent = detectIntent('Can I work 25 hours this week on my F-1 visa?');
  assert(complianceIntent.intent === 'VISA_COMPLIANCE', 'Work hours query classified as VISA_COMPLIANCE');

  const voiceCmdIntent = detectIntent('switch language to telugu');
  assert(voiceCmdIntent.intent === 'VOICE_COMMAND', 'Language command classified as VOICE_COMMAND');

  const muteCmdIntent = detectIntent('mute voice output');
  assert(muteCmdIntent.intent === 'VOICE_COMMAND', 'Mute command classified as VOICE_COMMAND');

  // TEST 2: Voice Command Processor
  console.log('\n--- 2. Testing Voice Command Processor ---');
  const teluguCmd = processVoiceCommand('switch language to telugu');
  assert(teluguCmd.action === 'CHANGE_LANGUAGE' && teluguCmd.languageCode === 'te-IN', 'Parsed change language to Telugu (te-IN)');

  const hindiCmd = processVoiceCommand('speak in hindi');
  assert(hindiCmd.action === 'CHANGE_LANGUAGE' && hindiCmd.languageCode === 'hi-IN', 'Parsed speak in Hindi (hi-IN)');

  const muteCmd = processVoiceCommand('mute voice');
  assert(muteCmd.action === 'DISABLE_VOICE' && muteCmd.speak === false, 'Parsed mute voice');

  // TEST 3: RAG Retrieval & Knowledge Base
  console.log('\n--- 3. Testing Vector / Hybrid RAG Retrieval ---');
  const retrieval = await retrieveRelevantChunks('Can I work 25 hours on campus?');
  assert(retrieval.chunks.length > 0, `Retrieved ${retrieval.chunks.length} chunks`);
  assert(retrieval.sufficient === true, `Relevance threshold check passed (score: ${retrieval.topScore})`);
  assert(retrieval.chunks[0].pageNumber === 14, `Exact page number preserved: Page ${retrieval.chunks[0].pageNumber}`);
  assert(retrieval.chunks[0].documentName.includes('8 CFR § 214.2'), `Target regulation matched: ${retrieval.chunks[0].documentName}`);

  // TEST 4: Agent 01 (Drafter) & Agent 02 (Verifier)
  console.log('\n--- 4. Testing Dual-Agent Drafting & Claim Verification ---');
  const draft = await draftResponse('Can I work 25 hours on campus?', retrieval.chunks, 'en-IN');
  assert(draft.status === 'DRAFTED', 'Agent 01 Drafter generated candidate response');
  assert(draft.claims.length > 0, `Agent 01 generated ${draft.claims.length} structured atomic claims`);

  const verification = await verifyClaims(draft, retrieval.chunks);
  assert(verification.passed === true, 'Agent 02 Verifier approved verified claims');
  assert(verification.overallStatus === 'VERIFIED', 'Verification gate status: VERIFIED');
  assert(verification.confidenceScore > 0.90, `High confidence score: ${(verification.confidenceScore * 100).toFixed(1)}%`);

  // TEST 5: Multilingual Telugu / Hindi Generation
  console.log('\n--- 5. Testing Multilingual Generative Engine ---');
  const { callGemini } = require('./backend/services/geminiService');
  const teluguGreeting = await callGemini('Hello', '', 'te-IN');
  assert(teluguGreeting.includes('VisAI') || teluguGreeting.includes('నమస్కారం'), `Generated Telugu conversational response: "${teluguGreeting.substring(0, 45)}..."`);

  const hindiGreeting = await callGemini('Hello', '', 'hi-IN');
  assert(hindiGreeting.includes('VisAI') || hindiGreeting.includes('नमस्ते'), `Generated Hindi conversational response: "${hindiGreeting.substring(0, 45)}..."`);

  // TEST 6: Fail-Safe Gate
  console.log('\n--- 6. Testing Fail-Safe Safety Gate ---');
  // Synthetic hallucinated draft with prohibited claim
  const badDraft = {
    draftText: "You can work unlimited hours off campus without authorization and get cash in hand.",
    claims: [
      {
        claimId: "bad-1",
        claimText: "You can work unlimited hours off campus without authorization and get cash in hand.",
        targetDocument: "Fake.pdf",
        targetPage: 99
      }
    ],
    primaryEvidence: { documentName: "Fake.pdf", page: 99 }
  };
  const badVerification = await verifyClaims(badDraft, retrieval.chunks);
  assert(badVerification.passed === false, 'Agent 02 successfully BLOCKED ungrounded/contradictory claim');
  assert(badVerification.overallStatus === 'FAILED', 'Gate firmly locked: FAILED');
  assert(badVerification.confidenceScore === 0.0, 'Confidence score reduced to 0.0');

  console.log('\n====================================================');
  console.log(`  RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('====================================================\n');

  if (failed === 0) {
    console.log('  🎉 All compliance & voice verification tests PASSED!\n');
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test runner fatal error:', err);
  process.exit(1);
});

