// Número do WhatsApp da barbearia: só dígitos, com 55 e DDD. Ex.: "5511999999999".
const WHATSAPP = "";
const INSTAGRAM = "hs.cortes";

const $ = (s) => document.querySelector(s);
const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
const pequeno = matchMedia("(max-width: 760px)").matches;

// ---------- sequências de imagens renderizadas em 3D ----------
function sequencia(el, pasta, total) {
  const canvas = el.querySelector("canvas"), ctx = canvas.getContext("2d"), quadros = [];
  let atual = -1, pedido = null;
  const desenha = (i) => {
    i = ((Math.round(i) % total) + total) % total;
    // enquanto carrega, usa o quadro pronto mais próximo
    for (let d = 0; d <= total / 2; d++) {
      const j = [i + d, i - d].map((n) => (n + total) % total).find((n) => quadros[n]);
      if (j === undefined) continue;
      if (j !== atual) {
        const q = quadros[j];
        if (canvas.width !== q.naturalWidth) { canvas.width = q.naturalWidth; canvas.height = q.naturalHeight; }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(q, 0, 0);
        atual = j;
        el.classList.add("pronto");
      }
      return;
    }
  };
  const carrega = () => (pedido ??= Promise.all(
    [...Array(total).keys()].sort((a, b) => (a % 6 !== 0) - (b % 6 !== 0) || (a % 3 !== 0) - (b % 3 !== 0) || a - b).map((i) => new Promise((ok) => {
      const img = new Image();
      img.onload = () => { quadros[i] = img; ok(true); };
      img.onerror = () => ok(false);
      img.src = `img/${pasta}/${String(i).padStart(2, "0")}.webp`;
    }))
  ));
  return { desenha, carrega };
}
const aoVer = (el, fn, opcoes) => new IntersectionObserver((e) => fn(e[0].isIntersecting), opcoes).observe(el);

// ---------- cadeira ----------
{
  const N = 48, el = $("#cadeira"), dica = $(".dica");
  const seq = sequencia(el, pequeno ? "cadeira-p" : "cadeira", N);
  let pos = 0, vel = 0, x0 = null, tempo = 0, raf = 0, tocou = false;
  const mostra = () => {
    seq.desenha(pos);
    const graus = Math.round(((((-pos * 360) / N) % 360) + 360) % 360);
    el.setAttribute("aria-valuenow", graus);
    el.setAttribute("aria-valuetext", `${graus} graus`);
  };
  const inercia = () => {
    vel *= 0.94; pos += vel; mostra();
    raf = Math.abs(vel) > 0.02 ? requestAnimationFrame(inercia) : 0;
  };
  const mexeu = () => { tocou = true; cancelAnimationFrame(raf); dica.classList.add("some"); };
  el.addEventListener("pointerdown", (e) => { mexeu(); x0 = e.clientX; vel = 0; tempo = e.timeStamp; el.setPointerCapture(e.pointerId); el.classList.add("gira"); });
  el.addEventListener("pointermove", (e) => {
    if (x0 === null) return;
    const passo = ((x0 - e.clientX) / el.clientWidth) * N * 0.62;
    vel = passo / Math.max(1, (e.timeStamp - tempo) / 16); tempo = e.timeStamp;
    pos += passo; x0 = e.clientX; mostra();
  });
  const solta = () => { if (x0 === null) return; x0 = null; el.classList.remove("gira"); if (!calmo) inercia(); };
  el.addEventListener("pointerup", solta);
  el.addEventListener("pointercancel", solta);
  el.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault(); mexeu(); pos += d * 2; mostra();
  });
  // Uma volta completa quando tudo carregou, para mostrar que a cadeira gira.
  seq.carrega().then(() => {
    mostra();
    if (calmo || tocou || scrollY > innerHeight / 2) return;
    const t0 = performance.now(), dura = 2600;
    const volta = (t) => {
      const k = Math.min(1, (t - t0) / dura), s = k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2;
      pos = N * (1 - s); mostra();
      raf = k < 1 ? requestAnimationFrame(volta) : 0;
    };
    raf = requestAnimationFrame(volta);
  });
}

// ---------- tesoura: corta ao aparecer, ao passar o mouse e ao tocar ----------
{
  const N = 12, el = $("#tesoura"), bloco = el.closest(".bloco"), seq = sequencia(el, "tesoura", N);
  let ativo = false;
  const corta = () => {
    if (ativo || calmo) return;
    ativo = true;
    const t0 = performance.now(), dura = 900;
    const anda = (t) => {
      const k = Math.min(1, (t - t0) / dura);
      seq.desenha(Math.abs(Math.sin(k * Math.PI * 2)) * (N - 1));
      if (k < 1) requestAnimationFrame(anda); else ativo = false;
    };
    requestAnimationFrame(anda);
  };
  aoVer(el, (v) => v && seq.carrega().then(() => { seq.desenha(0); corta(); }), { threshold: 0.6 });
  bloco.addEventListener("pointerenter", () => seq.carrega().then(corta));
}

