export interface WikiSiteInfo {
  siteName: string;
  fullName: string;
  alternateName: string;
  tagline: string;
  description: string;
  language: string;
  license: string;
  licenseUrl: string;
  editorialTeam: string;
  coverage: string;
  canonicalDomain: string;
  foundedYear: string;
  contactNote: string;
  coreKeywords: string[];
}

export const WIKI_SITE_INFO: WikiSiteInfo = {
  siteName: 'ويكي فيلي',
  fullName: 'ويكي فيلي – الموسوعة الحرة للكرد الفيليين',
  alternateName: 'Wiki Feyli',
  tagline: 'الموسوعة الحرة التشاركية للتاريخ والجغرافيا والتراث والهوية الوطنية',
  description:
    'موسوعة عربية حرة تشاركية متخصصة بتوثيق تاريخ وجغرافيا وعشائر وأعلام ولغة وتراث الكرد الفيليين والهوية الوطنية العراقية الجامعة بالمصادر الموثقة والروابط المتبادلة.',
  language: 'العربية (ar-IQ) مع مصطلحات الكردية الفيلية',
  license: 'رخصة المشاع الإبداعي النسبة-الترخيص بالمثل 4.0 (CC BY-SA 4.0)',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/deed.ar',
  editorialTeam: 'هيئة تحرير ومحررو موسوعة ويكي فيلي الحرة',
  coverage:
    'التاريخ والجذور، العشائر والقبائل، الجغرافيا والمدن، اللغة واللهجة الفيلية، الشخصيات والأعلام، الثقافة والتراث، الفنون والأدب، الاقتصاد والتجارة، المجتمع والوثائق، والهوية الوطنية والمواطنة',
  canonicalDomain:
    'https://ais-pre-j5cxxkdr7urc25toj4maz2-162091148548.europe-west2.run.app',
  foundedYear: '2026',
  contactNote:
    'المحتوى متاح مجاناً للقراءة والبحث والاقتباس الأكاديمي مع ذكر اسم الموقع والرابط الرسمي للمقالة.',
  coreKeywords: [
    'ويكي فيلي',
    'موسوعة ويكي فيلي',
    'الكرد الفيليون',
    'الهوية الوطنية العراقية',
    'العشائر الكردية الفيلية',
    'تاريخ العراق',
    'اللهجة الفيلية',
    'التراث الفيلي',
    'خانقين',
    'بغداد',
    'إيلام',
    'زاغروس',
  ],
};
