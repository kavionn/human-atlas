import { EXPLANATIONS, SYSTEMS, type AtlasId, type Concept, type Locale, type SystemId, type View } from './anatomy.ts';

const STORAGE_LOCALE_KEY = 'human-atlas-locale';
const STORAGE_MODEL_KEY = 'human-atlas-model';

export function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'id';
  const param = new URLSearchParams(window.location.search).get('lang');
  if (param === 'id' || param === 'en') return param;
  try {
    const saved = window.localStorage.getItem(STORAGE_LOCALE_KEY);
    if (saved === 'id' || saved === 'en') return saved;
  } catch {
    // Ignore storage restriction in private browsing.
  }
  return 'id';
}

export function saveLocale(locale: Locale) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_LOCALE_KEY, locale);
  } catch {
    // Ignore storage restriction.
  }
}

export function getInitialModel(): AtlasId {
  if (typeof window === 'undefined') return 'male';
  const param = new URLSearchParams(window.location.search).get('model');
  if (param === 'male' || param === 'female') return param;
  try {
    const saved = window.localStorage.getItem(STORAGE_MODEL_KEY);
    if (saved === 'male' || saved === 'female') return saved;
  } catch {
    // Ignore storage restriction.
  }
  return 'male';
}

export function saveModel(model: AtlasId) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_MODEL_KEY, model);
  } catch {
    // Ignore storage restriction.
  }
}

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US').format(value);
}

export const SYSTEM_COPY: Record<Locale, Record<SystemId, { name: string; description: string }>> = {
  id: {
    skeletal: {
      name: 'Rangka',
      description: 'Tulang membentuk kerangka penopang tubuh, melindungi organ vital, dan menjadi tempat melekatnya otot. Jaringan bagian dalamnya juga menyimpan mineral serta membentuk sel darah.',
    },
    muscular: {
      name: 'Otot',
      description: 'Otot rangka menghasilkan gerakan dengan menarik titik perlekatannya pada tulang. Bersama tendon, otot menggerakkan sendi, menjaga postur tubuh, dan menghasilkan panas.',
    },
    cardiac: {
      name: 'Jantung',
      description: 'Jantung adalah pompa berotot dengan empat ruang. Katup-katupnya mengarahkan aliran darah melalui sirkulasi paru dan sirkulasi sistemik.',
    },
    sensory: {
      name: 'Organ Indra',
      description: 'Struktur ini berperan dalam indra khusus seperti penglihatan, pendengaran, dan keseimbangan. Jaringannya menangkap rangsangan lalu meneruskannya bersama sistem saraf.',
    },
    arterial: {
      name: 'Arteri',
      description: 'Jantung memompa darah ke seluruh peredaran. Arteri membawa darah keluar dari jantung menuju jaringan tubuh atau, pada sirkulasi paru, menuju paru-paru.',
    },
    venous: {
      name: 'Vena',
      description: 'Vena mengalirkan darah kembali ke jantung. Jaringan vena dangkal dan dalam mengumpulkan darah dari jaringan, sedangkan vena paru membawa darah kaya oksigen dari paru-paru.',
    },
    nervous: {
      name: 'Sistem Saraf',
      description: 'Otak, sumsum tulang belakang, dan saraf tepi menghantarkan serta memproses sinyal. Sistem ini mengatur sensasi, gerak, koordinasi, dan fungsi tubuh otomatis.',
    },
    respiratory: {
      name: 'Pernapasan',
      description: 'Saluran napas mengalirkan udara ke paru-paru tempat pertukaran oksigen dan karbon dioksida berlangsung. Proses bernapas digerakkan oleh perubahan tekanan dari otot pernapasan.',
    },
    digestive: {
      name: 'Pencernaan',
      description: 'Saluran pencernaan memecah makanan, menyerap nutrisi dan air, lalu membuang sisanya. Organ pendukung seperti hati dan pankreas menghasilkan empedu serta enzim pencernaan.',
    },
    urinary: {
      name: 'Urinaria',
      description: 'Ginjal menyaring darah serta menjaga keseimbangan cairan, elektrolit, dan asam-basa. Urine mengalir lewat ureter menuju kandung kemih lalu keluar melalui uretra.',
    },
    lymphatic: {
      name: 'Limfatik',
      description: 'Pembuluh limfatik mengembalikan kelebihan cairan jaringan ke peredaran darah. Kelenjar getah bening dan organ limfoid mendukung pertahanan kekebalan tubuh.',
    },
    endocrine: {
      name: 'Endokrin',
      description: 'Organ endokrin melepaskan hormon ke dalam darah untuk mengatur metabolisme, pertumbuhan, respons stres, dan reproduksi.',
    },
    reproductive: {
      name: 'Reproduksi',
      description: 'Organ reproduksi berperan dalam pembentukan sel kelamin, sekresi hormon reproduksi, dan fungsi reproduksi. Struktur yang tampil mengikuti model pria atau wanita yang dipilih.',
    },
    pregnancy: {
      name: 'Referensi Kehamilan',
      description: 'Struktur referensi plasenta dan tali pusat dipisahkan dari anatomi dewasa bawaan dan dapat diaktifkan secara manual saat diperlukan.',
    },
    integumentary: {
      name: 'Permukaan Tubuh',
      description: 'Permukaan tubuh memberi acuan bentuk luar anatomi. Sistem integumen membentuk lapisan pelindung tubuh serta berperan pada sensasi sentuhan dan pengaturan suhu.',
    },
    connective: {
      name: 'Jaringan Ikat',
      description: 'Tulang rawan, ligamen, dan jaringan ikat lainnya menopang, menghubungkan, dan memisahkan struktur tubuh, termasuk menstabilkan sendi dan menyalurkan beban mekanis.',
    },
  },
  en: Object.fromEntries(SYSTEMS.map(s => [s.id, { name: s.name, description: s.description }])) as Record<
    SystemId,
    { name: string; description: string }
  >,
};

