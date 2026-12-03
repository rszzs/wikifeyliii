import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bold,
  Code2,
  Eye,
  FileText,
  Italic,
  LayoutTemplate,
  Link2,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { WikiArticle } from '../types/wiki';
import {
  InlineWikiText,
  wikitextToLeadAndSections,
} from '../utils/wikiParser';

interface VisualSectionBlock {
  id: string;
  title: string;
  level: 2 | 3;
  text: string;
  bullets: string[];
}

interface ArticleTemplatePreset {
  id: string;
  label: string;
  categories: string[];
  build: (title: string) => {
    lead: string;
    sections: VisualSectionBlock[];
  };
}

const TEMPLATE_PRESETS: ArticleTemplatePreset[] = [
  {
    id: 'general',
    label: 'مقالة عامة',
    categories: ['التاريخ والجذور'],
    build: (title) => {
      const t = title.trim() || 'عنوان المقالة';
      return {
        lead: `'''${t}''' هو موضوع موسوعي يتصل بتاريخ وثقافة [[الكرد الفيليون|الكرد الفيليين]].`,
        sections: [
          {
            id: 'sec_gen_1',
            title: 'الخلفية التاريخية',
            level: 2,
            text: 'اكتب نبذة موثقة حول الجذور التاريخية للموضوع وصلته بـ[[خانقين]] أو [[جبال زاغروس]] أو [[الكرد الفيليون في بغداد|بغداد]].',
            bullets: [],
          },
          {
            id: 'sec_gen_2',
            title: 'الأهمية والتأثير',
            level: 2,
            text: '',
            bullets: ['نقطة رئيسية أولى حول الأهمية', 'نقطة رئيسية ثانية موثقة'],
          },
        ],
      };
    },
  },
  {
    id: 'biography',
    label: 'ترجمة شخصية',
    categories: ['الشخصيات والأعلام'],
    build: (title) => {
      const t = title.trim() || 'اسم الشخصية';
      return {
        lead: `'''${t}''' شخصية كردية فيلية بارزة أسهمت في الحياة الثقافية أو الوطنية أو العلمية في العراق.`,
        sections: [
          {
            id: 'sec_bio_1',
            title: 'النشأة والتعليم',
            level: 2,
            text: 'وُلد ونشأ في بيئة فيلية عريقة، وتلقّى تعليمه الأولي في مدارس بغداد أو [[خانقين]].',
            bullets: [],
          },
          {
            id: 'sec_bio_2',
            title: 'المسيرة وأبرز الإنجازات',
            level: 2,
            text: 'شارك في بناء المؤسسات الثقافية والمجتمعية وترك أثراً بارزاً في مجاله.',
            bullets: ['أبرز الأعمال أو المؤلفات', 'التكريمات والمناصب'],
          },
        ],
      };
    },
  },
  {
    id: 'tribe',
    label: 'عشيرة أو قبيلة',
    categories: ['العشائر والقبائل'],
    build: (title) => {
      const t = title.trim() || 'اسم العشيرة';
      return {
        lead: `'''${t}''' إحدى [[العشائر والقبائل الكردية الفيلية]] الأصيلة ذات الحضور التاريخي في العراق و[[جبال زاغروس]].`,
        sections: [
          {
            id: 'sec_tr_1',
            title: 'الفروع والأفخاذ',
            level: 2,
            text: 'تتفرع العشيرة إلى عدد من الأفخاذ والبيوتات العريقة المعروفة بالترابط الاجتماعي.',
            bullets: ['الفرع الأول', 'الفرع الثاني'],
          },
          {
            id: 'sec_tr_2',
            title: 'الانتشار الجغرافي والأعراف',
            level: 2,
            text: 'تنتشر أسر العشيرة بين [[الكرد الفيليون في بغداد|بغداد]] و[[خانقين]] و[[مندلي]] و[[إيلام (بشتكوه)|إيلام]]، وتشتهر بتقاليد [[الديوان والمضيف والأعراف الاجتماعية الفيلية|الضيافة والتكافل]].',
            bullets: [],
          },
        ],
      };
    },
  },
  {
    id: 'city',
    label: 'مدينة أو معلم',
    categories: ['الجغرافيا والمدن'],
    build: (title) => {
      const t = title.trim() || 'اسم المدينة أو المعلم';
      return {
        lead: `'''${t}''' موقع جغرافي وتاريخي ذو صلة وثيقة بحواضر [[الكرد الفيليون|الكرد الفيليين]] في العراق و[[جبال زاغروس]].`,
        sections: [
          {
            id: 'sec_city_1',
            title: 'الموقع والجغرافيا',
            level: 2,
            text: 'وصف الموقع الجغرافي والمناخ والأنهار أو الممرات الطبيعية المحيطة.',
            bullets: [],
          },
          {
            id: 'sec_city_2',
            title: 'التاريخ والمعالم البارزة',
            level: 2,
            text: 'أبرز المحطات التاريخية والمعالم العمرانية والتراثية في المنطقة.',
            bullets: ['معلم تاريخي بارز', 'نشاط اقتصادي أو زراعي معروف'],
          },
        ],
      };
    },
  },
  {
    id: 'heritage',
    label: 'تراث وفنون',
    categories: ['الثقافة والتراث'],
    build: (title) => {
      const t = title.trim() || 'عنصر تراثي فيلي';
      return {
        lead: `'''${t}''' من أبرز مكونات [[الأزياء والمطبخ والعادات الفيلية|التراث الثقافي]] و[[الموسيقى والتراث الشعبي الفيلي]] لدى الكرد الفيليين.`,
        sections: [
          {
            id: 'sec_her_1',
            title: 'الجذور والخصائص الفنية',
            level: 2,
            text: 'شرح العناصر التراثية والأدوات أو الأساليب المستخدمة في أدائه أو صناعته.',
            bullets: [],
          },
          {
            id: 'sec_her_2',
            title: 'الحضور المعاصر وجهود الإحياء',
            level: 2,
            text: 'كيف يُحتفى بهذا التراث اليوم في المهرجانات ومناسبات [[عيد نوروز في التراث الفيلي|نوروز]].',
            bullets: [],
          },
        ],
      };
    },
  },
];

