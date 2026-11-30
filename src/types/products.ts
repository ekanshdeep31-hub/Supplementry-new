export type ProductCategory =
  | 'Vitamin D'
  | 'Vitamin B12'
  | 'Iron'
  | 'Calcium'
  | 'Magnesium'
  | 'Omega-3';

export type VerificationStatus =
  | 'Independently verified'
  | 'Evidence pending'
  | 'Not verified';

export interface LabReportRecord {
  batchNumber: string;
  testingLaboratory: string;
  reportDate: string;
  testingParameters: string[];
  testResultsSummary: string;
  reportReference: string;
  verificationStatus: Exclude<VerificationStatus, 'Independently verified'>;
  statusExplanation: string;
}

export interface SampleSupplementProduct {
  id: string;
  name: string;
  brand: string;
  brandOverview: string;
  category: ProductCategory;
  supplementForm: string;
  servingInfo: string;
  ingredients: string[];
  samplePriceInr: number;
  overview: string;
  manufacturerClaims: string[];
  safetyAndLimitations: string[];
  labReport: LabReportRecord;
}

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Vitamin D',
  'Vitamin B12',
  'Iron',
  'Calcium',
  'Magnesium',
  'Omega-3',
];

export const VERIFICATION_STATUS_GUIDE: {
  status: VerificationStatus;
  description: string;
}[] = [
  {
    status: 'Independently verified',
    description:
      'Assigned only when traceable third-party laboratory evidence for the exact product and batch has been provided and checked.',
  },
  {
    status: 'Evidence pending',
    description:
      'Assigned when a traceable laboratory report or supporting batch documentation is not yet available for review.',
  },
  {
    status: 'Not verified',
    description:
      'Assigned when laboratory evidence is missing, incomplete, invalid, or does not match the stated product or batch.',
  },
];