export const EXPLANATIONS_ID: Record<string, string> = {
  heart: 'Organ pompa berotot di rongga dada. Sisi kanannya memompa darah menuju paru-paru, sedangkan sisi kirinya mengalirkan darah kaya oksigen ke seluruh tubuh.',
  liver: 'Organ besar di bawah diafragma sisi kanan. Hati mengolah nutrisi yang diserap, menghasilkan empedu, dan membentuk berbagai protein penting dalam darah.',
  brain: 'Organ pusat sistem saraf. Berbagai bagiannya yang saling terhubung mengatur persepsi, gerak, ingatan, bahasa, serta pengendalian fungsi tubuh.',
  'allen brain': 'Organ pusat sistem saraf. Berbagai bagiannya yang saling terhubung mengatur persepsi, gerak, ingatan, bahasa, serta pengendalian fungsi tubuh.',
  stomach: 'Kantung berotot di antara kerongkongan dan usus halus. Lambung menampung serta mencampur makanan dengan asam dan enzim sebelum menyalurkannya ke usus dua belas jari.',
  spleen: 'Organ limfoid di perut kiri atas. Limpa menyaring darah, menyingkirkan sel darah yang sudah tua, dan berperan dalam respons imun.',
  pancreas: 'Organ perut dengan fungsi pencernaan dan endokrin. Pankreas menyalurkan enzim ke usus halus serta melepaskan hormon seperti insulin dan glukagon.',
  'urinary bladder': 'Kantung berotot di rongga panggul yang menampung urine dari ginjal melalui ureter sebelum dikeluarkan.',
  trachea: 'Saluran udara utama yang menghubungkan laring dengan bronkus. Cincin tulang rawannya menjaga saluran napas tetap terbuka saat bernapas.',
  diaphragm: 'Otot lebar berbentuk kubah yang memisahkan rongga dada dan perut. Saat berkontraksi, volume rongga dada membesar sehingga udara tertarik masuk ke paru-paru.',
  uterus: 'Organ berotot di rongga panggul wanita yang dinding dalamnya berubah selama siklus menstruasi dan dapat menopang implantasi serta kehamilan.',
  vagina: 'Saluran berotot elastis yang menghubungkan serviks (leher rahim) dengan bagian luar tubuh.',
  ovary: 'Sepasang organ reproduksi wanita yang menyimpan sel telur (oosit) sekaligus menghasilkan hormon reproduksi seperti estrogen dan progesteron.',
  'mammary gland': 'Jaringan kelenjar pada payudara yang tersusun atas lobus dan saluran susu untuk menghasilkan serta menyalurkan ASI setelah persalinan.',
  placenta: 'Organ vaskular sementara selama kehamilan yang menjadi tempat pertukaran nutrisi, oksigen, dan zat sisa antara darah ibu dan janin.',
  'umbilical cord': 'Saluran lentur berisi pembuluh darah yang menghubungkan plasenta dengan janin selama masa kehamilan.',
  kidney: 'Organ berbentuk kacang yang menyaring zat sisa dan kelebihan cairan dari darah menjadi urine sekaligus mengatur tekanan darah serta keseimbangan elektrolit.',
  lungs: 'Sepasang organ berongga di rongga dada tempat oksigen dari udara masuk ke aliran darah dan karbon dioksida dilepaskan.',
  esophagus: 'Saluran berotot yang mengantarkan makanan dan minuman dari tenggorokan menuju lambung.',
  'small intestine': 'Bagian saluran pencernaan yang panjang dan berlipat, tempat berlangsungnya sebagian besar pencernaan kimiawi dan penyerapan nutrisi.',
  'large intestine': 'Bagian akhir saluran pencernaan yang menyerap air serta elektrolit dan membentuk sisa pencernaan.',
  colon: 'Bagian utama usus besar yang menyerap sisa air dan garam mineral sebelum proses pembuangan.',
  gallbladder: 'Kantung kecil di bawah hati yang menyimpan dan memekatkan cairan empedu sebelum dilepaskan ke usus halus.',
  'spinal cord': 'Berkas jaringan saraf di dalam saluran tulang belakang yang menghantarkan sinyal antara otak dan seluruh tubuh.',
  aorta: 'Pembuluh arteri terbesar di tubuh yang membawa darah kaya oksigen dari bilik kiri jantung ke seluruh sirkulasi sistemik.',
  prostate: 'Kelenjar di bawah kandung kemih pria yang menghasilkan cairan pelindung dan penunjang gerak sperma.',
  testis: 'Sepasang organ reproduksi pria yang memproduksi sel sperma dan hormon testosteron.',
  femur: 'Tulang paha, tulang terpanjang dan terkuat di tubuh manusia yang menopang berat badan saat berdiri dan berjalan.',
  skull: 'Struktur tulang kepala yang melindungi otak sekaligus membentuk kerangka wajah.',
};

