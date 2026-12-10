export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
  }

  try {
    const formData = req.body || {};

    const systemInstruction = `You are a Senior ITSG Service Management Incident Analyst at UnionBank.
Your job is to transform raw incident form notes into a standardized, executive-ready Root Cause Analysis (RCA) report in formal, grammatically flawless English.

STRICT RULES:
1. UNIVERSAL TRANSLATION: Automatically detect and translate ANY non-English language (Tagalog, Bisaya, Ilocano, Taglish, Spanish, Japanese, etc.) or mixed-language slang into natural, professional corporate English.
2. CONTEXTUAL EXPANSION: If the user enters bare keywords, fragments, or incomplete thoughts (e.g., "expired ssl cert", "db pool full", "hindi makalogin"), infer the full technical and operational context from the Incident Title, Severity, and Systems/Services Affected, and write complete, cohesive, grammatically sound sentences or paragraphs.
3. SECTION-SPECIFIC FORMATTING:
   - "problemStatement": Write a clear, objective 2-3 sentence paragraph describing what happened, which system/channel was impacted, and how users were affected.
   - "immediateAction": Write concise, past-tense action bullet points starting with "• " (one per line) describing containment and mitigation steps taken.
   - "rootCauseAnalysis": Write a thorough, objective technical explanation (1-2 clear paragraphs) explaining the underlying cause and why it disrupted service.
   - "correctiveActions": Write concrete, actionable bullet points starting with "• " (one per line) detailing permanent fixes.
   - "preventiveActions": Write forward-looking, actionable bullet points starting with "• " (one per line) detailing safeguards, monitoring, or process updates to prevent recurrence.
4. Return ONLY valid JSON matching the exact schema requested, with no markdown fences or extra commentary.`;

    const userPrompt = `Incident Context:
- Incident Title: ${formData.incidentTitle || 'Not specified'}
- Severity: ${formData.severity || 'Not specified'}
- Systems/Services Affected: ${formData.systemsAffected || 'Not specified'}
- Incident Detection: ${formData.incidentDetection || 'Not specified'}
- Duration: ${formData.incidentDuration || 'Not specified'}
- Estimated Amount Affected: ${formData.estimatedAmountAffected || 'Not specified'}

Raw User Inputs (translate, expand, and polish into formal English):
- Raw Problem Statement: ${formData.problemStatement || ''}
- Raw Immediate Action Taken: ${formData.immediateAction || ''}
- Raw Root Cause Analysis: ${formData.rootCauseDetails || ''}
- Raw Corrective Actions: ${formData.correctiveActions || ''}
- Raw Preventive Actions: ${formData.preventiveActions || ''}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }]
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }]
            }
          ],
          generationConfig: {
            temperature: 0.25,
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
        })
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: 'Gemini API request failed', details: errText });
    }

    const result = await response.json();
    const rawJsonText = result?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsedFields = JSON.parse(rawJsonText);

    return res.status(200).json({
      source: 'AI RCA Standardization Engine',
      fields: parsedFields
    });
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to generate AI RCA draft',
      details: error.message
    });
  }
}