import { jsPDF } from 'jspdf';

function getSeverityBadgeColors(severity = '') {
  const s = severity.toLowerCase();
  if (s.includes('critical')) {
    return { bg: [254, 226, 226], text: [185, 28, 28], border: [248, 113, 113] };
  }
  if (s.includes('high')) {
    return { bg: [255, 237, 213], text: [194, 65, 12], border: [251, 146, 60] };
  }
  if (s.includes('medium')) {
    return { bg: [254, 249, 195], text: [161, 98, 7], border: [250, 204, 21] };
  }
  return { bg: [224, 242, 254], text: [3, 105, 161], border: [56, 189, 248] };
}

export function downloadRCAPDF(meta = {}, sections = {}) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageW = doc.internal.pageSize.getWidth(); 
  const pageH = doc.internal.pageSize.getHeight(); 
  const margin = 12;
  const colGap = 6;
  const colW = (pageW - margin * 2 - colGap) / 2;
  const leftX = margin;
  const rightX = margin + colW + colGap;

  const ubOrange = [255, 107, 0];
  const ubAmber = [245, 158, 11];
  const charcoal = [28, 25, 23];
  const slateDark = [30, 41, 59];
  const slateMuted = [100, 116, 139];
  const borderLight = [203, 213, 225];
  const cardBg = [255, 255, 255];
  const headerTint = [255, 247, 237]; 

  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, pageW, pageH, 'F');

  doc.setFillColor(...ubOrange);
  doc.rect(0, 0, pageW, 3.5, 'F');

  const headerY = 7;
  const headerH = 21;
  doc.setFillColor(...cardBg);
  doc.setDrawColor(...borderLight);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, headerY, pageW - margin * 2, headerH, 2.5, 2.5, 'FD');

  doc.setFillColor(...ubOrange);
  doc.roundedRect(margin, headerY, 2.5, headerH, 1, 1, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(...charcoal);
  const titleText = meta.incidentTitle || 'Root Cause Analysis Report';
  const truncatedTitle =
    titleText.length > 68 ? `${titleText.slice(0, 65)}...` : titleText;
  doc.text(truncatedTitle, margin + 6.5, headerY + 8.5);

  const sevColors = getSeverityBadgeColors(meta.severity);
  const sevLabel = (meta.severity || 'Standard Severity').toUpperCase();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  const pillW = doc.getTextWidth(sevLabel) + 7;
  doc.setFillColor(...sevColors.bg);
  doc.setDrawColor(...sevColors.border);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin + 6.5, headerY + 11.5, pillW, 5.5, 1.5, 1.5, 'FD');
  doc.setTextColor(...sevColors.text);
  doc.text(sevLabel, margin + 10, headerY + 15.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...slateMuted);
  doc.text(
    `Generated: ${new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })}`,
    margin + 6.5 + pillW + 4,
    headerY + 15.2
  );

  const badgeW = 68;
  const badgeH = 14.5;
  const badgeX = pageW - margin - badgeW - 4;
  const badgeY = headerY + 3.2;
  doc.setFillColor(...charcoal);
  doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 2, 2, 'F');
  doc.setFillColor(...ubOrange);
  doc.rect(badgeX, badgeY + badgeH - 1.5, badgeW, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('INTERNAL USE ONLY', badgeX + badgeW / 2, badgeY + 6.2, {
    align: 'center'
  });
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(253, 186, 116);
  doc.text('ITSG – Service Management', badgeX + badgeW / 2, badgeY + 11, {
    align: 'center'
  });

  const drawSectionCard = ({
    x,
    y,
    w,
    h,
    title,
    subtitle = '',
    bodyText = '',
    accentHeader = true
  }) => {
    doc.setFillColor(...cardBg);
    doc.setDrawColor(...borderLight);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, y, w, h, 2, 2, 'FD');

    const bandH = 7;
    if (accentHeader) {
      doc.setFillColor(...headerTint);
      doc.roundedRect(x + 0.2, y + 0.2, w - 0.4, bandH, 1.8, 1.8, 'F');
      doc.rect(x + 0.2, y + bandH - 1.5, w - 0.4, 1.5, 'F');
      doc.setDrawColor(254, 215, 170);
      doc.setLineWidth(0.25);
      doc.line(x, y + bandH, x + w, y + bandH);
    } else {
      doc.setFillColor(241, 245, 249);
      doc.roundedRect(x + 0.2, y + 0.2, w - 0.4, bandH, 1.8, 1.8, 'F');
      doc.rect(x + 0.2, y + bandH - 1.5, w - 0.4, 1.5, 'F');
      doc.setDrawColor(...borderLight);
      doc.setLineWidth(0.25);
      doc.line(x, y + bandH, x + w, y + bandH);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    if (accentHeader) {
      doc.setTextColor(194, 65, 12);
    } else {
      doc.setTextColor(...slateDark);
    }
    doc.text(title, x + 3.5, y + 4.8);

    let cursorY = y + bandH + 4.5;

    if (subtitle) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.3);
      doc.setTextColor(...slateMuted);
      const subLines = doc.splitTextToSize(subtitle, w - 7);
      subLines.forEach((sLine) => {
        doc.text(sLine, x + 3.5, cursorY);
        cursorY += 3.5;
      });
      cursorY += 1;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.4);
    doc.setTextColor(...slateDark);
    const lines = doc.splitTextToSize(bodyText || 'N/A', w - 7);
    lines.forEach((line) => {
      if (cursorY <= y + h - 2.5) {
        const isSubLabel =
          line === 'Corrective:' ||
          line === 'Preventive:' ||
          line.startsWith('Reported Date/Time:') ||
          line.startsWith('Resolved Date/Time:') ||
          line.startsWith('Estimated Amount Affected:');

        if (isSubLabel) {
          doc.setFont('helvetica', 'bold');
        } else {
          doc.setFont('helvetica', 'normal');
        }

        doc.text(line, x + 3.5, cursorY);
        cursorY += 4.1;
      }
    });
  };

  const topRowY = 31;

  drawSectionCard({
    x: leftX,
    y: topRowY,
    w: colW,
    h: 26,
    title: 'Problem Statement',
    bodyText: sections.problemStatement || 'N/A'
  });

  const durationText = [
    `Reported Date/Time: ${meta.reportedFormatted || 'N/A'}`,
    `Resolved Date/Time: ${meta.resolvedFormatted || 'N/A'}`
  ].join('\n');

  drawSectionCard({
    x: leftX,
    y: 59.5,
    w: colW,
    h: 21,
    title: `Incident Duration (${meta.durationFormatted || 'N/A'})`,
    bodyText: durationText
  });

  const systemsText = [
    meta.systemsAffected || 'N/A',
    `Estimated Amount Affected: ${meta.estimatedAmountAffected || 'N/A'}`
  ].join('\n');

  drawSectionCard({
    x: leftX,
    y: 83,
    w: colW,
    h: 22,
    title: 'Systems / Services Affected',
    bodyText: systemsText
  });

  drawSectionCard({
    x: leftX,
    y: 107.5,
    w: colW,
    h: 66,
    title: 'Root Cause Analysis',
    bodyText: sections.rootCauseAnalysis || 'N/A'
  });

  drawSectionCard({
    x: leftX,
    y: 176,
    w: colW,
    h: 16,
    title: 'Prepared By',
    bodyText: meta.preparedBy || 'N/A',
    accentHeader: false
  });

  drawSectionCard({
    x: rightX,
    y: topRowY,
    w: colW,
    h: 19,
    title: 'Incident Detection',
    bodyText: meta.incidentDetection || 'N/A'
  });

  drawSectionCard({
    x: rightX,
    y: 52.5,
    w: colW,
    h: 36,
    title: 'Immediate Action Taken',
    bodyText: sections.immediateAction || 'N/A'
  });

  const actionPlansText = [
    'Corrective:',
    sections.correctiveActions || 'N/A',
    '',
    'Preventive:',
    sections.preventiveActions || 'N/A'
  ].join('\n');

  drawSectionCard({
    x: rightX,
    y: 91,
    w: colW,
    h: 82.5,
    title: 'Action Plans',
    subtitle:
      'Corrective and preventive actions including target dates, responsible team, and PBI ticket if available.',
    bodyText: actionPlansText
  });

  drawSectionCard({
    x: rightX,
    y: 176,
    w: colW,
    h: 16,
    title: 'Reviewed and Approved By',
    bodyText: meta.reviewedBy || 'N/A',
    accentHeader: false
  });

  const footerY = 197.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...charcoal);
  doc.text('IMPORTANT:', margin, footerY);

  doc.setFont('helvetica', 'italic');
  doc.setTextColor(...slateMuted);
  doc.text(
    'The details reflected in this document are for UnionBank internal use only and shall NOT be shared as an official statement to clients.',
    margin + 16.5,
    footerY
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...slateMuted);
  doc.text('RCA v3.2', margin, footerY + 4.2);

  const brandX = pageW - margin - 105;
  doc.setFillColor(...ubOrange);
  doc.roundedRect(brandX, footerY - 3, 7, 5.5, 1, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text('UB', brandX + 3.5, footerY + 0.8, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...charcoal);
  doc.text('UnionBank', brandX + 9, footerY + 1);

  doc.setFillColor(...ubOrange);
  doc.rect(brandX + 30, footerY - 1.5, 50, 3, 'F');
  doc.setFillColor(...ubAmber);
  doc.rect(brandX + 80, footerY - 1.5, 25, 3, 'F');

  const safeName =
    (meta.incidentTitle || 'UnionBank_RCA_Report')
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_') + '.pdf';

  doc.save(safeName);
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br/>');
}