export const SAMPLE_PRODUCTS: SampleSupplementProduct[] = [
  {
    id: 'sample-vitd-01',
    name: 'Lichen D3 Softgels (Sample Product)',
    brand: 'Verdant Botanicals (Fictional Sample)',
    brandOverview:
      'Fictional prototype brand representing plant-sourced supplement formulations for demonstration.',
    category: 'Vitamin D',
    supplementForm: 'Cholecalciferol (Vitamin D3) in MCT oil softgel',
    servingInfo: 'Label serving: 1 softgel · Pack of 60 softgels (sample data)',
    ingredients: [
      'Vitamin D3 (cholecalciferol from lichen) — sample label entry',
      'Medium-chain triglyceride (MCT) carrier oil',
      'Plant-based softgel shell (modified starch, glycerin)',
    ],
    samplePriceInr: 540,
    overview:
      'A fictional sample Vitamin D3 formulation packaged in an oil-based softgel to illustrate how oil-soluble vitamin products present ingredient and label details.',
    manufacturerClaims: [
      'Manufacturer-stated claim (unverified): Formulated from lichen for plant-based Vitamin D3 sourcing.',
      'Manufacturer-stated claim (unverified): Oil carrier designed to accompany meals.',
    ],
    safetyAndLimitations: [
      'Sample product listing for demonstration only—not a product recommendation or personal dosage instruction.',
      'High cumulative intakes of Vitamin D can elevate blood calcium; confirm individual needs with a qualified clinician.',
    ],
    labReport: {
      batchNumber: 'Sample placeholder only — no live batch linked',
      testingLaboratory: 'Not linked (illustrative prototype)',
      reportDate: 'Not available',
      testingParameters: [
        'Assay potency (illustrative parameter)',
        'Heavy metals screening (illustrative parameter)',
        'Microbial limits (illustrative parameter)',
      ],
      testResultsSummary:
        'Illustrative prototype placeholder — no independent laboratory test results have been submitted or verified.',
      reportReference: 'No verified laboratory document attached (prototype sample)',
      verificationStatus: 'Evidence pending',
      statusExplanation:
        'Documentation for this fictional sample product has not been provided or checked.',
    },
  },
  {
    id: 'sample-vitd-02',
    name: 'SunBalance D2 Drops (Sample Product)',
    brand: 'NourishLeaf Labs (Fictional Sample)',
    brandOverview:
      'Fictional prototype brand used to illustrate liquid drop supplement listings.',
    category: 'Vitamin D',
    supplementForm: 'Ergocalciferol (Vitamin D2) liquid drops',
    servingInfo: 'Label serving: 0.5 mL dropper · 30 mL bottle (sample data)',
    ingredients: [
      'Vitamin D2 (ergocalciferol) — sample label entry',
      'Cold-pressed sunflower oil',
      'Mixed tocopherols (antioxidant)',
    ],
    samplePriceInr: 420,
    overview:
      'A fictional liquid Vitamin D2 product illustrating differences between Vitamin D2 and D3 forms and liquid dropper formats.',
    manufacturerClaims: [
      'Manufacturer-stated claim (unverified): Easy-to-measure liquid dropper format.',
    ],
    safetyAndLimitations: [
      'Dropper measurements can vary if not measured carefully; check with a healthcare professional before using any Vitamin D supplement.',
    ],
    labReport: {
      batchNumber: 'Sample placeholder only — batch record missing',
      testingLaboratory: 'Not provided',
      reportDate: 'Not available',
      testingParameters: [
        'Assay potency (not submitted)',
        'Peroxide / oxidation check (not submitted)',
      ],
      testResultsSummary:
        'No verifiable laboratory report is available for this sample entry.',
      reportReference: 'No report reference available',
      verificationStatus: 'Not verified',
      statusExplanation:
        'Supporting batch evidence is missing for this sample listing.',
    },
  },
  {
    id: 'sample-b12-01',
    name: 'Methyl B12 Lozenges (Sample Product)',
    brand: 'Clarity Nutrition (Fictional Sample)',
    brandOverview:
      'Fictional prototype brand representing single-nutrient micronutrient formulations.',
    category: 'Vitamin B12',
    supplementForm: 'Methylcobalamin sublingual lozenge',
    servingInfo: 'Label serving: 1 lozenge · Pack of 60 lozenges (sample data)',
    ingredients: [
      'Vitamin B12 (methylcobalamin) — sample label entry',
      'Mannitol, microcrystalline cellulose',
      'Natural peppermint flavouring',
    ],
    samplePriceInr: 490,
    overview:
      'A fictional sample Vitamin B12 lozenge demonstrating sublingual tablet presentation and inactive excipient disclosure.',
    manufacturerClaims: [
      'Manufacturer-stated claim (unverified): Dissolvable lozenge format suitable for vegetarian diets.',
    ],
    safetyAndLimitations: [
      'Fictional sample entry—does not replace medical evaluation or blood testing for B12 status.',
      'Contains sugar alcohol (mannitol) as an excipient on the sample label.',
    ],
    labReport: {
      batchNumber: 'Sample placeholder only — awaiting documentation',
      testingLaboratory: 'Not linked (illustrative prototype)',
      reportDate: 'Not available',
      testingParameters: [
        'Cobalamin assay verification (illustrative parameter)',
        'Heavy metals screening (illustrative parameter)',
        'Disintegration check (illustrative parameter)',
      ],
      testResultsSummary:
        'Illustrative placeholder only—no verified third-party report is connected.',
      reportReference: 'No verified document attached (prototype sample)',
      verificationStatus: 'Evidence pending',
      statusExplanation:
        'Batch-specific testing records are pending submission in this prototype.',
    },
  },
  {
    id: 'sample-b12-02',
    name: 'Cyano B12 Daily Tablets (Sample Product)',
    brand: 'HarborNutra (Fictional Sample)',
    brandOverview:
      'Fictional prototype brand representing standard oral tablet formulations.',
    category: 'Vitamin B12',
    supplementForm: 'Cyanocobalamin film-coated tablet',
    servingInfo: 'Label serving: 1 tablet · Pack of 90 tablets (sample data)',
    ingredients: [
      'Vitamin B12 (cyanocobalamin) — sample label entry',
      'Dicalcium phosphate, maize starch, magnesium stearate',
    ],
    samplePriceInr: 280,
    overview:
      'A fictional cyanocobalamin tablet showing how shelf-stable synthetic B12 forms differ in price and excipients from coenzyme lozenges.',
    manufacturerClaims: [
      'Manufacturer-stated claim (unverified): Shelf-stable cyanocobalamin formulation.',
    ],
    safetyAndLimitations: [
      'People taking metformin or acid-suppressing medications should consult a doctor regarding B12 monitoring.',
    ],
    labReport: {
      batchNumber: 'Sample placeholder only — no batch match',
      testingLaboratory: 'Not provided',
      reportDate: 'Not available',
      testingParameters: ['Potency assay (not submitted)'],
      testResultsSummary:
        'Laboratory documentation has not been verified for this sample product.',
      reportReference: 'No report reference available',
      verificationStatus: 'Not verified',
      statusExplanation:
        'Evidence is missing or unmatched for this sample listing.',
    },
  },
  {
    id: 'sample-iron-01',
    name: 'Gentle Ferrous Bisglycinate (Sample Product)',
    brand: 'SuryaWell (Fictional Sample)',
    brandOverview:
      'Fictional prototype brand representing chelated mineral formulations.',
    category: 'Iron',
    supplementForm: 'Ferrous bisglycinate vegetable capsule',
    servingInfo: 'Label serving: 1 capsule · Pack of 60 capsules (sample data)',
    ingredients: [
      'Iron (as ferrous bisglycinate chelate) — sample label entry',
      'Vitamin C (ascorbic acid) — sample label entry',
      'Hypromellose vegetable capsule, rice flour',
    ],
    samplePriceInr: 520,
    overview:
      'A fictional chelated iron capsule demonstrating ingredient pairing and capsule excipient transparency.',
    manufacturerClaims: [
      'Manufacturer-stated claim (unverified): Chelated bisglycinate form paired with ascorbic acid.',
    ],
    safetyAndLimitations: [
      'Iron supplements should only be taken when medically indicated after blood evaluation (such as ferritin and haemoglobin).',
      'Keep strictly out of reach of children; excess iron can be toxic.',
    ],
    labReport: {
      batchNumber: 'Sample placeholder only — awaiting batch report',
      testingLaboratory: 'Not linked (illustrative prototype)',
      reportDate: 'Not available',
      testingParameters: [
        'Elemental iron assay (illustrative parameter)',
        'Heavy metals panel (illustrative parameter)',
        'Microbial screening (illustrative parameter)',
      ],
      testResultsSummary:
        'Illustrative prototype placeholder — no independent laboratory report verified.',
      reportReference: 'No verified document attached (prototype sample)',
      verificationStatus: 'Evidence pending',
      statusExplanation:
        'Third-party batch report has not been provided in this prototype.',
    },
  },
  {
    id: 'sample-iron-02',
    name: 'Classic Ferrous Fumarate (Sample Product)',
    brand: 'HarborNutra (Fictional Sample)',
    brandOverview:
      'Fictional prototype brand representing conventional mineral salt tablets.',
    category: 'Iron',
    supplementForm: 'Ferrous fumarate uncoated tablet',
    servingInfo: 'Label serving: 1 tablet · Pack of 60 tablets (sample data)',
    ingredients: [
      'Iron (as ferrous fumarate) — sample label entry',
      'Microcrystalline cellulose, croscarmellose sodium',
    ],
    samplePriceInr: 240,
    overview:
      'A fictional traditional iron salt tablet illustrating differences between mineral salt and chelated forms.',
    manufacturerClaims: [
      'Manufacturer-stated claim (unverified): Compact uncoated tablet formulation.',
    ],
    safetyAndLimitations: [
      'Conventional iron salts may cause constipation or stomach upset in some individuals.',
      'May interact with thyroid medications and certain antibiotics if taken close together.',
    ],
    labReport: {
      batchNumber: 'Sample placeholder only — missing documentation',
      testingLaboratory: 'Not provided',
      reportDate: 'Not available',
      testingParameters: ['Elemental iron content (not submitted)'],
      testResultsSummary:
        'No verifiable laboratory report is attached to this sample entry.',
      reportReference: 'No report reference available',
      verificationStatus: 'Not verified',
      statusExplanation:
        'Laboratory documentation is missing for this sample product.',
    },
  },
  {
    id: 'sample-calc-01',
    name: 'Citrate Calcium + D3 (Sample Product)',
    brand: 'Clarity Nutrition (Fictional Sample)',
    brandOverview:
      'Fictional prototype brand representing single- and paired-nutrient mineral products.',
    category: 'Calcium',
    supplementForm: 'Calcium citrate malate tablet',
    servingInfo: 'Label serving: 2 tablets · Pack of 60 tablets (sample data)',
    ingredients: [
      'Calcium (as calcium citrate malate) — sample label entry',
      'Vitamin D3 (cholecalciferol) — sample label entry',
      'Cellulose binder, plant-based film coating',
    ],
    samplePriceInr: 580,
    overview:
      'A fictional calcium citrate malate tablet demonstrating multi-tablet serving labels and combined nutrient ingredients.',
    manufacturerClaims: [
      'Manufacturer-stated claim (unverified): Citrate malate form usable with or without meals.',
    ],
    safetyAndLimitations: [
      'Individuals with a history of kidney stones or kidney disease should seek medical advice before taking calcium supplements.',
      'Separate calcium intake from iron supplements or levothyroxine as directed by a pharmacist or doctor.',
    ],
    labReport: {
      batchNumber: 'Sample placeholder only — awaiting lab file',
      testingLaboratory: 'Not linked (illustrative prototype)',
      reportDate: 'Not available',
      testingParameters: [
        'Elemental calcium assay (illustrative parameter)',
        'Lead & heavy metals check (illustrative parameter)',
        'Dissolution profile (illustrative parameter)',
      ],
      testResultsSummary:
        'Illustrative prototype placeholder — no independent report verified.',
      reportReference: 'No verified document attached (prototype sample)',
      verificationStatus: 'Evidence pending',
      statusExplanation:
        'Batch-level laboratory documentation is pending.',
    },
  },
  {
    id: 'sample-calc-02',
    name: 'Carbonate BoneSupport (Sample Product)',
    brand: 'NourishLeaf Labs (Fictional Sample)',
    brandOverview:
      'Fictional prototype brand used to illustrate conventional mineral formats.',
    category: 'Calcium',
    supplementForm: 'Calcium carbonate chewable tablet',
    servingInfo: 'Label serving: 1 tablet · Pack of 60 tablets (sample data)',
    ingredients: [
      'Calcium (as calcium carbonate) — sample label entry',
      'Sorbitol, stearic acid, natural vanilla flavour',
    ],
    samplePriceInr: 310,
    overview:
      'A fictional calcium carbonate tablet illustrating how carbonate salts differ in serving size and meal timing requirements from citrate forms.',
    manufacturerClaims: [
      'Manufacturer-stated claim (unverified): Single-tablet serving size.',
    ],
    safetyAndLimitations: [
      'Calcium carbonate requires stomach acid and is generally less well absorbed on an empty stomach.',
    ],
    labReport: {
      batchNumber: 'Sample placeholder only — unverified',
      testingLaboratory: 'Not provided',
      reportDate: 'Not available',
      testingParameters: ['Heavy metals screening (not submitted)'],
      testResultsSummary:
        'Laboratory evidence is unavailable for this sample entry.',
      reportReference: 'No report reference available',
      verificationStatus: 'Not verified',
      statusExplanation:
        'No verifiable third-party testing documentation is present.',
    },
  },
  {
    id: 'sample-mag-01',
    name: 'MagCalm Glycinate (Sample Product)',
    brand: 'Verdant Botanicals (Fictional Sample)',
    brandOverview:
      'Fictional prototype brand representing chelated and plant-conscious formulations.',
    category: 'Magnesium',
    supplementForm: 'Magnesium bisglycinate chelate capsule',
    servingInfo: 'Label serving: 2 capsules · Pack of 60 capsules (sample data)',
    ingredients: [
      'Magnesium (as magnesium bisglycinate) — sample label entry',
      'Plant-based HPMC capsule, bamboo extract flow agent',
    ],
    samplePriceInr: 690,
    overview:
      'A fictional magnesium bisglycinate capsule illustrating chelated mineral labeling and serving count transparency.',
    manufacturerClaims: [
      'Manufacturer-stated claim (unverified): Formulated with chelated magnesium bisglycinate.',
    ],
    safetyAndLimitations: [
      'Consult a healthcare professional before supplementing magnesium if you have kidney impairment or take diuretics.',
    ],
    labReport: {
      batchNumber: 'Sample placeholder only — awaiting report',
      testingLaboratory: 'Not linked (illustrative prototype)',
      reportDate: 'Not available',
      testingParameters: [
        'Elemental magnesium assay (illustrative parameter)',
        'Heavy metals panel (illustrative parameter)',
        'Microbial screening (illustrative parameter)',
      ],
      testResultsSummary:
        'Illustrative prototype placeholder — no independent test report verified.',
      reportReference: 'No verified document attached (prototype sample)',
      verificationStatus: 'Evidence pending',
      statusExplanation:
        'Laboratory documentation has not yet been provided for verification.',
    },
  },
  {
    id: 'sample-mag-02',
    name: 'PureMag Citrate Powder (Sample Product)',
    brand: 'SuryaWell (Fictional Sample)',
    brandOverview:
      'Fictional prototype brand representing powder and capsule formulations.',
    category: 'Magnesium',
    supplementForm: 'Magnesium citrate unflavoured powder',
    servingInfo: 'Label serving: 1 level scoop · 150 g jar (sample data)',
    ingredients: [
      'Magnesium (as trimagnesium dicitrate) — sample label entry',
      'No added flavourings or sweeteners listed on sample label',
    ],
    samplePriceInr: 560,
    overview:
      'A fictional unflavoured magnesium citrate powder illustrating differences between citrate powders and glycinate capsules.',
    manufacturerClaims: [
      'Manufacturer-stated claim (unverified): Dissolves in water without added sweeteners.',
    ],
    safetyAndLimitations: [
      'Magnesium citrate can have a laxative effect, particularly at higher intakes.',
    ],
    labReport: {
      batchNumber: 'Sample placeholder only — missing batch proof',
      testingLaboratory: 'Not provided',
      reportDate: 'Not available',
      testingParameters: ['Elemental magnesium assay (not submitted)'],
      testResultsSummary:
        'No verifiable third-party laboratory report is available.',
      reportReference: 'No report reference available',
      verificationStatus: 'Not verified',
      statusExplanation:
        'Supporting batch testing evidence is missing.',
    },
  },
  {
    id: 'sample-omega-01',
    name: 'Algal DHA & EPA Softgels (Sample Product)',
    brand: 'Verdant Botanicals (Fictional Sample)',
    brandOverview:
      'Fictional prototype brand representing algae-derived and plant-suitable formulations.',
    category: 'Omega-3',
    supplementForm: 'Microalgae oil (DHA + EPA) softgel',
    servingInfo: 'Label serving: 1 softgel · Pack of 60 softgels (sample data)',
    ingredients: [
      'Schizochytrium microalgae oil providing DHA & EPA — sample label entry',
      'Plant-based tapioca softgel shell',
      'Rosemary extract & mixed tocopherols (antioxidants)',
    ],
    samplePriceInr: 890,
    overview:
      'A fictional vegan-suitable algae oil softgel illustrating non-marine-fish EPA and DHA sourcing.',
    manufacturerClaims: [
      'Manufacturer-stated claim (unverified): Plant-based microalgae source of DHA and EPA.',
    ],
    safetyAndLimitations: [
      'Speak with a clinician before taking omega-3 supplements if you take anticoagulant/antiplatelet medicines or have upcoming surgery.',
    ],
    labReport: {
      batchNumber: 'Sample placeholder only — awaiting lab record',
      testingLaboratory: 'Not linked (illustrative prototype)',
      reportDate: 'Not available',
      testingParameters: [
        'EPA & DHA fatty acid profile (illustrative parameter)',
        'Oxidation / peroxide & anisidine values (illustrative parameter)',
        'Heavy metals & PCBs screening (illustrative parameter)',
      ],
      testResultsSummary:
        'Illustrative prototype placeholder — no verified laboratory report attached.',
      reportReference: 'No verified document attached (prototype sample)',
      verificationStatus: 'Evidence pending',
      statusExplanation:
        'Batch-specific oxidation and purity reports are pending in this prototype.',
    },
  },
  {
    id: 'sample-omega-02',
    name: 'Marine Omega-3 Fish Oil (Sample Product)',
    brand: 'HarborNutra (Fictional Sample)',
    brandOverview:
      'Fictional prototype brand representing marine oil softgel listings.',
    category: 'Omega-3',
    supplementForm: 'Triglyceride-form fish oil softgel',
    servingInfo: 'Label serving: 2 softgels · Pack of 60 softgels (sample data)',
    ingredients: [
      'Refined anchovy/sardine fish oil (EPA & DHA) — sample label entry',
      'Gelatin softgel shell, glycerin, purified water',
      'Natural lemon oil',
    ],
    samplePriceInr: 640,
    overview:
      'A fictional marine fish oil softgel illustrating differences in source organism, gelatin shell, and serving count compared with algal oil.',
    manufacturerClaims: [
      'Manufacturer-stated claim (unverified): Lemon-flavoured triglyceride fish oil softgels.',
    ],
    safetyAndLimitations: [
      'Derived from fish; unsuitable for individuals with fish allergy or vegetarian/vegan dietary preferences.',
      'Consult a healthcare professional if taking blood thinners or blood pressure medicines.',
    ],
    labReport: {
      batchNumber: 'Sample placeholder only — no matching report',
      testingLaboratory: 'Not provided',
      reportDate: 'Not available',
      testingParameters: [
        'EPA/DHA potency (not submitted)',
        'Mercury & oxidation testing (not submitted)',
      ],
      testResultsSummary:
        'Laboratory test results have not been verified for this sample product.',
      reportReference: 'No report reference available',
      verificationStatus: 'Not verified',
      statusExplanation:
        'Evidence is missing or does not match a verified batch.',
    },
  },
];
