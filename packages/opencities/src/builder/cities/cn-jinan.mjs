import { GEDTM, townGround } from "../gedtm.mjs";

// Jinan lies between the Yellow River plain and the first limestone hills of Mount Tai. Springs rise where the two meet, in the old town.
export default {
  // The world's usual heights hold rooftops, which put false hills under the old town and the new business district.
  box: [36.58, 116.93, 36.75, 117.17], ground: townGround, groundSource: GEDTM, bare: true,
  // September 10, 2026 had no clouds. The satellite's own squares meet in the middle of the city, and so do those of WorldCover.
  greenery: {
    day: ["S2B_MSIL2A_20260910T025519_R032_T50SNF_20260910T055424", "S2B_MSIL2A_20260910T025519_R032_T50SMF_20260910T055424"], cover: ["ESA_WorldCover_10m_2021_v200_N36E117", "ESA_WorldCover_10m_2021_v200_N36E114"],
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" },
  },
};