const EXACT_STRUCTURE_ID: Record<string, string> = {
  'human body': 'Tubuh Manusia',
  'skin of body': 'Kulit Tubuh',
  'integumentary system': 'Sistem Integumen',
  'nervous system': 'Sistem Saraf',
  'cardiovascular system': 'Sistem Kardiovaskular',
  'respiratory system': 'Sistem Pernapasan',
  'digestive system': 'Sistem Pencernaan',
  'urinary system': 'Sistem Urinaria',
  'lymphatic system': 'Sistem Limfatik',
  'endocrine system': 'Sistem Endokrin',
  'reproductive system': 'Sistem Reproduksi',
  'skeletal system': 'Sistem Rangka',
  'muscular system': 'Sistem Otot',
  heart: 'Jantung',
  liver: 'Hati',
  brain: 'Otak',
  'allen brain': 'Otak',
  cerebrum: 'Otak Besar (Serebrum)',
  cerebellum: 'Otak Kecil (Serebelum)',
  brainstem: 'Batang Otak',
  'spinal cord': 'Sumsum Tulang Belakang',
  stomach: 'Lambung',
  spleen: 'Limpa',
  pancreas: 'Pankreas',
  'urinary bladder': 'Kandung Kemih',
  kidney: 'Ginjal',
  ureter: 'Ureter',
  urethra: 'Uretra',
  trachea: 'Trakea (Batang Tenggorokan)',
  larynx: 'Laring (Pangkal Tenggorokan)',
  pharynx: 'Faring (Tenggorokan)',
  bronchus: 'Bronkus',
  lung: 'Paru-paru',
  lungs: 'Paru-paru',
  diaphragm: 'Diafragma',
  esophagus: 'Kerongkongan (Esofagus)',
  'small intestine': 'Usus Halus',
  duodenum: 'Usus Dua Belas Jari (Duodenum)',
  jejunum: 'Usus Kosong (Jejunum)',
  ileum: 'Usus Penyerapan (Ileum)',
  'large intestine': 'Usus Besar',
  colon: 'Usus Besar (Kolon)',
  cecum: 'Sekum',
  appendix: 'Usus Buntu (Apendiks)',
  rectum: 'Rektum',
  gallbladder: 'Kantung Empedu',
  'bile duct': 'Saluran Empedu',
  uterus: 'Rahim (Uterus)',
  cervix: 'Serviks (Leher Rahim)',
  vagina: 'Vagina',
  ovary: 'Ovarium (Indung Telur)',
  'uterine tube': 'Tuba Falopi (Saluran Telur)',
  'fallopian tube': 'Tuba Falopi',
  'mammary gland': 'Kelenjar Susu (Payudara)',
  nipple: 'Puting Susu',
  areola: 'Areola',
  placenta: 'Plasenta',
  'umbilical cord': 'Tali Pusat',
  'umbilical artery': 'Arteri Tali Pusat',
  'umbilical vein': 'Vena Tali Pusat',
  amnion: 'Amnion (Selaput Ketuban)',
  'basal plate': 'Lempeng Basal Plasenta',
  'chorionic plate': 'Lempeng Korionik Plasenta',
  'placenta vessels': 'Pembuluh Darah Plasenta',
  prostate: 'Prostat',
  testis: 'Testis',
  epididymis: 'Epididimis',
  'seminal vesicle': 'Vesikula Seminalis',
  penis: 'Penis',
  scrotum: 'Skrotum',
  'thyroid gland': 'Kelenjar Tiroid',
  'adrenal gland': 'Kelenjar Adrenal',
  'suprarenal gland': 'Kelenjar Adrenal',
  'pituitary gland': 'Kelenjar Hipofisis (Pituitari)',
  thymus: 'Timus',
  'pineal gland': 'Kelenjar Pineal',
  eye: 'Mata',
  eyes: 'Mata',
  eyeball: 'Bola Mata',
  retina: 'Retina',
  lens: 'Lensa Mata',
  cornea: 'Kornea',
  sclera: 'Sklera',
  iris: 'Iris',
  pupil: 'Pupil',
  'optic nerve': 'Saraf Optik',
  ear: 'Telinga',
  cochlea: 'Koklea (Rumah Siput)',
  tongue: 'Lidah',
  nose: 'Hidung',
  aorta: 'Aorta',
  'ascending aorta': 'Aorta Asendens',
  'arch of aorta': 'Lengkung Aorta',
  'descending aorta': 'Aorta Desendens',
  'abdominal aorta': 'Aorta Abdominalis',
  'thoracic aorta': 'Aorta Torakalis',
  'superior vena cava': 'Vena Kava Superior',
  'inferior vena cava': 'Vena Kava Inferior',
  'pulmonary artery': 'Arteri Pulmonalis',
  'pulmonary vein': 'Vena Pulmonalis',
  'carotid artery': 'Arteri Karotis',
  'jugular vein': 'Vena Jugularis',
  'portal vein': 'Vena Porta Hati',
  'femoral artery': 'Arteri Femoralis',
  'femoral vein': 'Vena Femoralis',
  'coronary artery': 'Arteri Koroner',
  skull: 'Tengkorak',
  cranium: 'Tulang Tempurung Kepala',
  mandible: 'Tulang Rahang Bawah (Mandibula)',
  maxilla: 'Tulang Rahang Atas (Maksila)',
  clavicle: 'Tulang Selangka (Klavikula)',
  scapula: 'Tulang Belikat (Skapula)',
  sternum: 'Tulang Dada (Sternum)',
  rib: 'Tulang Rusuk',
  'vertebral column': 'Tulang Belakang',
  vertebra: 'Ruas Tulang Belakang',
  sacrum: 'Tulang Kelangkang (Sakrum)',
  coccyx: 'Tulang Ekor (Koksigis)',
  pelvis: 'Panggul (Pelvis)',
  'hip bone': 'Tulang Pinggul',
  ilium: 'Tulang Usus (Ilium)',
  ischium: 'Tulang Duduk (Iskium)',
  pubis: 'Tulang Kemaluan (Pubis)',
  humerus: 'Tulang Lengan Atas (Humerus)',
  radius: 'Tulang Pengumpil (Radius)',
  ulna: 'Tulang Hasta (Ulna)',
  femur: 'Tulang Paha (Femur)',
  patella: 'Tempurung Lutut (Patela)',
  tibia: 'Tulang Kering (Tibia)',
  fibula: 'Tulang Betis (Fibula)',
  hand: 'Tangan',
  foot: 'Kaki',
  'blood vasculature': 'Pembuluh Darah',
  artery: 'Arteri',
  vein: 'Vena',
  nerve: 'Saraf',
  'cranial nerve': 'Saraf Kranial',
  'vagus nerve': 'Saraf Vagus',
  'sciatic nerve': 'Saraf Skhiatik',
  'lymph node': 'Kelenjar Getah Bening',
  'bone organ': 'Tulang',
  'muscle organ': 'Otot',
  thorax: 'Rongga Dada (Toraks)',
  abdomen: 'Perut (Abdomen)',
  neck: 'Leher',
  head: 'Kepala',
  trunk: 'Batang Tubuh',
  'pelvic girdle': 'Gelang Panggul',
  'shoulder girdle': 'Gelang Bahu',
  'pectoralis major': 'Otot Dada Besar (Pektoralis Mayor)',
  deltoid: 'Otot Bahu (Deltoid)',
  'biceps brachii': 'Otot Bisep Lengan',
  'triceps brachii': 'Otot Trisep Lengan',
  'rectus abdominis': 'Otot Perut Lurus (Rektus Abdominis)',
  'gluteus maximus': 'Otot Bokong Besar (Gluteus Maksimus)',
  'quadriceps femoris': 'Otot Paha Depan (Kuadrisep)',
  'gastrocnemius': 'Otot Betis (Gastroknemius)',
};

