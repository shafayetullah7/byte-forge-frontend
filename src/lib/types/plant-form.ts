import type { CreatePlantRequest, UpdatePlantRequest, PlantVariantInput, ProductTranslationInput } from "~/lib/api/types/seller.types";

// ========================
// Plant Form Types
// ========================

export interface PlantVariantForm {
  id: string;
  sku: string;
  price: number | "";
  inventoryCount: number | "";
  trackInventory: boolean;
  lowStockThreshold: number | "";
  isBase: boolean;
  isActive: boolean;
  mediaIds: string[];
  mediaUrls: string[];
  growthStage: string;
  plantForm: string;
  variegation: string;
  leafDensity: string;
  stemCount: number | "";
  currentHeight: string;
  currentSpread: string;
  propagationType: string;
  containerType: string;
  containerSize: string;
  bundleType: string;
  translations: {
    en: { title: string };
    bn: { title: string };
  };
}

export interface CareGuideSection {
  lightInstructions: string;
  wateringInstructions: string;
  humidityInstructions: string;
  fertilizerSchedule: string;
  repottingFrequency: string;
  pruningNotes: string;
  commonProblems: string;
  seasonalCare: string;
}

export interface PlantTranslation {
  name: string;
  shortDescription: string;
  description: string;
}

export interface PlantDetailsTranslation {
  commonNames: string;
  origin: string;
  soilType: string;
  toxicityInfo: string;
}

export interface PlantFormState {
  thumbnail: { id: string | null; url: string | null };
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  slug: string;
  translations: {
    en: PlantTranslation;
    bn: PlantTranslation;
  };
  plantDetails: {
    categoryId: string;
    tagIds: string[];
    scientificName: string;
    lightRequirement: string;
    wateringFrequency: string;
    humidityLevel: string;
    temperatureRange: string;
    careDifficulty: string;
    growthRate: string;
    matureHeight: string;
    matureSpread: string;
    translations: {
      en: PlantDetailsTranslation;
      bn: PlantDetailsTranslation;
    };
  };
  variants: PlantVariantForm[];
  careGuide: {
    en: CareGuideSection;
    bn: CareGuideSection;
  };
}

// ========================
// Factory
// ========================

let variantIdCounter = 0;

export function createEmptyVariant(): PlantVariantForm {
  return {
    id: `variant-${++variantIdCounter}`,
    sku: "",
    price: "",
    inventoryCount: "",
    trackInventory: true,
    lowStockThreshold: "",
    isBase: true,
    isActive: true,
    mediaIds: [],
    mediaUrls: [],
    growthStage: "JUVENILE",
    plantForm: "UPRIGHT",
    variegation: "NONE",
    leafDensity: "MODERATE",
    stemCount: 1,
    currentHeight: "",
    currentSpread: "",
    propagationType: "CUTTING",
    containerType: "NURSERY_POT",
    containerSize: "",
    bundleType: "",
    translations: {
      en: { title: "" },
      bn: { title: "" },
    },
  };
}

const emptyCareGuideSection: CareGuideSection = {
  lightInstructions: "",
  wateringInstructions: "",
  humidityInstructions: "",
  fertilizerSchedule: "",
  repottingFrequency: "",
  pruningNotes: "",
  commonProblems: "",
  seasonalCare: "",
};

export function createEmptyForm(): PlantFormState {
  return {
    thumbnail: { id: null, url: null },
    status: "DRAFT",
    slug: "",
    translations: {
      en: { name: "", shortDescription: "", description: "" },
      bn: { name: "", shortDescription: "", description: "" },
    },
    plantDetails: {
      categoryId: "",
      tagIds: [],
      scientificName: "",
      lightRequirement: "",
      wateringFrequency: "",
      humidityLevel: "",
      temperatureRange: "",
      careDifficulty: "",
      growthRate: "",
      matureHeight: "",
      matureSpread: "",
      translations: {
        en: { commonNames: "", origin: "", soilType: "", toxicityInfo: "" },
        bn: { commonNames: "", origin: "", soilType: "", toxicityInfo: "" },
      },
    },
    variants: [createEmptyVariant()],
    careGuide: {
      en: { ...emptyCareGuideSection },
      bn: { ...emptyCareGuideSection },
    },
  };
}

