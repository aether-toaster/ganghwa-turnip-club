/* eslint-disable @typescript-eslint/no-unused-vars */
/* ============================================================
   data.js — 샘플 데이터 모음
   ------------------------------------------------------------
   이 파일만 고치면 장소, 닉네임 단어, 순무 색깔, 샘플 방명록을
   바꿀 수 있습니다. (코드를 몰라도 따옴표 안의 글자만 바꾸면 됩니다.)
   ============================================================ */

/* 1) 장소 목록 -------------------------------------------------
   id     : 영어 식별자 (QR 주소에 들어갑니다)
   name   : 화면에 보이는 이름
   lat/lng: 위도/경도
   radius : "이 장소로 볼 범위" 반지름(미터)

   좌표는 2026-07-25 기준 공식 주소·관광 데이터와 공개 지도 좌표를
   대조해 WGS84 형식으로 반영했습니다.

   radius 는 장소 성격에 따라 다르게 잡습니다.
     · 실내 단일 건물   60m   (체험관, 성당)
     · 시장 · 거리      150m  (길쭉해서 넓게)
     · 넓은 야외        250m  (성곽, 갯벌) */
const PLACES = [
  { id: 'sochang',    name: '강화 소창체험관',      lat: 37.7468310, lng: 126.4842210, radius: 80 },
  { id: 'jouyang',    name: '조양방직',             lat: 37.7467662, lng: 126.4780853, radius: 100 },
  { id: 'cathedral',  name: '대한성공회 강화성당',  lat: 37.7484134, lng: 126.4861515, radius: 80 },
  { id: 'dongmun',    name: '강화산성 동문',        lat: 37.7487697, lng: 126.4900627, radius: 150 },
  { id: 'gwangseong', name: '광성보',               lat: 37.6641794, lng: 126.5302453, radius: 250 },
  { id: 'daeryong',   name: '교동 대룡시장',        lat: 37.7823675, lng: 126.2793231, radius: 180 },
];

/* 어느 장소인지 아직 못 정했을 때 쓰는 기본값 */
const CURRENT_PLACE_ID = 'sochang';

/* 위치 정확도가 이 값(미터)보다 나쁘면 자동 추천을 하지 않고
   장소를 직접 고르게 합니다. */
const ACCURACY_LIMIT = 100;

/* 2) 순무 색깔(이미지) 목록 ------------------------------------
   key   : 아래 SEED_ENTRIES 에서 부르는 이름
   file  : assets/turnips/ 안의 이미지 파일 이름
   color : 이미지를 못 불러왔을 때 보여줄 임시 색 */
const TURNIPS = [
  { key: 'purple', file: 'assets/turnips/turnip-main purple.png', color: '#8A1AC8' },
  { key: 'deep',   file: 'assets/turnips/turnip-dark purple.png', color: '#710B64' },
  { key: 'pink',   file: 'assets/turnips/turnip-red pink.png',    color: '#F00154' },
  { key: 'red',    file: 'assets/turnips/turnip-red orange.png',  color: '#FE4654' },
  { key: 'orange', file: 'assets/turnips/turnip-orange.png',      color: '#FD6701' },
  { key: 'yellow', file: 'assets/turnips/turnip-yellow.png',      color: '#FAD530' },
  { key: 'blue',   file: 'assets/turnips/turnip-blue.png',        color: '#4BD5DA' },
];

/* 3) 잎사귀 이미지 목록 (순무밭에 보이는 잎) */
const LEAVES = [
  'assets/leaves/leaf-01.png',
  'assets/leaves/leaf-02.png',
  'assets/leaves/leaf-03.png',
  'assets/leaves/leaf-04.png',
  'assets/leaves/leaf-05.png',
  'assets/leaves/leaf-06.png',
  'assets/leaves/leaf-07.png',
  'assets/leaves/leaf-08.png',
  'assets/leaves/leaf-09.png',
];

/* 4) 랜덤 닉네임 재료 ------------------------------------------
   "앞말 + 뒷말" 로 닉네임이 만들어집니다. 예) 조용한 갯벌 */
const NICKNAME_FIRST = [
  '조용한', '느긋한', '다정한', '뭉근한', '씩씩한', '나른한',
  '촉촉한', '반짝이는', '서늘한', '단단한', '포근한',
  '무던한', '수줍은', '바지런한', '멀리서 온', '오래 걷는', '자주 웃는',
];

const NICKNAME_LAST = [
  '갯벌', '등대', '노을', '소창', '강아지풀', '밀물', '썰물',
  '돌담', '바닷바람', '자전거', '물결', '산책자', '오후', '구름',
  '순무', '보리밭', '나룻배', '초여름',
];

/* 5) 샘플 방명록 20개 ------------------------------------------
   id       : 겹치지 않는 고유 번호 (잎사귀 배치를 고정하는 데 쓰입니다)
   placeId  : 위 PLACES 의 id
   nickname : 작성자 닉네임
   text     : 방명록 본문 (100자 이내)
   turnip   : 위 TURNIPS 의 key
   leaf     : 0~8 (LEAVES 순서, 0이 leaf-01.png)
   date     : 작성일 'YYYY-MM-DD' */
