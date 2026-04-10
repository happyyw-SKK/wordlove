/**
 * deploy.html — 순수 JavaScript
 */
(function () {
  var el = document.getElementById("serverHint");
  if (el) {
    el.textContent = "이 페이지 주소: " + location.origin + "/deploy.html";
  }

  var root = location.origin;
  var pack = document.getElementById("linkPack");
  var push = document.getElementById("linkPush");
  if (pack) pack.href = root + "/files/GITHUB_PACK.bat";
  if (push) push.href = root + "/files/GITHUB_PUSH.bat";
})();
