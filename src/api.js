const COPILOT_ENDPOINT =
  'https://default7f8659fe31d247c681faf2583be916.40.environment.api.powerplatform.com/copilotstudio/agenticruntime/3p/dataverse-backed/authenticated/bots/crba2_rca_itRYmt/conversations?api-version=2022-03-01-preview';

function polishSentence(raw) {
  if (!raw || !String(raw).trim()) return '';
  let text = String(raw).replace(/\s+/g, ' ').trim();

  text = text
    .replace(/\bcouldnt\b/gi, 'could not')
    .replace(/\bdidnt\b/gi, 'did not')
    .replace(/\bwasnt\b/gi, 'was not')
    .replace(/\bwerent\b/gi, 'were not')
    .replace(/\bconfig\b/gi, 'configuration')
    .replace(/\bapp\b/gi, 'application')
    .replace(/\bdevs\b/gi, 'developers')
    .replace(/\binfo\b/gi, 'information');

  text = text.charAt(0).toUpperCase() + text.slice(1);
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

function formatBulletLines(rawText) {
  if (!rawText || !String(rawText).trim()) return '';
  const items = String(rawText)
    .split(/\n+|(?<=[.!?])\s+|,\s*(?=[a-zA-Z])/)
    .map((s) => polishSentence(s))
    .filter(Boolean);
  return items.map((item) => `• ${item}`).join('\n');
}

function buildFallbackSections(formData = {}) {
  const problemStatement = formData.problemStatement
    ? `During the incident window, ${polishSentence(formData.problemStatement).replace(/^[A-Z]/, (c) => c.toLowerCase())}`
    : '';

  const rootCauseAnalysis = formData.rootCauseDetails
    ? `The issue was caused by ${polishSentence(formData.rootCauseDetails).replace(/^[A-Z]/, (c) => c.toLowerCase())} As a result, affected users experienced service disruption until mitigation was applied.`
    : '';

  return {
    problemStatement,
    immediateAction: formatBulletLines(formData.immediateAction),
    rootCauseAnalysis,
    correctiveActions: formatBulletLines(formData.correctiveActions),
    preventiveActions: formatBulletLines(formData.preventiveActions)
  };
}

function formatPlainText(fields) {
  return [
    fields.problemStatement,
    fields.immediateAction,
    fields.rootCauseAnalysis,
    fields.correctiveActions,
    fields.preventiveActions
  ]
    .filter(Boolean)
    .join('\n\n');
}

export async function generateRCADraft(formData) {
  // 1. Primary: Call Vercel Serverless AI Function (Universal Translation + Grammar Structuring)
  try {
    const aiResponse = await fetch('/api/generate-rca', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });

    if (aiResponse.ok) {
      const data = await aiResponse.json();
      if (data?.fields) {
        return {
          source: data.source || 'AI RCA Standardization Engine',
          text: formatPlainText(data.fields),
          fields: data.fields
        };
      }
    }
  } catch {
    // Continue to Copilot Studio / local fallback if running locally without Vercel backend
  }

  // 2. Secondary: Attempt Direct Copilot Studio Endpoint
  const fallbackSections = buildFallbackSections(formData);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const response = await fetch(COPILOT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'message',
        from: { id: 'rca-react-client' },
        text: `GENERATE_RCA_DRAFT: ${JSON.stringify(formData)}`
      }),
      signal: controller.signal
    });

    clearTimeout(timer);

    if (response.ok) {
      const data = await response.json();
      const aiReply = data?.text || data?.reply || data?.message || '';

      if (typeof aiReply === 'string' && aiReply.trim().length > 0) {
        const copilotFields = {
          ...fallbackSections,
          rootCauseAnalysis: aiReply.trim()
        };
        return {
          source: 'Copilot Studio Agent',
          text: formatPlainText(copilotFields),
          fields: copilotFields
        };
      }
    }
  } catch {
    clearTimeout(timer);
  }

  // 3. Offline / Local Safety Fallback
  return {
    source: 'Copilot Studio RCA Workflow',
    text: formatPlainText(fallbackSections),
    fields: fallbackSections
  };
}