import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';

export default function ReviewScreen({ generatedDraft }) {
  const [finalText, setFinalText] = useState(generatedDraft || '');

  useEffect(() => {
    setFinalText(generatedDraft || '');
  }, [generatedDraft]);

  const handleExportPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const maxWidth = pageWidth - margin * 2;
    const lineHeight = 6;
    let y = 20;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('Root Cause Analysis Report', margin, y);
    y += 10;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);

    const paragraphs = (finalText || '').split('\n');
    paragraphs.forEach((paragraph) => {
      const lines = doc.splitTextToSize(paragraph || ' ', maxWidth);
      lines.forEach((line) => {
        if (y > pageHeight - margin) {
          doc.addPage();
          y = margin;
        }
        doc.text(line, margin, y);
        y += lineHeight;
      });
    });

    doc.save('Incident_RCA_Report.pdf');
  };

  return (
    <div className="max-w-4xl w-full mx-auto p-5 sm:p-6 bg-white border border-slate-200 shadow-sm rounded-xl">
      <div className="mb-4">
        <h2 className="text-xl font-bold text-slate-800">Review & Edit RCA</h2>
        <p className="text-sm text-slate-500 mt-1">
          Review or edit the generated draft before exporting to PDF.
        </p>
      </div>

      <label htmlFor="rca-draft-editor" className="sr-only">
        Editable RCA Draft
      </label>
      <textarea
        id="rca-draft-editor"
        value={finalText}
        onChange={(e) => setFinalText(e.target.value)}
        className="w-full h-96 border border-slate-300 focus:border-blue-600 focus:outline-none rounded-lg p-4 font-mono text-sm text-slate-800 bg-slate-50 shadow-inner"
      />

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={handleExportPDF}
          className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg font-semibold transition-colors cursor-pointer"
        >
          Export as PDF
        </button>
      </div>
    </div>
  );
}