// ---------- agendamento ----------
{
  const form = $("#fluxo"), svg = $(".fios"), aviso = $("#aviso"), mensagem = $("#mensagem"), insta = $("#insta"), whats = $("#whats");
  const seq = sequencia($("#poste"), "poste", 20);
  const dois = (n) => String(n).padStart(2, "0");

  $("#dias").innerHTML = [...Array(7).keys()].map((i) => {
    const d = new Date(); d.setDate(d.getDate() + i);
    const longo = d.toLocaleDateString("pt-BR", { weekday: "long" }), data = `${dois(d.getDate())}/${dois(d.getMonth() + 1)}`;
    const quando = i === 0 ? `hoje, ${data},` : i === 1 ? `amanhã, ${data},` : `${/^(s[áa]b|dom)/.test(longo) ? "no" : "na"} ${longo}, ${data},`;
    const curto = i === 0 ? "Hoje" : longo[0].toUpperCase() + longo.slice(1, 3);
    return `<label><input type="radio" name="dia" value="${quando}" aria-label="${longo}, ${data}"><span>${curto}<b>${d.getDate()}</b></span></label>`;
  }).join("");

  // o poste só gira quando o pedido está completo e visível
  let girando = false, visivel = false, completo = false, ultimo = 0, quadro = 0;
  const gira = (t) => {
    if (!(completo && visivel)) { girando = false; return; }
    if (t - ultimo > 55) { ultimo = t; seq.desenha(quadro++); }
    requestAnimationFrame(gira);
  };
  const ligaPoste = () => { if (completo && visivel && !girando && !calmo) { girando = true; seq.carrega().then(() => requestAnimationFrame(gira)); } };
  aoVer($("#poste"), (v) => { visivel = v; ligaPoste(); });

  let texto = "";
  const atualiza = () => {
    const d = new FormData(form), servico = d.get("servico"), dia = d.get("dia"), turno = d.get("turno");
    texto = `Oi, HS Cortes! Quero marcar ${servico ? servico.toLowerCase() : "um horário"}${dia ? ` ${dia}` : ""}${turno ? ` ${turno}` : ""}`.replace(/,$/, "") + ". Tem vaga?";
    mensagem.textContent = texto;
    completo = !!(servico && dia && turno);
    $(".p1").classList.toggle("feito", !!servico);
    $(".p2").classList.toggle("feito", !!(dia && turno));
    $(".p3").classList.toggle("feito", completo);
    $("#poste").classList.toggle("ligado", completo);
    document.querySelectorAll(".bloco").forEach((b) => b.classList.toggle("marcado", b.dataset.servico === servico));
    svg.querySelectorAll("[data-fio]").forEach((f) => f.classList.toggle("on", f.dataset.fio === "1" ? !!servico : completo));
    if (WHATSAPP) { whats.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`; whats.target = "_blank"; whats.rel = "noopener"; }
    ligaPoste();
  };

  // fios acesos entre os passos
  const fios = () => {
    const base = form.getBoundingClientRect(), caixa = (s) => { const r = $(s).getBoundingClientRect(); return { l: r.left - base.left, r: r.right - base.left, t: r.top - base.top, b: r.bottom - base.top, h: r.height }; };
    const [a, b, c] = [caixa(".p1"), caixa(".p2"), caixa(".p3")], lados = b.r < a.r - 40;
    const caminho = (x1, y1, x2, y2) => { const s = Math.sign(x2 - x1), r = Math.min(26, Math.abs(x2 - x1), Math.abs(y2 - y1)); return `M${x1} ${y1}V${y2 - r}Q${x1} ${y2} ${x1 + s * r} ${y2}H${x2}`; };
    const pontas = lados
      ? [[b.r + (a.r - b.r) * 0.55, a.b, b.r, b.t + b.h * 0.42], [c.l * 0.5, b.b, c.l, c.t + c.h * 0.42]]
      : [[a.l + 40, a.b, a.l + 40, b.t], [a.l + 40, b.b, a.l + 40, c.t]];
    svg.innerHTML = pontas.map(([x1, y1, x2, y2], i) => {
      const p = lados ? caminho(x1, y1, x2, y2) : `M${x1} ${y1}V${y2}`, n = i + 1;
      return `<path d="${p}"/><path class="aceso" data-fio="${n}" pathLength="1" d="${p}"/><circle data-fio="${n}" cx="${x1}" cy="${y1}" r="6"/><circle data-fio="${n}" cx="${x2}" cy="${y2}" r="6"/>`;
    }).join("");
    atualiza();
  };
  new ResizeObserver(fios).observe(form);
  form.addEventListener("change", atualiza);
  form.addEventListener("submit", (e) => e.preventDefault());

  // tocar num serviço já deixa o passo 1 marcado
  document.querySelectorAll("[data-servico]").forEach((b) => b.addEventListener("click", () => {
    form.querySelector(`[name=servico][value="${b.dataset.servico}"]`).checked = true;
    atualiza();
  }));

  insta.href = `https://ig.me/m/${INSTAGRAM}`;
  insta.addEventListener("click", () => {
    navigator.clipboard?.writeText(texto).then(
      () => { aviso.textContent = "Mensagem copiada. Cole na conversa do Instagram e envie."; },
      () => { aviso.textContent = "Não deu para copiar. Selecione a mensagem acima e copie antes de abrir o Instagram."; }
    );
  });
  whats.addEventListener("click", (e) => {
    if (WHATSAPP) return;
    e.preventDefault();
    aviso.textContent = "O número do WhatsApp ainda não foi cadastrado. Por enquanto, envie pelo Instagram.";
  });
}

// ---------- aba atual ----------
{
  const secoes = ["inicio", "servicos", "agendar", "fim"].map((id) => document.getElementById(id));
  const marca = (id) => document.querySelectorAll("[data-aba]").forEach((a) => {
    a.classList.toggle("atual", a.dataset.aba === id);
    if (a.dataset.aba === id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
  });
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && marca(e.target.id)), { rootMargin: "-45% 0px -54% 0px" });
  secoes.forEach((s) => io.observe(s));
}
