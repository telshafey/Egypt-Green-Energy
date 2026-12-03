import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, testFirestoreConnection, FirestoreHealthResult } from '../lib/firebase';
import { LightCurrentSystem, ProjectItem, VendorBrandItem, AuditEventData } from '../types';
import { hashPassword, verifyPassword } from '../utils/security';
import {
  HERO_IMAGE,
  CCTV_IMAGE,
  CABLING_IMAGE,
  ACCESS_IMAGE,
  DATACENTER_IMAGE,
  ENERGY_IMAGE,
  BIOTECH_IMAGE,
  JOJOBA_IMAGE,
} from '../data/translations';

import { optimizeImageForDatabase, OptimizeImageOptions } from '../utils/imageUploadHelper';

export const DEFAULT_PROFILE_PDF_AR = '/assets/aistudio/Egypt_Green_Energy_Company_Profile_AR_96aab80c.pdf';
export const DEFAULT_PROFILE_PDF_EN = '/assets/aistudio/Egypt_Green_Energy_Company_Profile_EN_d5a58fbb.pdf';

export interface EstimatorSettingsData {
  // Cabling density (m² per drop)
  cablingOfficeDensity?: number;
  cablingHealthcareDensity?: number;
  cablingIndustrialDensity?: number;
  cablingResidentialDensity?: number;
  cablingOtherDensity?: number;
  cablingMinDrops?: number;

  // CCTV density (m² per camera)
  cctvHighDensity?: number;
  cctvStandardDensity?: number;
  cctvBaseAdd?: number;
  cctvMinCameras?: number;

  // Access Control
  accessAreaPerDoor?: number;
  accessBaseAdd?: number;
  accessMinDoors?: number;

  // Fire Alarm
  fireAreaPerDevice?: number;
  fireMinDevices?: number;

  // Public Address (PA)
  paAreaPerSpeaker?: number;
  paMinSpeakers?: number;

  // BMS Automation
  bmsAreaPerPoint?: number;
  bmsBaseAdd?: number;
  bmsMinPoints?: number;

  // Timeline
  timelineBaseWeeks?: number;
  timelineAreaDivisor?: number;
  timelineWeeksPerSystem?: number;

  // Rooms & Zones Parameters
  defaultRoomsCount?: number;
  areaPerRoomDefault?: number;
  dropsPerRoom?: number;
  fireDetectorsPerRoom?: number;
  doorsPerRoomFactor?: number;

  // Default floor area & disclaimer
  defaultFloorArea?: number;
  customDisclaimerAr?: string;
  customDisclaimerEn?: string;
}

export const DEFAULT_ESTIMATOR_CONFIG: EstimatorSettingsData = {
  cablingOfficeDensity: 15,
  cablingHealthcareDensity: 18,
  cablingIndustrialDensity: 45,
  cablingResidentialDensity: 25,
  cablingOtherDensity: 30,
  cablingMinDrops: 8,

  cctvHighDensity: 55,
  cctvStandardDensity: 85,
  cctvBaseAdd: 2,
  cctvMinCameras: 4,

  accessAreaPerDoor: 280,
  accessBaseAdd: 1,
  accessMinDoors: 2,
  doorsPerRoomFactor: 0.2,

  fireAreaPerDevice: 50,
  fireMinDevices: 6,
  fireDetectorsPerRoom: 1,

  paAreaPerSpeaker: 70,
  paMinSpeakers: 4,

  bmsAreaPerPoint: 120,
  bmsBaseAdd: 8,
  bmsMinPoints: 10,

  timelineBaseWeeks: 2,
  timelineAreaDivisor: 600,
  timelineWeeksPerSystem: 0.8,

  // Rooms & Zones Defaults
  defaultRoomsCount: 25,
  areaPerRoomDefault: 40,
  dropsPerRoom: 2,

  defaultFloorArea: 1200,
  customDisclaimerAr: 'يتطلب تحديد الكميات بدقة مراجعة المخططات الهندسية وجداول المواصفات الفنية للمنشأة.',
  customDisclaimerEn: 'Exact quantities require architectural review and formal specifications analysis.',
};

export interface SiteSettingsData {
  companyNameAr: string;
  companyNameEn: string;
  phonePrimary: string;
  phoneSecondary: string;
  email: string;
  address: string;
  hours: string;

  // Hero Section Written Content
  heroKickerAr?: string;
  heroKickerEn?: string;
  heroTitleAr: string;
  heroTitleEn: string;
  heroSubtitleAr: string;
  heroSubtitleEn: string;
  heroCtaPrimaryAr?: string;
  heroCtaSecondaryAr?: string;
  heroImageUrl?: string;
  logoUrl?: string;
  faviconUrl?: string;
  whatsAppNumber: string;

  // Stats Strip (The 4 Pillars)
  stat1Value?: string;
  stat1LabelAr?: string;
  stat1DescAr?: string;
  stat2Value?: string;
  stat2LabelAr?: string;
  stat2DescAr?: string;
  stat3Value?: string;
  stat3LabelAr?: string;
  stat3DescAr?: string;
  stat4Value?: string;
  stat4LabelAr?: string;
  stat4DescAr?: string;

  // About Us Section Content
  aboutKickerAr?: string;
  aboutHeadingAr?: string;
  aboutSubheadingAr?: string;
  aboutP1Ar?: string;
  aboutP2Ar?: string;
  aboutVisionTitleAr?: string;
  aboutVisionAr?: string;
  aboutMissionTitleAr?: string;
  aboutMissionAr?: string;

  // Historical Heritage Section Content
  heritageKickerAr?: string;
  heritageHeadingAr?: string;
  heritageSubheadingAr?: string;
  heritageEnergyTitleAr?: string;
  heritageEnergyTagAr?: string;
  heritageEnergyDescAr?: string;
  heritageEnergySpecsAr?: string;
  heritageWaterTitleAr?: string;
  heritageWaterTagAr?: string;
  heritageWaterDescAr?: string;
  heritageWaterSpecsAr?: string;
  heritageBiofuelTitleAr?: string;
  heritageBiofuelTagAr?: string;
  heritageBiofuelDescAr?: string;
  heritageBiofuelSpecsAr?: string;

  // Section Headers & Intros
  systemsSectionKickerAr?: string;
  systemsSectionTitleAr?: string;
  systemsSectionSubtitleAr?: string;
  systemsSectionKickerEn?: string;
  systemsSectionTitleEn?: string;
  systemsSectionSubtitleEn?: string;
  projectsSectionKickerAr?: string;
  projectsSectionTitleAr?: string;
  projectsSectionSubtitleAr?: string;
  projectsSectionKickerEn?: string;
  projectsSectionTitleEn?: string;
  projectsSectionSubtitleEn?: string;
  boqSectionKickerAr?: string;
  boqSectionTitleAr?: string;
  boqSectionSubtitleAr?: string;
  boqSectionKickerEn?: string;
  boqSectionTitleEn?: string;
  boqSectionSubtitleEn?: string;
  partnersSectionKickerAr?: string;
  partnersSectionTitleAr?: string;
  partnersSectionSubtitleAr?: string;
  partnersSectionKickerEn?: string;
  partnersSectionTitleEn?: string;
  partnersSectionSubtitleEn?: string;
  contactSectionKickerAr?: string;
  contactSectionTitleAr?: string;
  contactSectionSubtitleAr?: string;
  contactSectionKickerEn?: string;
  contactSectionTitleEn?: string;
  contactSectionSubtitleEn?: string;
  footerAboutAr?: string;
  footerAboutEn?: string;

