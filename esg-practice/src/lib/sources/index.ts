import { ccaSources } from "./cca";
import { fscSources } from "./fsc";
import { googleNewsSources } from "./google-news";
import { issbSources } from "./issb";

export type { RawItem, Source, SourceKind } from "./common";

// 要新增來源，在這裡加進陣列即可
export const SOURCES = [...fscSources, ...ccaSources, ...issbSources, ...googleNewsSources];