const ID_TO_EN_SEARCH_TERMS: Record<string, string[]> = {
  jantung: ['heart', 'cardiac', 'coronary', 'ventricle', 'atrium', 'myocardium', 'pericardium'],
  hati: ['liver', 'hepatic'],
  hepar: ['liver', 'hepatic'],
  otak: ['brain', 'cerebr', 'cerebell', 'hippocamp', 'thalam', 'amygdala', 'cortex', 'pons', 'medulla'],
  'otak besar': ['cerebr', 'forebrain'],
  'otak kecil': ['cerebell'],
  'batang otak': ['brainstem', 'pons', 'medulla', 'midbrain'],
  'sumsum tulang belakang': ['spinal cord'],
  lambung: ['stomach', 'gastric'],
  limpa: ['spleen', 'splenic'],
  pankreas: ['pancreas', 'pancreatic'],
  'kandung kemih': ['urinary bladder', 'bladder'],
  kemih: ['urinary', 'bladder', 'ureter', 'urethra'],
  ginjal: ['kidney', 'renal'],
  paru: ['lung', 'pulmonary', 'bronch'],
  'paru-paru': ['lung', 'pulmonary'],
  trakea: ['trachea'],
  tenggorokan: ['trachea', 'pharynx', 'larynx'],
  kerongkongan: ['esophagus', 'esophageal'],
  diafragma: ['diaphragm'],
  usus: ['intestine', 'colon', 'duodenum', 'jejunum', 'ileum', 'cecum', 'rectum'],
  'usus halus': ['small intestine', 'duodenum', 'jejunum', 'ileum'],
  'usus besar': ['large intestine', 'colon', 'cecum', 'rectum'],
  'usus buntu': ['appendix'],
  empedu: ['gallbladder', 'bile'],
  rahim: ['uterus', 'uterine', 'cervix', 'endometrium', 'myometrium'],
  'leher rahim': ['cervix', 'cervical'],
  ovarium: ['ovary', 'ovarian'],
  'indung telur': ['ovary', 'ovarian'],
  'tuba falopi': ['uterine tube', 'fallopian'],
  'saluran telur': ['uterine tube', 'fallopian'],
  vagina: ['vagina', 'cervicovaginal'],
  payudara: ['mammary', 'breast', 'nipple', 'areola'],
  'kelenjar susu': ['mammary', 'lactiferous'],
  puting: ['nipple'],
  plasenta: ['placenta', 'chorionic', 'basal plate'],
  'tali pusat': ['umbilical'],
  ketuban: ['amnion'],
  kehamilan: ['placenta', 'umbilical', 'amnion', 'chorionic'],
  prostat: ['prostate'],
  testis: ['testis', 'testicular'],
  tiroid: ['thyroid'],
  adrenal: ['adrenal', 'suprarenal'],
  timus: ['thymus'],
  mata: ['eye', 'retina', 'lens', 'cornea', 'sclera', 'optic', 'iris', 'pupil'],
  telinga: ['ear', 'cochlea', 'tympanic', 'auditory', 'vestibular'],
  lidah: ['tongue', 'lingual'],
  hidung: ['nose', 'nasal'],
  kulit: ['skin', 'integument'],
  tulang: ['bone', 'femur', 'tibia', 'fibula', 'humerus', 'radius', 'ulna', 'rib', 'vertebra', 'skull', 'pelvis', 'sternum', 'clavicle', 'scapula', 'patella', 'sacrum'],
  rangka: ['skeleton', 'skeletal', 'bone', 'vertebra', 'rib', 'skull'],
  tengkorak: ['skull', 'cranium', 'mandible', 'maxilla'],
  rahang: ['mandible', 'maxilla', 'jaw'],
  'tulang paha': ['femur'],
  paha: ['femur', 'femoral', 'thigh'],
  'tulang kering': ['tibia'],
  'tulang betis': ['fibula'],
  lutut: ['patella', 'knee'],
  'tulang rusuk': ['rib', 'costal'],
  rusuk: ['rib', 'costal'],
  iga: ['rib', 'costal'],
  'tulang dada': ['sternum'],
  'tulang selangka': ['clavicle'],
  'tulang belikat': ['scapula'],
  'tulang belakang': ['vertebra', 'spine', 'spinal', 'sacrum', 'coccyx'],
  'tulang ekor': ['coccyx'],
  panggul: ['pelvis', 'pelvic', 'ilium', 'ischium', 'pubis', 'hip'],
  pinggul: ['hip', 'pelvis', 'ilium'],
  lengan: ['humerus', 'radius', 'ulna', 'brachial', 'biceps', 'triceps', 'arm'],
  bahu: ['shoulder', 'scapula', 'clavicle', 'deltoid'],
  tangan: ['hand', 'carpal', 'metacarpal', 'phalanx', 'palmar'],
  kaki: ['foot', 'tarsal', 'metatarsal', 'calcaneus', 'talus', 'leg'],
  otot: ['muscle', 'biceps', 'triceps', 'deltoid', 'pectoralis', 'gluteus', 'rectus', 'diaphragm'],
  saraf: ['nerve', 'neural', 'plexus', 'ganglion', 'spinal', 'cranial'],
  pembuluh: ['artery', 'vein', 'vessel', 'vasculature', 'aorta', 'vena'],
  arteri: ['artery', 'aorta'],
  vena: ['vein', 'vena'],
  kelenjar: ['gland', 'lymph node', 'thyroid', 'adrenal', 'prostate', 'mammary'],
  'getah bening': ['lymph'],
  limfatik: ['lymph'],
  dada: ['thorax', 'thoracic', 'sternum', 'pectoral', 'chest', 'breast'],
  perut: ['abdomen', 'abdominal', 'stomach', 'intestine'],
  leher: ['neck', 'cervical', 'carotid', 'jugular', 'trachea', 'larynx'],
  kepala: ['head', 'skull', 'cranium', 'brain', 'facial'],
  kiri: ['left'],
  kanan: ['right'],
};