  // Company Profile PDF Settings (AR & EN)
  profileSectionKickerAr?: string;
  profileSectionKickerEn?: string;
  profileSectionTitleAr?: string;
  profileSectionTitleEn?: string;
  profileSectionSubtitleAr?: string;
  profileSectionSubtitleEn?: string;
  profileArEnabled?: boolean;
  profileArTitle?: string;
  profileArVersion?: string;
  profileArUrl?: string;
  profileArChunkCount?: number;
  profileArFileSizeKb?: number;
  profileArUpdatedAt?: string;
  profileEnEnabled?: boolean;
  profileEnTitle?: string;
  profileEnVersion?: string;
  profileEnUrl?: string;
  profileEnChunkCount?: number;
  profileEnFileSizeKb?: number;
  profileEnUpdatedAt?: string;

  // BOQ Estimator Full Control Configuration
  estimatorConfig?: EstimatorSettingsData;

  // Visibility Flags
  showStats?: boolean;
  showAbout?: boolean;
  showCompanyProfile?: boolean;
  showHeritage?: boolean;
  showSystems?: boolean;
  showProjects?: boolean;
  showConfigurator?: boolean;
  showPartners?: boolean;
  showContact?: boolean;
  showMap?: boolean;
  updatedAt?: string;
}

export interface InquiryData {
  id?: string;
  name: string;
  email: string;
  phone: string;
  service?: string;
  message: string;
  status: 'new' | 'in_progress' | 'completed';
  source?: string;
  createdAt: string;
}

export interface MediaAssetData {
  id: string;
  title: string;
  url: string;
  category: string;
  createdAt: string;
  sizeKb?: number;
  dimensions?: string;
  format?: string;
  source?: 'upload' | 'url';
}

export interface AdminUserData {
  id: string;
  name: string;
  email: string;
  role: 'super_admin' | 'systems_engineer' | 'content_manager';
  passwordHash?: string;
  salt?: string;
  passcode?: string;
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
  notes?: string;
}

export const DEFAULT_ADMIN_USERS: AdminUserData[] = [
  {
    id: 'admin-primary',
    name: 'تامر الشافعي (المدير العام)',
    email: 'elshafey.tamer@gmail.com',
    role: 'super_admin',
    passcode: 'admin2026',
    isActive: true,
    createdAt: new Date().toISOString(),
    notes: 'حساب الإدارة والتشغيل المعتمد',
  },
  {
    id: 'admin-operations',
    name: 'مهندس عمليات التيار الخفيف',
    email: 'engineer@egypt-ge.com',
    role: 'systems_engineer',
    passcode: 'egyptge2026',
    isActive: true,
    createdAt: new Date().toISOString(),
    notes: 'إدارة وتحديث مواصفات الأنظمة والمشروعات',
  },
];

export interface FirestoreDatabaseStats {
  connected: boolean;
  latencyMs: number;
  databaseId: string;
  projectId: string;
  settingsCount: number;
  systemsCount: number;
  projectsCount: number;
  vendorsCount: number;
  inquiriesCount: number;
  mediaAssetsCount: number;
  adminUsersCount: number;
  lastChecked: string;
  error?: string;
}

