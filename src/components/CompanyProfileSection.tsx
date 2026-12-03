import React, { useState, useEffect, useCallback } from 'react';
import { Language, NavSection } from '../types';
import {
  SiteSettingsData,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_PROFILE_PDF_AR,
  DEFAULT_PROFILE_PDF_EN,
  resolveCompanyProfilePdfUrl,
} from '../services/firebaseService';
import {
  FileText,
  Download,
  Eye,
  X,
  ExternalLink,
  BookOpen,
  ShieldCheck,
  Loader2,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

interface CompanyProfileSectionProps {
  currentLang: Language;
  customSettings?: SiteSettingsData | null;
  onNavigate?: (section: NavSection) => void;
  onOpenViewer?: (lang: 'ar' | 'en') => void;
}

interface CompanyProfileModalProps {
  isOpen: boolean;
  initialLang: 'ar' | 'en';
  uiLang: Language;
  customSettings?: SiteSettingsData | null;
  onClose: () => void;
  onNavigateContact?: () => void;
}

const DOSSIER_CHAPTERS = [
  {
    pages: '01–03',
    titleAr: 'التعريف بالكيان، الرؤية والمعايير الهندسية الأربعة',
    titleEn: 'Corporate Identity, Vision & 4 Engineering Standards',
  },
  {
    pages: '04–05',
    titleAr: 'الجذور الميدانية ومنهجية التنفيذ في 5 مراحل',
    titleEn: 'Demanding-Site Heritage & 5-Stage Delivery Workflow',
  },
  {
    pages: '06–07',
    titleAr: 'حزمة أنظمة التيار الخفيف الثمانية (ELV Portfolio)',
    titleEn: 'Complete 8-Discipline ELV Engineering Portfolio',
  },
  {
    pages: '08–10',
    titleAr: 'مصفوفة القطاعات، نطاق القدرات وضوابط الاختبار OTDR',
    titleEn: 'Sector Scope Matrix, Capabilities & QA/OTDR Testing',
  },
  {
    pages: '11–12',
    titleAr: 'التقنيات المعتمدة، المستندات الرسمية وقنوات التواصل',
    titleEn: 'Approved Technologies, Statutory Docs & Contacts',
  },
];

export function triggerProfilePdfDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export const CompanyProfileModal: React.FC<CompanyProfileModalProps> = ({
  isOpen,
  initialLang,
  uiLang,
  customSettings,
  onClose,
  onNavigateContact,
}) => {
  const [selectedDocLang, setSelectedDocLang] = useState<'ar' | 'en'>(initialLang);
  const [resolvedUrl, setResolvedUrl] = useState<string>('');
  const [isObjectUrl, setIsObjectUrl] = useState<boolean>(false);
  const [isLoadingDoc, setIsLoadingDoc] = useState<boolean>(false);
  const isUiAr = uiLang === 'ar';

  const arEnabled = customSettings?.profileArEnabled !== false;
  const enEnabled = customSettings?.profileEnEnabled !== false;

  useEffect(() => {
    if (isOpen) {
      if (initialLang === 'ar' && arEnabled) {
        setSelectedDocLang('ar');
      } else if (initialLang === 'en' && enEnabled) {
        setSelectedDocLang('en');
      } else {
        setSelectedDocLang(arEnabled ? 'ar' : 'en');
      }
    }
  }, [isOpen, initialLang, arEnabled, enEnabled]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    let createdBlobUrl: string | null = null;

    const loadDoc = async () => {
      setIsLoadingDoc(true);
      const rawUrl =
        selectedDocLang === 'ar'
          ? customSettings?.profileArUrl || DEFAULT_PROFILE_PDF_AR
          : customSettings?.profileEnUrl || DEFAULT_PROFILE_PDF_EN;
      const chunkCount =
        selectedDocLang === 'ar'
          ? customSettings?.profileArChunkCount
          : customSettings?.profileEnChunkCount;
      const fallback =
        selectedDocLang === 'ar' ? DEFAULT_PROFILE_PDF_AR : DEFAULT_PROFILE_PDF_EN;

      const result = await resolveCompanyProfilePdfUrl(rawUrl, chunkCount, fallback);
      if (!active) {
        if (result.isObjectUrl) URL.revokeObjectURL(result.url);
        return;
      }
      if (result.isObjectUrl) {
        createdBlobUrl = result.url;
      }
      setResolvedUrl(result.url);
      setIsObjectUrl(result.isObjectUrl);
      setIsLoadingDoc(false);
    };

    loadDoc();

    return () => {
      active = false;
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [
    isOpen,
    selectedDocLang,
    customSettings?.profileArUrl,
    customSettings?.profileArChunkCount,
    customSettings?.profileEnUrl,
    customSettings?.profileEnChunkCount,
  ]);

  if (!isOpen) return null;

  const activeTitle =
    selectedDocLang === 'ar'
      ? customSettings?.profileArTitle || DEFAULT_SITE_SETTINGS.profileArTitle || 'ملف الشركة التعريفي — النسخة العربية'
      : customSettings?.profileEnTitle || DEFAULT_SITE_SETTINGS.profileEnTitle || 'Company Profile — English Edition';

  const activeVersion =
    selectedDocLang === 'ar'
      ? customSettings?.profileArVersion || DEFAULT_SITE_SETTINGS.profileArVersion
      : customSettings?.profileEnVersion || DEFAULT_SITE_SETTINGS.profileEnVersion;

  const downloadFilename =
    selectedDocLang === 'ar'
      ? 'Egypt_Green_Energy_Company_Profile_AR.pdf'
      : 'Egypt_Green_Energy_Company_Profile_EN.pdf';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050914]/90 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={activeTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-7xl h-[92vh] bg-[#0a1122] border border-[#1e2e50] rounded-2xl overflow-hidden flex flex-col text-white shadow-2xl">
        {/* Modal Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#070d1a] border-b border-[#1e2e50]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#0f1a34] border border-[#1e2e50] flex items-center justify-center text-[#22c55e] shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-white truncate">
                {activeTitle}
              </h3>
              <p className="text-[11px] font-mono text-slate-400 truncate">
                {activeVersion}
              </p>
            </div>
          </div>

          {/* Language Edition Switcher & Actions */}
          <div className="flex items-center flex-wrap gap-2">
            {arEnabled && enEnabled && (
              <div className="inline-flex items-center p-1 rounded-lg bg-[#0f1a34] border border-[#1e2e50]">
                <button
                  type="button"
                  onClick={() => setSelectedDocLang('ar')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedDocLang === 'ar'
                      ? 'bg-[#22c55e] text-[#0a1122] font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  النسخة العربية (AR)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDocLang('en')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedDocLang === 'en'
                      ? 'bg-[#0ea5e9] text-white font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  English Edition (EN)
                </button>
              </div>
            )}

            {resolvedUrl && (
              <>
                <button
                  type="button"
                  onClick={() => triggerProfilePdfDownload(resolvedUrl, downloadFilename)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-[#0a1122] hover:text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isUiAr ? 'تحميل PDF' : 'Download PDF'}</span>
                </button>

                {!isObjectUrl && (
                  <a
                    href={resolvedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0f1a34] hover:bg-[#16254a] text-slate-200 border border-[#1e2e50] text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#38bdf8]" />
                    <span>{isUiAr ? 'فتح في تبويب مستقل' : 'Open in Tab'}</span>
                  </a>
                )}
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label={isUiAr ? 'إغلاق العارض' : 'Close Viewer'}
              className="p-2 rounded-lg bg-[#0f1a34] hover:bg-slate-800 text-slate-300 hover:text-white border border-[#1e2e50] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer Body + Chapter Guide */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* PDF Frame */}
          <div className="flex-1 bg-[#111827] relative flex flex-col overflow-hidden">
            {isLoadingDoc ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-300">
                <Loader2 className="w-7 h-7 animate-spin text-[#22c55e]" />
                <span className="text-xs font-mono">
                  {isUiAr ? 'جاري تجهيز ملف الشركة...' : 'Loading Company Profile PDF...'}
                </span>
              </div>
            ) : resolvedUrl ? (
              <>
                <iframe
                  key={resolvedUrl}
                  src={`${resolvedUrl}#view=FitH`}
                  title={activeTitle}
                  className="w-full h-full border-0 bg-slate-900"
                />
                {/* Mobile / Fallback Quick Action Bar */}
                <div className="px-4 py-2.5 bg-[#070d1a] border-t border-[#1e2e50] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>
                    {isUiAr
                      ? 'إذا لم يظهر العرض المدمج على متصفح الهاتف، يمكنك تحميل الملف أو فتحه مباشرة.'
                      : 'If inline preview is unsupported on your mobile browser, download or open directly.'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => triggerProfilePdfDownload(resolvedUrl, downloadFilename)}
                      className="text-[#22c55e] hover:underline font-semibold cursor-pointer"
                    >
                      {isUiAr ? 'تنزيل مباشر (PDF)' : 'Direct Download'}
                    </button>
                    {!isObjectUrl && (
                      <>
                        <span aria-hidden="true">·</span>
                        <a
                          href={resolvedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#38bdf8] hover:underline font-semibold"
                        >
                          {isUiAr ? 'فتح الرابط المباشر' : 'Open Direct Link'}
                        </a>
                      </>
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </div>

          {/* Prequalification Index Sidebar (Desktop) */}
          <aside className="hidden lg:flex w-80 bg-[#070d1a] border-s border-[#1e2e50] flex-col justify-between p-5 overflow-y-auto shrink-0">
            <div className="space-y-4">
              <div className="pb-3 border-b border-[#1e2e50]">
                <div className="text-[11px] font-mono text-[#38bdf8] mb-1">
                  {isUiAr ? 'محتويات ملف التأهيل (12 صفحة)' : 'Profile Contents (12 Pages)'}
                </div>
                <h4 className="text-sm font-semibold text-white">
                  {isUiAr ? 'دليل الفصول والأقسام' : 'Dossier Chapter Index'}
                </h4>
              </div>

              <div className="space-y-3">
                {DOSSIER_CHAPTERS.map((ch) => (
                  <div
                    key={ch.pages}
                    className="p-3 rounded-xl bg-[#0a1122] border border-[#1e2e50] space-y-1"
                  >
                    <div className="text-[11px] font-mono text-[#22c55e] tabular-nums">
                      {isUiAr ? `صفحة ${ch.pages}` : `Pages ${ch.pages}`}
                    </div>
                    <p className="text-xs text-slate-200 leading-snug">
                      {isUiAr ? ch.titleAr : ch.titleEn}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-[#1e2e50] space-y-3">
              <div className="text-[11px] text-slate-400 leading-relaxed">
                {isUiAr
                  ? 'السجل التجاري والبطاقة الضريبية وخطابات الاعتماد متاحة للمناقصات عند الطلب.'
                  : 'Commercial register, tax card, and manufacturer letters are ready for prequalification on request.'}
              </div>
              {onNavigateContact && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateContact();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0f1a34] hover:bg-[#16254a] border border-[#1e2e50] text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  {isUiAr ? 'طلب مستندات التأهيل أو عرض فني' : 'Request Prequalification / Quote'}
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export const CompanyProfileSection: React.FC<CompanyProfileSectionProps> = ({
  currentLang,
  customSettings,
  onNavigate,
  onOpenViewer,
}) => {
  const isAr = currentLang === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;
  const [downloadingLang, setDownloadingLang] = useState<'ar' | 'en' | null>(null);
  const [internalModalLang, setInternalModalLang] = useState<'ar' | 'en' | null>(null);

  const arEnabled = customSettings?.profileArEnabled !== false;
  const enEnabled = customSettings?.profileEnEnabled !== false;

  const handleOpenPreview = useCallback(
    (docLang: 'ar' | 'en') => {
      if (onOpenViewer) {
        onOpenViewer(docLang);
      } else {
        setInternalModalLang(docLang);
      }
    },
    [onOpenViewer]
  );

  const handleDirectDownload = async (docLang: 'ar' | 'en') => {
    setDownloadingLang(docLang);
    try {
      const rawUrl =
        docLang === 'ar'
          ? customSettings?.profileArUrl || DEFAULT_PROFILE_PDF_AR
          : customSettings?.profileEnUrl || DEFAULT_PROFILE_PDF_EN;
      const chunkCount =
        docLang === 'ar'
          ? customSettings?.profileArChunkCount
          : customSettings?.profileEnChunkCount;
      const fallback = docLang === 'ar' ? DEFAULT_PROFILE_PDF_AR : DEFAULT_PROFILE_PDF_EN;
      const { url, isObjectUrl } = await resolveCompanyProfilePdfUrl(rawUrl, chunkCount, fallback);
      const filename =
        docLang === 'ar'
          ? 'Egypt_Green_Energy_Company_Profile_AR.pdf'
          : 'Egypt_Green_Energy_Company_Profile_EN.pdf';
      triggerProfilePdfDownload(url, filename);
      if (isObjectUrl) {
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }
    } finally {
      setDownloadingLang(null);
    }
  };

  if (!arEnabled && !enEnabled) {
    return null;
  }

  const kicker = isAr
    ? customSettings?.profileSectionKickerAr || DEFAULT_SITE_SETTINGS.profileSectionKickerAr
    : customSettings?.profileSectionKickerEn || DEFAULT_SITE_SETTINGS.profileSectionKickerEn;

  const heading = isAr
    ? customSettings?.profileSectionTitleAr || DEFAULT_SITE_SETTINGS.profileSectionTitleAr
    : customSettings?.profileSectionTitleEn || DEFAULT_SITE_SETTINGS.profileSectionTitleEn;

  const subtitle = isAr
    ? customSettings?.profileSectionSubtitleAr || DEFAULT_SITE_SETTINGS.profileSectionSubtitleAr
    : customSettings?.profileSectionSubtitleEn || DEFAULT_SITE_SETTINGS.profileSectionSubtitleEn;

  const arTitle = customSettings?.profileArTitle || DEFAULT_SITE_SETTINGS.profileArTitle;
  const arVersion = customSettings?.profileArVersion || DEFAULT_SITE_SETTINGS.profileArVersion;
  const arSizeKb = customSettings?.profileArFileSizeKb || 755;

  const enTitle = customSettings?.profileEnTitle || DEFAULT_SITE_SETTINGS.profileEnTitle;
  const enVersion = customSettings?.profileEnVersion || DEFAULT_SITE_SETTINGS.profileEnVersion;
  const enSizeKb = customSettings?.profileEnFileSizeKb || 670;

  return (
    <section
      id="company-profile"
      className="py-16 lg:py-20 bg-white text-[#0a1122] border-b border-[#e2e8f0]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-3xl">
            <div className="text-xs font-mono font-medium text-[#0ea5e9] tracking-wide mb-2">
              {kicker}
            </div>
            <h2
              style={{ textWrap: 'balance' }}
              className="text-2xl sm:text-3xl font-medium tracking-tight text-[#0a1122] mb-3"
            >
              {heading}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
              {subtitle}
            </p>
          </div>

          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#f8fafc] hover:bg-slate-100 border border-[#e2e8f0] text-xs font-semibold text-[#0a1122] transition-colors cursor-pointer shrink-0 self-start lg:self-auto whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-[#22c55e]" />
              <span>
                {isAr
                  ? 'طلب مستندات التأهيل والمناقصات'
                  : 'Request Tender Prequalification Pack'}
              </span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dual Edition Showcase Cards (AR & EN) */}
        <div
          className={`grid grid-cols-1 ${
            arEnabled && enEnabled ? 'lg:grid-cols-2' : 'lg:grid-cols-1 max-w-3xl'
          } gap-6 mb-10`}
        >
          {/* Arabic Edition Card */}
          {arEnabled && (
            <div
              className={`rounded-2xl p-6 sm:p-8 border transition-colors flex flex-col justify-between ${
                isAr
                  ? 'bg-[#0a1122] text-white border-[#1e2e50]'
                  : 'bg-[#f8fafc] text-[#0a1122] border-[#e2e8f0]'
              }`}
            >
              <div>
                {/* Quiet Metadata Header Row */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b text-xs font-mono ${
                    isAr
                      ? 'border-[#1e2e50] text-slate-300'
                      : 'border-[#e2e8f0] text-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#22c55e]" />
                    <span className="font-semibold">
                      {isAr ? 'النسخة العربية · AR' : 'Arabic Edition · AR'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span>PDF</span>
                    <span aria-hidden="true">·</span>
                    <span>{arSizeKb} KB</span>
                  </div>
                </div>

                <h3
                  className={`text-lg sm:text-xl font-semibold mb-2 ${
                    isAr ? 'text-white' : 'text-[#0a1122]'
                  }`}
                >
                  {arTitle}
                </h3>

                <p
                  className={`text-xs font-mono mb-4 tabular-nums ${
                    isAr ? 'text-[#38bdf8]' : 'text-[#0ea5e9]'
                  }`}
                >
                  {arVersion}
                </p>

                <p
                  className={`text-xs sm:text-sm leading-relaxed mb-6 ${
                    isAr ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {isAr
                    ? 'موجه للجهات الحكومية، المكاتب الاستشارية، المصانع، وإدارات المرافق والمناقصات داخل مصر — يعرض الهوية الهندسية منذ 2014 وحزمة أنظمة التيار الخفيف الثمانية.'
                    : 'Tailored for local authorities, industrial facilities, Egyptian consultants, and Arabic-language tender submittals.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleOpenPreview('ar')}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isAr
                      ? 'bg-[#22c55e] hover:bg-[#16a34a] text-[#0a1122] hover:text-white'
                      : 'bg-[#0a1122] hover:bg-slate-800 text-white'
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  <span>{isAr ? 'استعراض داخل الموقع' : 'Preview Arabic PDF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDirectDownload('ar')}
                  disabled={downloadingLang === 'ar'}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isAr
                      ? 'bg-[#0f1a34] hover:bg-[#16254a] text-white border-[#1e2e50]'
                      : 'bg-white hover:bg-slate-100 text-[#0a1122] border-[#e2e8f0]'
                  }`}
                >
                  {downloadingLang === 'ar' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4 text-[#22c55e]" />
                  )}
                  <span>{isAr ? 'تحميل النسخة العربية (PDF)' : 'Download AR PDF'}</span>
                </button>
              </div>
            </div>
          )}

          {/* English Edition Card */}
          {enEnabled && (
            <div
              className={`rounded-2xl p-6 sm:p-8 border transition-colors flex flex-col justify-between ${
                !isAr
                  ? 'bg-[#0a1122] text-white border-[#1e2e50]'
                  : 'bg-[#f8fafc] text-[#0a1122] border-[#e2e8f0]'
              }`}
            >
              <div>
                {/* Quiet Metadata Header Row */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b text-xs font-mono ${
                    !isAr
                      ? 'border-[#1e2e50] text-slate-300'
                      : 'border-[#e2e8f0] text-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#0ea5e9]" />
                    <span className="font-semibold">
                      {isAr ? 'النسخة الإنجليزية · EN' : 'English Edition · EN'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span>PDF</span>
                    <span aria-hidden="true">·</span>
                    <span>{enSizeKb} KB</span>
                  </div>
                </div>

                <h3
                  className={`text-lg sm:text-xl font-semibold mb-2 ${
                    !isAr ? 'text-white' : 'text-[#0a1122]'
                  }`}
                >
                  {enTitle}
                </h3>

                <p
                  className={`text-xs font-mono mb-4 tabular-nums ${
                    !isAr ? 'text-[#38bdf8]' : 'text-[#0ea5e9]'
                  }`}
                >
                  {enVersion}
                </p>

                <p
                  className={`text-xs sm:text-sm leading-relaxed mb-6 ${
                    !isAr ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {isAr
                    ? 'موجه للمكاتب الاستشارية (MEP)، المقاولين الرئيسيين، والشركات متعددة الجنسيات — يتضمن نطاق الاعتمادات، Shop Drawings، اختبارات OTDR، ومستندات التأهيل.'
                    : 'Prepared for MEP consultants, main contractors, and enterprise procurement — detailing shop drawings, submittals, OTDR testing, and vendor prequalification.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleOpenPreview('en')}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    !isAr
                      ? 'bg-[#22c55e] hover:bg-[#16a34a] text-[#0a1122] hover:text-white'
                      : 'bg-[#0a1122] hover:bg-slate-800 text-white'
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  <span>{isAr ? 'استعراض النسخة الإنجليزية' : 'Interactive Preview'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDirectDownload('en')}
                  disabled={downloadingLang === 'en'}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    !isAr
                      ? 'bg-[#0f1a34] hover:bg-[#16254a] text-white border-[#1e2e50]'
                      : 'bg-white hover:bg-slate-100 text-[#0a1122] border-[#e2e8f0]'
                  }`}
                >
                  {downloadingLang === 'en' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4 text-[#0ea5e9]" />
                  )}
                  <span>{isAr ? 'تحميل النسخة الإنجليزية (PDF)' : 'Download EN PDF'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Scannable 5-Chapter Summary Strip */}
        <div className="rounded-2xl bg-[#f8fafc] border border-[#e2e8f0] p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-4 border-b border-[#e2e8f0]">
            <span className="text-xs font-semibold text-[#0a1122]">
              {isAr
                ? 'ما يحتويه الملف التعريفي (12 صفحة بالنسختين العربية والإنجليزية)'
                : 'Inside the 12-Page Capability Profile (Arabic & English)'}
            </span>
            <span className="text-xs font-mono text-slate-500">
              {isAr ? 'محدث لعام 2026' : '2026 Prequalification Edition'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {DOSSIER_CHAPTERS.map((ch) => (
              <div key={ch.pages} className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-[#0ea5e9] tabular-nums">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#22c55e] shrink-0" />
                  <span>{isAr ? `ص ${ch.pages}` : `P. ${ch.pages}`}</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {isAr ? ch.titleAr : ch.titleEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Fallback self-hosted modal if parent doesn't supply one */}
      {!onOpenViewer && (
        <CompanyProfileModal
          isOpen={internalModalLang !== null}
          initialLang={internalModalLang || currentLang}
          uiLang={currentLang}
          customSettings={customSettings}
          onClose={() => setInternalModalLang(null)}
          onNavigateContact={onNavigate ? () => onNavigate('contact') : undefined}
        />
      )}
    </section>
  );
};
