// 화면 모드 전환. 저장된 선택이 없으면 기기 설정을 따른다.
(function () {
  "use strict";
  var btn = document.getElementById("themeToggle");
  if (!btn) return;
  var root = document.documentElement;

  function isDark() {
    if (root.dataset.theme) return root.dataset.theme === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function render() {
    btn.setAttribute("aria-pressed", String(isDark()));
  }

  btn.hidden = false;
  render();
  btn.addEventListener("click", function () {
    var next = isDark() ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) { /* 저장이 막혀도 이번 화면에서는 바뀐다 */ }
    render();
  });
})();

// 지금 보고 있는 구획을 메뉴에 표시한다
(function () {
  "use strict";
  if (!("IntersectionObserver" in window)) return;
  var links = {}; // 구획 id → 그 구획을 가리키는 메뉴 링크들 (가운데 메뉴와 오른쪽 점)
  document.querySelectorAll(".pill a, .dots a").forEach(function (a) {
    var id = a.getAttribute("href").slice(1);
    (links[id] = links[id] || []).push(a);
  });
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      Object.keys(links).forEach(function (id) {
        links[id].forEach(function (a) {
          if (id === e.target.id) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    });
  }, { rootMargin: "-30% 0px -60% 0px" });
  Object.keys(links).forEach(function (id) {
    var el = document.getElementById(id);
    if (el) seen.observe(el);
  });
})();

// 화면 아래에 있던 덩어리가 들어올 때 한 번 올라온다. 스크립트가 없으면 처음부터 보인다.
(function () {
  "use strict";
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var blocks = document.querySelectorAll(
    "main figure, .stats, .lists > div, .story, .exp, .cards, .contact-card, .facts, .work, .flow, .calc, .plain, .doc-next"
  );
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      seen.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  blocks.forEach(function (el) {
    // 처음 화면에 이미 보이는 것, 다른 덩어리 안에 든 것은 그대로 둔다
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    if (el.parentElement.closest(".reveal")) return;
    el.classList.add("reveal");
    seen.observe(el);
  });
})();

// 자세히 보기 안의 "한 일"은 제목만 늘어놓고, 누르면 문서 창으로 연다.
// 스크립트가 없으면 지금처럼 그 자리에 다 보인다.
(function () {
  "use strict";
  var works = document.querySelectorAll(".exp-doc .work");
  if (!works.length || !window.HTMLDialogElement) return;

  var dialog = document.createElement("dialog");
  dialog.className = "doc-dialog";
  dialog.setAttribute("aria-labelledby", "docDialogTitle");
  dialog.innerHTML =
    '<header><div><p></p><h2 id="docDialogTitle"></h2></div>' +
    '<form method="dialog"><button class="zoom-close">닫기</button></form></header>' +
    '<div class="doc-dialog-body work"></div>';
  document.body.appendChild(dialog);
  var project = dialog.querySelector("header p");
  var title = dialog.querySelector("h2");
  var body = dialog.querySelector(".doc-dialog-body");
  var from = null; // 지금 창에 내용을 빌려준 항목

  dialog.addEventListener("click", function (e) {
    if (e.target === dialog) dialog.close(); // 창 바깥 어두운 곳을 누르면 닫는다
  });
  function putBack() {
    if (!from) return;
    while (body.firstChild) from.appendChild(body.firstChild);
    from = null;
  }
  dialog.addEventListener("close", putBack);

  works.forEach(function (w) {
    var h = w.querySelector("h5");
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "work-open";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.innerHTML = '<span></span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
    btn.firstChild.textContent = h.textContent;
    h.textContent = "";
    h.appendChild(btn);
    w.classList.add("is-doc");

    btn.addEventListener("click", function () {
      putBack(); // 닫힘 알림이 아직 안 왔어도 앞의 내용을 먼저 돌려놓는다
      from = w;
      project.textContent = w.closest(".exp").querySelector("h3").textContent;
      title.textContent = btn.textContent;
      // 복사하지 않고 옮긴다. 그림 확대 연결이 그대로 살아 있고, 닫으면 제자리로 돌아간다.
      while (h.nextSibling) body.appendChild(h.nextSibling);
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  });
})();

// 화면 캡처와 사진을 누르면 원본 크기로 연다
(function () {
  "use strict";
  var imgs = document.querySelectorAll("figure.shot img, .screens img, .award-photos img, .exp-shot img, .card-body img, .more-shot img");
  if (!imgs.length || !window.HTMLDialogElement) return;

  var dialog = document.createElement("dialog");
  dialog.className = "zoom-dialog";
  dialog.innerHTML = '<form method="dialog"><button class="zoom-close">닫기</button></form>';
  document.body.appendChild(dialog);
  var big = document.createElement("img"); // 처음 열 때 창에 넣는다
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog || e.target === big) dialog.close();
  });

  imgs.forEach(function (img) {
    var a = document.createElement("a");
    a.className = "zoom";
    a.href = img.getAttribute("src");
    a.setAttribute("aria-label", img.alt + " 크게 보기");
    img.parentNode.insertBefore(a, img);
    a.appendChild(img);
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // 새 탭으로 여는 동작은 그대로 둔다
      e.preventDefault();
      big.src = a.href;
      big.alt = img.alt;
      big.width = img.naturalWidth;
      big.height = img.naturalHeight;
      dialog.appendChild(big);
      dialog.showModal();
    });
  });

  // 소개 목록에서 사진으로 이어지는 줄도 같은 창으로 연다
  document.querySelectorAll("a[data-photo]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      big.src = a.href;
      big.alt = a.getAttribute("data-photo");
      big.removeAttribute("width"); // 크기는 사진이 뜬 뒤에 정해진다
      big.removeAttribute("height");
      dialog.appendChild(big);
      dialog.showModal();
    });
  });
})();
