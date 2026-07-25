import { ensureSchema, getD1 } from "../../../db";

const PLACE_IDS = new Set([
  "sochang",
  "jouyang",
  "cathedral",
  "dongmun",
  "gwangseong",
  "daeryong",
]);
const TURNIPS = new Set([
  "purple",
  "deep",
  "pink",
  "red",
  "orange",
  "yellow",
  "blue",
]);

type EntryRow = {
  id: string;
  placeId: string;
  placeName: string | null;
  nickname: string;
  text: string;
  turnip: string;
  leaf: number;
  date: string;
  createdAt: number;
};

function normalizePlaceName(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function customPlaceId(name: string) {
  const normalized = normalizePlaceName(name).toLowerCase();
  let hash = 2166136261;
  for (let index = 0; index < normalized.length; index += 1) {
    hash ^= normalized.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `custom-${(hash >>> 0).toString(36)}`;
}

function json(data: unknown, init?: ResponseInit) {
  const headers = new Headers(init?.headers);
  headers.set("Cache-Control", "no-store");
  return Response.json(data, { ...init, headers });
}

function requestIsSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

function koreaDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function readSmallJson(request: Request) {
  const raw = await request.text();
  if (raw.length > 4096) throw new Error("payload-too-large");
  return JSON.parse(raw) as Record<string, unknown>;
}

export async function GET() {
  try {
    await ensureSchema();
    const result = await getD1()
      .prepare(
        `SELECT
          id,
          place_id AS placeId,
          place_name AS placeName,
          nickname,
          content AS text,
          turnip,
          leaf,
          entry_date AS date,
          created_at AS createdAt
        FROM entries
        ORDER BY created_at DESC
        LIMIT 300`,
      )
      .all<EntryRow>();

    return json({ entries: result.results ?? [] });
  } catch (error) {
    console.error("entries GET failed", error);
    return json(
      { error: "공유 순무를 불러오지 못했습니다." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  if (!requestIsSameOrigin(request)) {
    return json({ error: "허용되지 않은 요청입니다." }, { status: 403 });
  }

  try {
    const payload = await readSmallJson(request);
    const placeId = typeof payload.placeId === "string" ? payload.placeId : "";
    const requestedPlaceName =
      typeof payload.placeName === "string"
        ? normalizePlaceName(payload.placeName)
        : "";
    const isKnownPlace = PLACE_IDS.has(placeId);
    const isCustomPlace =
      requestedPlaceName.length > 0 &&
      requestedPlaceName.length <= 40 &&
      placeId === customPlaceId(requestedPlaceName);
    const nickname =
      typeof payload.nickname === "string" ? payload.nickname.trim() : "";
    const text = typeof payload.text === "string" ? payload.text.trim() : "";
    const turnip = typeof payload.turnip === "string" ? payload.turnip : "";
    const leaf = Number(payload.leaf);

    if (!isKnownPlace && !isCustomPlace) {
      return json({ error: "올바른 장소를 선택해 주세요." }, { status: 400 });
    }
    if (!nickname || nickname.length > 40) {
      return json({ error: "닉네임을 확인해 주세요." }, { status: 400 });
    }
    if (!text || text.length > 100) {
      return json(
        { error: "마음은 1자 이상 100자 이하로 적어 주세요." },
        { status: 400 },
      );
    }
    if (!TURNIPS.has(turnip) || !Number.isInteger(leaf) || leaf < 0 || leaf > 8) {
      return json({ error: "순무 모양을 확인해 주세요." }, { status: 400 });
    }

    await ensureSchema();
    const createdAt = Date.now();
    const entry: EntryRow = {
      id: `entry-${crypto.randomUUID()}`,
      placeId,
      placeName: isCustomPlace ? requestedPlaceName : null,
      nickname,
      text,
      turnip,
      leaf,
      date: koreaDate(),
      createdAt,
    };

    await getD1()
      .prepare(
        `INSERT INTO entries
          (id, place_id, place_name, nickname, content, turnip, leaf, entry_date, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        entry.id,
        entry.placeId,
        entry.placeName,
        entry.nickname,
        entry.text,
        entry.turnip,
        entry.leaf,
        entry.date,
        entry.createdAt,
      )
      .run();

    return json({ entry }, { status: 201 });
  } catch (error) {
    console.error("entries POST failed", error);
    const status =
      error instanceof Error && error.message === "payload-too-large" ? 413 : 500;
    return json(
      { error: status === 413 ? "요청 내용이 너무 큽니다." : "순무를 저장하지 못했습니다." },
      { status },
    );
  }
}
