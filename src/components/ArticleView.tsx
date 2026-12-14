import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Globe,
  Printer,
  Quote,
  Share2,
  Star,
  X,
} from 'lucide-react';
import {
  ArticleTab,
  WikiArticle,
  WikiReference,
  WikiRoute,
  WikiUserAccount,
} from '../types/wiki';
import {
  InlineWikiText,
  articleToWikitext,
  computeLineDiff,
} from '../utils/wikiParser';
import {
  handleSpaLinkClick,
  resolveOptimizedOgImage,
  routeToUrl,
} from '../utils/seoManager';
import { WIKI_SITE_INFO } from '../data/wikiSiteMeta';

interface ArticleViewProps {
  article: WikiArticle;
  activeTab: ArticleTab;
  editSectionId?: string;
  articleLookup: Map<string, WikiArticle>;
  currentUser: WikiUserAccount | null;
  isWatched: boolean;
  onToggleWatch: (slug: string) => void;
  onChangeTab: (tab: ArticleTab, editSectionId?: string) => void;
  onNavigate: (route: WikiRoute) => void;
  onCreateRedLink: (title: string) => void;
  onSaveEdit: (
    slug: string,
    newWikitext: string,
    summary: string,
    minor: boolean,
    watch: boolean
  ) => void;
  onAddTalkTopic: (slug: string, title: string, body: string) => void;
  onReplyTalkTopic: (slug: string, topicId: string, body: string) => void;
}