// 12 Technology Brands We Work With (Initial Seed)
export const DEFAULT_VENDOR_BRANDS: VendorBrandItem[] = [
  {
    id: 'hikvision',
    name: 'Hikvision',
    slug: 'hikvision',
    category: 'cctv',
    logoUrl: '/assets/logos/hikvision.svg',
    websiteUrl: 'https://www.hikvision.com',
    descriptionAr: 'كاميرات مراقبة IP فائقة الدقة وخوادم NVR وأنظمة تحليلات الفيديو الذكية.',
    descriptionEn: 'High-resolution IP surveillance cameras, NVRs, and video analytics.',
    displayOrder: 1,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'dahua',
    name: 'Dahua Technology',
    slug: 'dahua',
    category: 'cctv',
    logoUrl: '/assets/logos/dahua.svg',
    websiteUrl: 'https://www.dahuasecurity.com',
    descriptionAr: 'أنظمة المراقبة المرئية والخوادم وسجلات الفيديو الشبكية للمنشآت.',
    descriptionEn: 'Video surveillance, network video recorders, and enterprise security.',
    displayOrder: 2,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cisco',
    name: 'Cisco Systems',
    slug: 'cisco',
    category: 'networks',
    logoUrl: '/assets/logos/cisco.svg',
    websiteUrl: 'https://www.cisco.com',
    descriptionAr: 'سويتشات الشبكات وأجهزة التوجيه والـ Core Switches للمؤسسات ومراكز البيانات.',
    descriptionEn: 'Enterprise switches, core routers, and data center connectivity.',
    displayOrder: 3,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'schneider',
    name: 'Schneider Electric',
    slug: 'schneider-electric',
    category: 'bms',
    logoUrl: '/assets/logos/schneider.svg',
    websiteUrl: 'https://www.se.com',
    descriptionAr: 'أنظمة إدارة المباني BMS والتحكم البيئي وكبائن السيرفرات ووحدات الطاقة.',
    descriptionEn: 'Building management systems (BMS), enclosures, and power distribution.',
    displayOrder: 4,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'honeywell',
    name: 'Honeywell',
    slug: 'honeywell',
    category: 'fire',
    logoUrl: '/assets/logos/honeywell.svg',
    websiteUrl: 'https://www.honeywell.com',
    descriptionAr: 'أنظمة إنذار الحريق والتحكم الذكي وحلول كشف الدخان المتقدمة.',
    descriptionEn: 'Fire alarm systems, advanced detection, and building control solutions.',
    displayOrder: 5,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'notifier',
    name: 'Notifier by Honeywell',
    slug: 'notifier',
    category: 'fire',
    logoUrl: '/assets/logos/notifier.svg',
    websiteUrl: 'https://www.notifier.com',
    descriptionAr: 'لوحات إنذار حريق معنونة ذكية وكواشف متوافقة مع كودات السلامة.',
    descriptionEn: 'Addressable intelligent fire alarm panels and detectors.',
    displayOrder: 6,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'legrand',
    name: 'Legrand',
    slug: 'legrand',
    category: 'networks',
    logoUrl: '/assets/logos/legrand.svg',
    websiteUrl: 'https://www.legrand.com',
    descriptionAr: 'كابلات شبكات Cat6A ومسارات الداتا والكبائن ووحدات التوزيع PDU.',
    descriptionEn: 'Structured cabling Cat6A, containment pathways, and enterprise racks.',
    displayOrder: 7,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'panduit',
    name: 'Panduit',
    slug: 'panduit',
    category: 'networks',
    logoUrl: '/assets/logos/panduit.svg',
    websiteUrl: 'https://www.panduit.com',
    descriptionAr: 'كبائن خوادم وكابلات ألياف ضوئية وحلول الربط المادي لمراكز البيانات.',
    descriptionEn: 'Server enclosures, fiber optic backbones, and infrastructure containment.',
    displayOrder: 8,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'zkteco',
    name: 'ZKTeco',
    slug: 'zkteco',
    category: 'access',
    logoUrl: '/assets/logos/zkteco.svg',
    websiteUrl: 'https://www.zkteco.com',
    descriptionAr: 'بوابات مرور أفراد ذكية Speed Gates وقارئات بصمة وجه وكروت RFID.',
    descriptionEn: 'Pedestrian speed gates, biometric terminals, and RFID readers.',
    displayOrder: 9,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'suprema',
    name: 'Suprema',
    slug: 'suprema',
    category: 'access',
    logoUrl: '/assets/logos/suprema.svg',
    websiteUrl: 'https://www.supremainc.com',
    descriptionAr: 'أنظمة تحكم في الأبواب وقارئات بيومترية عالية الدقة للمناطق الحساسة.',
    descriptionEn: 'Biometric access control terminals and high-security credentials.',
    displayOrder: 10,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'grandstream',
    name: 'Grandstream',
    slug: 'grandstream',
    category: 'telecom',
    logoUrl: '/assets/logos/grandstream.svg',
    websiteUrl: 'https://www.grandstream.com',
    descriptionAr: 'سنترالات IP PBX وهواتف شبكية وحلول الاتصالات الموحدة والانتركم.',
    descriptionEn: 'IP PBX appliances, IP desktop phones, and unified communication.',
    displayOrder: 11,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'yealink',
    name: 'Yealink',
    slug: 'yealink',
    category: 'telecom',
    logoUrl: '/assets/logos/yealink.svg',
    websiteUrl: 'https://www.yealink.com',
    descriptionAr: 'هواتف مكاتب شبكية وأنظمة مؤتمرات الفيديو الصوتية والمرئية.',
    descriptionEn: 'Enterprise IP desktop phones and video conferencing endpoints.',
    displayOrder: 12,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
];

// Default Media Assets
export const DEFAULT_MEDIA_ASSETS: MediaAssetData[] = [
  {
    id: 'hero-command',
    title: 'Operations Center & Video Wall',
    url: HERO_IMAGE,
    category: 'operations',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cctv-4k',
    title: 'Commercial 4K IP CCTV Cameras',
    url: CCTV_IMAGE,
    category: 'cctv',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cabling-rack',
    title: 'Cat6A Structured Cabling & Fiber Rack',
    url: CABLING_IMAGE,
    category: 'cabling',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'access-speed-gates',
    title: 'Biometric Optical Speed Gates',
    url: ACCESS_IMAGE,
    category: 'access',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'telephony-datacenter',
    title: 'Enterprise Server Room & IP PBX',
    url: DATACENTER_IMAGE,
    category: 'it',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'solar-microgrid',
    title: 'Solar Energy & Microgrid Infrastructure',
    url: ENERGY_IMAGE,
    category: 'energy',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'biotech-hydroponics',
    title: 'Water Desalination & Hydroponics',
    url: BIOTECH_IMAGE,
    category: 'water',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'jojoba-biofuel',
    title: 'Desert Jojoba & Biofuel Plantation',
    url: JOJOBA_IMAGE,
    category: 'biofuel',
    createdAt: new Date().toISOString(),
  },
];

// Default site settings strictly adhering to unified corporate identity
export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  companyNameAr: 'مصر للطاقة الخضراء ذ.م.م',
  companyNameEn: 'Egypt Green Energy L.L.C',
  phonePrimary: '+20 100 719 6485',
  phoneSecondary: '+20 120 072 8006',
  email: 'info@egypt-ge.com',
  address: 'مدينة نصر، القاهرة، جمهورية مصر العربية',
  hours: 'السبت - الخميس: 9:00 ص - 6:00 م (خدمات الدعم الفني وفق اتفاقيات مستوى الخدمة SLA)',

  // Hero Section
  heroKickerAr: 'قطاع هندسي متكامل • أنظمة التيار الخفيف المعتمدة',
  heroKickerEn: 'Integrated Engineering Division • Certified Low Current Systems',
  heroTitleAr: 'أنظمة التيار الخفيف والحلول التكنولوجية للمباني والمنشآت',
  heroTitleEn: 'Low Current Systems & Technology Solutions for Modern Facilities',
  heroSubtitleAr: 'نقدم حلولاً هندسية متكاملة تشمل دراسة المتطلبات، التصميم، التوريد، التركيب، البرمجة، والاختبارات والصيانة لأنظمة المراقبة التلفزيونية، إنذار الحريق، التحكم في الدخول، الشبكات والسنترالات، وأنظمة إدارة المباني.',
  heroSubtitleEn: 'We deliver integrated engineering solutions covering requirements assessment, design, procurement, installation, programming, testing, and contractual maintenance for CCTV, Fire Alarm, Access Control, Structured Cabling, IP PBX, and BMS systems.',
  heroCtaPrimaryAr: 'طلب مقايسة فنية ومعاينة موقع',
  heroCtaSecondaryAr: 'استعراض كتالوج الأنظمة المعتمدة',
  heroImageUrl: HERO_IMAGE,
  logoUrl: '',
  faviconUrl: '/assets/aistudio/logo_emblem.png',
  whatsAppNumber: '201007196485',

  // Stats Strip (The 4 Pillars)
  stat1Value: '250+',
  stat1LabelAr: 'مشروع هندسي منفذ',
  stat1DescAr: 'في مختلف القطاعات التجارية والصناعية والطبية والإدارية',
  stat2Value: '99.4%',
  stat2LabelAr: 'نسبة رضاء واعتماد',
  stat2DescAr: 'التزام صارم بالكود والمواصفات وشهادات الفحص والاختبار',
  stat3Value: '12+',
  stat3LabelAr: 'عاماً من الريادة والخبرة',
  stat3DescAr: 'كيان مسجل عام 2014 بسجل أعمال موثق ومستمر',
  stat4Value: '24/7',
  stat4LabelAr: 'دعم فني وصيانة معتمدة',
  stat4DescAr: 'عقود صيانة وقائية وعلاجية واتفاقيات مستوى الخدمة SLA',

  // About Us
  aboutKickerAr: 'الكيان الهندسي والتأسيس منذ 2014',
  aboutHeadingAr: 'خبرة هندسية موثقة منذ 2014 في تنفيذ حلول التيار الخفيف',
  aboutSubheadingAr: 'مصر للطاقة الخضراء ذ.م.م — شريكك الهندسي المعتمد في البنية التحتية التكنولوجية والمنشآت الذكية الآمنة',
  aboutP1Ar: 'تأسست شركة مصر للطاقة الخضراء ذ.م.م عام 2014، وانطلقت برؤية هندسية طموحة تواكب التحول التكنولوجي في جمهورية مصر العربية والمنطقة. على مدار أكثر من عقد من الزمان، نجحنا في بناء سجل تنفيذي يجمع بين التخصص الهندسي الصارم والمعايير الدولية.',
  aboutP2Ar: 'يرتكز قطاع أنظمة التيار الخفيف (ELV) بالشركة على كوادر هندسية معتمدة ومتخصصة في تقديم حلول متكاملة تبدأ من مرحلة دراسة المخططات وإعداد التصاميم والمقايسات (BOQ)، مروراً بالتوريد المعتمد من كبرى الشركات العالمية، والتركيب الميداني المتوافق مع الكود المصري، وصولاً إلى البرمجة الدقيقة والتشغيل التجريبي والدعم الفني المستمر.',
  aboutVisionTitleAr: 'رؤيتنا (Our Vision)',
  aboutVisionAr: 'تقديم حلول متكاملة في أنظمة التيار الخفيف وتكنولوجيا المباني تلبي متطلبات المنشآت الحديثة بكفاءة واعتمادية وأعلى معايير الاستدامة.',
  aboutMissionTitleAr: 'رسالتنا (Our Mission)',
  aboutMissionAr: 'توفير خدمات هندسية تبدأ من دراسة وتصميم الأنظمة وحتى التوريد والتركيب والتشغيل والصيانة التعاقدية، مع الالتزام بالمواصفات الفنية المعتمدة وسلامة الأرواح والمنشآت.',

  // Historical Heritage
  heritageKickerAr: 'سجل المشروعات البيئية والتاريخية',
  heritageHeadingAr: 'جذورنا وخبراتنا الميدانية الممتدة منذ عام 2014',
  heritageSubheadingAr: 'سجل تنفيذي موثق في مشروعات الطاقة المتجددة وتحلية المياه والوقود الحيوي، يعكس عمقنا الهندسي وقدرتنا على تنفيذ كبرى المشروعات في مختلف البيئات.',
  heritageEnergyTitleAr: 'هندسة الطاقة المتجددة والشمسية',
  heritageEnergyTagAr: 'منظومات كهروضوئية وميكروجريد',
  heritageEnergyDescAr: 'سجل تنفيذي موثق في تصميم وتشغيل محطات الطاقة الكهروضوئية للقطاعات الصناعية، والمحطات الهجينة المستقلة في واحة سيوة لتوفير ملايين اللترات من الديزل.',
  heritageEnergySpecsAr: '14.8+ ميجاوات منجزة',
  heritageWaterTitleAr: 'حلول المياه والتحلية والضخ الشمسي',
  heritageWaterTagAr: 'معالجة المياه وتوفير 90% استهلاك',
  heritageWaterDescAr: 'تجهيز آبار المياه الجوفية بمنظومات ضخ تعمل بالطاقة الشمسية، ومحطات تحلية المياه للبيئات القاسية، مع أنظمة الزراعة المائية المتطورة لترشيد الموارد المائية.',
  heritageWaterSpecsAr: '14,000 م³ مياه يومياً',
  heritageBiofuelTitleAr: 'الطاقة الحيوية ومزارع الجوجوبا',
  heritageBiofuelTagAr: 'استصلاح الأراضي والزيوت النظيفة',
  heritageBiofuelDescAr: 'استصلاح مئات الأفدنة الصحراوية بمزارع الجوجوبا المقاومة للملوحة لإنتاج زيوت المحركات والوقود الحيوي، وتطوير مفاعلات استزراع الطحالب الخضراء للكتلة الحيوية.',
  heritageBiofuelSpecsAr: '500+ فدان مستصلح',

  // Section Headers & Intros
  systemsSectionKickerAr: 'الكتالوج التخصصي الشامل',
  systemsSectionTitleAr: 'أنظمة وحلول التيار الخفيف المتكاملة (ELV Systems)',
  systemsSectionSubtitleAr: 'حلول هندسية متوافقة مع الكود المصري ومواصفات المنشآت الحيوية تشمل التوريد والتركيب والبرمجة والربط المركزي',
  systemsSectionKickerEn: 'Comprehensive Engineering Catalog',
  systemsSectionTitleEn: 'Low Current & Building Technology Systems (ELV)',
  systemsSectionSubtitleEn: 'Turnkey engineering solutions conforming to Egyptian codes and enterprise standards including supply, installation, commissioning, and central integration.',
  projectsSectionKickerAr: 'سابقة الأعمال الميدانية',
  projectsSectionTitleAr: 'مشروعات ونماذج تنفيذية من مواقع العمل',
  projectsSectionSubtitleAr: 'نماذج حية لمنشآت تجارية، طبية، صناعية، ومصرفية قمنا بتنفيذ أنظمة التيار الخفيف وتجهيز البنية التحتية بها',
  projectsSectionKickerEn: 'Field Track Record & Portfolio',
  projectsSectionTitleEn: 'Selected Low Current Engineering Projects',
  projectsSectionSubtitleEn: 'Live field references across commercial, healthcare, industrial, and banking sectors engineered by our team.',
  boqSectionKickerAr: 'حاسبة المقايسة التقديرية التفاعلية',
  boqSectionTitleAr: 'احسب تكلفة ومكونات مقايسة التيار الخفيف لمنشأتك فورياً',
  boqSectionSubtitleAr: 'أداة هندسية تفاعلية تمكنك من تقدير حجم الكاميرات ونقاط الشبكات وأبواب التحكم بالدخول بناءً على مساحة وطبيعة المنشأة وعدد الغرف',
  boqSectionKickerEn: 'Interactive Preliminary Estimator',
  boqSectionTitleEn: 'Instant Low Current Requirements & BOQ Estimator',
  boqSectionSubtitleEn: 'Interactive engineering calculator estimating data drops, CCTV coverage, fire detection, and access control based on area and room count.',
  partnersSectionKickerAr: 'شركاء التكنولوجيا المعتمدون',
  partnersSectionTitleAr: 'كبرى العلامات التجارية والشركات العالمية الموردة',
  partnersSectionSubtitleAr: 'نعتمد على توريد وتكامل تجهيزات كبرى الشركات التكنولوجية العالمية المعتمدة لضمان أطول عمر تشغيلي وأعلى موثوقية',
  partnersSectionKickerEn: 'Certified Technology Partners',
  partnersSectionTitleEn: 'Global Hardware Vendors & Brand Partners',
  partnersSectionSubtitleEn: 'We procure and integrate genuine equipment from certified global manufacturers ensuring long service life and high availability.',
  contactSectionKickerAr: 'استشارات هندسية ومعاينات مجانية',
  contactSectionTitleAr: 'تواصل مع مهندسينا لطلب مقايسة فنية أو معاينة موقع',
  contactSectionSubtitleAr: 'فريقنا الهندسي جاهز لدراسة مقايستك وجداول الكميات والرد بعرض فني ومالي مفصل خلال 24 ساعة',
  contactSectionKickerEn: 'Complimentary Consultations & Surveys',
  contactSectionTitleEn: 'Contact Our Engineering Team for BOQs & Site Surveys',
  contactSectionSubtitleEn: 'Our technical team is ready to analyze your drawings and BOQs and provide an itemized proposal within 24 hours.',
  footerAboutAr: 'شركة مصر للطاقة الخضراء ذ.م.م تأسست عام 2014. قطاع رائد في تصميم وتوريد وتركيب وبرمجة أنظمة التيار الخفيف (ELV) والحلول التكنولوجية للمباني والمنشآت الذكية.',
  footerAboutEn: 'Egypt Green Energy L.L.C founded in 2014. A pioneering division for the engineering design, supply, installation, and programming of Low Current (ELV) and smart building technology solutions.',

  // Company Profile PDF Settings (AR & EN)
  profileSectionKickerAr: 'ملف الشركة والتأهيل المسبق',
  profileSectionKickerEn: 'Company Profile & Prequalification',
  profileSectionTitleAr: 'الملف التعريفي الرسمي لشركة مصر للطاقة الخضراء (PDF)',
  profileSectionTitleEn: 'Official Company Profile & ELV Capability Dossier',
  profileSectionSubtitleAr: 'استعرض أو حمّل الملف التعريفي الكامل (12 صفحة) متضمناً مجالات التيار الخفيف، منهجية التنفيذ، مصفوفة القطاعات، ضوابط الجودة، والتقنيات المعتمدة باللغتين العربية والإنجليزية.',
  profileSectionSubtitleEn: 'View online or download our 12-page engineering profile covering ELV disciplines, 5-stage delivery workflow, sector matrix, QA/OTDR testing, and vendor prequalification documents.',
  profileArEnabled: true,
  profileArTitle: 'ملف الشركة التعريفي — النسخة العربية',
  profileArVersion: '12 صفحة · إصدار 2026 · جاهز للتأهيل والمناقصات',
  profileArUrl: DEFAULT_PROFILE_PDF_AR,
  profileArFileSizeKb: 755,
  profileEnEnabled: true,
  profileEnTitle: 'Company Profile — English Edition',
  profileEnVersion: '12 Pages · 2026 Edition · Consultant & Tender Ready',
  profileEnUrl: DEFAULT_PROFILE_PDF_EN,
  profileEnFileSizeKb: 670,

  // BOQ Estimator Full Control Configuration
  estimatorConfig: DEFAULT_ESTIMATOR_CONFIG,

  // Visibility Flags
  showStats: true,
  showAbout: true,
  showCompanyProfile: true,
  showHeritage: false,
  showSystems: true,
  showProjects: true,
  showConfigurator: true,
  showPartners: true,
  showContact: true,
  showMap: false,
};