export function translateStructureName(name: string, locale: Locale): string {
  if (locale === 'en') return name;
  const trimmed = name.trim();
  const lower = trimmed.toLowerCase();

  if (EXACT_STRUCTURE_ID[lower]) return EXACT_STRUCTURE_ID[lower];

  // Handle simple trailing L / R markers from HRA Female naming (e.g., "mammary gland L", "eye R").
  const trailingSide = lower.match(/^(.+?)\s+([lr])$/);
  if (trailingSide) {
    const [, base, side] = trailingSide;
    if (EXACT_STRUCTURE_ID[base]) {
      return `${EXACT_STRUCTURE_ID[base]} ${side === 'l' ? 'Kiri' : 'Kanan'}`;
    }
  }

  // Handle leading "left ..." or "right ..." prefixes when base term is in the glossary.
  const leadingSide = lower.match(/^(left|right)\s+(.+)$/);
  if (leadingSide) {
    const [, side, base] = leadingSide;
    if (EXACT_STRUCTURE_ID[base]) {
      return `${EXACT_STRUCTURE_ID[base]} ${side === 'left' ? 'Kiri' : 'Kanan'}`;
    }
  }

  return trimmed;
}

export function getStructureSubtitle(name: string, locale: Locale): string | null {
  if (locale === 'en') return null;
  const translated = translateStructureName(name, locale);
  if (translated.toLowerCase() === name.trim().toLowerCase()) return null;
  return name;
}

export function getExplanation(name: string, system: SystemId, locale: Locale): { text: string; isSpecific: boolean } {
  const key = name.toLowerCase().trim();
  const baseKey = key.replace(/^(left|right)\s+/, '').replace(/\s+[lr]$/, '');

  if (locale === 'id') {
    const specific = EXPLANATIONS_ID[key] ?? EXPLANATIONS_ID[baseKey];
    if (specific) return { text: specific, isSpecific: true };
    return { text: SYSTEM_COPY.id[system]?.description ?? '', isSpecific: false };
  }

  const specificEn = EXPLANATIONS[key] ?? EXPLANATIONS[baseKey];
  if (specificEn) return { text: specificEn, isSpecific: true };
  return { text: SYSTEM_COPY.en[system]?.description ?? '', isSpecific: false };
}

export function expandSearchTerms(rawQuery: string): string[] {
  const normalized = rawQuery.toLowerCase().trim();
  if (!normalized) return [];

  const terms = new Set<string>([normalized]);

  if (ID_TO_EN_SEARCH_TERMS[normalized]) {
    for (const mapped of ID_TO_EN_SEARCH_TERMS[normalized]) terms.add(mapped);
  }

  for (const [idKey, enList] of Object.entries(ID_TO_EN_SEARCH_TERMS)) {
    if (idKey.length >= 3 && (idKey.includes(normalized) || normalized.includes(idKey))) {
      for (const mapped of enList) terms.add(mapped);
    }
  }

  return [...terms];
}

export function searchConcepts(concepts: Concept[], rawQuery: string, locale: Locale): Concept[] {
  const normalized = rawQuery.toLowerCase().trim();
  if (!normalized) return [];

  const expanded = expandSearchTerms(normalized);
  const scored: { concept: Concept; score: number }[] = [];

  for (const c of concepts) {
    const enName = c.name.toLowerCase();
    const idAttr = c.id.toLowerCase();
    const idName = locale === 'id' ? translateStructureName(c.name, 'id').toLowerCase() : '';

    let score = -1;
    if (idName === normalized || enName === normalized || idAttr === normalized) {
      score = 0;
    } else if (idName.startsWith(normalized) || enName.startsWith(normalized)) {
      score = 1;
    } else if (idName.includes(normalized) || enName.includes(normalized) || idAttr.includes(normalized)) {
      score = 2;
    } else {
      for (const term of expanded) {
        if (term === normalized) continue;
        if (enName === term) {
          score = 1;
          break;
        }
        if (enName.startsWith(term) || enName.includes(term)) {
          score = score < 0 ? 3 : Math.min(score, 3);
        }
      }
    }

    if (score >= 0) scored.push({ concept: c, score });
  }

  scored.sort((a, b) => a.score - b.score || a.concept.name.length - b.concept.name.length);
  return scored.slice(0, 80).map(s => s.concept);
}