function blocksToWikitext(
  lead: string,
  sections: VisualSectionBlock[]
): string {
  const parts: string[] = [];
  const trimmedLead = lead.trim();
  if (trimmedLead) {
    parts.push(trimmedLead);
  }
  sections.forEach((sec) => {
    const heading = sec.title.trim();
    if (!heading && !sec.text.trim() && sec.bullets.every((b) => !b.trim())) {
      return;
    }
    const eq = sec.level === 2 ? '==' : '===';
    if (heading) {
      parts.push(`${eq} ${heading} ${eq}`);
    }
    if (sec.text.trim()) {
      parts.push(sec.text.trim());
    }
    const validBullets = sec.bullets.map((b) => b.trim()).filter(Boolean);
    if (validBullets.length > 0) {
      parts.push(validBullets.map((b) => `* ${b}`).join('\n'));
    }
  });
  return parts.join('\n\n').trim();
}

function wikitextToBlocks(wikitext: string): {
  lead: string;
  sections: VisualSectionBlock[];
} {
  const parsed = wikitextToLeadAndSections(wikitext);
  const lead = parsed.leadParagraphs.filter(Boolean).join('\n\n');
  const sections: VisualSectionBlock[] = parsed.sections.map((s, idx) => ({
    id: s.id || `sec_parsed_${idx}_${Date.now()}`,
    title: s.title,
    level: s.level,
    text: s.paragraphs.join('\n\n'),
    bullets: s.bullets ? [...s.bullets] : [],
  }));
  return { lead, sections };
}

interface VisualArticleTemplateEditorProps {
  articleTitle: string;
  shortDescription: string;
  infoboxSubtitle: string;
  selectedCategories: string[];
  articles: WikiArticle[];
  articleLookup: Map<string, WikiArticle>;
  value: string;
  onChange: (nextWikitext: string) => void;
  onSelectPresetCategories?: (cats: string[]) => void;
}

export const VisualArticleTemplateEditor: React.FC<
  VisualArticleTemplateEditorProps