// ========================
// Helpers
// ========================

function clean(value: string): string | undefined {
  return value.trim() || undefined;
}

function hasCareSection(section: CareGuideSection): boolean {
  return Boolean(
    section.lightInstructions ||
    section.wateringInstructions ||
    section.humidityInstructions ||
    section.fertilizerSchedule ||
    section.repottingFrequency ||
    section.pruningNotes ||
    section.commonProblems ||
    section.seasonalCare
  );
}

function variantHasAttributes(v: PlantVariantForm): boolean {
  return Boolean(
    v.growthStage || v.plantForm || v.variegation || v.leafDensity ||
    v.stemCount || v.currentHeight || v.currentSpread ||
    v.propagationType || v.containerType || v.containerSize || v.bundleType
  );
}

// ========================
// Transform: Form State → Backend DTO
// ========================

function buildPlantDto(form: PlantFormState): Omit<CreatePlantRequest, "thumbnailId"> {
  const translations: ProductTranslationInput[] = [
    {
      locale: "en",
      name: form.translations.en.name,
      ...(form.translations.en.shortDescription && { shortDescription: form.translations.en.shortDescription }),
      ...(form.translations.en.description && { description: form.translations.en.description }),
    },
  ];

  if (form.translations.bn.name.trim()) {
    translations.push({
      locale: "bn",
      name: form.translations.bn.name,
      ...(form.translations.bn.shortDescription && { shortDescription: form.translations.bn.shortDescription }),
      ...(form.translations.bn.description && { description: form.translations.bn.description }),
    });
  }

  const variants = form.variants.map((v) => {
    const trackInventory = v.trackInventory;
    const variant: PlantVariantInput = {
      sku: clean(v.sku),
      price: typeof v.price === "number" ? v.price : 0,
      inventoryCount:
        trackInventory && typeof v.inventoryCount === "number"
          ? v.inventoryCount
          : 0,
      trackInventory,
      lowStockThreshold:
        trackInventory && typeof v.lowStockThreshold === "number"
          ? v.lowStockThreshold
          : 5,
      isBase: v.isBase,
      isActive: v.isActive,
      translations: {
        en: { title: v.translations.en.title.trim() },
        bn: { title: v.translations.bn.title.trim() },
      },
    };

    if (variantHasAttributes(v)) {
      variant.plantAttributes = {
        growthStage: v.growthStage || "JUVENILE",
        plantForm: v.plantForm || "UPRIGHT",
        variegation: v.variegation || "NONE",
        leafDensity: v.leafDensity || "MODERATE",
        stemCount: typeof v.stemCount === "number" ? v.stemCount : 1,
        currentHeight: clean(v.currentHeight),
        currentSpread: clean(v.currentSpread),
        propagationType: v.propagationType || "CUTTING",
        containerType: v.containerType || "NURSERY_POT",
        containerSize: clean(v.containerSize),
        bundleType: clean(v.bundleType),
      };
    }

    if (v.mediaIds.length > 0) {
      variant.mediaIds = v.mediaIds;
    }

    return variant;
  });

  const careGuide: CreatePlantRequest["careGuide"] = hasCareSection(form.careGuide.en) || hasCareSection(form.careGuide.bn)
    ? {
        ...(hasCareSection(form.careGuide.en)
          ? {
              en: {
                lightInstructions: clean(form.careGuide.en.lightInstructions),
                wateringInstructions: clean(form.careGuide.en.wateringInstructions),
                humidityInstructions: clean(form.careGuide.en.humidityInstructions),
                fertilizerSchedule: clean(form.careGuide.en.fertilizerSchedule),
                repottingFrequency: clean(form.careGuide.en.repottingFrequency),
                pruningNotes: clean(form.careGuide.en.pruningNotes),
                commonProblems: clean(form.careGuide.en.commonProblems),
                seasonalCare: clean(form.careGuide.en.seasonalCare),
              },
            }
          : {}),
        ...(hasCareSection(form.careGuide.bn)
          ? {
              bn: {
                lightInstructions: clean(form.careGuide.bn.lightInstructions),
                wateringInstructions: clean(form.careGuide.bn.wateringInstructions),
                humidityInstructions: clean(form.careGuide.bn.humidityInstructions),
                fertilizerSchedule: clean(form.careGuide.bn.fertilizerSchedule),
                repottingFrequency: clean(form.careGuide.bn.repottingFrequency),
                pruningNotes: clean(form.careGuide.bn.pruningNotes),
                commonProblems: clean(form.careGuide.bn.commonProblems),
                seasonalCare: clean(form.careGuide.bn.seasonalCare),
              },
            }
          : {}),
      }
    : undefined;

  const pd = form.plantDetails;

  return {
    ...(form.slug.trim() && { slug: form.slug.trim() }),
    status: form.status,
    translations,
    plantDetails: {
      categoryId: pd.categoryId,
      ...(pd.tagIds.length > 0 && { tagIds: pd.tagIds }),
      scientificName: clean(pd.scientificName),
      lightRequirement: pd.lightRequirement,
      wateringFrequency: pd.wateringFrequency,
      humidityLevel: pd.humidityLevel,
      temperatureRange: clean(pd.temperatureRange),
      careDifficulty: pd.careDifficulty,
      growthRate: pd.growthRate || undefined,
      matureHeight: clean(pd.matureHeight),
      matureSpread: clean(pd.matureSpread),
      translations: {
        en: {
          commonNames: clean(pd.translations.en.commonNames),
          origin: clean(pd.translations.en.origin),
          soilType: clean(pd.translations.en.soilType),
          toxicityInfo: clean(pd.translations.en.toxicityInfo),
        },
        bn: {
          commonNames: clean(pd.translations.bn.commonNames),
          origin: clean(pd.translations.bn.origin),
          soilType: clean(pd.translations.bn.soilType),
          toxicityInfo: clean(pd.translations.bn.toxicityInfo),
        },
      },
    },
    variants,
    ...(careGuide && { careGuide }),
  };
}