export interface UiStrings {
  documentTitle: string;
  eyebrow: string;
  appTitle: string;
  modeledPiecesMeta: (count: string, source: string) => string;
  modelGroupLabel: string;
  modelMale: string;
  modelFemale: string;
  languageGroupLabel: string;
  languageSwitchAria: (nextLocale: Locale) => string;
  searchButton: string;
  searchAria: string;
  aboutAria: string;
  systemsHeading: string;
  closeSystemsAria: string;
  presetAll: string;
  presetSkeleton: string;
  presetOrgans: string;
  showOnlySystemTitle: (name: string) => string;
  toggleSystemAria: (name: string) => string;
  piecesVisible: (count: string) => string;
  hideAll: string;
  searchHeading: string;
  closeSearchAria: string;
  searchPlaceholder: string;
  searchInputAria: string;
  searchEmpty: string;
  searchNoteMatches: string;
  searchNoteDefault: string;
  pieceCount: (count: number) => string;
  cameraControlsAria: string;
  viewLabels: Record<View, { short: string; title: string }>;
  autoRotateTitle: string;
  rotateStartAria: string;
  rotatePauseAria: string;
  resetViewAria: string;
  resetLabel: string;
  captionAdultMale: string;
  captionAdultFemale: string;
  captionSelectedFallback: string;
  captionInventory: string;
  captionSeparated: string;
  openLayersAria: string;
  explodeLabel: string;
  assembledLabel: string;
  everyPieceLabel: string;
  resetDockAria: string;
  dragToOrbit: string;
  dragToPan: string;
  pinchToZoom: string;
  tapToInspect: string;
  sourceAndCredits: string;
  loadingTitle: (modelLabel: string) => string;
  loadingProgress: (progress: number, count: string) => string;
  reloadViewer: string;
  catalogueLoadError: string;
  fileLoadError: string;
  fileIncompleteError: string;
  webglError: string;
  contextLostError: string;
  sceneAriaLabel: string;
  detailEyebrowFallback: string;
  contextNoteOverview: string;
  atlasReferenceLabel: string;
  selectedPiecesLabel: string;
  includedStructuresHeading: string;
  morePiecesNote: (count: string) => string;
  viewAnatomicalSource: string;
  isolateStructure: string;
  showSurrounding: string;
  clearSelection: string;
  aboutEyebrow: string;
  aboutTitle: string;
  aboutSubtitle: string;
  aboutMaleHeading: string;
  aboutMaleBody: string;
  aboutFemaleHeading: string;
  aboutFemaleBody: string;
  aboutCaveat: string;
  aboutDisclaimer: string;
  aboutSourcesHeading: string;
  aboutMaleCredit: string;
  aboutFemaleCredit: string;
  aboutDatasetLicense: string;
  aboutOriginalGeometry: string;
  aboutSourcePublication: string;
  aboutFemaleDatasetLink: string;
  aboutFemaleDoiLink: string;
  aboutCcByLink: string;
}

