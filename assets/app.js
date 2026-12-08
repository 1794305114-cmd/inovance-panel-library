(function () {
  const D = window.SITE_DATA;
  const P = Object.fromEntries(D.panels.map(p => [p.id, p]));
  const V = Object.fromEntries(D.vfds.map(v => [v.id, v]));
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // 中值只作比价锚点，区间始终保留
  const mid = p => Math.round((p.price.min + p.price.max) / 2);
  const rangeText = p => `¥${p.price.min}–${p.price.max}`;
  const BRACKET_LABEL = { official: "官方型号", series: "系列通用 · 需确认", none: "无单独底座", unknown: "官方未列" };
  function bracketBox(p) {
    const b = p.bracket;
    if (!b) return "";
    const hasModel = b.model && b.model !== "—";
    return `<div class="bracket-box ${esc(b.status)}">
      <div class="bracket-head"><span class="bracket-badge">${esc(BRACKET_LABEL[b.status] || "安装附件")}</span><b>安装底座 / 支架</b></div>
      <div class="bracket-model">${hasModel ? `${esc(b.model)} <span class="bracket-code">${esc(b.code || "")}</span>` : "无单独底座型号，按官方安装页直接安装"}</div>
      <p>${esc(b.note || "")}</p>
      <div class="bracket-src">${esc(b.source || "")}</div>
      <div class="actions">${b.proof ? `<a class="btn primary" href="${b.proof}" target="_blank" rel="noopener">看型号证明</a>` : ""}<a class="btn" href="#/mounting">全部安装附件</a></div>
    </div>`;
  }
  // 只写手册明确列出的组合；手册未列的组合单独提示，不混进“支持”
  const PANEL_COMPAT_NOTE = {
    "md-bp-m": "MD600 / MD610 / MD630 手册明确列出；其他系列手册未列，接前请确认。",
    "md-bp-s": "MD610 / MD630 手册明确列出；MD600 手册未列。",
    "sop-20-md6": "MD610 / MD630 手册明确列出；开孔尺寸原厂未给，需索取 CAD 或实物测绘。",
    "sop-20-880": "MD580 / MD880 手册明确列出；MD610 为用户实测可用（非手册声明）。",
    "sop-20-810": "MD520 / MD600 / MD800 / MD810 手册明确列出；MD610 为用户实测可用（非手册声明）。"
  };
  const VFD_COMPAT_NOTE = {
    "md610": "本系列用户手册（A02）只列 MD-BP-M、MD-BP-S、SOP-20-MD6；SOP-20-880 / SOP-20-810 由用户实机验证可用，已单独标注“实测”，非手册声明。",
    "md630": "本系列硬件手册只列 MD-BP-M、MD-BP-S、SOP-20-MD6；SOP-20-880 / SOP-20-810 手册未列，需向汇川确认。"
  };

  function panelCard(p) {
    return `<a class="card" href="#/panel/${p.id}" data-tags="${esc(p.tags.join("|"))}" data-search="${esc((p.name + " " + p.family + " " + p.tags.join(" ") + " " + p.vfds.concat(p.tested_vfds || []).map(v => V[v] ? V[v].name : v).join(" ") + " " + p.summary).toLowerCase())}">
      <div class="card-img"><img src="${(p.pages.find(x => x.tag === "photo") || {}).src || p.thumb || p.cover || p.pages[0].src}" alt="${esc(p.name)}" loading="lazy"></div>
      <div class="card-body">
        <div class="card-top"><span class="model">${esc(p.name)}</span><span class="badge">${esc(p.badge)}</span></div>
        <p class="card-desc">${esc(p.summary)}</p>
        <div class="card-meta"><span>${esc(p.specs[1] ? p.specs[1][1] : p.family)}</span><span class="price">约 ¥${mid(p)}</span></div>
      </div></a>`;
  }

  function gallery(imgs, gid) {
    if (!imgs.length) return `<div class="warn">手册未单列这一项，详见上方“官方说明”原页。</div>`;
    return `<div class="gallery">${imgs.map(im => `<figure><img src="${im.src}" alt="${esc(im.cap)}" loading="lazy" data-zoom="${im.src}" data-cap="${esc(im.cap)}" data-gallery="${gid}"><figcaption>${esc(im.cap)}</figcaption></figure>`).join("")}</div>`;
  }

  function renderHome() {
    $("#app").innerHTML = `
      <section class="hero-search">
        <h1>外引面板资料库</h1>
        <p>输入面板型号或变频器系列，查尺寸、开孔与适配。</p>
        <div class="searchbox">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
          <input id="q" type="search" placeholder="搜索：MD-BP-M / SOP-20-880 / MD610" autocomplete="off">
        </div>
      </section>
      <div class="section-head"><h2>全部面板</h2><span id="count">${D.panels.length} 款</span></div>
      <div class="grid" id="grid">${D.panels.map(panelCard).join("")}</div>
      <div class="empty" id="empty" hidden>没有找到，换个型号关键词。</div>`;
    const q = $("#q");
    q.addEventListener("input", () => {
      const s = q.value.trim().toLowerCase();
      let n = 0;
      $$("#grid .card").forEach(c => {
        const show = !s || c.dataset.search.includes(s);
        c.style.display = show ? "" : "none";
        if (show) n++;
      });
      $("#count").textContent = n + " 款";
      $("#empty").hidden = n !== 0;
    });
  }

  function renderPanel(id) {
    const p = P[id];
    if (!p) { $("#app").innerHTML = `<div class="section"><h2>没有这个型号</h2><p class="note">请返回面板列表。</p></div>`; return; }
    const dims = p.pages.filter(x => x.tag === "dims");
    const usage = p.pages.filter(x => x.tag === "usage");
    const photos = p.pages.filter(x => x.tag === "photo");
    const gid = "panel-" + p.id;
    const coverPage = p.pages.find(x => x.src === p.cover) || p.pages[0];
    const compat = p.vfds.map(v => V[v]).filter(Boolean).map(v => `<a class="vfd-chip" href="#/vfd/${v.id}">${esc(v.name)}</a>`).join("");
    const tested = (p.tested_vfds || []).map(v => V[v]).filter(Boolean).map(v => `<a class="vfd-chip tested" href="#/vfd/${v.id}">${esc(v.name)}<em>实测</em></a>`).join("");
    const missing = p.vfds.concat(p.tested_vfds || []).filter(v => !V[v]).map(v => `<span class="warn">未收录：${esc(v)}</span>`).join("");
    $("#app").innerHTML = `
      <div class="crumb"><a href="#/">面板</a> / ${esc(p.name)}</div>
      <div class="detail">
        <div class="detail-media">
          <div class="main-img"><img src="${(photos[0] || {}).src || p.thumb || coverPage.src}" alt="${esc(p.name)}" data-zoom="${(photos[0] || {}).src || coverPage.src}" data-cap="${esc((photos[0] || {}).cap || coverPage.cap)}" data-gallery="${gid}"></div>
          ${photos[0] ? `<p class="note">${esc(photos[0].cap)}</p>` : ""}
          <div class="thumbs">${p.pages.filter(im => im.tag !== "photo").map(im => `<img src="${im.src}" alt="${esc(im.cap)}" data-zoom="${im.src}" data-cap="${esc(im.cap)}" data-gallery="${gid}">`).join("")}</div>
        </div>
        <div class="detail-info">
          <span class="badge">${esc(p.badge)}</span>
          <h1>${esc(p.name)}</h1>
          <p class="lede">${esc(p.summary)}</p>
          <div class="price-box"><b>约 ¥${mid(p)}</b><span>区间 ${rangeText(p)} · ${p.price.estimated ? "估价，非官方定价" : "电商参考价"}</span></div>
          <div class="official-box">
            <div class="official-title">官方资料（用这个面板）</div>
            <p class="note">P248 中文支架安装 · P264 中文面板说明 · P24–26 原厂英文</p>
            <div class="actions">${(p.official||[]).map(o=>`<a class="btn${(o[0].includes("P248")||o[0].includes("证明"))?" primary":""}" href="${o[1]}" target="_blank" rel="noopener">${esc(o[0])}</a>`).join("")}<a class="btn" href="${p.docs.pdf}" target="_blank" rel="noopener">官方摘页 PDF · ${p.docs.count} 页</a>${p.share?`<a class="btn" href="${p.share}" target="_blank" rel="noopener">下载分享长图（可发微信）</a>`:""}</div>
          </div>
          ${bracketBox(p)}
          <div class="quote"><div class="quote-label">官方原文</div><p>“${esc(p.quote)}”</p><div class="src">${esc(p.quote_source)}</div></div>
          <div class="specs">${p.specs.map(r => `<div class="spec-row"><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join("")}</div>
          <div class="actions"><a class="btn" href="#/vfd">按变频器反查</a></div>
        </div>
      </div>
      <section class="section"><h2>尺寸与安装</h2><p class="sub">图来自官方页；标“推断”的尺寸需实测，不能直接下料；点图可放大。</p>${gallery(dims, gid + "-dims")}</section>
      <section class="section"><h2>使用说明（官方页）</h2><p class="sub">不做二次总结，直接看厂家按键、菜单、接线说明。</p>${gallery(usage, gid + "-usage")}</section>
      <section class="section"><h2>适配变频器</h2><p class="sub">来自对应系列手册的“外引键盘/选配件”章节；标配/选配以该系列手册为准。</p><div class="vfd-chips">${compat}${tested}${missing}</div>${PANEL_COMPAT_NOTE[p.id] ? `<p class="note">${esc(PANEL_COMPAT_NOTE[p.id])}</p>` : ""}<p class="note">普通标签为手册明确写“适配/所有机型”；带“实测”标签的由用户实机验证，非手册声明。手册未列不等于不能接，下料或采购前建议向汇川确认。</p><p class="note">${esc(p.quote_source)}</p></section>
      <section class="section"><h2>价格参考</h2><div class="price-box"><b>约 ¥${mid(p)}</b><span>区间 ${rangeText(p)} · ${p.price.estimated ? "估价" : "电商公开价"}</span></div><p class="note">${esc(p.price.note)} 价格随成色、是否带线缆/支架、开票变化，只用于判断价差。</p></section>`;
  }

  function renderMounting() {
    const rank = { official: 0, series: 1, none: 2, unknown: 3 };
    const rows = D.panels.slice().sort((a, b) => (rank[a.bracket.status] - rank[b.bracket.status]) || a.name.localeCompare(b.name));
    const n = s => rows.filter(p => p.bracket.status === s).length;
    $("#app").innerHTML = `
      <div class="crumb"><a href="#/">面板</a> / 安装附件</div>
      <section class="hero-search">
        <h1>安装附件 / 底座型号</h1>
        <p>官方表写什么就写什么；没写型号的，直接标“无单独底座”，不猜型号。</p>
      </section>
      <div class="mount-stats">
        <div><b>${n("official")}</b><span>官方明确型号</span></div>
        <div><b>${n("series")}</b><span>系列通用 · 需确认</span></div>
        <div><b>${n("none")}</b><span>无单独底座</span></div>
        <div><b>${rows.length}</b><span>面板总数</span></div>
      </div>
      <p class="note mount-hint">手机上表格可左右滑动看完整列；点面板名进入详情。</p>
      <div class="mount-table-wrap">
        <table class="mount-table">
          <thead><tr><th>面板</th><th>结论</th><th>底座 / 支架型号</th><th>订货号</th><th>官方依据</th><th>说明</th></tr></thead>
          <tbody>${rows.map(p => {
            const b = p.bracket;
            const model = b.model && b.model !== "—" ? esc(b.model) : "—";
            return `<tr>
              <td><a href="#/panel/${p.id}"><b>${esc(p.name)}</b></a><div class="mini">${esc(p.family)}</div></td>
              <td><span class="bracket-badge ${esc(b.status)}">${esc(BRACKET_LABEL[b.status] || "未列")}</span></td>
              <td>${model}</td>
              <td>${b.code && b.code !== "—" ? esc(b.code) : "—"}</td>
              <td class="src-cell">${esc(b.source)}</td>
              <td class="note-cell">${esc(b.note)}</td>
            </tr>`;
          }).join("")}</tbody>
        </table>
      </div>
      <section class="section">
        <h2>型号证明（官方原页）</h2>
        <p class="sub">红框是官方表格里的对应行；点图放大，可以直接发给客户。</p>
        <div class="proof-grid">
          <a class="proof-card" href="MDKE-10_支架型号证明_官方原文.png" target="_blank" rel="noopener">
            <img src="MDKE-10_支架型号证明_官方原文.png" alt="MDKE-10 支架型号证明" loading="lazy">
            <div><b>MDKE-10 · MD580-AZJ1</b><span>订货号 01040202 · MD580 安装手册 P23 / 彩页 P9</span></div>
          </a>
          <a class="proof-card" href="CP600-BASE1_支架型号证明_官方原文.png" target="_blank" rel="noopener">
            <img src="CP600-BASE1_支架型号证明_官方原文.png" alt="CP600-BASE1 支架型号证明" loading="lazy">
            <div><b>CP600-BASE1 · SOP-20 / MDKE9</b><span>订货号 01040022 · MD580 P23 / MD500 P364 / MD480-PLUS P44</span></div>
          </a>
        </div>
      </section>
      <p class="note">“系列通用·需确认”表示官方表只写到 SOP-20 系列、没有单列该型号；能装不等于已认证，采购或开孔前让汇川确认。红框原页可直接核对，未做二次改写。</p>`;
  }

  function vfdCard(v) {
    return `<div class="vfd-card" data-search="${esc((v.name + " " + v.family + " " + v.panels.concat(v.tested_panels || []).map(id => P[id] ? P[id].name : "").join(" ")).toLowerCase())}">
      <a href="#/vfd/${v.id}"><h3>${esc(v.name)}</h3><div class="fam">${esc(v.family)} · ${esc(v.source)}</div></a>
      <div class="vfd-chips">${v.panels.map(id => P[id] ? `<a class="vfd-chip" href="#/panel/${id}">${esc(P[id].name)}</a>` : `<span class="warn">未收录：${esc(id)}</span>`).join("")}${(v.tested_panels || []).map(id => P[id] ? `<a class="vfd-chip tested" href="#/panel/${id}">${esc(P[id].name)}<em>实测</em></a>` : "").join("")}</div>
    </div>`;
  }

  function renderVfd(id) {
    if (id && V[id]) {
      const v = V[id];
      $("#app").innerHTML = `
        <div class="crumb"><a href="#/">面板</a> / <a href="#/vfd">按变频器查</a> / ${esc(v.name)}</div>
        <div class="vfd-hero"><h1>${esc(v.name)}</h1><p>${esc(v.family)} · 手册明确 ${v.panels.length} 款${(v.tested_panels || []).length ? `，另实测 ${(v.tested_panels || []).length} 款` : ""}（标配/选配以手册为准） · 来源：${esc(v.source)}</p>${VFD_COMPAT_NOTE[v.id] ? `<p class="note">${esc(VFD_COMPAT_NOTE[v.id])}</p>` : ""}</div>
        <div class="grid">${v.panels.map(pid => P[pid] ? panelCard(P[pid]) : "").join("")}</div>${(v.tested_panels || []).length ? `<h2 style="margin:20px 0 6px">实测可用（非手册声明）</h2><p class="note">以下组合由用户实机验证可正常使用，原厂手册未列；采购/开孔仍建议向汇川确认。</p><div class="grid">${(v.tested_panels || []).map(pid => P[pid] ? panelCard(P[pid]) : "").join("")}</div>` : ""}
        <div class="actions" style="margin-top:14px"><a class="btn" href="#/vfd">← 查其他变频器</a></div>`;
      return;
    }
    $("#app").innerHTML = `
      <section class="hero-search">
        <h1>按变频器查</h1>
        <p>输入变频器系列，查它能接哪些面板。</p>
        <div class="searchbox">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
          <input id="vq" type="search" placeholder="搜索：MD610 / MD500 / MD880 / CP320" autocomplete="off">
        </div>
      </section>
      <p class="note" style="max-width:760px;margin:0 auto 12px">只列对应系列手册明确写“适配/所有机型”的面板；手册未列的组合需向汇川确认后再采购或开孔。</p>
      <div class="section-head"><h2>变频器系列</h2><span id="vcount">${D.vfds.length} 个系列</span></div>
      <div class="vfd-grid" id="vgrid">${D.vfds.map(vfdCard).join("")}</div>
      <div class="empty" id="vempty" hidden>没有找到，换个系列关键词。</div>`;
    const q = $("#vq");
    q.addEventListener("input", () => {
      const s = q.value.trim().toLowerCase(); let n = 0;
      $$("#vgrid .vfd-card").forEach(c => {
        const show = !s || c.dataset.search.includes(s);
        c.style.display = show ? "" : "none"; if (show) n++;
      });
      $("#vcount").textContent = n + " 个系列";
      $("#vempty").hidden = n !== 0;
    });
  }

  function renderPrices() {
    const rows = D.panels.slice().sort((a, b) => mid(a) - mid(b));
    const max = Math.max.apply(null, rows.map(p => p.price.max));
    $("#app").innerHTML = `
      <section class="hero-search">
        <h1>价格参考</h1>
        <p>按参考中值排序，区间一并保留；不是汇川定价。</p>
        <div class="searchbox">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
          <input id="pq" type="search" placeholder="搜索面板型号或系列" autocomplete="off">
        </div>
      </section>
      <div class="section-head"><h2>面板价格</h2><span id="pcount">${rows.length} 款</span></div>
      <div class="price-list" id="plist">
      ${rows.map(p => `<a class="price-row" href="#/panel/${p.id}" data-search="${esc((p.name + " " + p.family).toLowerCase())}">
        <div class="pr-top"><b>${esc(p.name)}</b><span class="money">约 ¥${mid(p)}</span></div>
        <div class="pr-sub">${esc(p.family)} · 区间 ${rangeText(p)}${p.price.estimated ? " · 估" : ""}</div>
        <div class="bar" title="最低价 ${p.price.min} 元"><i style="width:${Math.max(6, Math.round(p.price.min / max * 100))}%"></i></div>
        <div class="pr-note">${esc(p.price.note)}</div>
      </a>`).join("")}
      </div>
      <div class="empty" id="pempty" hidden>没有找到，换个面板型号。</div>
      <section class="section"><h2>怎么选，按场景</h2><div class="vfd-chips"><a class="vfd-chip" href="#/panel/md-bp-m">柜门最小 → MD-BP-M（仅 MD600/610/630）</a><a class="vfd-chip" href="#/panel/md-bp-s">USB 接电脑 → MD-BP-S（仅 MD610/630）</a><a class="vfd-chip" href="#/panel/sop-20-md6">功能最全 → SOP-20-MD6（仅 MD610/630）</a><a class="vfd-chip" href="#/panel/md310-key1">最便宜 → MD310-KEY1（只配 MD310）</a></div><p class="note">先确认变频器系列，再看面板：MD6 贵，是因为 LCD + 参数拷贝 + 故障定位 + USB 中继都在一只键盘里；如果只要改参数/看状态，MD-BP-M 或 MD32NKE1 就够。选配件/标配以对应系列手册为准。</p></section>`;
    const q = $("#pq");
    q.addEventListener("input", () => {
      const s = q.value.trim().toLowerCase(); let n = 0;
      $$("#plist .price-row").forEach(r => {
        const show = !s || r.dataset.search.includes(s);
        r.style.display = show ? "" : "none"; if (show) n++;
      });
      $("#pcount").textContent = n + " 款";
      $("#pempty").hidden = n !== 0;
    });
  }

  // lightbox
  let lbList = [], lbIdx = 0;
  function lbShow(i) {
    if (!lbList.length) return;
    lbIdx = (i + lbList.length) % lbList.length;
    const el = lbList[lbIdx];
    $("#lbImg").src = el.dataset.zoom;
    $("#lbCap").textContent = el.dataset.cap || "";
  }
  function lbOpen(el) {
    const g = el.dataset.gallery || "";
    lbList = g ? $$(`[data-gallery="${g}"]`) : [el];
    lbIdx = Math.max(0, lbList.indexOf(el));
    $("#lightbox").classList.add("open");
    lbShow(lbIdx);
  }
  function lbClose() { $("#lightbox").classList.remove("open"); }

  document.addEventListener("click", e => {
    const z = e.target.closest("[data-zoom]");
    if (z) { e.preventDefault(); lbOpen(z); return; }
    if (e.target.closest("#lbClose")) lbClose();
    if (e.target.closest("#lbPrev")) lbShow(lbIdx - 1);
    if (e.target.closest("#lbNext")) lbShow(lbIdx + 1);
    if (e.target.id === "lightbox") lbClose();
  });
  document.addEventListener("keydown", e => {
    if (!$("#lightbox").classList.contains("open")) return;
    if (e.key === "Escape") lbClose();
    if (e.key === "ArrowLeft") lbShow(lbIdx - 1);
    if (e.key === "ArrowRight") lbShow(lbIdx + 1);
  });

  function router() {
    const h = location.hash.replace(/^#\/?/, "");
    const parts = h.split("/").filter(Boolean);
    const view = parts[0] || "home";
    if (view === "panel") renderPanel(parts[1]);
    else if (view === "vfd") renderVfd(parts[1]);
    else if (view === "prices") renderPrices();
    else if (view === "mounting") renderMounting();
    else renderHome();
    $$(".tabbar a").forEach(a => a.classList.toggle("active", a.dataset.tab === (view === "home" ? "home" : view)));
    window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", router);
  router();
})();