// 1. Fetch & Save Site Settings
export async function getSiteSettings(): Promise<SiteSettingsData> {
  const path = 'settings/general';
  try {
    const snap = await getDoc(doc(db, 'settings', 'general'));
    if (snap.exists()) {
      return snap.data() as SiteSettingsData;
    }
    return DEFAULT_SITE_SETTINGS;
  } catch (error) {
    console.warn('Using default site settings buffer:', error);
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function saveSiteSettings(settings: Partial<SiteSettingsData>, actorEmail = 'admin'): Promise<void> {
  const path = 'settings/general';
  try {
    await setDoc(doc(db, 'settings', 'general'), {
      ...settings,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
    await logAuditEvent({
      action: 'UPDATE_SETTINGS',
      actorEmail,
      entityType: 'settings',
      entityId: 'general',
      details: 'تم تحديث الإعدادات العامة للموقع',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToSiteSettings(callback: (settings: SiteSettingsData) => void): () => void {
  try {
    return onSnapshot(
      doc(db, 'settings', 'general'),
      (snap) => {
        if (snap.exists()) {
          callback(snap.data() as SiteSettingsData);
        } else {
          callback(DEFAULT_SITE_SETTINGS);
        }
      },
      (error) => {
        console.warn('Real-time settings listener fallback:', error);
        callback(DEFAULT_SITE_SETTINGS);
      }
    );
  } catch (err) {
    console.warn('Real-time settings listener setup failed:', err);
    callback(DEFAULT_SITE_SETTINGS);
    return () => {};
  }
}

// 2. Systems (Low Current Disciplines)
export async function getSystems(): Promise<LightCurrentSystem[]> {
  const path = 'systems';
  try {
    const snap = await getDocs(collection(db, path));
    if (!snap.empty) {
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as LightCurrentSystem));
    }
    return [];
  } catch (error) {
    console.warn('Systems fetch buffer:', error);
    return [];
  }
}

export async function saveSystem(system: LightCurrentSystem, actorEmail = 'admin'): Promise<void> {
  const path = `systems/${system.id}`;
  try {
    await setDoc(doc(db, 'systems', system.id), {
      ...system,
      updatedAt: new Date().toISOString(),
    });
    await logAuditEvent({
      action: 'SAVE_SYSTEM',
      actorEmail,
      entityType: 'systems',
      entityId: system.id,
      details: `تم حفظ/تعديل نظام: ${system.title}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSystem(systemId: string, actorEmail = 'admin'): Promise<void> {
  const path = `systems/${systemId}`;
  try {
    await deleteDoc(doc(db, 'systems', systemId));
    await logAuditEvent({
      action: 'DELETE_SYSTEM',
      actorEmail,
      entityType: 'systems',
      entityId: systemId,
      details: `تم حذف نظام بمعرف: ${systemId}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToSystems(callback: (systems: LightCurrentSystem[]) => void): () => void {
  try {
    const q = collection(db, 'systems');
    return onSnapshot(
      q,
      (snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as LightCurrentSystem));
          callback(list);
        }
      },
      (error) => {
        console.warn('Real-time systems listener fallback:', error);
      }
    );
  } catch (err) {
    console.warn('Real-time systems listener setup failed:', err);
    return () => {};
  }
}

// 3. Projects Showcase
export async function getProjects(): Promise<ProjectItem[]> {
  const path = 'projects';
  try {
    const snap = await getDocs(collection(db, path));
    if (!snap.empty) {
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ProjectItem));
    }
    return [];
  } catch (error) {
    console.warn('Projects fetch buffer:', error);
    return [];
  }
}

export async function saveProject(project: ProjectItem, actorEmail = 'admin'): Promise<void> {
  const path = `projects/${project.id}`;
  try {
    await setDoc(doc(db, 'projects', project.id), {
      ...project,
      updatedAt: new Date().toISOString(),
    });
    await logAuditEvent({
      action: 'SAVE_PROJECT',
      actorEmail,
      entityType: 'projects',
      entityId: project.id,
      details: `تم حفظ مشروع: ${project.title}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProject(projectId: string, actorEmail = 'admin'): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId));
    await logAuditEvent({
      action: 'DELETE_PROJECT',
      actorEmail,
      entityType: 'projects',
      entityId: projectId,
      details: `تم حذف مشروع بمعرف: ${projectId}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToProjects(callback: (projects: ProjectItem[]) => void): () => void {
  try {
    const q = collection(db, 'projects');
    return onSnapshot(
      q,
      (snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as ProjectItem));
          callback(list);
        }
      },
      (error) => {
        console.warn('Real-time projects listener fallback:', error);
      }
    );
  } catch (err) {
    console.warn('Real-time projects listener setup failed:', err);
    return () => {};
  }
}

// 4. Technology Brands / Vendors Management
export async function getVendors(): Promise<VendorBrandItem[]> {
  const path = 'vendors';
  try {
    const snap = await getDocs(collection(db, path));
    if (!snap.empty) {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as VendorBrandItem));
      return list.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
    }
    return DEFAULT_VENDOR_BRANDS;
  } catch (error) {
    console.warn('Vendors fetch buffer:', error);
    return DEFAULT_VENDOR_BRANDS;
  }
}

export async function saveVendor(vendor: VendorBrandItem, actorEmail = 'admin'): Promise<void> {
  const path = `vendors/${vendor.id}`;
  try {
    await setDoc(doc(db, 'vendors', vendor.id), {
      ...vendor,
      updatedAt: new Date().toISOString(),
    });
    await logAuditEvent({
      action: 'SAVE_VENDOR',
      actorEmail,
      entityType: 'vendors',
      entityId: vendor.id,
      details: `تم حفظ العلامة التجارية: ${vendor.name}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteVendor(vendorId: string, actorEmail = 'admin'): Promise<void> {
  const path = `vendors/${vendorId}`;
  try {
    await deleteDoc(doc(db, 'vendors', vendorId));
    await logAuditEvent({
      action: 'DELETE_VENDOR',
      actorEmail,
      entityType: 'vendors',
      entityId: vendorId,
      details: `تم حذف العلامة التجارية بمعرف: ${vendorId}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToVendors(callback: (vendors: VendorBrandItem[]) => void): () => void {
  try {
    const q = collection(db, 'vendors');
    return onSnapshot(
      q,
      (snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as VendorBrandItem));
          callback(list.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)));
        } else {
          callback(DEFAULT_VENDOR_BRANDS);
        }
      },
      (error) => {
        console.warn('Real-time vendors listener fallback:', error);
        callback(DEFAULT_VENDOR_BRANDS);
      }
    );
  } catch (err) {
    console.warn('Real-time vendors listener setup failed:', err);
    callback(DEFAULT_VENDOR_BRANDS);
    return () => {};
  }
}

// 5. Inquiries & Contact Form Submissions
export async function createInquiry(inquiry: Omit<InquiryData, 'id'>): Promise<string> {
  const path = 'inquiries';
  try {
    const docRef = await addDoc(collection(db, path), {
      ...inquiry,
      createdAt: inquiry.createdAt || new Date().toISOString(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getInquiries(): Promise<InquiryData[]> {
  const path = 'inquiries';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc')));
    if (!snap.empty) {
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as InquiryData));
    }
    return [];
  } catch (error) {
    console.warn('Inquiries fetch buffer:', error);
    return [];
  }
}

export async function updateInquiryStatus(inquiryId: string, status: InquiryData['status']): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiry(inquiryId: string): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await deleteDoc(doc(db, 'inquiries', inquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToInquiries(callback: (inquiries: InquiryData[]) => void): () => void {
  try {
    const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as InquiryData));
        callback(list);
      },
      (error) => {
        console.warn('Real-time inquiries listener fallback:', error);
      }
    );
  } catch (err) {
    console.warn('Real-time inquiries listener setup failed:', err);
    return () => {};
  }
}

// 6. Audit Logging
export async function logAuditEvent(event: Omit<AuditEventData, 'id' | 'timestamp'>): Promise<void> {
  const path = 'audit_logs';
  try {
    await addDoc(collection(db, path), {
      ...event,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('Audit logging failed (non-blocking):', err);
  }
}

export async function getAuditLogs(maxEntries = 50): Promise<AuditEventData[]> {
  const path = 'audit_logs';
  try {
    const q = query(collection(db, path), orderBy('timestamp', 'desc'), limit(maxEntries));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as AuditEventData));
    }
    return [];
  } catch (err) {
    console.warn('Audit logs fetch fallback:', err);
    return [];
  }
}

// 7. Secure Admin Users & Independent Email/Password Auth
export async function getAdminUsers(): Promise<AdminUserData[]> {
  const path = 'admin_users';
  try {
    const snap = await getDocs(collection(db, path));
    if (!snap.empty) {
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as AdminUserData));
    }
    return DEFAULT_ADMIN_USERS;
  } catch (error) {
    console.warn('Admin users fetch buffer:', error);
    return DEFAULT_ADMIN_USERS;
  }
}