export function downloadRCADoc(meta = {}, sections = {}) {
  const title = escapeHtml(meta.incidentTitle || 'Root Cause Analysis Report');
  const severity = escapeHtml(meta.severity || 'Standard Severity');
  const reported = escapeHtml(meta.reportedFormatted || 'N/A');
  const resolved = escapeHtml(meta.resolvedFormatted || 'N/A');
  const duration = escapeHtml(meta.durationFormatted || 'N/A');
  const systems = escapeHtml(meta.systemsAffected || 'N/A');
  const amount = escapeHtml(meta.estimatedAmountAffected || 'N/A');
  const detection = escapeHtml(meta.incidentDetection || 'N/A');
  const problem = escapeHtml(sections.problemStatement || 'N/A');
  const immediate = escapeHtml(sections.immediateAction || 'N/A');
  const rootCause = escapeHtml(sections.rootCauseAnalysis || 'N/A');
  const corrective = escapeHtml(sections.correctiveActions || 'N/A');
  const preventive = escapeHtml(sections.preventiveActions || 'N/A');
  const preparedBy = escapeHtml(meta.preparedBy || 'N/A');
  const reviewedBy = escapeHtml(meta.reviewedBy || 'N/A');

  const wordHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8" />
      <title>${title}</title>
      <style>
        @page WordSection1 {
          size: 29.7cm 21.0cm;
          mso-page-orientation: landscape;
          margin: 1.2cm 1.2cm 1.2cm 1.2cm;
        }
        div.WordSection1 { page: WordSection1; }
        body {
          font-family: Calibri, Arial, sans-serif;
          color: #1e293b;
          font-size: 10pt;
        }
        table {
          width: 100%;
          border-collapse: collapse;
        }
        .header-table td {
          border-bottom: 3px solid #ff6b00;
          padding-bottom: 8px;
        }
        .title {
          font-size: 15pt;
          font-weight: bold;
          color: #1c1917;
        }
        .severity {
          font-size: 10pt;
          font-weight: bold;
          color: #c2410c;
        }
        .internal-badge {
          background-color: #1c1917;
          color: #ffffff;
          text-align: center;
          padding: 6px 14px;
          font-weight: bold;
          font-size: 9.5pt;
        }
        .internal-sub {
          font-size: 8pt;
          font-style: italic;
          color: #fdba74;
        }
        .grid-table td.col {
          width: 50%;
          vertical-align: top;
          padding: 4px;
        }
        .box {
          border: 1px solid #94a3b8;
          margin-bottom: 8px;
          width: 100%;
        }
        .box-header {
          background-color: #fff7ed;
          color: #c2410c;
          font-weight: bold;
          font-size: 9.5pt;
          padding: 5px 8px;
          border-bottom: 1px solid #fed7aa;
        }
        .box-header-neutral {
          background-color: #f1f5f9;
          color: #1e293b;
          font-weight: bold;
          font-size: 9.5pt;
          padding: 5px 8px;
          border-bottom: 1px solid #cbd5e1;
        }
        .box-body {
          padding: 7px 8px;
          font-size: 9.5pt;
          line-height: 1.4;
        }
        .sub-note {
          font-size: 8pt;
          font-style: italic;
          color: #64748b;
        }
        .footer-note {
          font-size: 8pt;
          color: #475569;
          padding-top: 6px;
        }
        .ub-brand {
          font-weight: bold;
          color: #ff6b00;
          font-size: 11pt;
          text-align: right;
        }
      </style>
    </head>
    <body>
      <div class="WordSection1">
        <table class="header-table">
          <tr>
            <td>
              <div class="title">${title}</div>
              <div class="severity">${severity}</div>
            </td>
            <td style="width: 240px;">
              <div class="internal-badge">
                INTERNAL USE ONLY<br/>
                <span class="internal-sub">ITSG – Service Management</span>
              </div>
            </td>
          </tr>
        </table>
        <br/>
        <table class="grid-table">
          <tr>
            <td class="col">
              <table class="box">
                <tr><td class="box-header">Problem Statement</td></tr>
                <tr><td class="box-body">${problem}</td></tr>
              </table>

              <table class="box">
                <tr><td class="box-header">Incident Duration (${duration})</td></tr>
                <tr>
                  <td class="box-body">
                    <strong>Reported Date/Time:</strong> ${reported}<br/>
                    <strong>Resolved Date/Time:</strong> ${resolved}
                  </td>
                </tr>
              </table>

              <table class="box">
                <tr><td class="box-header">Systems / Services Affected</td></tr>
                <tr>
                  <td class="box-body">
                    ${systems}<br/>
                    <strong>Estimated Amount Affected:</strong> ${amount}
                  </td>
                </tr>
              </table>

              <table class="box">
                <tr><td class="box-header">Root Cause Analysis</td></tr>
                <tr><td class="box-body">${rootCause}</td></tr>
              </table>

              <table class="box">
                <tr><td class="box-header-neutral">Prepared By</td></tr>
                <tr><td class="box-body"><strong>${preparedBy}</strong></td></tr>
              </table>
            </td>

            <td class="col">
              <table class="box">
                <tr><td class="box-header">Incident Detection</td></tr>
                <tr><td class="box-body">${detection}</td></tr>
              </table>

              <table class="box">
                <tr><td class="box-header">Immediate Action Taken</td></tr>
                <tr><td class="box-body">${immediate}</td></tr>
              </table>

              <table class="box">
                <tr><td class="box-header">Action Plans</td></tr>
                <tr>
                  <td class="box-body">
                    <div class="sub-note">Corrective and preventive actions including target dates, responsible team, and PBI ticket if available.</div><br/>
                    <strong>Corrective:</strong><br/>${corrective}<br/><br/>
                    <strong>Preventive:</strong><br/>${preventive}
                  </td>
                </tr>
              </table>

              <table class="box">
                <tr><td class="box-header-neutral">Reviewed and Approved By</td></tr>
                <tr><td class="box-body"><strong>${reviewedBy}</strong></td></tr>
              </table>
            </td>
          </tr>
        </table>

        <table>
          <tr>
            <td class="footer-note">
              <strong>IMPORTANT:</strong> <em>The details reflected in this document are for UnionBank internal use only and shall NOT be shared as an official statement to clients.</em> | <strong>RCA v3.2</strong>
            </td>
            <td class="ub-brand">UB UnionBank</td>
          </tr>
        </table>
      </div>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', wordHtml], {
    type: 'application/msword;charset=utf-8'
  });

  const safeName =
    (meta.incidentTitle || 'UnionBank_RCA_Report')
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_') + '.doc';

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}