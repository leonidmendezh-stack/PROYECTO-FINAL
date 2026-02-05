// =============================
// MathPlay Primaria (scripts.js)
// - 10 preguntas por juego
// - 2 puntos c/u (máx 20)
// - Guarda nombre y nota en localStorage
// - Permite imprimir
// =============================

window.MathPlay = (function(){
  const STORAGE_PREFIX = "mathplay_scores_";
  const QUIZ_PREFIX = "mathplay_lastquiz_";

  function $(id){ return document.getElementById(id); }
  function randInt(min, max){ return Math.floor(Math.random() * (max - min + 1)) + min; }
  function nowText(){ return new Date().toLocaleString(); }
  function escapeHtml(s){
    return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  }

  function limits(gameId){
    const level = $(gameId + "_level")?.value || "mid";

    if (gameId === "sr" || gameId === "cmp"){
      if (level === "easy") return {min:0, max:10};
      if (level === "hard") return {min:0, max: (gameId==="cmp" ? 100 : 50)};
      return {min:0, max:20};
    }
    if (gameId === "mul"){
      if (level === "easy") return {min:0, max:5};
      if (level === "hard") return {min:0, max:12};
      return {min:0, max:10};
    }
    if (gameId === "div"){
      if (level === "easy") return {dmin:1, dmax:5, qmin:0, qmax:10};
      if (level === "hard") return {dmin:2, dmax:12, qmin:0, qmax:12};
      return {dmin:1, dmax:10, qmin:0, qmax:12};
    }
    return {min:0, max:20};
  }

  // ---- Preguntas ----
  function qAdd(min,max){
    const a = randInt(min,max), b = randInt(min,max);
    return { text: `${a} + ${b} =`, ans: a+b, kind:"input" };
  }
  function qSub(min,max){
    let a = randInt(min,max), b = randInt(min,max);
    if (b > a){ const t=a; a=b; b=t; }
    return { text: `${a} − ${b} =`, ans: a-b, kind:"input" };
  }
  function qMul(min,max){
    const a = randInt(min,max), b = randInt(min,max);
    return { text: `${a} × ${b} =`, ans: a*b, kind:"input" };
  }
  function qDiv(cfg){
    const d = randInt(cfg.dmin, cfg.dmax);
    const q = randInt(cfg.qmin, cfg.qmax);
    const n = d * q;
    return { text: `${n} ÷ ${d} =`, ans: q, kind:"input" };
  }
  function qCmp(min,max){
    const a = randInt(min,max), b = randInt(min,max);
    const ans = a>b ? ">" : a<b ? "<" : "=";
    return { text: `${a}  ?  ${b}`, ans, kind:"choice", choices:[">","<","="] };
  }

  function createQuiz(gameId){
    const mode = $(gameId + "_mode")?.value || "mix";
    const L = limits(gameId);
    const quiz = [];

    for(let i=0;i<10;i++){
      if (gameId === "sr"){
        if (mode === "add") quiz.push(qAdd(L.min,L.max));
        else if (mode === "sub") quiz.push(qSub(L.min,L.max));
        else quiz.push(Math.random()<0.5 ? qAdd(L.min,L.max) : qSub(L.min,L.max));
      } else if (gameId === "mul"){
        quiz.push(qMul(L.min, L.max));
      } else if (gameId === "div"){
        quiz.push(qDiv(L));
      } else if (gameId === "cmp"){
        quiz.push(qCmp(L.min, L.max));
      } else {
        quiz.push(qAdd(0,20));
      }
    }
    return quiz;
  }

  // ---- Render ----
  function renderQuiz(gameId, quiz){
    const quizBox = $(gameId + "_quiz");
    if (!quizBox) return;
    quizBox.innerHTML = "";

    quiz.forEach((q, i) => {
      const row = document.createElement("div");
      row.className = "q";

      if (q.kind === "input"){
        row.innerHTML = `
          <div><b>${i+1}.</b> ${q.text}</div>
          <input type="number" data-i="${i}" placeholder="?" />
        `;
      } else {
        row.innerHTML = `
          <div><b>${i+1}.</b> ${q.text}</div>
          <div class="choice" data-i="${i}">
            ${q.choices.map(c => `<button type="button" data-choice="${c}">${c}</button>`).join("")}
          </div>
        `;
      }
      quizBox.appendChild(row);
    });

    quizBox.querySelectorAll(".choice button").forEach(btn => {
      btn.addEventListener("click", () => {
        const parent = btn.closest(".choice");
        parent.querySelectorAll("button").forEach(b => b.classList.remove("selected"));
        btn.classList.add("selected");
        parent.setAttribute("data-selected", btn.getAttribute("data-choice"));
      });
    });
  }

  // ---- Storage / History ----
  function keys(gameId){
    return { score: STORAGE_PREFIX + gameId, quiz: QUIZ_PREFIX + gameId };
  }

  function saveLastQuiz(gameId, quiz){
    try{ localStorage.setItem(keys(gameId).quiz, JSON.stringify(quiz)); }catch(e){}
  }
  function loadLastQuiz(gameId){
    try{
      const raw = localStorage.getItem(keys(gameId).quiz);
      if(!raw) return null;
      const quiz = JSON.parse(raw);
      return Array.isArray(quiz) && quiz.length === 10 ? quiz : null;
    }catch(e){ return null; }
  }
  function getScores(gameId){
    try{
      const raw = localStorage.getItem(keys(gameId).score);
      if(!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    }catch(e){ return []; }
  }
  function saveScore(gameId, entry){
    const list = getScores(gameId);
    list.unshift(entry);
    try{ localStorage.setItem(keys(gameId).score, JSON.stringify(list.slice(0,20))); }catch(e){}
  }
  function renderHistory(gameId){
    const box = $(gameId + "_history");
    if(!box) return;
    const list = getScores(gameId).slice(0,5);
    if(list.length === 0){
      box.innerHTML = `<div class="item">Aún no hay notas guardadas.</div>`;
      return;
    }
    box.innerHTML = list.map(x =>
      `<div class="item"><b>${escapeHtml(x.name)}</b> · ${x.score}/20 · ${escapeHtml(x.date)}</div>`
    ).join("");
  }

  // ---- Calificar ----
  function resetAnswers(gameId){
    const quizBox = $(gameId + "_quiz");
    quizBox?.querySelectorAll("input[data-i]").forEach(inp => {
      inp.value = "";
      inp.classList.remove("good","bad");
    });
    quizBox?.querySelectorAll(".choice").forEach(ch => {
      ch.removeAttribute("data-selected");
      ch.querySelectorAll("button").forEach(b => b.classList.remove("selected"));
    });
    const res = $(gameId + "_result");
    if(res){
      res.classList.add("empty");
      res.textContent = "Presiona Calificar cuando termines.";
    }
  }

  function grade(gameId, quiz){
    const name = String($(gameId + "_name")?.value || "").trim();
    const res = $(gameId + "_result");
    if(!res) return;

    if(!name){
      res.classList.remove("empty");
      res.innerHTML = `⚠️ Escribe tu <b>nombre</b> antes de calificar.`;
      return;
    }

    let correct = 0;
    const details = [];

    const inputs = $(gameId + "_quiz")?.querySelectorAll("input[data-i]") || [];
    inputs.forEach(inp => {
      const i = Number(inp.getAttribute("data-i"));
      const user = Number(inp.value);
      const q = quiz[i];
      inp.classList.remove("good","bad");
      const ok = Number.isFinite(user) && user === q.ans;
      if(ok){ correct++; inp.classList.add("good"); }
      else { inp.classList.add("bad"); }
      details.push(`${i+1}) ${q.text} ${q.ans} | Tu respuesta: ${Number.isFinite(user)? user : "—"}`);
    });

    const choices = $(gameId + "_quiz")?.querySelectorAll(".choice[data-i]") || [];
    choices.forEach(ch => {
      const i = Number(ch.getAttribute("data-i"));
      const sel = ch.getAttribute("data-selected") || "";
      const q = quiz[i];
      if(sel === q.ans) correct++;
      details.push(`${i+1}) ${q.text} (Correcto: ${q.ans}) | Tu respuesta: ${sel || "—"}`);
    });

    const score = correct * 2;
    const msg = score >= 16 ? "¡Excelente! 🌟" : score >= 12 ? "¡Muy bien! 👍" : score >= 8 ? "¡Sigue practicando! 🙂" : "¡Ánimo! 💪";

    saveScore(gameId, { name, score, correct, date: new Date().toLocaleString() });
    renderHistory(gameId);

    res.classList.remove("empty");
    res.innerHTML =
      `<div class="score"><b>${escapeHtml(name)}</b> · Nota: <b>${score}/20</b></div>
       <div>${msg}</div>
       <div style="margin-top:10px"><b>Detalle:</b>\n${escapeHtml(details.join("\n"))}</div>`;
  }

  // ---- Área ----
  function areaCalc(){
    const b = Number($("base")?.value);
    const h = Number($("altura")?.value);
    const out = $("area_out");
    if(!out) return;
    if(!Number.isFinite(b) || !Number.isFinite(h) || b < 0 || h < 0){
      out.classList.remove("empty");
      out.innerHTML = `<span class="bad">⚠️ Ingresa base y altura válidas.</span>`;
      return;
    }
    out.classList.remove("empty");
    out.innerHTML = `<span class="ok">Área:</span> <b>${b*h}</b> unidades²`;
  }
  function areaClear(){
    if($("base")) $("base").value = "";
    if($("altura")) $("altura").value = "";
    const out = $("area_out");
    if(out){ out.classList.add("empty"); out.textContent = "Aquí verás el área."; }
  }

  // ---- Init ----
  function init(gameId){
    const quizBox = $(gameId + "_quiz");
    if(!quizBox) return;

    let quiz = loadLastQuiz(gameId);
    if(!quiz){
      quiz = createQuiz(gameId);
      saveLastQuiz(gameId, quiz);
    }
    renderQuiz(gameId, quiz);
    renderHistory(gameId);

    document.querySelectorAll(`[data-game="${gameId}"][data-action]`).forEach(btn => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-action");
        if(action === "new"){
          quiz = createQuiz(gameId);
          saveLastQuiz(gameId, quiz);
          renderQuiz(gameId, quiz);
          resetAnswers(gameId);
        } else if(action === "reset"){
          resetAnswers(gameId);
        } else if(action === "load"){
          const q = loadLastQuiz(gameId);
          if(q){ quiz = q; renderQuiz(gameId, quiz); resetAnswers(gameId); }
        } else if(action === "grade"){
          grade(gameId, quiz);
        } else if(action === "print"){
          window.print();
        }
      });
    });
  }

  return { init, areaCalc, areaClear };
})();