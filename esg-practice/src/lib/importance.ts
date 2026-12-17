// 消息重要性評分（0～100），規則透明、可自行調整權重
import { WATCHLIST } from "./watchlist";

export type ScorableItem = {
  id: string;
  title: string;
  topic: string;
  kind: "official" | "media";
  publishedAt: string;
  watch?: string;
};

export type Importance = {
  score: number;
  level: "high" | "medium" | "low";
  reasons: string[];
};

const WATCH_GROUP = new Map(WATCHLIST.map((w) => [w.id, w.group]));

// 1. 來源權威性
const GROUP_WEIGHT: Record<string, [number, string]> = {
  tw: [18, "台灣主管機關相關"],
  standards: [15, "國際準則與法規"],
  assurance: [12, "確信規範"],
  initiatives: [10, "減碳倡議與標準"],
  ratings: [8, "評等與永續金融"],
  reports: [6, "年度報告"],
  social: [5, "社會影響力"],
  media: [3, "追蹤媒體"],
};

// 2. 主題對 ESG 管理師實務的影響
const TOPIC_WEIGHT: Record<string, number> = {
  policy: 12,
  disclosure: 12,
  carbon: 12,
  inventory: 10,
  cbam: 10,
  assurance: 8,
  finance: 6,
  netzero: 5,
  climate: 3,
  social: 3,
};

// 3. 標題出現「規範有變動」的字眼
const ACTION_WORDS =
  /預告|修正|修訂|公告|發布|施行|生效|上路|新制|草案|定案|延後|豁免|費率|罰|期限|截止|申報|amend|final|adopt|publish|release|delay|deadline|consultation|exposure draft|proposal/i;
const RULE_WORDS =
  /準則|辦法|規定|規範|法規|條例|指引|要點|作業|standard|directive|regulation|rule|guidance|framework/i;

// 4. 降低一般活動、得獎、廣告類消息
const NOISE_WORDS = /抽獎|得獎|獲獎|頒獎|榮獲|肯定|論壇|講座|活動|徵選|award|webinar|podcast|sponsored/i;

function recencyBonus(ageDays: number): [number, string | null] {
  if (ageDays <= 3) return [20, "3 天內"];
  if (ageDays <= 7) return [14, "本週"];
  if (ageDays <= 30) return [7, null];
  if (ageDays <= 90) return [2, null];
  if (ageDays <= 180) return [-5, null];
  return [-10, null]; // 半年以上的舊消息往後排
}

// 5. 多家媒體同時報導 → 議題熱度高（以標題字元二元組相似度判斷）
function bigrams(title: string) {
  const t = title.replace(/[\s\p{P}\p{S}]/gu, "").toLowerCase();
  const set = new Set<string>();
  for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2));
  return set;
}

function similarity(a: Set<string>, b: Set<string>) {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

/** 計算每則消息「近 14 天內有幾則相似報導」 */
function coverageCounts(items: ScorableItem[], now: number) {
  const recent = items.filter((i) => now - Date.parse(i.publishedAt) <= 14 * 86_400_000);
  const grams = recent.map((i) => bigrams(i.title));
  const counts = new Map<string, number>();
  for (let a = 0; a < recent.length; a++) {
    let c = 0;
    for (let b = 0; b < recent.length; b++) {
      if (a !== b && similarity(grams[a], grams[b]) >= 0.3) c++;
    }
    counts.set(recent[a].id, c);
  }
  return counts;
}

export function scoreItems(items: ScorableItem[], now: number): Map<string, Importance> {
  const coverage = coverageCounts(items, now);
  const result = new Map<string, Importance>();

  for (const item of items) {
    let score = 0;
    const reasons: string[] = [];

    if (item.kind === "official") {
      score += 35; // 官方公告權重（原 25）
      reasons.push("官方公告");
    }
    const group = item.watch ? WATCH_GROUP.get(item.watch) : undefined;
    if (group && GROUP_WEIGHT[group]) {
      const [w, label] = GROUP_WEIGHT[group];
      score += w;
      reasons.push(label);
    }

    score += TOPIC_WEIGHT[item.topic] ?? 0;

    const isAction = ACTION_WORDS.test(item.title);
    const isRule = RULE_WORDS.test(item.title);
    if (isAction && isRule) {
      score += 18;
      reasons.push("法規／準則變動");
    } else if (isAction || isRule) {
      score += 8;
    }

    if (NOISE_WORDS.test(item.title)) score -= 12;

    const cov = coverage.get(item.id) ?? 0;
    if (cov >= 2) {
      score += Math.min(cov * 3, 12);
      reasons.push(`${cov + 1} 則相關報導`);
    }

    const [bonus, label] = recencyBonus((now - Date.parse(item.publishedAt)) / 86_400_000);
    score += bonus;
    if (label) reasons.push(label);

    score = Math.max(0, Math.min(100, Math.round(score)));
    result.set(item.id, {
      score,
      level: score >= 55 ? "high" : score >= 40 ? "medium" : "low",
      reasons,
    });
  }
  return result;
}
