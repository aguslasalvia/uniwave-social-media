import { ExploreData } from "@/core/Explore";
import { USE_MOCKS } from "@/utils/config";

// The backend has no events or groups yet, so outside of the mocks there is
// nothing to show.
export const exploreData: ExploreData = USE_MOCKS
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("@/mocks/explore").mockExploreData
  : { categories: [], trendingEvents: [], studyGroups: [] };
