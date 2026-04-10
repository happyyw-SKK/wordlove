/**
 * 유튜브 토플 단어장 — 순수 JavaScript (프레임워크·빌드 없음)
 */
(function () {
  const STORAGE_API = "youtubeToeflApiBase";

  const elUrl = document.getElementById("videoUrl");
  const elApiBase = document.getElementById("apiBase");
  const elBtn = document.getElementById("generateBtn");
  const elDownload = document.getElementById("downloadBtn");
  const elStatus = document.getElementById("status");
  const elResults = document.getElementById("results");

  let lastVocab = null;

  function getDefaultApiBase() {
    try {
      if (typeof window.__APP_API_BASE__ === "string") {
        const v = window.__APP_API_BASE__.trim().replace(/\/+$/, "");
        if (v) return v;
      }
    } catch (_) {}
    return "";
  }

  function getApiBase() {
    try {
      const manual = elApiBase && elApiBase.value ? String(elApiBase.value).trim() : "";
      if (manual) return manual.replace(/\/+$/, "");
      const stored = localStorage.getItem(STORAGE_API);
      if (stored) return String(stored).trim().replace(/\/+$/, "");
      return getDefaultApiBase();
    } catch (_) {
      return getDefaultApiBase();
    }
  }

  function apiUrl(path) {
    const base = getApiBase();
    if (!base) return path;
    return base + path;
  }

  try {
    const saved = localStorage.getItem(STORAGE_API);
    if (saved && elApiBase) elApiBase.value = saved;
  } catch (_) {}

  if (elApiBase) {
    elApiBase.addEventListener("change", () => {
      try {
        const v = elApiBase.value.trim();
        if (v) localStorage.setItem(STORAGE_API, v);
        else localStorage.removeItem(STORAGE_API);
      } catch (_) {}
    });
  }

  function getWordCount() {
    const r = document.querySelector('input[name="wordCount"]:checked');
    return r ? Number(r.value) : 10;
  }

  function setStatus(msg, isError) {
    elStatus.textContent = msg || "";
    elStatus.classList.toggle("error", !!isError);
  }

  function renderEntries(data) {
    elResults.innerHTML = "";
    const frag = document.createDocumentFragment();
    for (const e of data.entries) {
      const block = document.createElement("article");
      block.className = "word-block";

      const head = document.createElement("div");
      head.className = "word-head";
      const w = document.createElement("strong");
      w.textContent = e.word;
      head.appendChild(w);
      if (e.phonetic) {
        const ph = document.createElement("span");
        ph.className = "phonetic";
        ph.textContent = e.phonetic;
        head.appendChild(ph);
      }
      block.appendChild(head);

      const stKo = document.createElement("div");
      stKo.className = "section-title";
      stKo.textContent = "영한";
      block.appendChild(stKo);
      const pKo = document.createElement("p");
      pKo.className = "ko";
      pKo.textContent = e.korean || "(번역 없음)";
      block.appendChild(pKo);

      const stEn = document.createElement("div");
      stEn.className = "section-title";
      stEn.textContent = "영영";
      block.appendChild(stEn);
      const ul = document.createElement("ul");
      ul.className = "en-list";
      if (e.english && e.english.length) {
        for (const m of e.english) {
          const li = document.createElement("li");
          const pos = document.createElement("span");
          pos.className = "pos";
          pos.textContent = m.partOfSpeech ? `[${m.partOfSpeech}]` : "";
          li.appendChild(pos);
          li.appendChild(document.createTextNode(m.definition || ""));
          ul.appendChild(li);
        }
      } else {
        const li = document.createElement("li");
        li.textContent = "영영 정의를 찾지 못했습니다.";
        ul.appendChild(li);
      }
      block.appendChild(ul);

      frag.appendChild(block);
    }
    elResults.appendChild(frag);
    elResults.classList.remove("hidden");
  }

  elBtn.addEventListener("click", async () => {
    const videoUrl = (elUrl.value || "").trim();
    if (!videoUrl) {
      setStatus("유튜브 링크를 입력해 주세요.", true);
      return;
    }
    elBtn.disabled = true;
    setStatus("자막을 불러오고 단어를 정리하는 중입니다…");
    elResults.classList.add("hidden");

    try {
      const res = await fetch(apiUrl("/api/vocabulary"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoUrl, wordCount: getWordCount() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(data.error || "요청에 실패했습니다.", true);
        return;
      }
      setStatus(`영상 ID: ${data.videoId} · ${data.wordCount}개 단어`);
      lastVocab = { videoId: data.videoId, entries: data.entries };
      elDownload.disabled = false;
      renderEntries(data);
    } catch (err) {
      setStatus("네트워크 오류가 발생했습니다. 서버가 실행 중인지 확인해 주세요.", true);
    } finally {
      elBtn.disabled = false;
    }
  });

  elDownload.addEventListener("click", async () => {
    if (!lastVocab || !lastVocab.entries || !lastVocab.entries.length) {
      setStatus("먼저 단어장을 생성해 주세요.", true);
      return;
    }
    elDownload.disabled = true;
    setStatus("Word 파일을 만드는 중입니다…");
    try {
      const res = await fetch(apiUrl("/api/export-docx"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoId: lastVocab.videoId,
          entries: lastVocab.entries,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setStatus(err.error || "다운로드에 실패했습니다.", true);
        elDownload.disabled = false;
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `toefl-vocab-${lastVocab.videoId || "export"}.docx`;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus(`영상 ID: ${lastVocab.videoId} · ${lastVocab.entries.length}개 단어 (다운로드 완료)`);
    } catch (err) {
      setStatus("다운로드 중 오류가 발생했습니다.", true);
    } finally {
      elDownload.disabled = false;
    }
  });

  try {
    const cap = window.Capacitor;
    if (cap && typeof cap.isNativePlatform === "function" && cap.isNativePlatform()) {
      const panel = document.getElementById("settingsPanel");
      if (panel && !getApiBase()) panel.open = true;
    }
  } catch (_) {}
})();