> = ({
  articleTitle,
  shortDescription,
  infoboxSubtitle,
  selectedCategories,
  articles,
  articleLookup,
  value,
  onChange,
  onSelectPresetCategories,
}) => {
  const [mode, setMode] = useState<'visual' | 'preview' | 'source'>('visual');
  const initialParsed = useMemo(() => wikitextToBlocks(value), []);
  const [lead, setLead] = useState<string>(initialParsed.lead);
  const [sections, setSections] = useState<VisualSectionBlock[]>(
    initialParsed.sections
  );
  const [activePreset, setActivePreset] = useState<string>('general');

  // Link picker modal/popover state: targetId is 'lead' or a section.id
  const [linkPickerTarget, setLinkPickerTarget] = useState<string | null>(null);
  const [linkQuery, setLinkQuery] = useState('');

  // Textarea refs so toolbar formatting wraps selected text accurately
  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  // Sync visual blocks -> parent wikitext
  const commitVisual = (nextLead: string, nextSections: VisualSectionBlock[]) => {
    setLead(nextLead);
    setSections(nextSections);
    onChange(blocksToWikitext(nextLead, nextSections));
  };

  // When switching from source mode back to visual mode, re-parse source wikitext
  const handleSwitchMode = (nextMode: 'visual' | 'preview' | 'source') => {
    if (mode === 'source' && nextMode !== 'source') {
      const parsed = wikitextToBlocks(value);
      setLead(parsed.lead);
      setSections(parsed.sections);
    }
    setLinkPickerTarget(null);
    setMode(nextMode);
  };

  // Keep synced if parent value changes externally while in source mode
  useEffect(() => {
    if (mode === 'source') return;
    const currentSerialized = blocksToWikitext(lead, sections);
    if (value.trim() !== currentSerialized.trim() && value.trim() === '') {
      setLead('');
      setSections([]);
    }
  }, [value, mode, lead, sections]);

  const applyPreset = (preset: ArticleTemplatePreset) => {
    const built = preset.build(articleTitle);
    setActivePreset(preset.id);
    commitVisual(built.lead, built.sections);
    if (onSelectPresetCategories) {
      onSelectPresetCategories(preset.categories);
    }
  };

  const applyInlineWrap = (
    targetId: string,
    prefix: string,
    suffix: string,
    placeholder: string
  ) => {
    const el = textareaRefs.current[targetId];
    const currentText =
      targetId === 'lead'
        ? lead
        : sections.find((s) => s.id === targetId)?.text || '';

    let nextText = currentText;
    let nextCursorPos = currentText.length;

    if (el) {
      const start = el.selectionStart ?? currentText.length;
      const end = el.selectionEnd ?? currentText.length;
      const selected = currentText.slice(start, end) || placeholder;
      nextText =
        currentText.slice(0, start) +
        prefix +
        selected +
        suffix +
        currentText.slice(end);
      nextCursorPos = start + prefix.length + selected.length + suffix.length;
    } else {
      nextText = `${currentText}${currentText ? ' ' : ''}${prefix}${placeholder}${suffix}`;
      nextCursorPos = nextText.length;
    }

    if (targetId === 'lead') {
      commitVisual(nextText, sections);
    } else {
      commitVisual(
        lead,
        sections.map((s) => (s.id === targetId ? { ...s, text: nextText } : s))
      );
    }

    requestAnimationFrame(() => {
      const node = textareaRefs.current[targetId];
      if (node) {
        node.focus();
        node.setSelectionRange(nextCursorPos, nextCursorPos);
      }
    });
  };

  const insertWikiLink = (targetId: string, targetArticleTitle: string) => {
    applyInlineWrap(targetId, '[[', ']]', targetArticleTitle);
    setLinkPickerTarget(null);
    setLinkQuery('');
  };

  const addSection = (level: 2 | 3 = 2) => {
    const newSec: VisualSectionBlock = {
      id: `sec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: level === 2 ? 'قسم جديد' : 'قسم فرعي جديد',
      level,
      text: '',
      bullets: [],
    };
    commitVisual(lead, [...sections, newSec]);
  };

  const updateSection = (
    id: string,
    patch: Partial<VisualSectionBlock>
  ) => {
    commitVisual(
      lead,
      sections.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const removeSection = (id: string) => {
    commitVisual(
      lead,
      sections.filter((s) => s.id !== id)
    );
  };

  const moveSection = (idx: number, direction: -1 | 1) => {
    const nextIdx = idx + direction;
    if (nextIdx < 0 || nextIdx >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    commitVisual(lead, copy);
  };

  const addBullet = (secId: string) => {
    commitVisual(
      lead,
      sections.map((s) =>
        s.id === secId ? { ...s, bullets: [...s.bullets, ''] } : s
      )
    );
  };

  const updateBullet = (secId: string, bulletIdx: number, val: string) => {
    commitVisual(
      lead,
      sections.map((s) =>
        s.id === secId
          ? {
              ...s,
              bullets: s.bullets.map((b, i) => (i === bulletIdx ? val : b)),
            }
          : s
      )
    );
  };

  const removeBullet = (secId: string, bulletIdx: number) => {
    commitVisual(
      lead,
      sections.map((s) =>
        s.id === secId
          ? { ...s, bullets: s.bullets.filter((_, i) => i !== bulletIdx) }
          : s
      )
    );
  };

  const filteredLinkArticles = useMemo(() => {
    const q = linkQuery.trim().toLowerCase();
    if (!q) return articles.slice(0, 8);
    return articles
      .filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.shortDescription.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [articles, linkQuery]);

  const previewParsed = useMemo(
    () => wikitextToLeadAndSections(value),
    [value]
  );

  const renderFormatToolbar = (targetId: string) => (
    <div className="relative flex flex-wrap items-center gap-1">
      <button
        type="button"
        onClick={() => applyInlineWrap(targetId, "'''", "'''", 'نص عريض')}
        title="نص عريض"
        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-white dark:bg-[#14191f] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] text-[#202122] dark:text-[#eaecf0] hover:bg-[#eaf3ff] dark:hover:bg-[#1b2838] cursor-pointer"
      >
        <Bold className="w-3 h-3" />
        <span>عريض</span>
      </button>
      <button
        type="button"
        onClick={() => applyInlineWrap(targetId, "''", "''", 'نص مائل')}
        title="نص مائل"
        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-white dark:bg-[#14191f] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] text-[#202122] dark:text-[#eaecf0] hover:bg-[#eaf3ff] dark:hover:bg-[#1b2838] cursor-pointer"
      >
        <Italic className="w-3 h-3" />
        <span>مائل</span>
      </button>
      <button
        type="button"
        onClick={() => {
          setLinkPickerTarget((prev) => (prev === targetId ? null : targetId));
          setLinkQuery('');
        }}
        title="إدراج وصلة لمقالة في ويكي فيلي"
        className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] border rounded-[2px] cursor-pointer ${
          linkPickerTarget === targetId
            ? 'bg-[#eaf3ff] dark:bg-[#1b2838] border-[#3366cc] text-[#2a4b8d] dark:text-[#8fb8ff] font-semibold'
            : 'bg-white dark:bg-[#14191f] border-[#c8ccd1] dark:border-[#3a3d42] text-[#3366cc] dark:text-[#6b9eff] hover:bg-[#eaf3ff] dark:hover:bg-[#1b2838]'
        }`}
      >
        <Link2 className="w-3 h-3" />
        <span>وصلة داخلية</span>
      </button>

      {linkPickerTarget === targetId && (
        <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-72 bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] shadow-lg rounded-[2px] z-30 p-2 space-y-2">
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#eaecf0] dark:border-[#272c33]">
            <span className="text-[11px] font-semibold text-[#202122] dark:text-[#eaecf0]">
              اختر مقالة للربط الداخلي
            </span>
            <button
              type="button"
              onClick={() => setLinkPickerTarget(null)}
              className="text-[#54595d] hover:text-[#202122] dark:hover:text-white cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#72777d] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={linkQuery}
              onChange={(e) => setLinkQuery(e.target.value)}
              placeholder="ابحث عن مقالة أو اكتب عنواناً..."
              className="w-full h-7 pr-7 pl-2 text-xs bg-[#f8f9fa] dark:bg-[#101418] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] focus:outline-none focus:border-[#3366cc]"
            />
          </div>
          <div className="max-h-44 overflow-y-auto divide-y divide-[#eaecf0] dark:divide-[#272c33]">
            {filteredLinkArticles.map((art) => (
              <button
                key={art.slug}
                type="button"
                onClick={() => insertWikiLink(targetId, art.title)}
                className="w-full text-right px-2 py-1.5 hover:bg-[#eaf3ff] dark:hover:bg-[#1b2838] cursor-pointer block"
              >
                <div className="text-xs font-medium text-[#3366cc] dark:text-[#6b9eff] truncate">
                  {art.title}
                </div>
                <div className="text-[10px] text-[#54595d] dark:text-[#a2a9b1] truncate">
                  {art.shortDescription}
                </div>
              </button>
            ))}
            {linkQuery.trim() &&
              !filteredLinkArticles.some(
                (a) => a.title.toLowerCase() === linkQuery.trim().toLowerCase()
              ) && (
                <button
                  type="button"
                  onClick={() => insertWikiLink(targetId, linkQuery.trim())}
                  className="w-full text-right px-2 py-1.5 text-xs text-[#ba0000] dark:text-[#ff7b7b] hover:bg-[#fee7e6] dark:hover:bg-[#3d1a1a] cursor-pointer"
                >
                  + إدراج وصلة جديدة: [[{linkQuery.trim()}]]
                </button>
              )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="border border-[#a2a9b1] dark:border-[#3a3d42] rounded-[2px] bg-white dark:bg-[#14191f]">
      {/* Top Bar: Label + Mode Switcher (Visual / Preview / Source) */}
      <div className="px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#1d232a] border-b border-[#c8ccd1] dark:border-[#3a3d42] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <LayoutTemplate className="w-4 h-4 text-[#3366cc] dark:text-[#6b9eff]" />
          <span className="text-xs font-bold text-[#202122] dark:text-[#eaecf0]">
            محتوى المقالة — القالب المرئي
          </span>
        </div>

        <div className="inline-flex items-center border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] overflow-hidden bg-white dark:bg-[#14191f] text-xs">
          <button
            type="button"
            onClick={() => handleSwitchMode('visual')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 cursor-pointer transition-colors ${
              mode === 'visual'
                ? 'bg-[#3366cc] text-white font-semibold'
                : 'text-[#202122] dark:text-[#eaecf0] hover:bg-[#f8f9fa] dark:hover:bg-[#20272e]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>محرر مرئي</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('preview')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 border-r border-[#c8ccd1] dark:border-[#3a3d42] cursor-pointer transition-colors ${
              mode === 'preview'
                ? 'bg-[#3366cc] text-white font-semibold'
                : 'text-[#202122] dark:text-[#eaecf0] hover:bg-[#f8f9fa] dark:hover:bg-[#20272e]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>معاينة فورية</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('source')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 border-r border-[#c8ccd1] dark:border-[#3a3d42] cursor-pointer transition-colors ${
              mode === 'source'
                ? 'bg-[#3366cc] text-white font-semibold'
                : 'text-[#202122] dark:text-[#eaecf0] hover:bg-[#f8f9fa] dark:hover:bg-[#20272e]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>نص ويكي</span>
          </button>
        </div>
      </div>

      {/* Ready-made Visual Templates Strip */}
      {mode === 'visual' && (
        <div className="px-3.5 py-2 bg-[#fcfcfd] dark:bg-[#161c22] border-b border-[#eaecf0] dark:border-[#272c33] flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#54595d] dark:text-[#a2a9b1] font-medium">
            اختر قالباً جاهزاً:
          </span>
          {TEMPLATE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`px-2.5 py-1 rounded-[2px] border cursor-pointer transition-colors ${
                activePreset === preset.id
                  ? 'bg-[#eaf3ff] dark:bg-[#1b2838] border-[#3366cc] text-[#2a4b8d] dark:text-[#8fb8ff] font-semibold'
                  : 'bg-white dark:bg-[#14191f] border-[#c8ccd1] dark:border-[#3a3d42] text-[#202122] dark:text-[#eaecf0] hover:bg-[#f8f9fa] dark:hover:bg-[#20272e]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      {/* MODE 1: VISUAL STRUCTURED TEMPLATE BUILDER */}
      {mode === 'visual' && (
        <div className="p-4 space-y-4">
          {/* Lead Paragraph Card */}
          <section className="border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] bg-[#f8f9fa] dark:bg-[#181e24]">
            <div className="px-3 py-2 border-b border-[#eaecf0] dark:border-[#272c33] flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-[#202122] dark:text-[#eaecf0]">
                  المقدمة التعريفية
                </span>
                <span className="text-[11px] text-[#54595d] dark:text-[#a2a9b1] mr-2">
                  (تظهر في بداية المقالة مباشرة تحت العنوان)
                </span>
              </div>
              {renderFormatToolbar('lead')}
            </div>
            <div className="p-3 bg-white dark:bg-[#14191f]">
              <textarea
                ref={(el) => {
                  textareaRefs.current['lead'] = el;
                }}
                rows={4}
                value={lead}
                onChange={(e) => commitVisual(e.target.value, sections)}
                placeholder="اكتب فقرة تعريفية واضحة بالموضوع، ويمكنك تظليل أي كلمة والضغط على «عريض» أو «وصلة داخلية»..."
                className="w-full p-2.5 text-sm leading-7 bg-white dark:bg-[#181e24] text-[#202122] dark:text-[#eaecf0] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] focus:outline-none focus:border-[#3366cc]"
              />
            </div>
          </section>

          {/* Sections List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#202122] dark:text-[#eaecf0]">
                أقسام المقالة ({sections.length})
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => addSection(2)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#eaf3ff] dark:bg-[#1b2838] text-[#2a4b8d] dark:text-[#8fb8ff] border border-[#3366cc] rounded-[2px] hover:bg-[#dcebff] dark:hover:bg-[#23364d] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة قسم رئيسي</span>
                </button>
                <button
                  type="button"
                  onClick={() => addSection(3)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[#f8f9fa] dark:bg-[#181e24] text-[#202122] dark:text-[#eaecf0] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] hover:bg-[#eaecf0] dark:hover:bg-[#20272e] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>قسم فرعي</span>
                </button>
              </div>
            </div>

            {sections.length === 0 && (
              <div className="p-4 text-center text-xs text-[#54595d] dark:text-[#a2a9b1] border border-dashed border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px]">
                لا توجد أقسام بعد. اضغط على «إضافة قسم رئيسي» لتنظيم محتوى المقالة بعناوين واضحة.
              </div>
            )}

            {sections.map((sec, idx) => (
              <section
                key={sec.id}
                className={`border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] bg-[#f8f9fa] dark:bg-[#181e24] ${
                  sec.level === 3 ? 'mr-4 sm:mr-6 border-r-2 border-r-[#3366cc]' : ''
                }`}
              >
                {/* Section Card Header */}
                <div className="px-3 py-2 border-b border-[#eaecf0] dark:border-[#272c33] flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-[#54595d] dark:text-[#a2a9b1] tabular-nums">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) =>
                      updateSection(sec.id, { title: e.target.value })
                    }
                    placeholder="عنوان القسم..."
                    className="flex-1 min-w-[160px] h-8 px-2.5 text-sm font-wiki-serif font-bold bg-white dark:bg-[#14191f] text-[#202122] dark:text-[#eaecf0] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] focus:outline-none focus:border-[#3366cc]"
                  />

                  <select
                    value={sec.level}
                    onChange={(e) =>
                      updateSection(sec.id, {
                        level: Number(e.target.value) as 2 | 3,
                      })
                    }
                    aria-label="مستوى العنوان"
                    className="h-8 px-2 text-xs bg-white dark:bg-[#14191f] text-[#202122] dark:text-[#eaecf0] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px]"
                  >
                    <option value={2}>قسم رئيسي</option>
                    <option value={3}>قسم فرعي</option>
                  </select>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      title="تحريك للأعلى"
                      aria-label="تحريك للأعلى"
                      className="w-7 h-7 flex items-center justify-center rounded-[2px] border border-[#c8ccd1] dark:border-[#3a3d42] bg-white dark:bg-[#14191f] text-[#54595d] dark:text-[#a2a9b1] hover:bg-[#eaecf0] dark:hover:bg-[#20272e] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      title="تحريك للأسفل"
                      aria-label="تحريك للأسفل"
                      className="w-7 h-7 flex items-center justify-center rounded-[2px] border border-[#c8ccd1] dark:border-[#3a3d42] bg-white dark:bg-[#14191f] text-[#54595d] dark:text-[#a2a9b1] hover:bg-[#eaecf0] dark:hover:bg-[#20272e] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSection(sec.id)}
                      title="حذف القسم"
                      aria-label="حذف القسم"
                      className="w-7 h-7 flex items-center justify-center rounded-[2px] border border-[#c8ccd1] dark:border-[#3a3d42] bg-white dark:bg-[#14191f] text-[#d33] dark:text-[#ff7b7b] hover:bg-[#fee7e6] dark:hover:bg-[#3d1a1a] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Section Body + Inline Toolbar + Bullets */}
                <div className="p-3 bg-white dark:bg-[#14191f] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[#54595d] dark:text-[#a2a9b1]">
                      نص القسم:
                    </span>
                    {renderFormatToolbar(sec.id)}
                  </div>

                  <textarea
                    ref={(el) => {
                      textareaRefs.current[sec.id] = el;
                    }}
                    rows={3}
                    value={sec.text}
                    onChange={(e) =>
                      updateSection(sec.id, { text: e.target.value })
                    }
                    placeholder="اكتب فقرة أو أكثر لهذا القسم..."
                    className="w-full p-2.5 text-sm leading-7 bg-white dark:bg-[#181e24] text-[#202122] dark:text-[#eaecf0] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] focus:outline-none focus:border-[#3366cc]"
                  />

                  {/* Visual Bullet Points Builder */}
                  <div className="pt-1 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#54595d] dark:text-[#a2a9b1]">
                        <List className="w-3.5 h-3.5" />
                        <span>قائمة نقطية (اختيارية):</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => addBullet(sec.id)}
                        className="inline-flex items-center gap-1 text-[11px] wiki-link font-medium"
                      >
                        <Plus className="w-3 h-3" />
                        <span>إضافة نقطة</span>
                      </button>
                    </div>

                    {sec.bullets.length > 0 && (
                      <div className="space-y-1.5">
                        {sec.bullets.map((b, bIdx) => (
                          <div
                            key={bIdx}
                            className="flex items-center gap-2"
                          >
                            <span
                              aria-hidden="true"
                              className="text-[#3366cc] font-bold text-sm"
                            >
                              •
                            </span>
                            <input
                              type="text"
                              value={b}
                              onChange={(e) =>
                                updateBullet(sec.id, bIdx, e.target.value)
                              }
                              placeholder={`النقطة ${bIdx + 1}...`}
                              className="flex-1 h-8 px-2.5 text-xs bg-[#f8f9fa] dark:bg-[#181e24] text-[#202122] dark:text-[#eaecf0] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] focus:outline-none focus:border-[#3366cc]"
                            />
                            <button
                              type="button"
                              onClick={() => removeBullet(sec.id, bIdx)}
                              aria-label="حذف النقطة"
                              className="text-[#54595d] hover:text-[#d33] cursor-pointer p-1"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            ))}
          </div>
        </div>
      )}

      {/* MODE 2: LIVE WIKIPEDIA PREVIEW */}
      {mode === 'preview' && (
        <div className="p-5 space-y-4">
          <div className="px-3 py-1.5 text-xs bg-[#eaf3ff] dark:bg-[#1b2838] border border-[#c8ccd1] dark:border-[#3a3d42] text-[#202122] dark:text-[#eaecf0] rounded-[2px]">
            هذه معاينة مباشرة لكيفية ظهور المقالة داخل موسوعة ويكي فيلي بعد النشر.
          </div>

          <article className="space-y-4">
            <header className="pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
              <h2 className="font-wiki-serif text-[1.85rem] font-normal text-[#202122] dark:text-[#eaecf0]">
                {articleTitle.trim() || 'عنوان المقالة'}
              </h2>
              {shortDescription.trim() && (
                <p className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-0.5">
                  {shortDescription.trim()}
                </p>
              )}
            </header>

            <div className="flow-root">
              {infoboxSubtitle.trim() && (
                <aside className="sm:float-left sm:mr-5 mb-4 w-full sm:w-64 border border-[#a2a9b1] dark:border-[#3a3d42] bg-[#f8f9fa] dark:bg-[#181e24] text-xs">
                  <div className="p-2 text-center font-wiki-serif font-bold text-sm bg-[#eaecf0] dark:bg-[#20272e] border-b border-[#c8ccd1] dark:border-[#3a3d42]">
                    <div>{articleTitle.trim() || 'عنوان المقالة'}</div>
                    <div className="text-[11px] font-normal text-[#54595d] dark:text-[#a2a9b1] mt-0.5">
                      {infoboxSubtitle.trim()}
                    </div>
                  </div>
                  <div className="p-2.5 flex justify-between border-b border-[#eaecf0] dark:border-[#272c33]">
                    <span className="font-semibold">التصنيف الرئيسي</span>
                    <span>{selectedCategories[0] || 'التاريخ والجذور'}</span>
                  </div>
                </aside>
              )}

              <div className="space-y-3 text-[15px] leading-relaxed text-[#202122] dark:text-[#eaecf0]">
                {previewParsed.leadParagraphs
                  .filter(Boolean)
                  .map((p, idx) => (
                    <p key={idx}>
                      <InlineWikiText
                        text={p}
                        articleLookup={articleLookup}
                        onNavigateArticle={() => {}}
                        onCreateRedLink={() => {}}
                      />
                    </p>
                  ))}
              </div>
            </div>

            {previewParsed.sections.map((sec) => (
              <section key={sec.id} className="space-y-2 pt-2">
                {sec.level === 2 ? (
                  <h3 className="font-wiki-serif text-[1.35rem] font-normal pb-1 border-b border-[#a2a9b1] dark:border-[#3a3d42] text-[#202122] dark:text-[#eaecf0]">
                    {sec.title}
                  </h3>
                ) : (
                  <h4 className="font-wiki-serif text-[1.12rem] font-bold text-[#202122] dark:text-[#eaecf0]">
                    {sec.title}
                  </h4>
                )}
                {sec.paragraphs.map((p, i) => (
                  <p
                    key={i}
                    className="text-[15px] leading-relaxed text-[#202122] dark:text-[#eaecf0]"
                  >
                    <InlineWikiText
                      text={p}
                      articleLookup={articleLookup}
                      onNavigateArticle={() => {}}
                      onCreateRedLink={() => {}}
                    />
                  </p>
                ))}
                {sec.bullets && sec.bullets.length > 0 && (
                  <ul className="list-disc pr-6 space-y-1 text-[14.5px] text-[#202122] dark:text-[#eaecf0]">
                    {sec.bullets.map((b, i) => (
                      <li key={i}>
                        <InlineWikiText
                          text={b}
                          articleLookup={articleLookup}
                          onNavigateArticle={() => {}}
                          onCreateRedLink={() => {}}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}

            {selectedCategories.length > 0 && (
              <div className="mt-4 p-2.5 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#3a3d42] rounded-[2px] text-xs flex flex-wrap items-center gap-2">
                <span className="font-semibold">التصنيفات:</span>
                {selectedCategories.map((c, idx) => (
                  <React.Fragment key={c}>
                    <span className="text-[#3366cc] dark:text-[#6b9eff]">
                      {c}
                    </span>
                    {idx < selectedCategories.length - 1 && (
                      <span aria-hidden="true">|</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
          </article>
        </div>
      )}

      {/* MODE 3: RAW WIKITEXT SOURCE */}
      {mode === 'source' && (
        <div className="p-3.5 space-y-2">
          <p className="text-xs text-[#54595d] dark:text-[#a2a9b1]">
            تحرير نص ويكي المصدري (يدعم == الأقسام == و[[الوصلات الداخلية]] و&apos;&apos;&apos;العريض&apos;&apos;&apos; و* النقاط):
          </p>
          <textarea
            rows={14}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full p-3 text-sm font-wiki-sans leading-7 bg-white dark:bg-[#181e24] text-[#202122] dark:text-[#eaecf0] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] focus:outline-none focus:border-[#3366cc]"
          />
        </div>
      )}
    </div>
  );
};
