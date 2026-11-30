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