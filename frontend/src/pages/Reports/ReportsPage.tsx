import React, { useState } from 'react';
import { reportService } from '../../api/services';
import { FileText, Download, FileSpreadsheet, FileCheck, Sparkles, Clock } from 'lucide-react';
import { formatDate } from '../../utils/formatters';

const REPORT_TEMPLATES = [
  {
    id: 'DAILY_AML',
    title: 'Daily AML Compliance & Monitoring Activity Report',
    desc: 'Executive summary of monitored transactions, flagged volumes, and open alerts across all retail and commercial tiers.',
    type: 'Operational',
  },
  {
    id: 'SUSPICIOUS_TX',
    title: 'Suspicious Activity Regulatory Filing Report (SAR / STR)',
    desc: 'Formal regulatory dossier covering escalated high-risk cases, typology violations, and evidence for FinCEN / FIU submission.',
    type: 'Regulatory',
  },
  {
    id: 'FALSE_POSITIVE',
    title: 'False-Positive Reduction & Model Precision Analysis',
    desc: 'Detailed review of analyst feedback dispositions, override reasons, model precision, recall, and false-positive rates.',
    type: 'Analytics',
  },
  {
    id: 'CUSTOMER_RISK',
    title: 'High-Risk Customer Portfolio Risk Audit',
    desc: 'Comprehensive risk overview of Enhanced Due Diligence (EDD) corporate and individual accounts.',
    type: 'Audit',
  },
];

export const ReportsPage: React.FC = () => {
  const [activeReport, setActiveReport] = useState<any | null>(null);
  const [selectedType, setSelectedType] = useState<string>('DAILY_AML');
  const [loading, setLoading] = useState<boolean>(false);

  const handleGeneratePreview = async (reportType: string) => {
    setSelectedType(reportType);
    setLoading(true);
    try {
      const data = await reportService.generate({ report_type: reportType });
      setActiveReport(data);
    } catch (err) {
      console.error('Error generating report preview:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
          <FileText className="w-7 h-7 text-blue-400" />
          <span>Compliance Reporting & Regulatory Export</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Generate audit-ready AML activity statements, SAR filing packages, and false-positive reduction analytics in CSV and PDF.
        </p>
      </div>

      {/* Report Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {REPORT_TEMPLATES.map((tmpl) => (
          <div
            key={tmpl.id}
            className={`p-5 rounded-2xl border transition-all duration-200 shadow-xl flex flex-col justify-between ${
              selectedType === tmpl.id
                ? 'border-blue-500/80 bg-blue-950/20'
                : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-blue-300 border border-slate-700">
                  {tmpl.type}
                </span>
              </div>
              <h3 className="text-sm font-bold text-white mb-1">{tmpl.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{tmpl.desc}</p>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => handleGeneratePreview(tmpl.id)}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all border border-slate-700"
              >
                Generate Preview
              </button>

              <div className="flex items-center gap-2">
                <a
                  href={reportService.getExportCsvUrl(tmpl.id)}
                  download
                  className="px-3 py-1.5 bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-400 border border-emerald-800/70 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </a>
                <a
                  href={reportService.getExportPdfUrl(tmpl.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-rose-950/60 hover:bg-rose-900/60 text-rose-400 border border-rose-800/70 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Live Preview Display */}
      {activeReport && (
        <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl shadow-2xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="text-[10px] font-mono uppercase text-slate-400">Report Reference: {activeReport.report_id}</span>
              <h2 className="text-lg font-bold text-white mt-0.5">{activeReport.title}</h2>
              <p className="text-xs text-slate-400">Generated on {formatDate(activeReport.generated_at)}</p>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={reportService.getExportCsvUrl(activeReport.report_type)}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-md shadow-emerald-600/20"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Export CSV</span>
              </a>
              <a
                href={reportService.getExportPdfUrl(activeReport.report_type)}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-md shadow-rose-600/20"
              >
                <Download className="w-4 h-4" />
                <span>Export PDF</span>
              </a>
            </div>
          </div>

          {/* Summary KPIs */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Executive Summary Metrics</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {Object.entries(activeReport.summary_stats || {}).map(([key, val]: any, idx) => (
                <div key={idx} className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/60">
                  <span className="text-[10px] font-medium text-slate-400 block">{key}</span>
                  <span className="text-base font-bold font-mono text-white mt-1 block">{String(val)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Data Records Preview Table */}
          {activeReport.data && activeReport.data.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Sample Activity Log ({activeReport.data.length} records)
              </h4>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px]">
                    <tr>
                      {Object.keys(activeReport.data[0]).map((h, i) => (
                        <th key={i} className="py-2.5 px-3 font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                    {activeReport.data.map((row: any, rIdx: number) => (
                      <tr key={rIdx} className="hover:bg-slate-800/40">
                        {Object.values(row).map((val: any, cIdx: number) => (
                          <td key={cIdx} className="py-2.5 px-3 font-mono text-slate-200">
                            {String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