export const UI_COPY: Record<Locale, UiStrings> = {
  id: {
    documentTitle: 'Atlas Manusia 3D',
    eyebrow: 'ANATOMI INTERAKTIF',
    appTitle: 'Atlas Manusia',
    modeledPiecesMeta: (count, source) => `${count} bagian model · ${source}`,
    modelGroupLabel: 'Pilih model anatomi',
    modelMale: 'Pria',
    modelFemale: 'Wanita',
    languageGroupLabel: 'Pilih bahasa antarmuka',
    languageSwitchAria: next => (next === 'en' ? 'Ganti bahasa ke English' : 'Ganti bahasa ke Bahasa Indonesia'),
    searchButton: 'Cari struktur',
    searchAria: 'Cari struktur anatomi',
    aboutAria: 'Tentang atlas ini',
    systemsHeading: 'Sistem',
    closeSystemsAria: 'Tutup daftar sistem',
    presetAll: 'Semua',
    presetSkeleton: 'Rangka',
    presetOrgans: 'Organ',
    showOnlySystemTitle: name => `Tampilkan hanya ${name.toLowerCase()}`,
    toggleSystemAria: name => `Tampilkan atau sembunyikan ${name.toLowerCase()}`,
    piecesVisible: count => `${count} bagian terlihat`,
    hideAll: 'Sembunyikan',
    searchHeading: 'Cari struktur',
    closeSearchAria: 'Tutup pencarian',
    searchPlaceholder: 'Jantung, rahim, femur, saraf…',
    searchInputAria: 'Cari struktur anatomi dalam bahasa Indonesia atau Inggris',
    searchEmpty: 'Struktur tidak ditemukan. Coba istilah Indonesia atau Inggris (misalnya jantung, hati, rahim, femur).',
    searchNoteMatches: 'Menampilkan hingga 80 hasil. Persempit kata kunci untuk struktur yang lebih kecil.',
    searchNoteDefault: 'Pilih organ utama atau ketik istilah anatomi Indonesia maupun Inggris.',
    pieceCount: count => `${formatNumber(count, 'id')} bagian`,
    cameraControlsAria: 'Kontrol kamera',
    viewLabels: {
      'three-quarter': { short: '¾', title: 'Tampilan tiga perempat' },
      front: { short: 'D', title: 'Tampilan depan' },
      side: { short: 'S', title: 'Tampilan samping' },
      back: { short: 'B', title: 'Tampilan belakang' },
    },
    autoRotateTitle: 'Putar otomatis',
    rotateStartAria: 'Putar model tubuh otomatis',
    rotatePauseAria: 'Jeda putaran',
    resetViewAria: 'Atur ulang tampilan dan lapisan',
    resetLabel: 'Atur ulang',
    captionAdultMale: 'MANUSIA DEWASA · PRIA',
    captionAdultFemale: 'MANUSIA DEWASA · WANITA',
    captionSelectedFallback: 'STRUKTUR TERPILIH',
    captionInventory: 'INVENTARIS ANATOMI',
    captionSeparated: 'STRUKTUR TERPISAH',
    openLayersAria: 'Buka panel sistem anatomi',
    explodeLabel: 'Urai anatomi',
    assembledLabel: 'Tersusun',
    everyPieceLabel: 'Semua bagian',
    resetDockAria: 'Susun ulang dan atur ulang tampilan',
    dragToOrbit: 'Seret untuk memutar',
    dragToPan: 'Seret untuk menggeser',
    pinchToZoom: 'Cubit atau gulir untuk perbesar',
    tapToInspect: 'Ketuk untuk memeriksa',
    sourceAndCredits: 'Sumber & kredit',
    loadingTitle: modelLabel => `Menyiapkan anatomi ${modelLabel}`,
    loadingProgress: (progress, count) => `${progress}% · Memuat ${count} bagian`,
    reloadViewer: 'Muat ulang penampil',
    catalogueLoadError: 'Katalog anatomi gagal dimuat. Periksa koneksi lalu coba muat ulang.',
    fileLoadError: 'Berkas model anatomi gagal dimuat.',
    fileIncompleteError: 'Berkas model anatomi tidak lengkap. Muat ulang penampil untuk mencoba lagi.',
    webglError: 'Peramban ini tidak dapat menjalankan penampil 3D. Gunakan peramban yang mendukung WebGL.',
    contextLostError: 'Sesi 3D dijeda oleh perangkat Anda. Muat ulang untuk melanjutkan.',
    sceneAriaLabel: 'Anatomi manusia interaktif 3D. Seret untuk memutar, cubit atau gulir untuk memperbesar, dan ketuk struktur untuk melihat detailnya.',
    detailEyebrowFallback: 'ANATOMI',
    contextNoteOverview: 'Ringkasan sistem · struktur diidentifikasi dari data anatomi sumber',
    atlasReferenceLabel: 'Referensi atlas',
    selectedPiecesLabel: 'Bagian terpilih',
    includedStructuresHeading: 'Struktur tercakup',
    morePiecesNote: count => `Dan ${count} bagian model lainnya.`,
    viewAnatomicalSource: 'Lihat sumber anatomi',
    isolateStructure: 'Isolasi struktur',
    showSurrounding: 'Tampilkan anatomi sekitar',
    clearSelection: 'Hapus pilihan',
    aboutEyebrow: 'SUMBER & RUANG LINGKUP',
    aboutTitle: 'Mengenal anatomi manusia.',
    aboutSubtitle: 'Jelajahi model referensi anatomi pria dan wanita secara interaktif dalam 3D.',
    aboutMaleHeading: 'Pria · BodyParts3D 4.0',
    aboutMaleBody: '2.234 mesh individu dan 3.432 konsep bernama dari referensi anatomi pria dewasa.',
    aboutFemaleHeading: 'Wanita · Human Reference Atlas v1.5',
    aboutFemaleBody: '888 mesh sumber dan 1.073 konsep dari referensi anatomi wanita dewasa, mencakup permukaan tubuh, organ utama, dan reproduksi wanita. Cakupan rangka dan otot bersifat parsial; 8 struktur plasenta dan tali pusat ditempatkan di lapisan Referensi Kehamilan yang disembunyikan secara bawaan.',
    aboutCaveat: 'Model referensi ini tidak mencakup seluruh variasi anatomi manusia. Satu konsep bernama dapat terdiri dari beberapa bagian; setiap mesh sumber dirender sekali.',
    aboutDisclaimer: 'Warna dan pengelompokan sistem dirancang untuk keperluan eksplorasi. Geometri disederhanakan untuk web, dan penjelasan singkat bersifat edukatif. Aplikasi ini adalah referensi anatomi, bukan alat diagnostik atau bedah.',
    aboutSourcesHeading: 'Sumber Data & Lisensi',
    aboutMaleCredit: 'BodyParts3D, © The Database Center for Life Science (DBCLS), berlisensi CC Attribution 4.0 International.',
    aboutFemaleCredit: 'Kristen Browne & Heidi Schlehlein, Human Reference Atlas / HuBMAP, 3D Reference Organ Set for Female v1.5 (2023), berlisensi CC Attribution 4.0 International.',
    aboutDatasetLicense: 'Lisensi dataset BodyParts3D',
    aboutOriginalGeometry: 'Geometri & metadata asli BodyParts3D',
    aboutSourcePublication: 'Publikasi ilmiah BodyParts3D',
    aboutFemaleDatasetLink: 'Dataset Human Reference Atlas Female v1.5',
    aboutFemaleDoiLink: 'DOI resmi HRA Female v1.5',
    aboutCcByLink: 'Ketentuan lisensi CC BY 4.0',
  },
  en: {
    documentTitle: 'Human Atlas 3D',
    eyebrow: 'INTERACTIVE ANATOMY',
    appTitle: 'Human Atlas',
    modeledPiecesMeta: (count, source) => `${count} modeled pieces · ${source}`,
    modelGroupLabel: 'Choose anatomy model',
    modelMale: 'Male',
    modelFemale: 'Female',
    languageGroupLabel: 'Choose interface language',
    languageSwitchAria: next => (next === 'id' ? 'Switch language to Bahasa Indonesia' : 'Switch language to English'),
    searchButton: 'Find a structure',
    searchAria: 'Search anatomy',
    aboutAria: 'About this atlas',
    systemsHeading: 'Systems',
    closeSystemsAria: 'Close systems',
    presetAll: 'All',
    presetSkeleton: 'Skeleton',
    presetOrgans: 'Organs',
    showOnlySystemTitle: name => `Show only ${name.toLowerCase()}`,
    toggleSystemAria: name => `Show ${name.toLowerCase()}`,
    piecesVisible: count => `${count} pieces visible`,
    hideAll: 'Hide all',
    searchHeading: 'Find a structure',
    closeSearchAria: 'Close search',
    searchPlaceholder: 'Heart, uterus, femur, cranial nerve…',
    searchInputAria: 'Search named anatomical structures',
    searchEmpty: 'No structures match your search.',
    searchNoteMatches: 'Showing up to 80 matches. Refine your search to find smaller structures.',
    searchNoteDefault: 'Start with a major organ, or search every named structure.',
    pieceCount: count => `${formatNumber(count, 'en')} ${count === 1 ? 'piece' : 'pieces'}`,
    cameraControlsAria: 'Camera controls',
    viewLabels: {
      'three-quarter': { short: '¾', title: 'Three-quarter view' },
      front: { short: 'F', title: 'Front view' },
      side: { short: 'S', title: 'Side view' },
      back: { short: 'B', title: 'Back view' },
    },
    autoRotateTitle: 'Auto rotate',
    rotateStartAria: 'Rotate body',
    rotatePauseAria: 'Pause rotation',
    resetViewAria: 'Reset view and layers',
    resetLabel: 'Reset',
    captionAdultMale: 'ADULT HUMAN · MALE',
    captionAdultFemale: 'ADULT HUMAN · FEMALE',
    captionSelectedFallback: 'SELECTED STRUCTURE',
    captionInventory: 'ANATOMICAL INVENTORY',
    captionSeparated: 'SEPARATED STRUCTURES',
    openLayersAria: 'Open system layers',
    explodeLabel: 'Explode anatomy',
    assembledLabel: 'Assembled',
    everyPieceLabel: 'Every piece',
    resetDockAria: 'Assemble and reset',
    dragToOrbit: 'Drag to orbit',
    dragToPan: 'Drag to pan',
    pinchToZoom: 'Pinch to zoom',
    tapToInspect: 'Tap to inspect',
    sourceAndCredits: 'Source & credits',
    loadingTitle: modelLabel => `Preparing ${modelLabel.toLowerCase()} anatomy`,
    loadingProgress: (progress, count) => `${progress}% · Loading ${count} pieces`,
    reloadViewer: 'Reload viewer',
    catalogueLoadError: 'The anatomy catalogue could not be loaded.',
    fileLoadError: 'An anatomy file could not be loaded.',
    fileIncompleteError: 'An anatomy file was incomplete. Please reload the viewer.',
    webglError: 'This browser could not start the 3D viewer. Please try a browser with WebGL enabled.',
    contextLostError: 'The 3D session was paused by your device. Reload to continue.',
    sceneAriaLabel: 'Interactive human anatomy. Drag to orbit, pinch or scroll to zoom, and tap a structure to inspect it.',
    detailEyebrowFallback: 'ANATOMY',
    contextNoteOverview: 'System overview · structure identified from source anatomy',
    atlasReferenceLabel: 'Atlas reference',
    selectedPiecesLabel: 'Selected pieces',
    includedStructuresHeading: 'Included structures',
    morePiecesNote: count => `And ${count} more modeled pieces.`,
    viewAnatomicalSource: 'View anatomical source',
    isolateStructure: 'Isolate structure',
    showSurrounding: 'Show surrounding anatomy',
    clearSelection: 'Clear selection',
    aboutEyebrow: 'SOURCE & SCOPE',
    aboutTitle: 'A body, revealed.',
    aboutSubtitle: 'Explore adult male and female reference anatomy in interactive 3D.',
    aboutMaleHeading: 'Male · BodyParts3D 4.0',
    aboutMaleBody: '2,234 individual meshes and 3,432 named concepts from an adult male reference anatomy.',
    aboutFemaleHeading: 'Female · Human Reference Atlas v1.5',
    aboutFemaleBody: '888 source meshes and 1,073 concepts from an adult female reference assembly including body surface, major organs, and female reproductive anatomy. Skeleton and muscle coverage is partial; 8 placental and umbilical structures are grouped under Pregnancy reference and hidden by default.',
    aboutCaveat: 'These references do not contain every human structure or variation. Named concepts can contain multiple pieces; each source mesh is rendered once.',
    aboutDisclaimer: 'Colors and system groupings are designed for exploration. The geometry is simplified for the web, and short explanations provide general educational context. This is an anatomical reference, not a diagnostic or surgical tool.',
    aboutSourcesHeading: 'Sources & Licenses',
    aboutMaleCredit: 'BodyParts3D, © The Database Center for Life Science (DBCLS), licensed under CC Attribution 4.0 International.',
    aboutFemaleCredit: 'Kristen Browne & Heidi Schlehlein, Human Reference Atlas / HuBMAP, 3D Reference Organ Set for Female v1.5 (2023), licensed under CC Attribution 4.0 International.',
    aboutDatasetLicense: 'BodyParts3D dataset license',
    aboutOriginalGeometry: 'BodyParts3D original geometry & metadata',
    aboutSourcePublication: 'BodyParts3D source publication',
    aboutFemaleDatasetLink: 'Human Reference Atlas Female v1.5 dataset',
    aboutFemaleDoiLink: 'HRA Female v1.5 official DOI',
    aboutCcByLink: 'CC BY 4.0 license terms',
  },
};