const SEED_ENTRIES = [
  { id: 'gb-01', placeId: 'sochang', nickname: '조용한 갯벌', turnip: 'purple', leaf: 0, date: '2026-07-25',
    text: '실 감는 소리가 좋아서 한참 서 있었어요. 오늘은 급할 게 하나도 없는 하루였습니다.' },
  { id: 'gb-02', placeId: 'sochang', nickname: '다정한 소창', turnip: 'pink', leaf: 1, date: '2026-07-25',
    text: '엄마랑 손수건에 서로 이름을 새겼어요. 아마 오래 쓰게 될 것 같아요.' },
  { id: 'gb-03', placeId: 'sochang', nickname: '느긋한 오후', turnip: 'yellow', leaf: 2, date: '2026-07-22',
    text: '여기 오는 길에 비가 딱 그쳤어요. 그것만으로도 충분히 좋은 날이었습니다.' },
  { id: 'gb-04', placeId: 'sochang', nickname: '멀리서 온 구름', turnip: 'blue', leaf: 3, date: '2026-07-19',
    text: '퇴사하고 처음 온 여행이에요. 아무 계획 없이 걷는 게 이렇게 좋을 줄 몰랐어요.' },
  { id: 'gb-05', placeId: 'sochang', nickname: '수줍은 등대', turnip: 'orange', leaf: 5, date: '2026-07-15',
    text: '혼자 왔는데 하나도 외롭지 않았어요. 다음엔 좋아하는 사람이랑 올게요.' },
  { id: 'gb-06', placeId: 'sochang', nickname: '뭉근한 밀물', turnip: 'red', leaf: 6, date: '2026-07-11',
    text: '천이 한 올씩 짜이는 걸 보다가, 나도 아직 만들어지는 중이구나 생각했어요.' },
  { id: 'gb-07', placeId: 'sochang', nickname: '자주 웃는 노을', turnip: 'deep', leaf: 7, date: '2026-07-05',
    text: '스물아홉의 여름을 여기 한 포기 두고 갑니다. 잘 자라 있어 줘.' },
  { id: 'gb-08', placeId: 'sochang', nickname: '무던한 돌담', turnip: 'yellow', leaf: 8, date: '2026-06-28',
    text: '할머니 생각이 많이 났어요. 다음엔 꼭 손잡고 같이 오고 싶습니다.' },
  { id: 'gb-09', placeId: 'sochang', nickname: '서늘한 물결', turnip: 'blue', leaf: 4, date: '2026-06-14',
    text: '고민이 많은 채로 왔는데 여기서는 이상하게 마음이 조용해졌어요.' },
  { id: 'gb-10', placeId: 'sochang', nickname: '포근한 초여름', turnip: 'pink', leaf: 1, date: '2026-05-30',
    text: '우리 둘의 첫 여행. 오늘의 냄새랑 소리까지 오래 기억할게요.' },

  { id: 'gb-11', placeId: 'jouyang', nickname: '오래 걷는 순무', turnip: 'orange', leaf: 2, date: '2026-07-24',
    text: '오래된 공장에 앉아 커피를 마셨어요. 시간이 천천히 흐르는 곳이네요.' },
  { id: 'gb-12', placeId: 'jouyang', nickname: '반짝이는 나룻배', turnip: 'purple', leaf: 3, date: '2026-07-20',
    text: '사진을 백 장쯤 찍었는데 제일 좋았던 건 그냥 앉아 있던 시간이었어요.' },
  { id: 'gb-13', placeId: 'jouyang', nickname: '단단한 보리밭', turnip: 'red', leaf: 6, date: '2026-07-08',
    text: '올해는 조금 덜 미워하기로 했습니다. 나부터요.' },
  { id: 'gb-14', placeId: 'jouyang', nickname: '나른한 자전거', turnip: 'yellow', leaf: 7, date: '2026-06-21',
    text: '창으로 들어오는 빛이 좋아서 한참 못 나갔어요.' },

  { id: 'gb-15', placeId: 'cathedral', nickname: '조용한 산책자', turnip: 'blue', leaf: 8, date: '2026-07-23',
    text: '아무 말도 안 하고 십 분쯤 앉아 있었어요. 그 십 분이 오늘의 전부였어요.' },
  { id: 'gb-16', placeId: 'cathedral', nickname: '씩씩한 바닷바람', turnip: 'pink', leaf: 0, date: '2026-07-13',
    text: '아픈 친구가 얼른 나았으면 좋겠어요. 여기 두고 갑니다.' },
  { id: 'gb-17', placeId: 'cathedral', nickname: '다정한 강아지풀', turnip: 'deep', leaf: 2, date: '2026-06-30',
    text: '나무 기둥이 오래된 냄새가 났어요. 오래된 것들은 왜 이렇게 다정할까요.' },

  { id: 'gb-18', placeId: 'dongmun', nickname: '바지런한 썰물', turnip: 'orange', leaf: 5, date: '2026-07-21',
    text: '성벽을 따라 한 바퀴 걸었어요. 다리는 아픈데 기분은 개운합니다.' },
  { id: 'gb-19', placeId: 'dongmun', nickname: '느긋한 구름', turnip: 'red', leaf: 3, date: '2026-07-02',
    text: '올라오는 길이 힘들었는데 바람 한 번에 다 잊었어요.' },

  { id: 'gb-20', placeId: 'gwangseong', nickname: '무던한 갯벌', turnip: 'yellow', leaf: 7, date: '2026-07-18',
    text: '바다가 아주 넓어서, 걱정이 조금 작아 보였어요.' },
];

/* 6) 화면에 보이는 주요 문구 -----------------------------------
   이 부분만 고쳐도 앱의 말투를 바꿀 수 있습니다. */
const COPY = {
  homeIntro:
    '강화도 곳곳에는 누군가 남기고 간 마음이 자라고 있어요.\n' +
    '먼저 온 사람의 순무를 만나고, 당신의 순무도 한 포기 심어주세요.',
  homeCta: '순무밭 둘러보기',
  fieldTitle: '2026 순무밭',
  plantQuestion: '강화도에 어떤 마음을 심고 갈까요?',
  plantPlaceholder: '이곳에서의 마음을 100자 안에 담아주세요.',
};
