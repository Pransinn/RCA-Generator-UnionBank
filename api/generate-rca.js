const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-2.5-pro'
];

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is missing in Vercel Environment Variables.' });
  }

  const formData = req.body || {};

  const systemInstruction = `You are a Senior ITSG Service Management Incident Analyst at UnionBank.
Transform raw incident form notes into a standardized, executive-ready Root Cause Analysis (RCA) report in formal, grammatically flawless English.

RULES:
1. UNIVERSAL TRANSLATION: Detect and translate ANY non-English language (Tagalog, Bisaya, Ilocano, Taglish, Spanish, Japanese, etc.) into natural, professional corporate English.
2. SPELLING, TYPO & GRAMMAR CORRECTION: Fix all spelling errors, slang, and technical terminology (e.g., "nag log in" / "log in" as a noun/modifier -> "log-in" or "sign-in", "nasustuck" -> "became unresponsive on the loading screen").
3. CONTEXTUAL EXPANSION: Expand bare keywords or casual phrases into complete, cohesive sentences that match the Incident Title, Severity, and Systems/Services Affected.
4. SECTION FORMAT:
   - "problemStatement": 2-3 clear, objective sentences describing the issue, affected channel/system, and user impact.
   - "immediateAction": Concise past-tense bullet points starting with "• " (one per line) describing mitigation steps taken.
   - "rootCauseAnalysis": 1-2 clear, objective paragraphs explaining the technical root cause and how it disrupted service.
   - "correctiveActions": Actionable bullet points starting with "• " (one per line) detailing permanent fixes.
   - "preventiveActions": Actionable bullet points starting with "• " (one per line) detailing safeguards to prevent recurrence.
5. Return ONLY valid JSON matching the schema.`;

  const userPrompt = `Incident Context:
- Incident Title: ${formData.incidentTitle || 'Not specified'}
- Severity: ${formData.severity || 'Not specified'}
- Systems/Services Affected: ${formData.systemsAffected || 'Not specified'}
- Incident Detection: ${formData.incidentDetection || 'Not specified'}
- Duration: ${formData.incidentDuration || 'Not specified'}

Raw Inputs:
- Problem Statement: ${formData.problemStatement || ''}
- Immediate Action Taken: ${formData.immediateAction || ''}
- Root Cause Analysis: ${formData.rootCauseDetails || ''}
- Corrective Actions: ${formData.correctiveActions || ''}
- Preventive Actions: ${formData.preventiveActions || ''}`;

  const requestBody = JSON.stringify({
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          problemStatement: { type: 'STRING' },
          immediateAction: { type: 'STRING' },
          rootCauseAnalysis: { type: 'STRING' },
          correctiveActions: { type: 'STRING' },
          preventiveActions: { type: 'STRING' }
        },
        required: [
          'problemStatement',
          'immediateAction',
          'rootCauseAnalysis',
          'correctiveActions',
          'preventiveActions'
        ]
      }
    }
  });

  let lastStatus = 500;
  let lastErrorText = 'All Gemini models are temporarily unavailable.';

  for (const model of GEMINI_MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody
        }
      );

      if (response.ok) {
        const result = await response.json();
        const rawJson = result?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        const parsedFields = JSON.parse(rawJson);

        return res.status(200).json({
          source: `AI Translation & Grammar Engine (${model})`,
          fields: parsedFields
        });
      }

      lastStatus = response.status;
      lastErrorText = await response.text();
    } catch (err) {
      lastErrorText = err.message;
    }
  }

  return res.status(lastStatus).json({
    error: 'Gemini API failed across fallback models',
    details: lastErrorText
  });
}