export const ArticleView: React.FC<ArticleViewProps> = ({
  article,
  activeTab,
  editSectionId,
  articleLookup,
  currentUser,
  isWatched,
  onToggleWatch,
  onChangeTab,
  onNavigate,
  onCreateRedLink,
  onSaveEdit,
  onAddTalkTopic,
  onReplyTalkTopic,
}) => {
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [citeModalOpen, setCiteModalOpen] = useState(false);
  const [pageInfoModalOpen, setPageInfoModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copiedCite, setCopiedCite] = useState(false);
  const [copiedShareUrl, setCopiedShareUrl] = useState(false);
  const [copiedPermalink, setCopiedPermalink] = useState(false);
  const [navboxCollapsed, setNavboxCollapsed] = useState(false);

  // Reference Hover Popover & Active Target Highlight state
  const [hoveredRef, setHoveredRef] = useState<{
    ref: WikiReference;
    top: number;
    left: number;
  } | null>(null);
  const [activeRefId, setActiveRefId] = useState<number | null>(null);

  // Editor state
  const [draftText, setDraftText] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [isMinorEdit, setIsMinorEdit] = useState(false);
  const [watchOnSave, setWatchOnSave] = useState(isWatched);
  const [showPreview, setShowPreview] = useState(false);
  const [editStatusNotice, setEditStatusNotice] = useState<string | null>(null);

  // Talk state
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicBody, setNewTopicBody] = useState('');
  const [showNewTopicForm, setShowNewTopicForm] = useState(false);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');

  // History diff state
  const [diffOldId, setDiffOldId] = useState<string>(
    article.revisions[1]?.id || article.revisions[0]?.id || ''
  );
  const [diffNewId, setDiffNewId] = useState<string>(
    article.revisions[0]?.id || ''
  );
  const [showDiffPanel, setShowDiffPanel] = useState(false);

  const langRef = useRef<HTMLDivElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);
  const editorTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setDraftText(articleToWikitext(article));
    setEditSummary(
      editSectionId
        ? `/* ${
            article.sections.find((s) => s.id === editSectionId)?.title || ''
          } */ `
        : ''
    );
    setShowPreview(false);
    setWatchOnSave(isWatched);
    setDiffOldId(article.revisions[1]?.id || article.revisions[0]?.id || '');
    setDiffNewId(article.revisions[0]?.id || '');
    setShowDiffPanel(false);
    setActiveRefId(null);
  }, [article.slug, activeTab, editSectionId]);

  useEffect(() => {
    const closeMenus = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', closeMenus);
    return () => document.removeEventListener('mousedown', closeMenus);
  }, []);

  const insertWikiMarkup = (before: string, after = '', placeholder = 'نص') => {
    const el = editorTextareaRef.current;
    if (!el) {
      setDraftText((prev) => `${prev}\n${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = draftText.slice(start, end) || placeholder;
    const updated =
      draftText.slice(0, start) +
      before +
      selected +
      after +
      draftText.slice(end);
    setDraftText(updated);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(
        start + before.length,
        start + before.length + selected.length
      );
    }, 0);
  };

  const handlePublishEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftText.trim()) return;
    onSaveEdit(
      article.slug,
      draftText,
      editSummary.trim() || 'تعديل محتوى المقالة',
      isMinorEdit,
      watchOnSave
    );
    setEditStatusNotice('تم نشر تعديلاتك وحفظها في تاريخ الصفحة بنجاح.');
    setTimeout(() => setEditStatusNotice(null), 5000);
    onChangeTab('read');
  };

  const handleReferenceHover = (
    ref: WikiReference | null,
    anchorEl: HTMLElement | null
  ) => {
    if (!ref || !anchorEl) {
      setHoveredRef(null);
      return;
    }
    const rect = anchorEl.getBoundingClientRect();
    setHoveredRef({
      ref,
      top: rect.bottom + 8,
      left: Math.min(window.innerWidth - 310, Math.max(16, rect.left - 120)),
    });
  };

  const handleReferenceClick = (refId: number) => {
    setActiveRefId(refId);
    const el = document.getElementById(`ref-${refId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleReferenceBacklink = (refId: number) => {
    const citeEl = document.querySelector<HTMLElement>(
      `[data-cite-ref="${refId}"]`
    );
    if (citeEl) {
      citeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      citeEl.focus({ preventScroll: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setActiveRefId(null);
  };

  const extractDomainLabel = (url?: string): string | null => {
    if (!url || !/^https?:\/\//i.test(url)) return null;
    try {
      return new URL(url).hostname.replace(/^www\./i, '');
    } catch {
      return null;
    }
  };

  const citationApa = `مساهمو موسوعة ويكي فيلي. (${article.lastModified.split('،')[0]}). ${article.title}. في ويكي فيلي، الموسوعة الحرة للكرد الفيليين.`;

  const copyCitation = async () => {
    try {
      await navigator.clipboard.writeText(citationApa);
      setCopiedCite(true);
      setTimeout(() => setCopiedCite(false), 2000);
    } catch {
      setCopiedCite(true);
      setTimeout(() => setCopiedCite(false), 2000);
    }
  };

  const oldRev = article.revisions.find((r) => r.id === diffOldId);
  const newRev = article.revisions.find((r) => r.id === diffNewId);
  const diffLines =
    showDiffPanel && oldRev && newRev
      ? computeLineDiff(oldRev.contentSnapshot, newRev.contentSnapshot)
      : [];

  const documentationSection = article.sections.find(
    (s) => s.id === 'sources_and_archiving'
  );
  const mainBodySections = article.sections.filter(
    (s) => s.id !== 'sources_and_archiving'
  );

  return (
    <article id="top" className="min-w-0">
      {/* Official Vector 2022 Title Header Row */}
      <header className="flex flex-wrap items-baseline justify-between gap-3 pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h1 className="font-wiki-serif text-[1.9rem] sm:text-[2.15rem] font-normal text-[#202122] dark:text-[#eaecf0] leading-tight">
            {activeTab === 'talk' ? `نقاش:${article.title}` : article.title}
          </h1>
          {article.featuredStatus === 'featured' && activeTab === 'read' && (
            <span
              title="هذه مقالة مختارة في ويكي فيلي"
              className="text-xs text-[#ac6600] dark:text-[#e5b567] whitespace-nowrap"
            >
              ★ مقالة مختارة
            </span>
          )}
          {article.featuredStatus === 'good' && activeTab === 'read' && (
            <span
              title="هذه مقالة جيدة في ويكي فيلي"
              className="text-xs text-[#14866d] dark:text-[#2ab896] whitespace-nowrap"
            >
              + مقالة جيدة
            </span>
          )}
        </div>

        {/* Interlanguage Dropdown */}
        {article.interwiki.length > 0 && (
          <div ref={langRef} className="wiki-no-print relative shrink-0">
            <button
              type="button"
              onClick={() => setLangMenuOpen((o) => !o)}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#3366cc] dark:text-[#6b9eff] hover:bg-[#eaf3ff] dark:hover:bg-[#1b2838] rounded-[2px] cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                {article.interwiki.length} لغات
              </span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {langMenuOpen && (
              <div className="absolute left-0 top-full mt-1 w-56 bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] shadow-md rounded-[2px] z-30 py-1.5 text-xs">
                <div className="px-3 py-1 font-semibold text-[#54595d] dark:text-[#a2a9b1] border-b border-[#eaecf0] dark:border-[#272c33] mb-1">
                  اللغات المتوفرة لهذه المقالة
                </div>
                {article.interwiki.map((iw) => (
                  <div
                    key={iw.langCode}
                    className="px-3 py-1.5 flex items-center justify-between hover:bg-[#f8f9fa] dark:hover:bg-[#20272e]"
                  >
                    <span className="font-medium text-[#3366cc] dark:text-[#6b9eff]">
                      {iw.langName}
                    </span>
                    <span
                      dir="ltr"
                      className="text-[#54595d] dark:text-[#a2a9b1] truncate max-w-[120px]"
                    >
                      {iw.articleTitle}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </header>

      {/* Official Wikipedia Namespace & Action Tabs Bar */}
      <div className="wiki-no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#a2a9b1] dark:border-[#3a3d42] text-[13px] pt-2">
        {/* Start Tabs: Article / Talk */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onChangeTab('read')}
            className={`pb-2 whitespace-nowrap cursor-pointer -mb-[1px] ${
              activeTab !== 'talk'
                ? 'font-semibold text-[#202122] dark:text-[#eaecf0] border-b-2 border-[#202122] dark:border-[#eaecf0]'
                : 'wiki-link'
            }`}
          >
            مقالة
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('talk')}
            className={`pb-2 whitespace-nowrap cursor-pointer -mb-[1px] ${
              activeTab === 'talk'
                ? 'font-semibold text-[#202122] dark:text-[#eaecf0] border-b-2 border-[#202122] dark:border-[#eaecf0]'
                : 'wiki-link'
            }`}
          >
            نقاش
            {article.talkTopics.length > 0 && (
              <span className="mr-1 text-[11px] text-[#54595d] dark:text-[#a2a9b1] tabular-nums">
                ({article.talkTopics.length})
              </span>
            )}
          </button>
        </div>

        {/* End Tabs: Read / Edit / Edit Source / History / Watch / Tools */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onChangeTab('read')}
            className={`pb-2 whitespace-nowrap cursor-pointer -mb-[1px] ${
              activeTab === 'read'
                ? 'font-semibold text-[#202122] dark:text-[#eaecf0] border-b-2 border-[#202122] dark:border-[#eaecf0]'
                : 'wiki-link'
            }`}
          >
            اقرأ
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('edit')}
            className={`pb-2 whitespace-nowrap cursor-pointer -mb-[1px] ${
              activeTab === 'edit'
                ? 'font-semibold text-[#202122] dark:text-[#eaecf0] border-b-2 border-[#202122] dark:border-[#eaecf0]'
                : 'wiki-link'
            }`}
          >
            عدّل
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('source')}
            className={`pb-2 whitespace-nowrap cursor-pointer -mb-[1px] hidden sm:inline ${
              activeTab === 'source'
                ? 'font-semibold text-[#202122] dark:text-[#eaecf0] border-b-2 border-[#202122] dark:border-[#eaecf0]'
                : 'wiki-link'
            }`}
          >
            عدّل المصدر
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('history')}
            className={`pb-2 whitespace-nowrap cursor-pointer -mb-[1px] ${
              activeTab === 'history'
                ? 'font-semibold text-[#202122] dark:text-[#eaecf0] border-b-2 border-[#202122] dark:border-[#eaecf0]'
                : 'wiki-link'
            }`}
          >
            تاريخ
          </button>

          {/* Watchlist Star */}
          <button
            type="button"
            onClick={() => onToggleWatch(article.slug)}
            title={
              isWatched
                ? 'إزالة هذه الصفحة من قائمة المراقبة'
                : 'إضافة هذه الصفحة إلى قائمة المراقبة'
            }
            aria-label="مراقبة الصفحة"
            className="pb-2 text-[#54595d] dark:text-[#a2a9b1] hover:text-[#3366cc] cursor-pointer"
          >
            <Star
              className={`w-4 h-4 ${
                isWatched
                  ? 'fill-[#3366cc] text-[#3366cc] dark:fill-[#6b9eff] dark:text-[#6b9eff]'
                  : ''
              }`}
            />
          </button>

          {/* Tools Dropdown */}
          <div ref={toolsRef} className="relative pb-2">
            <button
              type="button"
              onClick={() => setToolsMenuOpen((o) => !o)}
              className="flex items-center gap-1 text-[#202122] dark:text-[#eaecf0] hover:text-[#3366cc] cursor-pointer whitespace-nowrap"
            >
              <span>أدوات</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {toolsMenuOpen && (
              <div className="absolute left-0 top-full mt-0.5 w-48 bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] shadow-md rounded-[2px] py-1 z-30 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    setShareModalOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-right hover:bg-[#f8f9fa] dark:hover:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#54595d]" />
                  <span>مشاركة ومعاينة الرابط</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    setCiteModalOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-right hover:bg-[#f8f9fa] dark:hover:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] cursor-pointer"
                >
                  <Quote className="w-3.5 h-3.5 text-[#54595d]" />
                  <span>استشهد بهذه الصفحة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    setPageInfoModalOpen(true);
                  }}
                  className="w-full text-right px-3 py-2 hover:bg-[#f8f9fa] dark:hover:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] cursor-pointer"
                >
                  معلومات الصفحة
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    window.print();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-right hover:bg-[#f8f9fa] dark:hover:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#54595d]" />
                  <span>نسخة للطباعة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onNavigate({ view: 'recent_changes' });
                  }}
                  className="w-full text-right px-3 py-2 hover:bg-[#f8f9fa] dark:hover:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] cursor-pointer"
                >
                  تغييرات ذات علاقة
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Site Subtitle */}
      <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-2 mb-4">
        من ويكي فيلي، الموسوعة الحرة للكرد الفيليين
      </div>

      {editStatusNotice && (
        <div className="mb-4 px-3.5 py-2.5 text-sm bg-[#eaf5f1] dark:bg-[#162724] border border-[#14866d] text-[#105c4a] dark:text-[#7ee0c6] rounded-[2px]">
          {editStatusNotice}
        </div>
      )}

      {/* ==================== TAB 1: READ VIEW ==================== */}
      {activeTab === 'read' && (
        <div className="relative">
          {/* Authentic Floated Wikipedia Infobox */}
          {article.infobox && (
            <aside
              aria-label="صندوق معلومات"
              className="lg:float-left lg:mr-6 mb-5 w-full lg:w-[300px] bg-[#f8f9fa] dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#3a3d42] text-[13px] rounded-[2px] overflow-hidden"
            >
              <div className="px-3 py-2 text-center bg-[#eaecf0] dark:bg-[#20272e] border-b border-[#c8ccd1] dark:border-[#3a3d42]">
                <div className="font-bold text-[15px] text-[#202122] dark:text-[#eaecf0]">
                  {article.infobox.title}
                </div>
                {article.infobox.subtitle && (
                  <div className="text-[11.5px] text-[#54595d] dark:text-[#a2a9b1] mt-0.5">
                    {article.infobox.subtitle}
                  </div>
                )}
              </div>

              {article.infobox.image && (
                <figure className="p-2.5 border-b border-[#eaecf0] dark:border-[#272c33] text-center bg-white dark:bg-[#14191f]">
                  <img
                    src={article.infobox.image}
                    alt={article.infobox.imageAlt || article.infobox.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-48 object-cover border border-[#c8ccd1] dark:border-[#3a3d42]"
                  />
                  {article.infobox.imageCaption && (
                    <figcaption className="text-[11.5px] text-[#54595d] dark:text-[#a2a9b1] mt-1.5 leading-snug">
                      {article.infobox.imageCaption}
                    </figcaption>
                  )}
                </figure>
              )}

              <table className="w-full border-collapse">
                <tbody>
                  {article.infobox.rows.map((row, idx) => (
                    <tr
                      key={idx}
                      className="border-b border-[#eaecf0] dark:border-[#272c33] last:border-b-0 align-top"
                    >
                      <th
                        scope="row"
                        className="text-right font-semibold text-[#202122] dark:text-[#eaecf0] py-1.5 px-2.5 w-[38%] bg-[#f8f9fa] dark:bg-[#181e24]"
                      >
                        {row.label}
                      </th>
                      <td className="py-1.5 px-2.5 text-[#202122] dark:text-[#eaecf0] tabular-nums">
                        <InlineWikiText
                          text={row.value}
                          articleLookup={articleLookup}
                          onNavigateArticle={(slug) =>
                            onNavigate({ view: 'article', slug })
                          }
                          onCreateRedLink={onCreateRedLink}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </aside>
          )}

          {/* Lead Paragraphs */}
          <div className="space-y-3.5 text-[#202122] dark:text-[#eaecf0]">
            {article.leadParagraphs.map((para, idx) => (
              <p key={idx}>
                <InlineWikiText
                  text={para}
                  articleLookup={articleLookup}
                  references={article.references}
                  onNavigateArticle={(slug) =>
                    onNavigate({ view: 'article', slug })
                  }
                  onCreateRedLink={onCreateRedLink}
                  onReferenceHover={handleReferenceHover}
                  onReferenceClick={handleReferenceClick}
                />
              </p>
            ))}
          </div>

          {/* Article Sections */}
          <div className="mt-6 space-y-6">
            {mainBodySections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-20">
                {section.level === 2 ? (
                  <div className="flex items-baseline justify-between gap-2 pb-1 mb-3 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
                    <h2 className="font-wiki-serif text-[1.45rem] font-normal text-[#202122] dark:text-[#eaecf0]">
                      {section.title}
                    </h2>
                    <span className="wiki-no-print text-xs text-[#54595d] dark:text-[#a2a9b1] shrink-0">
                      [
                      <button
                        type="button"
                        onClick={() => onChangeTab('edit', section.id)}
                        className="wiki-link mx-0.5"
                      >
                        عدّل
                      </button>
                      ]
                    </span>
                  </div>
                ) : (
                  <div className="flex items-baseline justify-between gap-2 mb-2.5 mt-4">
                    <h3 className="text-[1.12rem] font-bold text-[#202122] dark:text-[#eaecf0]">
                      {section.title}
                    </h3>
                    <span className="wiki-no-print text-xs text-[#54595d] dark:text-[#a2a9b1] shrink-0">
                      [
                      <button
                        type="button"
                        onClick={() => onChangeTab('edit', section.id)}
                        className="wiki-link mx-0.5"
                      >
                        عدّل
                      </button>
                      ]
                    </span>
                  </div>
                )}

                <div className="space-y-3 text-[#202122] dark:text-[#eaecf0]">
                  {section.paragraphs.map((p, pIdx) => (
                    <p key={pIdx}>
                      <InlineWikiText
                        text={p}
                        articleLookup={articleLookup}
                        references={article.references}
                        onNavigateArticle={(slug) =>
                          onNavigate({ view: 'article', slug })
                        }
                        onCreateRedLink={onCreateRedLink}
                        onReferenceHover={handleReferenceHover}
                        onReferenceClick={handleReferenceClick}
                      />
                    </p>
                  ))}

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="list-disc pr-6 space-y-2 mt-2">
                      {section.bullets.map((b, bIdx) => (
                        <li key={bIdx}>
                          <InlineWikiText
                            text={b}
                            articleLookup={articleLookup}
                            references={article.references}
                            onNavigateArticle={(slug) =>
                              onNavigate({ view: 'article', slug })
                            }
                            onCreateRedLink={onCreateRedLink}
                            onReferenceHover={handleReferenceHover}
                            onReferenceClick={handleReferenceClick}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ))}
          </div>

          <div className="clear-both" />

          {/* See Also */}
          {article.seeAlso.length > 0 && (
            <section id="sec_see_also" className="mt-7 scroll-mt-20">
              <h2 className="font-wiki-serif text-[1.4rem] font-normal text-[#202122] dark:text-[#eaecf0] pb-1 mb-3 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
                انظر أيضاً
              </h2>
              <ul className="list-disc pr-6 columns-1 sm:columns-2 gap-6 space-y-1.5 text-[14.5px]">
                {article.seeAlso.map((title) => (
                  <li key={title}>
                    <InlineWikiText
                      text={`[[${title}]]`}
                      articleLookup={articleLookup}
                      onNavigateArticle={(slug) =>
                        onNavigate({ view: 'article', slug })
                      }
                      onCreateRedLink={onCreateRedLink}
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Official Wikipedia Footnotes & References (reflist multi-column layout) */}
          {article.references.length > 0 && (
            <section id="sec_references" className="mt-7 scroll-mt-20">
              <div className="flex items-baseline justify-between gap-2 pb-1 mb-3 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
                <h2 className="font-wiki-serif text-[1.45rem] font-normal text-[#202122] dark:text-[#eaecf0]">
                  المراجع
                </h2>
                <span className="wiki-no-print text-xs text-[#54595d] dark:text-[#a2a9b1] shrink-0">
                  [
                  <button
                    type="button"
                    onClick={() => onChangeTab('source')}
                    className="wiki-link mx-0.5"
                  >
                    عدّل
                  </button>
                  ]
                </span>
              </div>

              <div
                className={`wiki-reflist ${
                  article.references.length >= 2 ? 'wiki-reflist-columns' : ''
                }`}
              >
                <ol className="wiki-references">
                  {article.references.map((ref) => {
                    const hasValidUrl = Boolean(
                      ref.url && /^https?:\/\//i.test(ref.url)
                    );
                    const domain = extractDomainLabel(ref.url);
                    const showAuthor =
                      Boolean(ref.author) && !ref.text.includes(ref.author!);
                    const showPublisher =
                      Boolean(ref.publisher) &&
                      !ref.text.includes(ref.publisher!);
                    const showYear =
                      Boolean(ref.year) && !ref.text.includes(ref.year!);

                    return (
                      <li
                        key={ref.id}
                        id={`ref-${ref.id}`}
                        className={
                          activeRefId === ref.id ? 'wiki-ref-highlighted' : ''
                        }
                      >
                        <span className="wiki-no-print inline-block ml-1.5 select-none">
                          <button
                            type="button"
                            onClick={() => handleReferenceBacklink(ref.id)}
                            title="العودة إلى موضع الاستشهاد في النص"
                            aria-label={`العودة إلى الاستشهاد رقم ${ref.id}`}
                            className="wiki-link font-bold text-[11px] leading-none p-0 border-0 bg-transparent align-baseline"
                          >
                            ^
                          </button>
                        </span>

                        <cite className="not-italic">
                          {showAuthor && (
                            <span>{ref.author}، </span>
                          )}
                          {hasValidUrl ? (
                            <a
                              href={ref.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="wiki-link"
                            >
                              {ref.text}
                              <span
                                aria-hidden="true"
                                className="inline-block mr-0.5 text-[10px] opacity-80"
                              >
                                ↗
                              </span>
                            </a>
                          ) : (
                            <span>{ref.text}</span>
                          )}
                          {showPublisher && (
                            <span className="text-[#54595d] dark:text-[#a2a9b1]">
                              {' '}— {ref.publisher}
                            </span>
                          )}
                          {showYear && (
                            <span className="text-[#54595d] dark:text-[#a2a9b1] tabular-nums">
                              {' '}({ref.year})
                            </span>
                          )}
                          {domain && (
                            <span className="text-[11px] text-[#72777d] dark:text-[#8c9299] mr-1">
                              ({domain})
                            </span>
                          )}
                        </cite>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </section>
          )}

          {/* Official Wikipedia Portals Bar inside Article */}
          {article.portals.length > 0 && (
            <div className="mt-6 px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] text-[13px] flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="font-semibold text-[#54595d] dark:text-[#a2a9b1]">
                بوابات مرتبطة:
              </span>
              {article.portals.map((portalName) => (
                <a
                  key={portalName}
                  href={routeToUrl({ view: 'portal', name: portalName })}
                  onClick={(e) =>
                    handleSpaLinkClick(e, () =>
                      onNavigate({ view: 'portal', name: portalName })
                    )
                  }
                  className="wiki-link font-medium"
                >
                  بوابة {portalName}
                </a>
              ))}
            </div>
          )}

          {/* Collapsible Wikipedia Navbox Template */}
          {article.navboxTitle && article.navboxLinks && (
            <div className="mt-5 border border-[#a2a9b1] dark:border-[#3a3d42] bg-[#fdfdfd] dark:bg-[#14191f] text-[13px]">
              <div className="px-3 py-1.5 bg-[#ccccff]/45 dark:bg-[#22293d] flex items-center justify-between border-b border-[#c8ccd1] dark:border-[#3a3d42]">
                <span className="font-bold text-[#202122] dark:text-[#eaecf0]">
                  {article.navboxTitle}
                </span>
                <button
                  type="button"
                  onClick={() => setNavboxCollapsed((c) => !c)}
                  className="wiki-link text-xs"
                >
                  [{navboxCollapsed ? 'أظهر' : 'أخف'}]
                </button>
              </div>
              {!navboxCollapsed && (
                <div className="px-4 py-2.5 text-center flex flex-wrap justify-center items-center gap-x-2.5 gap-y-1">
                  {article.navboxLinks.map((linkTitle, i) => (
                    <React.Fragment key={linkTitle}>
                      <InlineWikiText
                        text={`[[${linkTitle}]]`}
                        articleLookup={articleLookup}
                        onNavigateArticle={(slug) =>
                          onNavigate({ view: 'article', slug })
                        }
                        onCreateRedLink={onCreateRedLink}
                      />
                      {i < article.navboxLinks!.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="text-[#a2a9b1] dark:text-[#54595d]"
                        >
                          ·
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Official Bottom Categories Bar */}
          <div className="mt-6 px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#3a3d42] rounded-[2px] text-[13px] flex flex-wrap items-center gap-x-2 gap-y-1">
            <a
              href={routeToUrl({ view: 'categories_index' })}
              onClick={(e) =>
                handleSpaLinkClick(e, () =>
                  onNavigate({ view: 'categories_index' })
                )
              }
              className="wiki-link font-semibold ml-1"
            >
              تصنيفات:
            </a>
            {article.categories.map((cat, idx) => (
              <React.Fragment key={cat}>
                <a
                  href={routeToUrl({ view: 'category', name: cat })}
                  onClick={(e) =>
                    handleSpaLinkClick(e, () =>
                      onNavigate({ view: 'category', name: cat })
                    )
                  }
                  className="wiki-link"
                >
                  {cat}
                </a>
                {idx < article.categories.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="text-[#a2a9b1] dark:text-[#54595d]"
                  >
                    |
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Searchable Keywords Bar */}
          {article.keywords && article.keywords.length > 0 && (
            <div className="mt-3 px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] text-[13px] flex flex-wrap items-center gap-x-2 gap-y-1.5">
              <span className="font-semibold text-[#202122] dark:text-[#eaecf0] ml-1">
                كلمات مفتاحية للبحث:
              </span>
              {article.keywords.map((kw, idx) => (
                <React.Fragment key={kw}>
                  <a
                    href={routeToUrl({ view: 'search', query: kw })}
                    onClick={(e) =>
                      handleSpaLinkClick(e, () =>
                        onNavigate({ view: 'search', query: kw })
                      )
                    }
                    className="wiki-link hover:underline"
                    title={`ابحث عن «${kw}» في ${WIKI_SITE_INFO.siteName}`}
                  >
                    {kw}
                  </a>
                  {idx < article.keywords!.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="text-[#a2a9b1] dark:text-[#54595d]"
                    >
                      ·
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}

          {/* Compact Wikipedia-Style Small Documentation & Attribution Footer */}
          <aside
            id="sources_and_archiving"
            aria-label="التوثيق والمصادر ومعلومات الصفحة"
            className="mt-5 pt-3 border-t border-[#eaecf0] dark:border-[#272c33] text-[11.5px] leading-relaxed text-[#54595d] dark:text-[#a2a9b1] space-y-2"
          >
            {documentationSection && documentationSection.paragraphs.length > 0 && (
              <div className="space-y-1">
                {documentationSection.paragraphs.map((p, idx) => (
                  <p key={idx}>
                    {idx === 0 && (
                      <span className="font-semibold text-[#202122] dark:text-[#d6dade] ml-1">
                        ملاحظة توثيقية:
                      </span>
                    )}
                    <InlineWikiText
                      text={p}
                      articleLookup={articleLookup}
                      references={article.references}
                      onNavigateArticle={(slug) =>
                        onNavigate({ view: 'article', slug })
                      }
                      onCreateRedLink={onCreateRedLink}
                      onReferenceHover={handleReferenceHover}
                      onReferenceClick={handleReferenceClick}
                    />
                  </p>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-dashed border-[#eaecf0] dark:border-[#272c33] flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11px]">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <a
                  href={routeToUrl({ view: 'main' })}
                  onClick={(e) =>
                    handleSpaLinkClick(e, () => onNavigate({ view: 'main' }))
                  }
                  className="font-semibold text-[#202122] dark:text-[#eaecf0] hover:text-[#3366cc] dark:hover:text-[#6b9eff]"
                >
                  {WIKI_SITE_INFO.fullName}
                </a>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  آخر تعديل: {article.lastModified}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  المراجع: {article.references.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  الترخيص:{' '}
                  <a
                    href={WIKI_SITE_INFO.licenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="wiki-link"
                  >
                    CC BY-SA 4.0
                  </a>
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  const fullLink = `${window.location.origin}${routeToUrl({
                    view: 'article',
                    slug: article.slug,
                  })}`;
                  navigator.clipboard?.writeText(fullLink).catch(() => {});
                  setCopiedPermalink(true);
                  setTimeout(() => setCopiedPermalink(false), 2000);
                }}
                className="wiki-no-print inline-flex items-center gap-1 text-[11px] text-[#3366cc] dark:text-[#6b9eff] hover:underline cursor-pointer shrink-0"
              >
                {copiedPermalink ? (
                  <>
                    <Check className="w-3 h-3 text-[#14866d]" />
                    <span>تم نسخ الرابط</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>نسخ الرابط الدائم</span>
                  </>
                )}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ==================== TAB 2 & 3: EDIT / EDIT SOURCE ==================== */}
      {(activeTab === 'edit' || activeTab === 'source') && (
        <form onSubmit={handlePublishEdit} className="space-y-4">
          <div className="px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] text-xs text-[#54595d] dark:text-[#a2a9b1]">
            {currentUser ? (
              <span>
                أنت تحرر بصفتك <strong>{currentUser.username}</strong>. ستُسجّل مساهمتك في تاريخ الصفحة وتحت رخصة المشاع الإبداعي CC BY-SA 4.0.
              </span>
            ) : (
              <span>
                أنت غير مسجل الدخول حالياً. سيُحفظ التعديل باسم <strong>زائر غير مسجل</strong> — يمكنك{' '}
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      view: 'login',
                      returnTo: { view: 'article', slug: article.slug, tab: 'edit' },
                    })
                  }
                  className="wiki-link font-medium"
                >
                  تسجيل الدخول
                </button>{' '}
                أو{' '}
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      view: 'register',
                      returnTo: { view: 'article', slug: article.slug, tab: 'edit' },
                    })
                  }
                  className="wiki-link font-medium"
                >
                  إنشاء حساب
                </button>{' '}
                لنسب مساهماتك إلى اسم مستخدمك.
              </span>
            )}
          </div>

          {/* Official Wikipedia Editor Formatting Toolbar */}
          <div className="border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 bg-[#f8f9fa] dark:bg-[#181e24] border-b border-[#c8ccd1] dark:border-[#3a3d42] text-xs">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => insertWikiMarkup("'''", "'''", 'نص عريض')}
                  className="px-2 py-1 font-bold hover:bg-[#eaecf0] dark:hover:bg-[#20272e] rounded-[2px] cursor-pointer"
                  title="نص عريض"
                >
                  عريض
                </button>
                <button
                  type="button"
                  onClick={() => insertWikiMarkup("''", "''", 'نص مائل')}
                  className="px-2 py-1 italic hover:bg-[#eaecf0] dark:hover:bg-[#20272e] rounded-[2px] cursor-pointer"
                  title="نص مائل"
                >
                  مائل
                </button>
                <button
                  type="button"
                  onClick={() => insertWikiMarkup('[[', ']]', 'عنوان المقالة')}
                  className="px-2 py-1 text-[#3366cc] dark:text-[#6b9eff] hover:bg-[#eaecf0] dark:hover:bg-[#20272e] rounded-[2px] cursor-pointer"
                  title="وصلة داخلية"
                >
                  [[وصلة]]
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertWikiMarkup('\n== ', ' ==\n', 'عنوان القسم')
                  }
                  className="px-2 py-1 hover:bg-[#eaecf0] dark:hover:bg-[#20272e] rounded-[2px] cursor-pointer"
                  title="إدراج عنوان قسم"
                >
                  عنوان قسم
                </button>
                <button
                  type="button"
                  onClick={() => insertWikiMarkup('\n* ', '', 'عنصر قائمة')}
                  className="px-2 py-1 hover:bg-[#eaecf0] dark:hover:bg-[#20272e] rounded-[2px] cursor-pointer"
                  title="قائمة نقطية"
                >
                  قائمة
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowPreview(false)}
                  className={`px-2.5 py-1 rounded-[2px] cursor-pointer ${
                    !showPreview
                      ? 'bg-white dark:bg-[#101418] border border-[#c8ccd1] dark:border-[#3a3d42] font-semibold'
                      : 'text-[#54595d] dark:text-[#a2a9b1]'
                  }`}
                >
                  {activeTab === 'source' ? 'المصدر (ويكي)' : 'تحرير النص'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreview(true)}
                  className={`px-2.5 py-1 rounded-[2px] cursor-pointer ${
                    showPreview
                      ? 'bg-white dark:bg-[#101418] border border-[#c8ccd1] dark:border-[#3a3d42] font-semibold'
                      : 'text-[#54595d] dark:text-[#a2a9b1]'
                  }`}
                >
                  معاينة
                </button>
              </div>
            </div>

            {!showPreview ? (
              <textarea
                ref={editorTextareaRef}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                rows={16}
                className={`w-full p-3.5 bg-white dark:bg-[#101418] text-[#202122] dark:text-[#eaecf0] focus:outline-none text-sm leading-7 resize-y ${
                  activeTab === 'source' ? 'font-wiki-mono' : 'font-wiki-sans'
                }`}
              />
            ) : (
              <div className="p-5 bg-white dark:bg-[#101418] space-y-3 text-sm leading-relaxed min-h-[280px]">
                <div className="text-xs font-semibold text-[#ac6600] dark:text-[#e5b567] pb-2 border-b border-[#eaecf0] dark:border-[#272c33]">
                  تذكير: هذه مجرد معاينة فورية — لم تُحفظ تغييراتك بعد.
                </div>
                {draftText.split(/\n\n+/).map((block, i) => {
                  const trimmed = block.trim();
                  const h2 = trimmed.match(/^==\s*(.+?)\s*==$/);
                  const h3 = trimmed.match(/^===\s*(.+?)\s*===$/);
                  if (h3) {
                    return (
                      <h3 key={i} className="font-bold text-base mt-3">
                        {h3[1]}
                      </h3>
                    );
                  }
                  if (h2) {
                    return (
                      <h2
                        key={i}
                        className="font-wiki-serif text-xl pb-1 border-b border-[#c8ccd1] dark:border-[#3a3d42] mt-4"
                      >
                        {h2[1]}
                      </h2>
                    );
                  }
                  return (
                    <p key={i}>
                      <InlineWikiText
                        text={trimmed}
                        articleLookup={articleLookup}
                        references={article.references}
                        onNavigateArticle={(slug) =>
                          onNavigate({ view: 'article', slug })
                        }
                        onCreateRedLink={onCreateRedLink}
                      />
                    </p>
                  );
                })}
              </div>
            )}
          </div>

          {/* Edit Summary & Publish Box */}
          <div className="p-4 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] space-y-3">
            <div>
              <label
                htmlFor="wiki-edit-summary"
                className="block text-xs font-semibold text-[#202122] dark:text-[#eaecf0] mb-1"
              >
                ملخص التعديل (صف التغييرات التي أجريتها بإيجاز):
              </label>
              <input
                id="wiki-edit-summary"
                type="text"
                value={editSummary}
                onChange={(e) => setEditSummary(e.target.value)}
                placeholder="مثال: تصحيح إملائي، إضافة معلومات موثقة، تحديث المراجع..."
                className="w-full h-9 px-3 text-sm bg-white dark:bg-[#101418] text-[#202122] dark:text-[#eaecf0] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] focus:outline-none focus:border-[#3366cc]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs text-[#202122] dark:text-[#eaecf0]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMinorEdit}
                  onChange={(e) => setIsMinorEdit(e.target.checked)}
                  className="accent-[#3366cc]"
                />
                <span>هذا تعديل طفيف (ط)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={watchOnSave}
                  onChange={(e) => setWatchOnSave(e.target.checked)}
                  className="accent-[#3366cc]"
                />
                <span>راقب هذه الصفحة</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold bg-[#3366cc] hover:bg-[#2a4b8d] text-white rounded-[2px] transition-colors cursor-pointer"
              >
                نشر التغييرات
              </button>
              <button
                type="button"
                onClick={() => setShowPreview((p) => !p)}
                className="px-4 py-2 text-sm font-medium bg-white dark:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] border border-[#a2a9b1] dark:border-[#54595d] hover:bg-[#eaecf0] dark:hover:bg-[#2c343d] rounded-[2px] cursor-pointer"
              >
                {showPreview ? 'العودة للتحرير' : 'أظهر معاينة'}
              </button>
              <button
                type="button"
                onClick={() => onChangeTab('read')}
                className="px-3 py-2 text-sm text-[#d33] dark:text-[#ff6b6b] hover:underline cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ==================== TAB 4: TALK PAGE ==================== */}
      {activeTab === 'talk' && (
        <div className="space-y-5">
          <div className="p-3.5 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] flex flex-wrap items-center justify-between gap-3 text-[13.5px]">
            <p className="text-[#54595d] dark:text-[#a2a9b1]">
              هذه صفحة النقاش المخصصة لمناقشة تطوير مقالة{' '}
              <button
                type="button"
                onClick={() => onChangeTab('read')}
                className="wiki-link font-semibold"
              >
                {article.title}
              </button>{' '}
              وفق معايير ويكي فيلي.
            </p>
            <button
              type="button"
              onClick={() => setShowNewTopicForm((s) => !s)}
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#3366cc] hover:bg-[#2a4b8d] text-white rounded-[2px] cursor-pointer whitespace-nowrap"
            >
              {showNewTopicForm ? 'إخفاء النموذج' : '+ أضف موضوعاً جديداً'}
            </button>
          </div>

          {showNewTopicForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTopicTitle.trim() || !newTopicBody.trim()) return;
                onAddTalkTopic(
                  article.slug,
                  newTopicTitle.trim(),
                  newTopicBody.trim()
                );
                setNewTopicTitle('');
                setNewTopicBody('');
                setShowNewTopicForm(false);
              }}
              className="p-4 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] space-y-3"
            >
              <h2 className="font-bold text-sm text-[#202122] dark:text-[#eaecf0]">
                إضافة موضوع نقاش جديد
              </h2>
              <input
                type="text"
                required
                value={newTopicTitle}
                onChange={(e) => setNewTopicTitle(e.target.value)}
                placeholder="عنوان الموضوع"
                className="w-full h-9 px-3 text-sm bg-white dark:bg-[#101418] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] focus:outline-none focus:border-[#3366cc]"
              />
              <textarea
                required
                rows={4}
                value={newTopicBody}
                onChange={(e) => setNewTopicBody(e.target.value)}
                placeholder="اكتب مقترحك أو ملاحظتك حول المقالة..."
                className="w-full p-3 text-sm bg-white dark:bg-[#101418] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] focus:outline-none focus:border-[#3366cc]"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-1.5 text-sm font-semibold bg-[#3366cc] hover:bg-[#2a4b8d] text-white rounded-[2px] cursor-pointer"
                >
                  نشر الموضوع
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewTopicForm(false)}
                  className="px-3 py-1.5 text-sm text-[#54595d] dark:text-[#a2a9b1] hover:underline cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          )}

          {article.talkTopics.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#54595d] dark:text-[#a2a9b1] border border-dashed border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px]">
              لا توجد نقاشات مفتوحة بعد حول هذه المقالة. يمكنك بدء أول موضوع نقاش من الزر أعلاه.
            </div>
          ) : (
            <div className="space-y-6">
              {article.talkTopics.map((topic) => (
                <section key={topic.id} className="space-y-2.5">
                  <div className="pb-1 border-b border-[#a2a9b1] dark:border-[#3a3d42] flex items-baseline justify-between gap-2">
                    <h2 className="font-wiki-serif text-xl text-[#202122] dark:text-[#eaecf0]">
                      {topic.title}
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setReplyTargetId(
                          replyTargetId === topic.id ? null : topic.id
                        )
                      }
                      className="wiki-link text-xs whitespace-nowrap"
                    >
                      [رد]
                    </button>
                  </div>

                  <div className="text-sm text-[#202122] dark:text-[#eaecf0] leading-relaxed">
                    <InlineWikiText
                      text={topic.body}
                      articleLookup={articleLookup}
                      onNavigateArticle={(slug) =>
                        onNavigate({ view: 'article', slug })
                      }
                      onCreateRedLink={onCreateRedLink}
                    />
                    <span className="text-xs text-[#54595d] dark:text-[#a2a9b1] mr-2">
                      —{' '}
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({
                            view: 'contributions',
                            username: topic.author,
                          })
                        }
                        className="wiki-link"
                      >
                        {topic.author}
                      </button>{' '}
                      ({topic.timestamp})
                    </span>
                  </div>

                  {/* Nested Replies */}
                  {topic.replies.length > 0 && (
                    <div className="pr-6 space-y-2.5 pt-1">
                      {topic.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className="text-sm text-[#202122] dark:text-[#eaecf0] leading-relaxed bg-[#f8f9fa] dark:bg-[#181e24] px-3.5 py-2 border border-[#eaecf0] dark:border-[#272c33] rounded-[2px]"
                        >
                          <span>{rep.body}</span>
                          <span className="text-xs text-[#54595d] dark:text-[#a2a9b1] mr-2">
                            —{' '}
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate({
                                  view: 'contributions',
                                  username: rep.author,
                                })
                              }
                              className="wiki-link"
                            >
                              {rep.author}
                            </button>{' '}
                            ({rep.timestamp})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {replyTargetId === topic.id && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!replyBody.trim()) return;
                        onReplyTalkTopic(
                          article.slug,
                          topic.id,
                          replyBody.trim()
                        );
                        setReplyBody('');
                        setReplyTargetId(null);
                      }}
                      className="pr-6 pt-1 space-y-2"
                    >
                      <textarea
                        rows={2}
                        required
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        placeholder={`رد على «${topic.title}»...`}
                        className="w-full p-2.5 text-sm bg-white dark:bg-[#101418] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] focus:outline-none focus:border-[#3366cc]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          className="px-3 py-1 text-xs font-semibold bg-[#3366cc] text-white rounded-[2px] cursor-pointer"
                        >
                          نشر الرد
                        </button>
                        <button
                          type="button"
                          onClick={() => setReplyTargetId(null)}
                          className="text-xs text-[#54595d] hover:underline cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    </form>
                  )}
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 5: REVISION HISTORY & DIFF ==================== */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#eaecf0] dark:border-[#272c33]">
            <p className="text-xs text-[#54595d] dark:text-[#a2a9b1]">
              تاريخ مراجعات صفحة «{article.title}» ({article.revisions.length}{' '}
              مراجعة). اختر نسختين لمقارنة الفروق بينهما.
            </p>
            <button
              type="button"
              onClick={() => setShowDiffPanel(true)}
              disabled={!oldRev || !newRev || oldRev.id === newRev.id}
              className="px-3 py-1.5 text-xs font-semibold bg-[#f8f9fa] dark:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] border border-[#a2a9b1] dark:border-[#54595d] hover:bg-[#eaecf0] dark:hover:bg-[#2c343d] disabled:opacity-50 rounded-[2px] cursor-pointer"
            >
              قارن بين النسختين المختارتين
            </button>
          </div>

          {showDiffPanel && oldRev && newRev && (
            <div className="border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] overflow-hidden">
              <div className="px-3.5 py-2 bg-[#f8f9fa] dark:bg-[#181e24] border-b border-[#c8ccd1] dark:border-[#3a3d42] flex items-center justify-between text-xs">
                <div>
                  <strong>مقارنة الفروق:</strong> نسخة ({oldRev.timestamp}) ←
                  نسخة ({newRev.timestamp})
                </div>
                <button
                  type="button"
                  onClick={() => setShowDiffPanel(false)}
                  className="wiki-link"
                >
                  إغلاق المقارنة
                </button>
              </div>
              <div className="p-3 bg-white dark:bg-[#101418] space-y-1.5 font-wiki-mono text-xs overflow-x-auto">
                {diffLines.map((line, idx) => (
                  <div
                    key={idx}
                    className={`px-2.5 py-1 rounded-[2px] whitespace-pre-wrap ${
                      line.type === 'added'
                        ? 'bg-[#d8ecff] dark:bg-[#17304d] text-[#102a43] dark:text-[#dbeafe]'
                        : line.type === 'removed'
                        ? 'bg-[#ffe4c4] dark:bg-[#442a16] text-[#4a2500] dark:text-[#fed7aa] line-through'
                        : 'text-[#54595d] dark:text-[#a2a9b1]'
                    }`}
                  >
                    <span className="inline-block w-4 font-bold select-none">
                      {line.type === 'added'
                        ? '+'
                        : line.type === 'removed'
                        ? '−'
                        : ' '}
                    </span>
                    {line.text}
                  </div>
                ))}
              </div>
            </div>
          )}

          <ul className="divide-y divide-[#eaecf0] dark:divide-[#272c33] border-t border-b border-[#eaecf0] dark:border-[#272c33] text-[13px]">
            {article.revisions.map((rev) => (
              <li
                key={rev.id}
                className="py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1"
              >
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="radio"
                    name="diff-old"
                    aria-label={`النسخة الأقدم ${rev.timestamp}`}
                    checked={diffOldId === rev.id}
                    onChange={() => setDiffOldId(rev.id)}
                    className="accent-[#3366cc] cursor-pointer"
                  />
                  <input
                    type="radio"
                    name="diff-new"
                    aria-label={`النسخة الأحدث ${rev.timestamp}`}
                    checked={diffNewId === rev.id}
                    onChange={() => setDiffNewId(rev.id)}
                    className="accent-[#3366cc] cursor-pointer"
                  />
                </div>

                <span className="tabular-nums font-medium text-[#202122] dark:text-[#eaecf0]">
                  {rev.timestamp}
                </span>
                <span aria-hidden="true" className="text-[#a2a9b1]">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({ view: 'contributions', username: rev.author })
                  }
                  className="wiki-link font-medium"
                >
                  {rev.author}
                </button>
                <span aria-hidden="true" className="text-[#a2a9b1]">
                  ·
                </span>
                <span className="text-xs text-[#54595d] dark:text-[#a2a9b1] tabular-nums">
                  ({rev.sizeBytes.toLocaleString('en-US')} بايت)
                </span>
                <span
                  dir="ltr"
                  className={`text-xs font-semibold tabular-nums ${
                    rev.deltaBytes >= 0
                      ? 'text-[#14866d] dark:text-[#2ab896]'
                      : 'text-[#d33] dark:text-[#ff6b6b]'
                  }`}
                >
                  ({rev.deltaBytes >= 0 ? `+${rev.deltaBytes}` : rev.deltaBytes})
                </span>
                {rev.minor && (
                  <strong
                    title="تعديل طفيف"
                    className="text-xs text-[#54595d] dark:text-[#a2a9b1]"
                  >
                    ط
                  </strong>
                )}
                {rev.isNew && (
                  <strong
                    title="صفحة جديدة"
                    className="text-xs text-[#14866d] dark:text-[#2ab896]"
                  >
                    ج
                  </strong>
                )}
                <span className="text-[#54595d] dark:text-[#a2a9b1] italic text-xs">
                  ({rev.summary})
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Hover Reference Preview Popover */}
      {hoveredRef && (
        <div
          style={{ top: hoveredRef.top, left: hoveredRef.left }}
          className="fixed z-50 w-72 p-3 bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] shadow-lg rounded-[2px] text-xs text-[#202122] dark:text-[#eaecf0] pointer-events-none"
        >
          <div className="font-semibold text-[#54595d] dark:text-[#a2a9b1] mb-1">
            مرجع [{hoveredRef.ref.id}]
          </div>
          <p className="leading-relaxed">{hoveredRef.ref.text}</p>
        </div>
      )}

      {/* Citation Modal */}
      {citeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] max-w-lg w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-2 border-b border-[#eaecf0] dark:border-[#272c33]">
              <h3 className="font-wiki-serif text-lg font-bold">
                استشهد بهذه الصفحة: {article.title}
              </h3>
              <button
                type="button"
                onClick={() => setCiteModalOpen(false)}
                className="p-1 hover:bg-[#eaecf0] dark:hover:bg-[#20272e] rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="font-semibold text-[#54595d] dark:text-[#a2a9b1]">
                صيغة APA القياسية:
              </div>
              <div className="p-3 bg-[#f8f9fa] dark:bg-[#101418] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] leading-relaxed select-all">
                {citationApa}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={copyCitation}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#3366cc] text-white rounded-[2px] cursor-pointer"
              >
                {copiedCite ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ الاستشهاد</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setCiteModalOpen(false)}
                className="px-3.5 py-1.5 text-xs border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share & WhatsApp / Telegram Link Preview Modal */}
      {shareModalOpen && (() => {
        const origin = window.location.origin;
        const shareUrl = `${origin}${routeToUrl({ view: 'article', slug: article.slug })}`;
        const previewImg = resolveOptimizedOgImage(article.infobox?.image, origin);
        const cleanDesc = `${article.shortDescription}. ${article.leadParagraphs[0] || ''}`
          .replace(/\[\[([^|\]]+\|)?([^\]]+)\]\]/g, '$2')
          .replace(/'''|''|\[\d+\]/g, '')
          .trim()
          .slice(0, 155);
        const copyShare = () => {
          navigator.clipboard?.writeText(shareUrl).catch(() => {});
          setCopiedShareUrl(true);
          setTimeout(() => setCopiedShareUrl(false), 2000);
        };
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] max-w-md w-full p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-[#eaecf0] dark:border-[#272c33]">
                <h3 className="font-wiki-serif text-lg font-bold">
                  مشاركة ومعاينة الرابط
                </h3>
                <button
                  type="button"
                  onClick={() => setShareModalOpen(false)}
                  className="p-1 hover:bg-[#eaecf0] dark:hover:bg-[#20272e] rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#54595d] dark:text-[#a2a9b1]">
                  شكل بطاقة المعاينة عند اللصق في واتساب وتليغرام:
                </div>
                <div className="border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[4px] overflow-hidden bg-[#f8f9fa] dark:bg-[#14191f]">
                  <img
                    src={previewImg}
                    alt={article.title}
                    className="w-full aspect-[1200/630] object-cover border-b border-[#eaecf0] dark:border-[#272c33]"
                  />
                  <div className="p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#54595d] dark:text-[#a2a9b1]">
                      <img
                        src="/favicon-32x32.png"
                        alt="أيقونة ويكي فيلي"
                        className="w-4 h-4 rounded-[2px] border border-[#c8ccd1] dark:border-[#3a3d42]"
                      />
                      <span className="font-semibold text-[#202122] dark:text-[#eaecf0]">
                        ويكي فيلي
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate" dir="ltr">
                        {window.location.host}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-[#202122] dark:text-[#eaecf0] leading-snug">
                      {article.title} – ويكي فيلي
                    </div>
                    <p className="text-xs text-[#54595d] dark:text-[#a2a9b1] line-clamp-2 leading-relaxed">
                      {cleanDesc}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#54595d] dark:text-[#a2a9b1]">
                  رابط المقالة المباشر:
                </div>
                <div
                  dir="ltr"
                  className="p-2 bg-[#f8f9fa] dark:bg-[#101418] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] text-[11px] font-mono break-all select-all"
                >
                  {decodeURI(shareUrl)}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={copyShare}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#3366cc] text-white rounded-[2px] cursor-pointer"
                >
                  {copiedShareUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>تم نسخ الرابط</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ الرابط للمشاركة</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShareModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Page Info Modal */}
      {pageInfoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] max-w-md w-full p-5 space-y-3 shadow-xl text-sm">
            <div className="flex items-center justify-between pb-2 border-b border-[#eaecf0] dark:border-[#272c33]">
              <h3 className="font-wiki-serif text-lg font-bold">
                معلومات الصفحة
              </h3>
              <button
                type="button"
                onClick={() => setPageInfoModalOpen(false)}
                className="p-1 hover:bg-[#eaecf0] dark:hover:bg-[#20272e] rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <dl className="divide-y divide-[#eaecf0] dark:divide-[#272c33] text-xs">
              <div className="py-2 flex justify-between">
                <dt className="text-[#54595d] dark:text-[#a2a9b1]">العنوان المعروض</dt>
                <dd className="font-semibold">{article.title}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-[#54595d] dark:text-[#a2a9b1]">حجم الصفحة</dt>
                <dd className="tabular-nums">
                  {(article.revisions[0]?.sizeBytes || 0).toLocaleString('en-US')} بايت
                </dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-[#54595d] dark:text-[#a2a9b1]">عدد المراجعات</dt>
                <dd className="tabular-nums">{article.revisions.length}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-[#54595d] dark:text-[#a2a9b1]">عدد التصنيفات</dt>
                <dd className="tabular-nums">{article.categories.length}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-[#54595d] dark:text-[#a2a9b1]">آخر تعديل</dt>
                <dd className="tabular-nums">{article.lastModified}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </article>
  );
};
