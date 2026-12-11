import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { WikiRoute } from '../types/wiki';

const ARABIC_WEEKDAYS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

const ARABIC_WEEKDAY_SHORT = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];

const GREGORIAN_MONTHS_AR = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
];

const HIJRI_MONTHS_AR = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
];

const KURDISH_NOWRUZ_MONTHS = [
  { name: 'خاكه‌لێوه‌ (نوروز)', season: 'الربيع' },
  { name: 'گوڵان', season: 'الربيع' },
  { name: 'جۆزەردان', season: 'الربيع' },
  { name: 'پووشپەڕ', season: 'الصيف' },
  { name: 'گەلاوێژ', season: 'الصيف' },
  { name: 'خەرمانان', season: 'الصيف' },
  { name: 'ڕەزبەر', season: 'الخريف' },
  { name: 'گەڵاڕێزان', season: 'الخريف' },
  { name: 'سەرماوەز', season: 'الخريف' },
  { name: 'بەفرانبار', season: 'الشتاء' },
  { name: 'ڕێبەندان', season: 'الشتاء' },
  { name: 'ڕەشەمێ', season: 'الشتاء' },
];

export interface WikiCalendarInfo {
  weekday: string;
  gregorian: {
    day: number;
    month: number;
    monthName: string;
    year: number;
    formatted: string;
  };
  hijri: {
    day: number;
    month: number;
    monthName: string;
    year: number;
    formatted: string;
    lunarPhase: string;
  };
  nowruzi: {
    day: number;
    month: number;
    monthName: string;
    season: string;
    kurdishYear: number;
    solarHijriYear: number;
    formatted: string;
    daysToNowruz: number;
  };
}

