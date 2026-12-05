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

// 화면 캡처와 사진을 누르면 원본 크기로 연다
(function () {
  "use strict";
  var imgs = document.querySelectorAll("figure.shot img, .screens img, .award-photos img, .exp-shot img, .card-body img");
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
})();

// 상세 페이지: 오른쪽 여백에 목차를 만들고 지금 읽는 구획을 표시한다
(function () {
  "use strict";
  var doc = document.querySelector("main.doc");
  if (!doc || !("IntersectionObserver" in window)) return;
  var heads = doc.querySelectorAll(".doc-sec > h2");
  if (heads.length < 3) return;

  var nav = document.createElement("nav");
  nav.className = "toc";
  nav.setAttribute("aria-label", "이 페이지의 구획");
  var box = document.createElement("div");
  var label = document.createElement("p");
  label.textContent = "이 페이지에서";
  var list = document.createElement("ol");
  var links = [];
  heads.forEach(function (h, i) {
    var sec = h.parentElement;
    if (!sec.id) sec.id = "sec-" + (i + 1);
    var li = document.createElement("li");
    var a = document.createElement("a");
    a.href = "#" + sec.id;
    a.textContent = h.textContent;
    li.appendChild(a);
    list.appendChild(li);
    links.push(a);
  });
  box.appendChild(label);
  box.appendChild(list);
  nav.appendChild(box);
  doc.appendChild(nav);

  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) {
        if (a.hash === "#" + e.target.id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-20% 0px -70% 0px" });
  heads.forEach(function (h) { seen.observe(h.parentElement); });
})();