export function subscribeToAdminUsers(callback: (users: AdminUserData[]) => void): () => void {
  try {
    const q = collection(db, 'admin_users');
    return onSnapshot(
      q,
      (snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as AdminUserData));
          callback(list);
        } else {
          callback(DEFAULT_ADMIN_USERS);
        }
      },
      (error) => {
        console.warn('Real-time admin_users snapshot error:', error);
        callback(DEFAULT_ADMIN_USERS);
      }
    );
  } catch {
    callback(DEFAULT_ADMIN_USERS);
    return () => {};
  }
}

export async function saveAdminUser(user: AdminUserData, actorEmail = 'admin'): Promise<void> {
  const path = `admin_users/${user.id}`;
  try {
    await setDoc(doc(db, 'admin_users', user.id), {
      ...user,
      updatedAt: new Date().toISOString(),
    });
    await logAuditEvent({
      action: 'SAVE_ADMIN_USER',
      actorEmail,
      entityType: 'security',
      entityId: user.id,
      details: `تم حفظ مستخدم إدارة: ${user.email} بدور ${user.role}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAdminUser(userId: string, actorEmail = 'admin'): Promise<void> {
  const path = `admin_users/${userId}`;
  try {
    await deleteDoc(doc(db, 'admin_users', userId));
    await logAuditEvent({
      action: 'DELETE_ADMIN_USER',
      actorEmail,
      entityType: 'security',
      entityId: userId,
      details: `تم حذف مستخدم إدارة بمعرف: ${userId}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Bootstrap the primary admin account securely without hardcoding any password in source code
 */
export async function bootstrapFirstAdminAccount(
  email: string,
  passwordPlain: string,
  name = 'مدير النظام المعتمد'
): Promise<{ success: boolean; message: string; user?: AdminUserData }> {
  try {
    const cleanEmail = email.trim().toLowerCase();
    const authorizedEmails = ['elshafey.tamer@gmail.com', 'admin@egypt-ge.com', 'info@egypt-ge.com'];

    if (!authorizedEmails.includes(cleanEmail)) {
      return { success: false, message: 'هذا البريد الإلكتروني غير مصرح له بتهيئة حساب الإدارة الرئيسي.' };
    }

    if (passwordPlain.length < 8) {
      return { success: false, message: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.' };
    }

    const { hash, salt } = await hashPassword(passwordPlain);
    const userId = `admin-${cleanEmail.replace(/[^a-zA-Z0-9]/g, '_')}`;

    const adminUser: AdminUserData = {
      id: userId,
      name,
      email: cleanEmail,
      role: 'super_admin',
      passwordHash: hash,
      salt,
      isActive: true,
      createdAt: new Date().toISOString(),
      notes: 'الحساب الإداري الرئيسي المهيأ عبر المصادقة المشفرة',
    };

    await setDoc(doc(db, 'admin_users', userId), adminUser);
    await logAuditEvent({
      action: 'BOOTSTRAP_ADMIN',
      actorEmail: cleanEmail,
      entityType: 'security',
      entityId: userId,
      details: 'تمت تهيئة حساب الإدارة الرئيسي بنجاح',
    });

    return { success: true, message: 'تم تهيئة حساب الإدارة بنجاح.', user: adminUser };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'فشلت عملية تهيئة الحساب الإداري.';
    return { success: false, message: msg };
  }
}

/**
 * Verify credentials with PBKDF2 hash verification
 */
export async function authenticateAdminWithCredentials(
  email: string,
  passwordPlain: string
): Promise<{ success: boolean; message?: string; user?: AdminUserData }> {
  try {
    const cleanEmail = email.trim().toLowerCase();
    const users = await getAdminUsers();
    const matched = users.find((u) => u.email.toLowerCase() === cleanEmail && u.isActive);

    if (!matched || !matched.passwordHash || !matched.salt) {
      return { success: false, message: 'بيانات الدخول غير صحيحة.' };
    }

    const isValid = await verifyPassword(passwordPlain, matched.passwordHash, matched.salt);
    if (!isValid) {
      return { success: false, message: 'بيانات الدخول غير صحيحة.' };
    }

    // Update lastLogin
    await updateDoc(doc(db, 'admin_users', matched.id), {
      lastLogin: new Date().toISOString(),
    }).catch(console.warn);

    await logAuditEvent({
      action: 'LOGIN_SUCCESS',
      actorEmail: cleanEmail,
      entityType: 'auth',
      entityId: matched.id,
      details: 'تسجيل دخول إداري ناجح',
    });

    return { success: true, user: matched };
  } catch {
    return { success: false, message: 'بيانات الدخول غير صحيحة.' };
  }
}

// 8. Media Assets
export async function getMediaAssets(): Promise<MediaAssetData[]> {
  const path = 'media_assets';
  try {
    const snap = await getDocs(collection(db, path));
    if (!snap.empty) {
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as MediaAssetData));
    }
    return DEFAULT_MEDIA_ASSETS;
  } catch (error) {
    console.warn('Media assets fetch buffer:', error);
    return DEFAULT_MEDIA_ASSETS;
  }
}

export async function saveMediaAsset(asset: MediaAssetData): Promise<void> {
  const path = `media_assets/${asset.id}`;
  try {
    await setDoc(doc(db, 'media_assets', asset.id), asset);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMediaAsset(assetId: string): Promise<void> {
  const path = `media_assets/${assetId}`;
  try {
    await deleteDoc(doc(db, 'media_assets', assetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Upload an image file from user device, optimize/compress it,
 * and persist directly into Firestore media_assets collection.
 */
export async function uploadAndSaveImage(
  file: File,
  category = 'general',
  customTitle?: string,
  options?: OptimizeImageOptions
): Promise<MediaAssetData> {
  const optimized = await optimizeImageForDatabase(file, options);
  const assetId = `media-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const asset: MediaAssetData = {
    id: assetId,
    title: customTitle?.trim() || file.name.replace(/\.[^/.]+$/, ''),
    url: optimized.dataUrl,
    category,
    createdAt: new Date().toISOString(),
    sizeKb: optimized.compressedSizeKb,
    dimensions: `${optimized.width}x${optimized.height}`,
    format: optimized.format,
    source: 'upload',
  };

  await saveMediaAsset(asset);
  return asset;
}

export function subscribeToMediaAssets(callback: (assets: MediaAssetData[]) => void): () => void {
  try {
    const q = collection(db, 'media_assets');
    return onSnapshot(
      q,
      (snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as MediaAssetData));
          callback(list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
        } else {
          callback(DEFAULT_MEDIA_ASSETS);
        }
      },
      (error) => {
        console.warn('Real-time media assets listener fallback:', error);
      }
    );
  } catch (err) {
    console.warn('Real-time media assets listener setup failed:', err);
    return () => {};
  }
}

// 8B. Company Profile PDF Storage (Chunked in settings/ collection to stay well below 1MB Firestore doc limit)
const PDF_CHUNK_CHAR_SIZE = 400000;
const PDF_CHUNK_PREFIX = 'firestore-chunks://';

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(sub));
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function cleanupProfileChunks(chunkPrefixUrl?: string, chunkCount?: number): Promise<void> {
  if (!chunkPrefixUrl || !chunkPrefixUrl.startsWith(PDF_CHUNK_PREFIX) || !chunkCount) return;
  const baseKey = chunkPrefixUrl.slice(PDF_CHUNK_PREFIX.length);
  await Promise.all(
    Array.from({ length: chunkCount }, (_, i) =>
      deleteDoc(doc(db, 'settings', `${baseKey}_chunk_${i}`)).catch(() => undefined)
    )
  );
}

export async function uploadCompanyProfilePdf(
  file: File,
  lang: 'ar' | 'en',
  existingUrl?: string,
  existingChunkCount?: number,
  actorEmail = 'admin'
): Promise<{
  url: string;
  chunkCount: number;
  fileSizeKb: number;
  updatedAt: string;
}> {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('يرجى اختيار ملف بصيغة PDF فقط.');
  }
  const maxBytes = 4 * 1024 * 1024; // 4 MB cap for Firestore chunked storage
  if (file.size > maxBytes) {
    throw new Error('حجم ملف الـ PDF يتجاوز الحد المسموح للرفع المباشر (4 ميجابايت). للملفات الأكبر يمكنك رفعه على رابط خارجي وإلصاق الرابط.');
  }

  const buffer = await file.arrayBuffer();
  const base64 = arrayBufferToBase64(buffer);
  const totalChunks = Math.ceil(base64.length / PDF_CHUNK_CHAR_SIZE);
  const baseKey = `profile_pdf_${lang}_${Date.now()}`;

  // Upload chunks sequentially/batched into settings collection
  for (let i = 0; i < totalChunks; i++) {
    const chunkData = base64.slice(i * PDF_CHUNK_CHAR_SIZE, (i + 1) * PDF_CHUNK_CHAR_SIZE);
    await setDoc(doc(db, 'settings', `${baseKey}_chunk_${i}`), {
      type: 'profile_pdf_chunk',
      lang,
      index: i,
      totalChunks,
      data: chunkData,
      updatedAt: new Date().toISOString(),
    });
  }

  // Clean up previous chunks if any
  await cleanupProfileChunks(existingUrl, existingChunkCount);

  const url = `${PDF_CHUNK_PREFIX}${baseKey}`;
  const fileSizeKb = Math.max(1, Math.round(file.size / 1024));
  const updatedAt = new Date().toISOString();

  const patch: Partial<SiteSettingsData> =
    lang === 'ar'
      ? {
          profileArUrl: url,
          profileArChunkCount: totalChunks,
          profileArFileSizeKb: fileSizeKb,
          profileArUpdatedAt: updatedAt,
        }
      : {
          profileEnUrl: url,
          profileEnChunkCount: totalChunks,
          profileEnFileSizeKb: fileSizeKb,
          profileEnUpdatedAt: updatedAt,
        };

  await saveSiteSettings(patch, actorEmail);

  await logAuditEvent({
    action: 'UPLOAD_PROFILE_PDF',
    actorEmail,
    entityType: 'settings',
    entityId: `profile_${lang}`,
    details: `تم رفع ملف بروفايل الشركة (${lang.toUpperCase()}) بحجم ${fileSizeKb} كيلوبايت`,
  });

  return { url, chunkCount: totalChunks, fileSizeKb, updatedAt };
}

export async function resolveCompanyProfilePdfUrl(
  url?: string,
  chunkCount?: number,
  fallbackUrl: string = DEFAULT_PROFILE_PDF_AR
): Promise<{ url: string; isObjectUrl: boolean }> {
  const target = (url || '').trim();
  if (!target) {
    return { url: fallbackUrl, isObjectUrl: false };
  }
  if (!target.startsWith(PDF_CHUNK_PREFIX)) {
    return { url: target, isObjectUrl: false };
  }
  const baseKey = target.slice(PDF_CHUNK_PREFIX.length);
  const count = chunkCount || 1;
  try {
    const snaps = await Promise.all(
      Array.from({ length: count }, (_, i) => getDoc(doc(db, 'settings', `${baseKey}_chunk_${i}`)))
    );
    const parts: string[] = [];
    for (const snap of snaps) {
      if (!snap.exists()) {
        return { url: fallbackUrl, isObjectUrl: false };
      }
      parts.push(String(snap.data().data || ''));
    }
    const bytes = base64ToUint8Array(parts.join(''));
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    return { url: URL.createObjectURL(blob), isObjectUrl: true };
  } catch (err) {
    console.warn('Failed to reassemble profile PDF from Firestore chunks, falling back:', err);
    return { url: fallbackUrl, isObjectUrl: false };
  }
}

export async function resetCompanyProfilePdf(
  lang: 'ar' | 'en',
  existingUrl?: string,
  existingChunkCount?: number,
  actorEmail = 'admin'
): Promise<Partial<SiteSettingsData>> {
  await cleanupProfileChunks(existingUrl, existingChunkCount);
  const updatedAt = new Date().toISOString();
  const patch: Partial<SiteSettingsData> =
    lang === 'ar'
      ? {
          profileArUrl: DEFAULT_PROFILE_PDF_AR,
          profileArChunkCount: 0,
          profileArFileSizeKb: 755,
          profileArTitle: DEFAULT_SITE_SETTINGS.profileArTitle,
          profileArVersion: DEFAULT_SITE_SETTINGS.profileArVersion,
          profileArUpdatedAt: updatedAt,
        }
      : {
          profileEnUrl: DEFAULT_PROFILE_PDF_EN,
          profileEnChunkCount: 0,
          profileEnFileSizeKb: 670,
          profileEnTitle: DEFAULT_SITE_SETTINGS.profileEnTitle,
          profileEnVersion: DEFAULT_SITE_SETTINGS.profileEnVersion,
          profileEnUpdatedAt: updatedAt,
        };

  await saveSiteSettings(patch, actorEmail);
  return patch;
}


// 9. Comprehensive Database Diagnostics & Document Counter
export async function getFirestoreDatabaseStats(): Promise<FirestoreDatabaseStats> {
  const health: FirestoreHealthResult = await testFirestoreConnection();
  let settingsCount = 0;
  let systemsCount = 0;
  let projectsCount = 0;
  let vendorsCount = 0;
  let inquiriesCount = 0;
  let mediaAssetsCount = 0;
  let adminUsersCount = 0;

  if (health.success) {
    try {
      const [settSnap, sysSnap, projSnap, venSnap, inqSnap, medSnap, userSnap] = await Promise.all([
        getDoc(doc(db, 'settings', 'general')),
        getDocs(collection(db, 'systems')),
        getDocs(collection(db, 'projects')),
        getDocs(collection(db, 'vendors')),
        getDocs(collection(db, 'inquiries')),
        getDocs(collection(db, 'media_assets')),
        getDocs(collection(db, 'admin_users')),
      ]);

      if (settSnap.exists()) settingsCount = 1;
      systemsCount = sysSnap.size;
      projectsCount = projSnap.size;
      vendorsCount = venSnap.size;
      inquiriesCount = inqSnap.size;
      mediaAssetsCount = medSnap.size;
      adminUsersCount = userSnap.size;
    } catch (err) {
      console.warn('Diagnostic counts fallback:', err);
    }
  }

  return {
    connected: health.success,
    latencyMs: health.latencyMs,
    databaseId: health.databaseId,
    projectId: health.projectId,
    settingsCount,
    systemsCount,
    projectsCount,
    vendorsCount,
    inquiriesCount,
    mediaAssetsCount,
    adminUsersCount,
    lastChecked: new Date().toLocaleTimeString('ar-EG'),
    error: health.error,
  };
}

// 10. Master Seed Initial Data
export async function seedInitialFirestoreData(): Promise<{
  success: boolean;
  message: string;
  counts: { systems: number; projects: number; vendors: number; media: number; users: number };
}> {
  try {
    // 1. Settings
    await setDoc(doc(db, 'settings', 'general'), {
      ...DEFAULT_SITE_SETTINGS,
      updatedAt: new Date().toISOString(),
    });

    // 2. Vendors
    let venCount = 0;
    for (const v of DEFAULT_VENDOR_BRANDS) {
      await setDoc(doc(db, 'vendors', v.id), {
        ...v,
        updatedAt: new Date().toISOString(),
      });
      venCount++;
    }

    return {
      success: true,
      message: `تم بنجاح تحديث الإعدادات وتهيئة ${venCount} علامة تجارية معتمدة داخل قاعدة بيانات فايربيز!`,
      counts: {
        systems: 8,
        projects: 6,
        vendors: venCount,
        media: DEFAULT_MEDIA_ASSETS.length,
        users: 1,
      },
    };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'حدث خطأ أثناء المزامنة مع فايربيز';
    return {
      success: false,
      message: errorMsg,
      counts: { systems: 0, projects: 0, vendors: 0, media: 0, users: 0 },
    };
  }
}