function getNumericParts(
  date: Date,
  calendar: string
): { day: number; month: number; year: number } | null {
  try {
    const parts = new Intl.DateTimeFormat(`en-US-u-ca-${calendar}`, {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(date);

    const day = Number(parts.find((p) => p.type === 'day')?.value);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const year = Number(parts.find((p) => p.type === 'year')?.value);

    if (Number.isFinite(day) && Number.isFinite(month) && Number.isFinite(year)) {
      return { day, month, year };
    }
    return null;
  } catch {
    return null;
  }
}

function getLunarPhaseArabic(hijriDay: number): string {
  if (hijriDay <= 1 || hijriDay >= 29) return 'محاق';
  if (hijriDay <= 6) return 'هلال متزايد';
  if (hijriDay <= 9) return 'تربيع أول';
  if (hijriDay <= 12) return 'أحدب متزايد';
  if (hijriDay <= 16) return 'بدر مكتمل';
  if (hijriDay <= 20) return 'أحدب متناقص';
  if (hijriDay <= 23) return 'تربيع أخير';
  return 'هلال متناقص';
}

function computeDaysToNextNowruz(date: Date): number {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  let nextNowruz = new Date(date.getFullYear(), 2, 21); // March 21
  if (start > nextNowruz) {
    nextNowruz = new Date(date.getFullYear() + 1, 2, 21);
  }
  const diffMs = nextNowruz.getTime() - start.getTime();
  return Math.max(0, Math.round(diffMs / 86400000));
}

export function getWikiCalendarInfo(date: Date): WikiCalendarInfo {
  const weekday = ARABIC_WEEKDAYS[date.getDay()];
  const gDay = date.getDate();
  const gMonth = date.getMonth() + 1;
  const gYear = date.getFullYear();
  const gMonthName = GREGORIAN_MONTHS_AR[date.getMonth()];

  const hijriParts =
    getNumericParts(date, 'islamic-umalqura') ||
    getNumericParts(date, 'islamic') || { day: 1, month: 1, year: 1448 };
  const hMonthName =
    HIJRI_MONTHS_AR[Math.max(0, Math.min(11, hijriParts.month - 1))];
  const lunarPhase = getLunarPhaseArabic(hijriParts.day);

  const persianParts = getNumericParts(date, 'persian') || {
    day: gDay,
    month: ((gMonth + 9) % 12) + 1,
    year: gYear - 621,
  };
  const nowruzMonthMeta =
    KURDISH_NOWRUZ_MONTHS[Math.max(0, Math.min(11, persianParts.month - 1))];
  // Kurdish Nowruz era begins 700 BCE (Solar Hijri year + 1321)
  const kurdishYear = persianParts.year + 1321;
  const daysToNowruz = computeDaysToNextNowruz(date);

  return {
    weekday,
    gregorian: {
      day: gDay,
      month: gMonth,
      monthName: gMonthName,
      year: gYear,
      formatted: `${weekday}، ${gDay} ${gMonthName} ${gYear} م`,
    },
    hijri: {
      day: hijriParts.day,
      month: hijriParts.month,
      monthName: hMonthName,
      year: hijriParts.year,
      formatted: `${hijriParts.day} ${hMonthName} ${hijriParts.year} هـ`,
      lunarPhase,
    },
    nowruzi: {
      day: persianParts.day,
      month: persianParts.month,
      monthName: nowruzMonthMeta.name,
      season: nowruzMonthMeta.season,
      kurdishYear,
      solarHijriYear: persianParts.year,
      formatted: `${persianParts.day} ${nowruzMonthMeta.name} ${kurdishYear} نوروزي`,
      daysToNowruz,
    },
  };
}

interface MainPageDateBarProps {
  onNavigate?: (route: WikiRoute) => void;
}

export const MainPageDateBar: React.FC<MainPageDateBarProps> = ({
  onNavigate,
}) => {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const [expanded, setExpanded] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const info = useMemo(
    () => getWikiCalendarInfo(selectedDate),
    [selectedDate]
  );

  return (
    <section
      aria-label="التقويم الهجري والميلادي والتاريخ القمري النوروزي"
      className="bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] px-4 sm:px-6 py-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="space-y-1.5 min-w-0">
          {/* Row 1: Hijri & Gregorian */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] text-[#202122] dark:text-[#eaecf0]">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#202122] dark:text-[#eaecf0]">
              <Calendar className="w-4 h-4 text-[#3366cc] dark:text-[#6b9eff] shrink-0" />
              التقويم الهجري والميلادي:
            </span>
            <span className="font-semibold text-[#202122] dark:text-[#eaecf0]">
              {info.hijri.formatted}
            </span>
            <span className="text-[#a2a9b1]" aria-hidden="true">
              |
            </span>
            <span className="font-medium text-[#54595d] dark:text-[#c8ccd1]">
              {info.gregorian.formatted}
            </span>
          </div>

          {/* Row 2 Directly Below: Lunar & Nowruzi Date */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#54595d] dark:text-[#a2a9b1] pt-1.5 border-t border-dashed border-[#d8dce0] dark:border-[#2c323a]">
            <span className="font-semibold text-[#202122] dark:text-[#eaecf0]">
              التاريخ القمري النوروزي:
            </span>
            <span className="font-semibold text-[#3366cc] dark:text-[#6b9eff]">
              {info.nowruzi.formatted}
            </span>
            <span className="text-[#a2a9b1]" aria-hidden="true">
              ·
            </span>
            <span>
              القمري: {info.hijri.day} {info.hijri.monthName} ({info.hijri.lunarPhase})
            </span>
            <span className="text-[#a2a9b1]" aria-hidden="true">
              ·
            </span>
            <span>فصل {info.nowruzi.season}</span>
            <span className="text-[#a2a9b1]" aria-hidden="true">
              ·
            </span>
            {info.nowruzi.daysToNowruz === 0 ? (
              <span className="font-semibold text-[#14866d] dark:text-[#5ad1b6]">
                عيد نوروز سعيد!
              </span>
            ) : (
              <span>
                {onNavigate ? (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        view: 'article',
                        slug: 'احتفالات_نوروز_والأربعاء_السوري_(چهارشنبه_سوري)_لدى_الكرد_الفيليين',
                      })
                    }
                    className="wiki-link cursor-pointer"
                  >
                    نوروز
                  </button>
                ) : (
                  'نوروز'
                )}{' '}
                بعد {info.nowruzi.daysToNowruz} يوماً
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="self-start sm:self-center text-xs px-2.5 py-1 rounded-[2px] border border-[#c8ccd1] dark:border-[#3a3d42] bg-white dark:bg-[#101418] text-[#3366cc] dark:text-[#6b9eff] hover:bg-[#eaecf0] dark:hover:bg-[#20272e] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {expanded ? 'إخفاء جدول الشهر' : 'عرض التقويم الشهري'}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-[#eaecf0] dark:border-[#272c33] max-w-sm">
          <SideMenuCalendarWidget
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            compact
          />
        </div>
      )}
    </section>
  );
};

interface SideMenuCalendarWidgetProps {
  selectedDate?: Date;
  onSelectDate?: (date: Date) => void;
  compact?: boolean;
}

export const SideMenuCalendarWidget: React.FC<SideMenuCalendarWidgetProps> = ({
  selectedDate: controlledSelectedDate,
  onSelectDate,
  compact = false,
}) => {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [internalSelectedDate, setInternalSelectedDate] = useState<Date>(today);

  const selectedDate = controlledSelectedDate ?? internalSelectedDate;
  const setSelectedDate = (next: Date) => {
    setInternalSelectedDate(next);
    onSelectDate?.(next);
  };

  const selectedInfo = useMemo(
    () => getWikiCalendarInfo(selectedDate),
    [selectedDate]
  );

  const monthData = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startWeekday = firstDay.getDay(); // 0 = Sunday

    const cells: Array<{
      date: Date;
      gDay: number;
      hDay: number;
      isToday: boolean;
      isSelected: boolean;
    } | null> = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push(null);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const cellDate = new Date(viewYear, viewMonth, d);
      const hParts =
        getNumericParts(cellDate, 'islamic-umalqura') ||
        getNumericParts(cellDate, 'islamic');
      cells.push({
        date: cellDate,
        gDay: d,
        hDay: hParts?.day || d,
        isToday:
          cellDate.getFullYear() === today.getFullYear() &&
          cellDate.getMonth() === today.getMonth() &&
          cellDate.getDate() === today.getDate(),
        isSelected:
          cellDate.getFullYear() === selectedDate.getFullYear() &&
          cellDate.getMonth() === selectedDate.getMonth() &&
          cellDate.getDate() === selectedDate.getDate(),
      });
    }

    const firstInfo = getWikiCalendarInfo(firstDay);
    const lastInfo = getWikiCalendarInfo(
      new Date(viewYear, viewMonth, daysInMonth)
    );
    const hijriRange =
      firstInfo.hijri.month === lastInfo.hijri.month
        ? `${firstInfo.hijri.monthName} ${firstInfo.hijri.year} هـ`
        : `${firstInfo.hijri.monthName} – ${lastInfo.hijri.monthName} ${lastInfo.hijri.year} هـ`;

    return {
      cells,
      gregorianHeader: `${GREGORIAN_MONTHS_AR[viewMonth]} ${viewYear}`,
      hijriRange,
    };
  }, [viewYear, viewMonth, today, selectedDate]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDate(today);
  };

  return (
    <section
      aria-label="التقويم الهجري والميلادي والتاريخ القمري النوروزي"
      className={`${
        compact ? 'mb-0 bg-white dark:bg-[#101418]' : 'mb-4 bg-[#f8f9fa] dark:bg-[#161c22]'
      } rounded-[2px] border border-[#c8ccd1] dark:border-[#3a3d42] p-2.5 text-xs`}
    >
      {/* Calendar Header */}
      <div className="flex items-center justify-between gap-1 pb-2 mb-2 border-b border-[#eaecf0] dark:border-[#272c33]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Calendar className="w-3.5 h-3.5 text-[#3366cc] dark:text-[#6b9eff] shrink-0" />
          <span className="font-bold text-[#202122] dark:text-[#eaecf0] truncate">
            التقويم الهجري والميلادي
          </span>
        </div>
        <button
          type="button"
          onClick={goToday}
          className="text-[11px] px-1.5 py-0.5 rounded-[2px] border border-[#c8ccd1] dark:border-[#3a3d42] bg-white dark:bg-[#101418] text-[#3366cc] dark:text-[#6b9eff] hover:bg-[#eaecf0] dark:hover:bg-[#20272e] cursor-pointer shrink-0"
        >
          اليوم
        </button>
      </div>

      {/* Month Navigator */}
      <div className="flex items-center justify-between mb-1.5">
        <button
          type="button"
          onClick={goPrevMonth}
          aria-label="الشهر السابق"
          className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#eaecf0] dark:hover:bg-[#20272e] text-[#54595d] dark:text-[#a2a9b1] cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <div className="text-center leading-tight">
          <div className="font-semibold text-[#202122] dark:text-[#eaecf0] text-[12px]">
            {monthData.gregorianHeader}
          </div>
          <div className="text-[10.5px] text-[#54595d] dark:text-[#a2a9b1]">
            {monthData.hijriRange}
          </div>
        </div>
        <button
          type="button"
          onClick={goNextMonth}
          aria-label="الشهر التالي"
          className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#eaecf0] dark:hover:bg-[#20272e] text-[#54595d] dark:text-[#a2a9b1] cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold text-[#54595d] dark:text-[#a2a9b1] mb-1">
        {ARABIC_WEEKDAY_SHORT.map((dayLabel) => (
          <div key={dayLabel} className="py-0.5">
            {dayLabel}
          </div>
        ))}
      </div>

      {/* Days Grid (Gregorian + Hijri day) */}
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {monthData.cells.map((cell, idx) =>
          cell ? (
            <button
              key={cell.gDay}
              type="button"
              onClick={() => setSelectedDate(cell.date)}
              className={`flex flex-col items-center justify-center py-0.5 rounded-[2px] leading-none transition-colors cursor-pointer ${
                cell.isSelected
                  ? 'bg-[#3366cc] text-white'
                  : cell.isToday
                  ? 'bg-[#eaf3ff] dark:bg-[#223044] text-[#3366cc] dark:text-[#6b9eff] font-bold ring-1 ring-[#3366cc]/40'
                  : 'hover:bg-[#eaecf0] dark:hover:bg-[#20272e] text-[#202122] dark:text-[#eaecf0]'
              }`}
            >
              <span className="text-[11px] font-medium tabular-nums">
                {cell.gDay}
              </span>
              <span
                className={`text-[8.5px] tabular-nums mt-0.5 ${
                  cell.isSelected
                    ? 'text-white/85'
                    : 'text-[#72777d] dark:text-[#8c9299]'
                }`}
              >
                {cell.hDay}
              </span>
            </button>
          ) : (
            <div key={`empty_${idx}`} />
          )
        )}
      </div>

      {!compact && (
        <>
          {/* Selected Date Summary: Gregorian + Hijri */}
          <div className="mt-2.5 pt-2 border-t border-[#eaecf0] dark:border-[#272c33] space-y-1 text-[11.5px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#54595d] dark:text-[#a2a9b1] shrink-0">
                الميلادي:
              </span>
              <span className="font-medium text-[#202122] dark:text-[#eaecf0] text-left">
                {selectedInfo.gregorian.formatted}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#54595d] dark:text-[#a2a9b1] shrink-0">
                الهجري:
              </span>
              <span className="font-medium text-[#202122] dark:text-[#eaecf0] text-left">
                {selectedInfo.hijri.formatted}
              </span>
            </div>
          </div>

          {/* Directly Below: Lunar & Nowruzi Kurdish Date */}
          <div className="mt-2 pt-2 border-t border-dashed border-[#c8ccd1] dark:border-[#3a3d42] space-y-1 text-[11.5px]">
            <div className="font-semibold text-[#3366cc] dark:text-[#6b9eff]">
              التاريخ القمري النوروزي
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#54595d] dark:text-[#a2a9b1] shrink-0">
                النوروزي:
              </span>
              <span className="font-semibold text-[#202122] dark:text-[#eaecf0] text-left">
                {selectedInfo.nowruzi.formatted}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#54595d] dark:text-[#a2a9b1]">
              <span>القمري ({selectedInfo.hijri.lunarPhase}):</span>
              <span>
                {selectedInfo.hijri.day} {selectedInfo.hijri.monthName} · فصل{' '}
                {selectedInfo.nowruzi.season}
              </span>
            </div>
          </div>
        </>
      )}
    </section>
  );
};
