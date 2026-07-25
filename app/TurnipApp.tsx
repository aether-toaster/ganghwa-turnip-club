"use client";

import { useEffect, useState } from "react";

declare global {
  interface Window {
    __turnipAppLoad?: Promise<void>;
  }
}

function loadClassicScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-turnip-src="${src}"]`,
    );
    if (existing?.dataset.loaded === "true") {
      resolve();
      return;
    }
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error(src)), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.defer = true;
    script.dataset.turnipSrc = src;
    script.addEventListener(
      "load",
      () => {
        script.dataset.loaded = "true";
        resolve();
      },
      { once: true },
    );
    script.addEventListener("error", () => reject(new Error(src)), {
      once: true,
    });
    document.body.appendChild(script);
  });
}

const appMarkup = String.raw`
<div class="phone" id="phone">
  <section class="screen screen--home is-active" id="screen-home" aria-label="강화순무클럽 홈">
    <div class="screen__body home">
      <h1 class="home__logo">
        <img src="/assets/logo/logo.png" alt="강화순무클럽" class="home__logoImg" id="logoImg" />
        <span class="home__logoText" id="logoText" aria-hidden="true">강화순무클럽</span>
      </h1>
      <div class="home__art" id="homeArt" aria-hidden="true">
        <img
          src="/assets/turnips/turnip-main%20purple.png"
          alt=""
          class="home__heroImg"
          fetchpriority="high"
        />
      </div>
      <p class="home__intro" id="homeIntro"></p>
    </div>
    <div class="screen__footer">
      <button type="button" class="btn btn--primary" data-go="field" id="homeCta">순무밭 둘러보기</button>
    </div>
  </section>

  <section class="screen screen--locate" id="screen-locate" aria-label="장소 확인" hidden>
    <header class="topbar">
      <button type="button" class="iconBtn" id="locateBack" aria-label="뒤로 가기">
        <span class="iconBtn__chev" aria-hidden="true"></span>
      </button>
      <div class="topbar__titles">
        <h2 class="topbar__title">어디에 심을까요</h2>
      </div>
      <span class="topbar__spacer" aria-hidden="true"></span>
    </header>
    <div class="screen__body locate" id="locateBody" aria-live="polite"></div>
    <div class="screen__footer" id="locateFooter"></div>
  </section>

  <section class="screen screen--field" id="screen-field" aria-label="순무밭" hidden>
    <header class="topbar">
      <button type="button" class="iconBtn" data-go="home" aria-label="홈으로 돌아가기">
        <span class="iconBtn__chev" aria-hidden="true"></span>
      </button>
      <div class="topbar__titles">
        <h2 class="topbar__title">2026 순무밭</h2>
        <button type="button" class="topbar__sub topbar__sub--btn" id="fieldSub"
                aria-label="장소 바꾸기">강화도 전체 · 순무 0포기</button>
      </div>
      <span class="topbar__spacer" aria-hidden="true"></span>
    </header>
    <div class="filters" role="group" aria-label="순무 필터">
      <button type="button" class="chip" data-filter="all">전체 순무</button>
      <button type="button" class="chip is-on" data-filter="here" aria-pressed="true">이곳의 순무</button>
      <button type="button" class="chip" data-filter="recent">최근 순무</button>
    </div>
    <div class="screen__body field" id="fieldBody">
      <div class="field__grid" id="fieldGrid"></div>
      <p class="field__empty" id="fieldEmpty" hidden>아직 심어진 순무가 없어요.<br />첫 순무를 심어보세요.</p>
      <p class="field__hint">잎을 누르면 순무를 볼 수 있어요</p>
    </div>
    <div class="screen__footer screen__footer--float">
      <button type="button" class="btn btn--primary" data-go="plant">내 순무 심기</button>
    </div>
  </section>

  <section class="screen screen--plant" id="screen-plant" aria-label="내 순무 심기" hidden>
    <header class="topbar">
      <button type="button" class="iconBtn" data-go="field" aria-label="순무밭으로 돌아가기">
        <span class="iconBtn__chev" aria-hidden="true"></span>
      </button>
      <div class="topbar__titles">
        <h2 class="topbar__title">내 순무 심기</h2>
      </div>
      <span class="topbar__spacer" aria-hidden="true"></span>
    </header>
    <div class="screen__body plant">
      <div class="nick nick--place">
        <span class="nick__label">심는 곳</span>
        <strong class="nick__name" id="plantPlace">강화 소창체험관</strong>
        <button type="button" class="nick__reroll" id="placeChange" aria-label="심을 장소 바꾸기">바꾸기</button>
      </div>
      <div class="nick">
        <span class="nick__label">오늘의 이름</span>
        <strong class="nick__name" id="nickName" aria-live="polite">조용한 갯벌</strong>
        <button type="button" class="nick__reroll" id="nickReroll" aria-label="닉네임 다시 뽑기">
          <span aria-hidden="true">↺</span> 다시 뽑기
        </button>
      </div>
      <label class="plant__q" for="plantText">강화도에 어떤 마음을 심고 갈까요?</label>
      <div class="ta">
        <textarea id="plantText" class="ta__input" maxlength="100" rows="4"
                  placeholder="이곳에서의 마음을 100자 안에 담아주세요."
                  aria-describedby="plantCount"></textarea>
        <span class="ta__count" id="plantCount" aria-live="polite">0 / 100</span>
      </div>
      <div class="stage" id="stage">
        <button type="button" class="stage__turnip is-off" id="dragTurnip"
                aria-label="내 순무. 글을 쓰면 활성화됩니다."></button>
        <p class="stage__guide" id="stageGuide">글을 쓰면 순무가 깨어나요</p>
      </div>
    </div>
    <div class="soil" id="soil" aria-hidden="true">
      <span class="soil__label" id="soilLabel">여기에 순무를 놓아주세요</span>
    </div>
    <div class="screen__footer screen__footer--soil">
      <button type="button" class="btn btn--ghost" id="plantFallback" disabled>
        드래그가 어려우신가요? 눌러서 심기
      </button>
    </div>
  </section>

  <section class="screen screen--done" id="screen-done" aria-label="심기 완료" hidden>
    <div class="screen__body done">
      <div class="done__soil">
        <div class="done__leaf" id="doneLeaf" aria-hidden="true"></div>
      </div>
      <p class="done__copy" id="doneCopy"></p>
    </div>
    <div class="screen__footer">
      <button type="button" class="btn btn--primary" id="doneGoMine">내 순무 보러 가기</button>
      <button type="button" class="btn btn--text" data-go="field">순무밭 더 둘러보기</button>
    </div>
  </section>

  <div class="sheetWrap" id="sheetWrap" hidden>
    <div class="sheet__backdrop" id="sheetBackdrop"></div>
    <div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetNick">
      <div class="sheet__grab" id="sheetGrab" aria-hidden="true"><span></span></div>
      <button type="button" class="sheet__close" id="sheetClose" aria-label="닫기">
        <span aria-hidden="true">✕</span>
      </button>
      <div class="sheet__art" id="sheetArt" aria-hidden="true"></div>
      <p class="sheet__nick" id="sheetNick">조용한 갯벌</p>
      <p class="sheet__text" id="sheetText"></p>
      <div class="sheet__meta">
        <span id="sheetPlace">강화 소창체험관</span>
        <span class="sheet__dot" aria-hidden="true">·</span>
        <span id="sheetDate">2026년 7월 25일</span>
      </div>
    </div>
  </div>

  <div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
</div>`;

export function TurnipApp() {
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    window.__turnipAppLoad ??= loadClassicScript("/data.js").then(() =>
      loadClassicScript("/app.js?v=chronological-order-20260726"),
    );
    window.__turnipAppLoad.catch(() => setLoadError(true));
  }, []);

  return (
    <>
      <main
        className="turnip-app-shell"
        dangerouslySetInnerHTML={{ __html: appMarkup }}
      />
      {loadError ? (
        <p className="appLoadError" role="alert">
          화면을 불러오지 못했어요. 새로고침해 주세요.
        </p>
      ) : null}
    </>
  );
}