export function toCreatePlantDto(form: PlantFormState): CreatePlantRequest {
  const thumbnailId = form.thumbnail.id;
  if (!thumbnailId) throw new Error("Thumbnail ID is required");
  return { ...buildPlantDto(form), thumbnailId };
}

const SERVER_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isServerUuid(id: string): boolean {
  return SERVER_UUID_REGEX.test(id);
}

export function toUpdatePlantDto(form: PlantFormState, includeEmptyCareGuide = false): UpdatePlantRequest {
  const dto = buildPlantDto(form);
  const variants = dto.variants.map((input, index) => {
    const variant = { ...input };
    delete variant.inventoryCount;
    delete variant.trackInventory;
    delete variant.lowStockThreshold;
    const id = form.variants[index]?.id;
    return { ...variant, ...(id && isServerUuid(id) ? { id } : {}) };
  });

  return {
    ...dto,
    ...(form.thumbnail.id ? { thumbnailId: form.thumbnail.id } : {}),
    variants,
    ...(includeEmptyCareGuide ? {
      careGuide: { en: dto.careGuide?.en ?? {}, bn: dto.careGuide?.bn ?? {} },
    } : {}),
  };
}

export function fromPlantDetailToForm(plant: import("~/lib/api/types/seller.types").PlantDetail): PlantFormState {
  const details = plant.plantDetails;
  const care = plant.careInstructions;

  return {
    thumbnail: plant.thumbnail
      ? { id: plant.thumbnail.id, url: plant.thumbnail.url }
      : { id: null, url: null },
    status: plant.status,
    slug: plant.slug,
    translations: {
      en: {
        name: plant.translations.en.name ?? "",
        shortDescription: plant.translations.en.shortDescription ?? "",
        description: plant.translations.en.description ?? "",
      },
      bn: {
        name: plant.translations.bn.name ?? "",
        shortDescription: plant.translations.bn.shortDescription ?? "",
        description: plant.translations.bn.description ?? "",
      },
    },
    plantDetails: {
      categoryId: details?.categoryId ?? "",
      tagIds: details?.tags?.map((tag) => tag.id) ?? [],
      scientificName: details?.scientificName ?? "",
      lightRequirement: details?.lightRequirement ?? "",
      wateringFrequency: details?.wateringFrequency ?? "",
      humidityLevel: details?.humidityLevel ?? "",
      temperatureRange: details?.temperatureRange ?? "",
      careDifficulty: details?.careDifficulty ?? "",
      growthRate: details?.growthRate ?? "",
      matureHeight: details?.matureHeight ?? "",
      matureSpread: details?.matureSpread ?? "",
      translations: {
        en: {
          commonNames: details?.translations.en.commonNames ?? "",
          origin: details?.translations.en.origin ?? "",
          soilType: details?.translations.en.soilType ?? "",
          toxicityInfo: details?.translations.en.toxicityInfo ?? "",
        },
        bn: {
          commonNames: details?.translations.bn.commonNames ?? "",
          origin: details?.translations.bn.origin ?? "",
          soilType: details?.translations.bn.soilType ?? "",
          toxicityInfo: details?.translations.bn.toxicityInfo ?? "",
        },
      },
    },
    variants: plant.variants.map((variant) => {
      const attrs = variant.plantAttributes;

      return {
        id: variant.id,
        sku: variant.sku ?? "",
        price: parseFloat(variant.price) || "",
        inventoryCount: variant.inventoryCount,
        trackInventory: variant.trackInventory,
        lowStockThreshold: variant.lowStockThreshold,
        isBase: variant.isBase,
        isActive: variant.isActive,
        mediaIds: variant.media.map((media) => media.mediaId),
        mediaUrls: variant.media.map((media) => media.url),
        growthStage: attrs?.growthStage ?? "JUVENILE",
        plantForm: attrs?.plantForm ?? "UPRIGHT",
        variegation: attrs?.variegation ?? "NONE",
        leafDensity: attrs?.leafDensity ?? "MODERATE",
        stemCount: attrs?.stemCount ?? 1,
        currentHeight: attrs?.currentHeight ?? "",
        currentSpread: attrs?.currentSpread ?? "",
        propagationType: attrs?.propagationType ?? "CUTTING",
        containerType: attrs?.containerType ?? "NURSERY_POT",
        containerSize: attrs?.containerSize ?? "",
        bundleType: attrs?.bundleType ?? "",
        translations: {
          en: { title: variant.translations.en.title ?? "" },
          bn: { title: variant.translations.bn.title ?? "" },
        },
      };
    }),
    careGuide: {
      en: {
        lightInstructions: care?.translations.en.lightInstructions ?? "",
        wateringInstructions: care?.translations.en.wateringInstructions ?? "",
        humidityInstructions: care?.translations.en.humidityInstructions ?? "",
        fertilizerSchedule: care?.translations.en.fertilizerSchedule ?? "",
        repottingFrequency: care?.translations.en.repottingFrequency ?? "",
        pruningNotes: care?.translations.en.pruningNotes ?? "",
        commonProblems: care?.translations.en.commonProblems ?? "",
        seasonalCare: care?.translations.en.seasonalCare ?? "",
      },
      bn: {
        lightInstructions: care?.translations.bn.lightInstructions ?? "",
        wateringInstructions: care?.translations.bn.wateringInstructions ?? "",
        humidityInstructions: care?.translations.bn.humidityInstructions ?? "",
        fertilizerSchedule: care?.translations.bn.fertilizerSchedule ?? "",
        repottingFrequency: care?.translations.bn.repottingFrequency ?? "",
        pruningNotes: care?.translations.bn.pruningNotes ?? "",
        commonProblems: care?.translations.bn.commonProblems ?? "",
        seasonalCare: care?.translations.bn.seasonalCare ?? "",
      },
    },
  };
}
