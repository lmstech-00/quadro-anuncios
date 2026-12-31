// Quadro de avisos — leitura dos PDFs e desenho das folhas (mesma lógica dos editores originais).
const Lib = (() => {
// Aparência editável de cada folha: [chave, rótulo no app, padrão, tipo] — t = texto ("|" quebra a linha), c = cor, v = mostrar, n = tamanho da letra
const ESTILOS = {
  folhas: [
    ["t_titulo", "Título", "REUNIÕES SEMANA", "t"], ["t_sub", "Subtítulo", "REUNIÃO VIDA E MINISTÉRIO CRISTÃO", "t"],
    ["t_tesouros", "Faixa 1", "TESOUROS DA PALAVRA DE DEUS", "t"], ["t_ministerio", "Faixa 2", "FAÇA SEU MELHOR NO MINISTÉRIO", "t"], ["t_vida", "Faixa 3", "NOSSA VIDA CRISTÃ", "t"],
    ["t_presidente", "Rótulo do presidente", "Presidente:", "t"], ["t_oracao", "Rótulo da oração", "Oração:", "t"], ["t_dirigente", "Rótulo do dirigente", "Dirigente:", "t"], ["t_leitor", "Rótulo do leitor", "Leitor:", "t"],
    ["t_cantico", "Palavra antes do número do cântico", "Cântico", "t"], ["t_com_ini", "Comentários iniciais", "Comentários iniciais", "t"], ["t_com_fim", "Comentários finais", "Comentários finais", "t"],
    ["t_fds", "Título do fim de semana", "REUNIÃO DO FIM DE SEMANA", "t"], ["t_semana", "Rótulo da semana", "SEMANA", "t"],
    ["t_discurso", "Faixa do discurso", "DISCURSO PÚBLICO", "t"], ["t_tema", "Rótulo do tema", "Tema:", "t"], ["t_orad_cong", "Rótulo orador/congregação", "Orador /|Congregação|:", "t"],
    ["t_sentinela", "Faixa de A Sentinela", "ESTUDO DE A SENTINELA", "t"], ["t_enviado", "Faixa do orador enviado", "ORADOR ENVIADO", "t"], ["t_orad_env", "Rótulo do orador enviado", "Orador:|Congregação|:", "t"],
    ["c_tesouros", "Faixa 1", "#329598", "c"], ["c_ministerio", "Faixa 2", "#BF8F00", "c"], ["c_vida", "Faixa 3", "#BE3300", "c"],
    ["c_discurso", "Discurso público", "#BFBFBF", "c"], ["c_sentinela", "A Sentinela", "#FF9900", "c"], ["c_orador", "Orador enviado", "#00B0F0", "c"],
    ["c_faixa_txt", "Texto das faixas", "#FFFFFF", "c"], ["c_texto", "Texto e nomes", "#000000", "c"], ["c_rotulo", "Rótulos", "#7F7F7F", "c"],
    ["v_congregacao", "Nome da congregação", true, "v"], ["v_adicional", "Conteúdo adicional", true, "v"], ["v_canticos", "Cânticos", true, "v"], ["v_fds", "Reunião do fim de semana", true, "v"],
    ["v_discurso", "Discurso público", true, "v"], ["v_sentinela", "Estudo de A Sentinela", true, "v"], ["v_enviado", "Orador enviado", true, "v"],
    ["escala", "Tamanho da letra", 1, "n"],
  ],
  indicadores: [
    ["h_mes", "Coluna do mês", "MÊS", "t"], ["h_semana", "Coluna da semana", "SEMANA", "t"], ["h_ind", "Coluna dos indicadores", "INDICADORES", "t"],
    ["h_mic", "Coluna dos microfones", "MICROFONES VOLANTES", "t"], ["h_palco", "Coluna do palco", "MICROFONES VOLANTES|DO PALCO", "t"],
    ["c_titulo", "Faixa do título", "#8EAADB", "c"], ["c_cab", "Cabeçalho", "#B4C6E7", "c"], ["c_corpo", "Corpo da tabela", "#D9E2F3", "c"],
    ["c_amarelo", "Semana de assembleia", "#FFFF00", "c"], ["c_linha", "Linhas", "#000000", "c"], ["c_texto", "Texto", "#000000", "c"],
    ["escala", "Tamanho da letra", 1, "n"],
  ],
  campo: [
    ["t_semana", "Título da semana", "SERVIÇO DE CAMPO DURANTE A SEMANA", "t"], ["t_sab", "Título dos sábados", "SERVIÇO DE CAMPO AOS SÁBADOS (TODOS OS GRUPOS)", "t"], ["t_dom", "Título dos domingos", "SERVIÇO DE CAMPO AOS DOMINGOS", "t"],
    ["h_dia", "Coluna dia da semana", "DIA DA SEMANA", "t"], ["h_dir", "Coluna dirigente", "DIRIGENTE", "t"], ["h_local", "Coluna local", "LOCAL DA CONSIDERAÇÃO", "t"],
    ["h_mes", "Coluna mês", "MÊS", "t"], ["h_sabado", "Coluna sábado", "SÁBADO", "t"], ["h_hora", "Coluna horário", "HORÁRIO", "t"],
    ["h_grupo", "Coluna grupo", "GRUPO / SUPERINTENDENTE", "t"], ["h_casa", "Coluna local/casa", "LOCAL / CASA", "t"],
    ["c_faixa", "Faixas e cabeçalhos", "#B4C6E7", "c"], ["c_corpo", "Corpo", "#D9E2F3", "c"], ["c_vao", "Espaço entre blocos", "#FFFFFF", "c"], ["c_linha", "Linhas", "#000000", "c"], ["c_texto", "Texto", "#000000", "c"],
    ["v_semana", "Durante a semana", true, "v"], ["v_sab", "Sábados", true, "v"], ["v_dom", "Domingos", true, "v"], ["v_rodape", "Rodapé", true, "v"],
    ["escala", "Tamanho da letra", 1, "n"],
  ],
};
// lê a aparência: o que a pessoa mudou, senão o padrão
const estiloDe = (qual, E) => { const d = {}; for (const [k, , v] of ESTILOS[qual]) d[k] = v; E = E || {}; return k => (k in E && E[k] !== null && !(typeof d[k] === "string" && d[k].startsWith("#") && !E[k])) ? E[k] : d[k]; };
// muda o tamanho de todas as letras sem mexer nas posições
const comEscala = (P, k) => !k || k === 1 ? P : { ...P, medir: (s, b, t) => P.medir(s, b, t * k), txt: (x, y, s, b, t, c, a, i) => P.txt(x, y, s, b, t * k, c, a, i) };
const E = (() => {// Porta de extrair.py: lê a apostila a partir dos itens de texto do pdf.js.
const MESES = "JANEIRO|FEVEREIRO|MARÇO|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO";
const LIMITE_COLUNAS = 247, TOPO_CORPO = 62, BASE_CORPO = 604, GAP_ESPACO = 1.2;
const RUIDO = new RegExp(
  "^[_\\s]*$|^TESOUROS DA$|^PALAVRA DE DEUS$|^FA[ÇC]A SEU MELHOR$|^NO MINIST.RIO$|^NOSSA$|^VIDA CRIST.$|" +
  "Congregation|ISSN|Shuster|Wallkill|Vigia de|Workbook|published|Associa.{1,3}o Torre|Imagem da capa|" +
  "Vol\\. \\d+, No\\.|mwb\\d\\d|©|˘|^\\d{1,2}$|^[^\\w(\\[“]+$|Coment.rios (iniciais|finais)|C.ntico \\d+ e ora");
const ACENTOS = { "´": "́", "˜": "̃", "¸": "̧", "ˆ": "̂", "`": "̀", "¨": "̈" };

function linhasDaPagina(pag) {
  const topo = pag.view[3];
  let its = pag.items.map(i => ({ s: i.str, x: i.transform[4], y: topo - i.transform[5], w: i.width, fs: Math.abs(i.transform[3]) }));
  const saida = [];
  for (let k = 0; k < its.length; k++) {
    const it = its[k];
    if (it.s.length === 1 && ACENTOS[it.s]) {
      const comb = ACENTOS[it.s];
      let j = k + 1;
      while (j < its.length && !its[j].s.replace(/[\x00-\x20]/g, "")) j++;
      const b = its[j];
      let q = saida.length - 1;
      while (q >= 0 && !saida[q].s.trim()) q--;
      const a = saida[q];
      const junta = (letra) => (letra === "ı" ? "i" : letra) + comb;
      const proxNext = b && /^[A-Za-zÀ-ÿı]/.test(b.s) && Math.abs(b.y - it.y) < 9 && Math.abs(it.x - b.x) < 6;
      const proxPrev = a && /[A-Za-zÀ-ÿı]$/.test(a.s) && Math.abs(a.y - it.y) < 9 && Math.abs(it.x - (a.x + a.w)) < 5;
      if (comb === "̧") {
        if (b && /^[cC]/.test(b.s) && Math.abs(b.y - it.y) < 1.5 && Math.abs(it.x - b.x) < 6) { b.s = (b.s[0] + comb + b.s.slice(1)).normalize("NFC"); continue; }
      } else {
        if (proxNext && it.y < b.y - 2) { b.s = (junta(b.s[0]) + b.s.slice(1)).normalize("NFC"); continue; }
        if (proxPrev) { a.s = a.s.slice(0, -1) + junta(a.s.slice(-1)).normalize("NFC"); continue; }
      }
    }
    saida.push(it);
  }
  its = saida.map(i => ({ ...i, s: i.s.replace(/[\x00-\x1f]/g, "") })).filter(i => i.s.trim());
  its.sort((a, b) => a.y - b.y || a.x - b.x);
  const grupos = [];
  for (const it of its) {
    const g = grupos.find(g => Math.abs(g.y - it.y) < 1.2);
    if (g) g.its.push(it); else grupos.push({ y: it.y, its: [it] });
  }
  const linhas = [];
  for (const g of grupos) {
    g.its.sort((a, b) => a.x - b.x);
    let seg = [];
    const fecha = () => {
      if (!seg.length) return;
      let texto = "", xAnt = null;
      for (const it of seg) {
        const t = it.s.trim();
        texto += (xAnt !== null && it.x - xAnt < GAP_ESPACO) ? t : (texto ? " " + t : t);
        xAnt = it.x + it.w;
      }
      const fs = Math.max(...seg.map(i => i.fs));
      const last = seg[seg.length - 1];
      linhas.push({ x0: seg[0].x, y0: g.y - 0.8 * fs, x1: last.x + last.w, y1: g.y + 0.2 * fs, texto: texto.trim() });
      seg = [];
    };
    for (const it of g.its) {
      const p = seg[seg.length - 1];
      if (p && it.x - (p.x + p.w) > 14) fecha();
      seg.push(it);
    }
    fecha();
  }
  return linhas.filter(l => l.texto);
}

function cabecalho(linhas) {
  const ped = linhas.filter(l => l.y0 < 30 && !/^\d+$/.test(l.texto.replace(/ /g, "")))
    .map(l => [l.x0, l.texto.replace(/ /g, "")]).sort((a, b) => a[0] - b[0]);
  const txt = ped.map(p => p[1]).join("");
  const m = txt.match(new RegExp(`^(\\d+)(?:-(\\d+))?DE(${MESES})(?:[–-](\\d+)DE(${MESES}))?(.*)$`));
  if (!m) return [null, null];
  const [, d1, d2, m1, d3, m2, resto] = m;
  const datas = d2 ? `${d1}-${d2} DE ${m1}` : d3 ? `${d1} DE ${m1}–${d3} DE ${m2}` : `${d1} DE ${m1}`;
  return [datas, resto.replace(/(?<=[A-ZÇÃÕ])(?=\d)/g, " ").trim()];
}

const arruma = t => { if (t.startsWith("˙")) t = "• " + t.slice(1).trimStart(); return t.replaceAll("˙", "®"); };

function paragrafos(linhas) {
  const paras = []; let atual = [], ant = null;
  for (const l of linhas) {
    let novo = false;
    if (ant) { if (l.y0 - ant.y0 > 1.25 * (l.pitch ?? 11.5)) novo = true; else if (l.x0 < ant.x0 - 4) novo = true; }
    if (l.texto.startsWith("•")) novo = true;
    if (novo && atual.length) { paras.push(atual); atual = []; }
    atual.push(l.texto); ant = l;
  }
  if (atual.length) paras.push(atual);
  return paras.map(p => {
    let s = p[0];
    for (const n of p.slice(1)) {
      if (s.endsWith("-") && /^\p{Ll}/u.test(n)) s = s.slice(0, -1) + n;
      else if (s.endsWith("-") && /^\d/.test(n)) s = s + n;
      else s = s + " " + n;
    }
    return s;
  });
}

function separaItens(colunas) {
  const itens = []; let atual = null, cantico = null, depoisCantico = false; const legendas = [];
  const todas = [];
  for (const col of colunas) { todas.push(null); todas.push(...col); }
  for (const l of todas) {
    if (l === null) { if (atual) itens.push(atual); atual = null; continue; }
    const t = arruma(l.texto);
    const mc = t.match(/^C.ntico (\d+)$/);
    if (mc) { cantico = mc[1]; depoisCantico = true; continue; }
    if (RUIDO.test(t)) continue;
    const m = t.match(/^([1-9]|1[0-2])\.\s+(.*)$/);
    if (m && (!atual || +m[1] > atual.num)) {
      if (atual) itens.push(atual);
      atual = { num: +m[1], tl: [m[2]], linhas: [], minOk: /\(\d+ min\)/.test(m[2]), secao: +m[1] <= 3 ? "tesouros" : depoisCantico ? "vida" : "ministerio" };
      continue;
    }
    if (!atual) { legendas.push(t); continue; }
    if (!atual.minOk) { atual.tl.push(t); atual.minOk = /\(\d+ min\)/.test(t); continue; }
    atual.linhas.push({ ...l, texto: t });
  }
  if (atual) itens.push(atual);
  const final = itens.map(it => {
    let t = it.tl[0];
    for (const n of it.tl.slice(1)) t = (t.endsWith("-") && /^\p{Ll}/u.test(n)) ? t.slice(0, -1) + n : t + " " + n;
    const mm = t.match(/\((\d+) min\)\s*(.*)$/);
    const o = { num: it.num, secao: it.secao, titulo: mm ? t.slice(0, mm.index).trim() : t, minutos: mm ? +mm[1] : null, tag: mm ? mm[2].trim() : "", paragrafos: paragrafos(it.linhas) };
    if (o.paragrafos[0] === "Consideração." && !o.tag) o.tag = o.paragrafos.shift();
    return o;
  });
  return [final, cantico, legendas];
}

function corpo(linhas, duas, topo = TOPO_CORPO, base = BASE_CORPO) {
  const c = linhas.filter(l => l.y0 >= topo && l.y0 < base);
  const ord = ls => ls.slice().sort((a, b) => Math.round(a.y0) - Math.round(b.y0) || a.x0 - b.x0);
  const colunas = duas ? [ord(c.filter(l => l.x0 < LIMITE_COLUNAS)), ord(c.filter(l => l.x0 >= LIMITE_COLUNAS))] : [ord(c)];
  const difs = [];
  for (const col of colunas) for (let i = 1; i < col.length; i++) { const d = col[i].y0 - col[i - 1].y0; if (d >= 8 && d <= 18) difs.push(d); }
  difs.sort((a, b) => a - b);
  const pitch = difs.length ? difs[Math.floor(difs.length / 5)] : 11.5;
  colunas.forEach(col => col.forEach(l => { l.pitch = pitch; }));
  return colunas;
}

function extrairSemanas(paginas) {
  const semanas = [], sup = {};
  paginas.forEach((pag, idx) => {
    const linhas = linhasDaPagina(pag), pn = idx + 1;
    const [datas, leitura] = cabecalho(linhas);
    const inicio = linhas.some(l => l.texto === "TESOUROS DA");
    if (datas && leitura && inicio) semanas.push({ datas, leitura, paginas: [pn], colunas: [], faixaTopo: [], faixaBase: [] });
    else if (datas && !leitura) { sup[datas] = linhas; return; }
    else if (!semanas.length) return;
    else semanas[semanas.length - 1].paginas.push(pn);
    const s = semanas[semanas.length - 1];
    s.colunas.push(...corpo(linhas, inicio, inicio ? TOPO_CORPO : 15));
    if (inicio) s.faixaTopo.push(...linhas.filter(l => l.y0 >= 30 && l.y0 < TOPO_CORPO).map(l => l.texto));
    s.faixaBase.push(...linhas.filter(l => l.y0 >= BASE_CORPO).sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0).map(l => l.texto));
  });
  return semanas.map(s => {
    const [itens, cantico, legendas] = separaItens(s.colunas);
    const topo = s.faixaTopo.join(" "), base = s.faixaBase.join(" ");
    const o = { datas: s.datas, leitura: s.leitura, paginas: s.paginas, itens, cantico_meio: cantico, legendas };
    let m = topo.match(/C.ntico (\d+) e ora/); o.cantico_inicial = m ? m[1] : null;
    m = base.match(/C.ntico (\d+) e ora/); o.cantico_final = m ? m[1] : null;
    m = topo.match(/\((\d+) min\)/); o.min_iniciais = m ? +m[1] : 1;
    m = base.match(/Coment.rios finais \((\d+) min\)/); o.min_finais = m ? +m[1] : 3;
    const su = sup[s.datas];
    if (su) {
      const [is] = separaItens(corpo(su, false, 15, 700));
      for (const it of itens) if (is.length && it.num === is[0].num) {
        if (it.paragrafos.length && !it.tag) it.tag = it.paragrafos[0].replace(/\s*\(Veja a p\. \d+\.\)/, "").trim();
        it.paragrafos = is[0].paragrafos;
      }
    }
    return o;
  });
}

return { extrairSemanas };
})();

// Seção e tipo de cada parte. Partes sem seção gravada (dados antigos): 1–3 Tesouros; títulos de ministério -> Faça seu melhor; o resto -> Nossa vida cristã
const RE_MIN = /Iniciando conversas|Cultivando o interesse|Fazendo disc[ií]pulos|Explicando suas cren[çc]as|O que voc[eê] diria|^Discurso$|Demonstra[çc][ãa]o/i;
function secoes(sem) {
  return (sem.itens || []).map(it => {
    const tipo = /estudo b[ií]blico de congrega/i.test(it.titulo || "") || it.estudo ? "estudo" : /leitura da b[ií]blia/i.test(it.titulo || "") ? "leitura" : /joias espirituais/i.test(it.titulo || "") ? "joias" : "normal";
    let sec = it.secao;
    if (!sec) sec = it.num <= 3 ? "tesouros" : tipo === "estudo" ? "vida" : RE_MIN.test(it.titulo || "") ? "ministerio" : it.num <= 6 ? "ministerio" : "vida";
    return { it, secao: sec, tipo };
  });
}

// "EZE. 14:12-23 (TH LIÇÃO 2) JOSÉ DA SILVA" -> referência/lição vão para a descrição da parte, o nome fica só o nome
const RE_REF = /(?:^|\s)((?:[1-3]\s*)?[A-Za-zÀ-ÿ]{1,6}\.?\s*\d{1,3}\s*:\s*\d{1,3}(?:\s*[-–]\s*\d{1,3})?(?:\s*:\s*\d{1,3})?(?:\s*,\s*\d{1,3}(?:\s*[-–]\s*\d{1,3})?)*)?\s*((?:\((?:th|lmd)\b[^)]*\)\s*)*)(?=\s|$)/i;
const kRef = t => String(t).normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
function fmtRef(ref, par) {
  let t = "";
  if (ref) { const m = ref.trim().match(/^((?:[1-3]\s*)?)([A-Za-zÀ-ÿ]+)\.?\s*(.*)$/); t = m[1] + m[2].charAt(0).toUpperCase() + m[2].slice(1).toLowerCase() + ". " + m[3].replace(/\s+/g, "").replace(/-/g, "–").replace(/,/g, ", "); }
  if (par) t += (t ? " " : "") + par.trim().replace(/\s+/g, " ").toLowerCase();
  return t;
}
function separaRef(nome) {
  const s = String(nome || ""), m = s.match(RE_REF); if (!m || (!m[1] && !m[2])) return null;
  const resto = (s.slice(0, m.index) + " " + s.slice(m.index + m[0].length)).replace(/\s+/g, " ").replace(/^[\s,;–—-]+|[\s,;–—-]+$/g, "");
  return { nome: resto, desc: fmtRef(m[1], m[2]) };
}
function separaRefs(sem, nomes) {
  if (!sem || !nomes) return 0; let n = 0;
  for (const it of sem.itens || []) for (const suf of ["", "a", "b"]) {
    const k = `n${it.num}${suf}`, r = separaRef(nomes[k]); if (!r) continue;
    nomes[k] = r.nome; n++;
    const ps = it.paragrafos || (it.paragrafos = []);
    if (!kRef(ps.join(" ")).includes(kRef(r.desc))) ps.push(r.desc);
  }
  return n;
}

const D = (() => {// Porta de designacoes.py: lê os PDFs de nomes e monta os nomes de cada semana.
const MESES = { janeiro: 1, fevereiro: 2, "março": 3, marco: 3, abril: 4, maio: 5, junho: 6, julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12 };
const ABREV = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
const FIXOS = /T\s*ESOUROS DA PALAVRA DE DEUS|FA[ÇC]A SEU MELHOR NO MINIST[ÉE]RIO|NOSSA VIDA CRIST[ÃA]|Coment[áa]rios [fﬁ]nais \(\d+ min\)\s*\|?|C[aâ]n?tic+o\s*:?\s*\d+(\s+e\s+ora[çc][ãa]o)?|\|/gi;

const semAcento = s => s.normalize("NFD").replace(/\p{Mn}/gu, "");
const chave = t => semAcento(t).toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, "");
function limpaNome(txt) {
  txt = txt.replace(/\s+/g, " ");
  txt = txt.replace(/^[ :|\-–—.,;]+|[ :|\-–—.,;]+$/g, "");
  txt = txt.replace(/(?<=[A-Za-zÀ-ÿ])0|0(?=[A-Za-zÀ-ÿ])/g, "O");
  return txt.toUpperCase();
}
const iso = (a, m, d) => `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

function textoLayout(paginas) {
  const out = [];
  for (const pag of paginas) {
    const its = pag.items.filter(i => i.str.trim()).map(i => ({ s: i.str.replace(/[\x00-\x1f]/g, ""), x: i.transform[4], y: i.transform[5], w: i.width, fs: Math.abs(i.transform[3]) }));
    its.sort((a, b) => b.y - a.y || a.x - b.x);
    const grupos = [];
    for (const it of its) { const g = grupos.find(g => Math.abs(g.y - it.y) < 2.5); if (g) g.its.push(it); else grupos.push({ y: it.y, its: [it] }); }
    grupos.sort((a, b) => b.y - a.y);
    for (const g of grupos) {
      g.its.sort((a, b) => a.x - b.x);
      let linha = "", fim = null;
      for (const it of g.its) {
        const gap = fim === null ? 0 : it.x - fim;
        if (fim === null) linha += " ".repeat(Math.round(it.x / 4.5));
        else if (gap < 1) linha += "";
        else if (gap < 6) linha += " ";
        else linha += " ".repeat(Math.max(2, Math.round(gap / 4.5)));
        linha += it.s.trim();
        fim = it.x + it.w;
      }
      out.push(linha);
    }
    out.push("");
  }
  return out.join("\n");
}

function inicioDaSemana(datas) {
  const m = datas.match(/^\s*(\d+)(?:\s*[-–]\s*\d+)?\s+DE\s+([A-Za-zÀ-ÿ]+)/i);
  return { d: +m[1], m: MESES[semAcento(m[2]).toLowerCase()] };
}

function leBloco(bloco) {
  const ini = bloco.search(/T\s*ESOUROS DA PALAVRA/);
  const cabeca = ini >= 0 ? bloco.slice(0, ini) : bloco.slice(0, 300);
  const d = { pres: "", orac_ini: "", orac_fim: "", dir: "", leit: "", itens: {} };
  let m = cabeca.match(/presidente[ \t]*:[ \t]*(\S.*)$/im); d.pres = m ? limpaNome(m[1]) : "";
  m = cabeca.match(/ora[çc][ãa]o[ \t]*:[ \t]*(\S.*)$/im); d.orac_ini = m ? limpaNome(m[1]) : "";
  const corpo = bloco.slice(cabeca.length);
  const orac = [...corpo.matchAll(/ora[çc][ãa]o[ \t]*:[ \t]*(\S.*)$/gim)];
  d.orac_fim = orac.length ? limpaNome(orac[orac.length - 1][1]) : "";
  const ancoras = []; let pos = 0;
  for (let n = 1; n <= 12; n++) {
    const re = new RegExp(`(?<![\\w.])${n}\\.\\s+`, "g"); re.lastIndex = pos;
    const mm = re.exec(corpo); if (!mm) break;
    ancoras.push([n, mm]); pos = mm.index + mm[0].length;
  }
  ancoras.forEach(([n, mm], i) => {
    const fim = i + 1 < ancoras.length ? ancoras[i + 1][1].index : corpo.length;
    d.itens[n] = corpo.slice(mm.index + mm[0].length, fim);
  });
  const r8 = Object.values(d.itens).reverse().find(t => /dirigente[ \t]*:/i.test(t)) || "";
  m = r8.match(/dirigente[ \t]*:[ \t]*(.*?)[ \t]*(?=leitor[ \t]*:|$)/im); d.dir = m ? limpaNome(m[1].replace(FIXOS, " ")) : "";
  m = r8.match(/leitor[ \t]*:[ \t]*(.*?)[ \t]*(?=c[aâ]n?tic|$)/im); d.leit = m ? limpaNome(m[1]) : "";
  return d;
}

function leDesignacoes(txt) {
  txt = txt.replaceAll("\f", "\n");
  const assembleias = new Set([...txt.matchAll(/SEMANA\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*\d{4}\s*:\s*ASSEMBLEIA/gi)].map(m => `${+m[1]}/${+m[2]}`));
  const cab = [...txt.matchAll(/^[ \t]*(\d{1,2})[ \t]*(?:[-–][ \t]*\d{1,2}[ \t]*)?de[ \t]+([a-zçã]+)/gim)].filter(m => MESES[semAcento(m[2]).toLowerCase()]);
  const semanas = {};
  cab.forEach((m, i) => {
    const bloco = txt.slice(m.index, i + 1 < cab.length ? cab[i + 1].index : txt.length);
    semanas[`${+m[1]}/${MESES[semAcento(m[2]).toLowerCase()]}`] = leBloco(bloco);
  });
  return [semanas, assembleias];
}

function blocosIguais(a, b) {
  const b2j = new Map();
  b.forEach((x, j) => { if (!b2j.has(x)) b2j.set(x, []); b2j.get(x).push(j); });
  const achaMaior = (alo, ahi, blo, bhi) => {
    let besti = alo, bestj = blo, bestsize = 0, j2len = new Map();
    for (let i = alo; i < ahi; i++) {
      const novo = new Map();
      for (const j of b2j.get(a[i]) || []) {
        if (j < blo) continue; if (j >= bhi) break;
        const k = (j2len.get(j - 1) || 0) + 1; novo.set(j, k);
        if (k > bestsize) { besti = i - k + 1; bestj = j - k + 1; bestsize = k; }
      }
      j2len = novo;
    }
    return [besti, bestj, bestsize];
  };
  const fila = [[0, a.length, 0, b.length]], res = [];
  while (fila.length) {
    const [alo, ahi, blo, bhi] = fila.pop();
    const [i, j, k] = achaMaior(alo, ahi, blo, bhi);
    if (k) {
      res.push([i, j, k]);
      if (alo < i && blo < j) fila.push([alo, i, blo, j]);
      if (i + k < ahi && j + k < bhi) fila.push([i + k, ahi, j + k, bhi]);
    }
  }
  return res.sort((x, y) => x[0] - y[0]);
}

function nomesDoItem(regiao, item) {
  const apostila = [item.titulo, item.minutos != null ? `(${item.minutos} min)` : "", item.tag, ...item.paragrafos].join(" ");
  const doc = regiao.replace(FIXOS, " ").split(/\s+/).filter(t => t && !/^\d+\.$/.test(t));
  const A = apostila.split(/\s+/).filter(Boolean).map(chave), B = doc.map(chave);
  const usados = new Set();
  for (const [i, , k] of blocosIguais(B, A)) for (let q = i; q < i + k; q++) usados.add(q);
  const sobra = doc.filter((t, i) => !usados.has(i) && chave(t));
  if (!sobra.length) return [];
  const partes = []; let atual = [];
  for (const t of sobra) { if (t.toUpperCase() === "E" && atual.length) { partes.push(atual); atual = []; } else atual.push(t); }
  if (atual.length) partes.push(atual);
  return partes.map(p => limpaNome(p.join(" ")));
}

function leFimDeSemana(txt, ano) {
  const saida = { receber: {}, enviar: {}, assembleia: {} }; let secao = null;
  for (const ln of txt.split("\n")) {
    if (/ORADORES A RECEBER/i.test(ln)) secao = "receber"; else if (/ORADORES A ENVIAR/i.test(ln)) secao = "enviar";
    const m = ln.match(/^\s*(\d{2})\/(\d{2})\b(.*)$/); if (!m) continue;
    const dt = iso(ano, +m[2], +m[1]);
    if (ln.toUpperCase().includes("ASSEMBLEIA")) { saida.assembleia[dt] = m[3].replace(/^[\s—–-]+/, "").trim(); continue; }
    const cols = m[3].trim().split(/\s{2,}/);
    if (secao && cols.length >= 3) {
      const reg = { tema: cols[0].replace(/^\d+\.\s*/, "").trim(), orador: cols[1].trim(), cong: (cols.length > 3 || secao === "enviar") ? cols[2].trim() : "", pres: secao === "receber" && cols.length > 3 ? cols[3].trim() : "" };
      if (secao === "enviar" && cols.length >= 3) reg.cong = cols[2].trim();
      saida[secao][dt] = reg;
    }
  }
  return saida;
}

function leEscala(txt) {
  const saida = {};
  for (const ln of txt.split("\n")) {
    const cols = ln.trim().split(/\s{2,}/); if (cols.length !== 2) continue;
    const dia = cols[0].match(/^(\d{1,2})/), mes = cols[0].match(new RegExp("\\b(" + Object.keys(ABREV).join("|") + ")\\b", "i"));
    if (dia && mes && /^[A-Za-zÀ-ÿ]/.test(cols[1])) saida[`${+dia[1]}/${ABREV[mes[1].toLowerCase()]}`] = limpaNome(cols[1]);
  }
  return saida;
}

class Designacoes {
  // Tudo é casado pela DATA: um registro entra na folha cuja semana (segunda a domingo) contém a data dele.
  constructor(ano, { designacoes, fimDeSemana, escala, sentinela } = {}) {
    this.sentinela = (sentinela && sentinela.semanas) || [];   // [{ini, fim (ISO), tema}]
    this.ano = ano;
    [this.meio, this.assembleias] = designacoes ? leDesignacoes(designacoes) : [{}, new Set()];
    this.fds = !fimDeSemana ? { receber: {}, enviar: {}, assembleia: {} } : typeof fimDeSemana === "string" ? leFimDeSemana(fimDeSemana, ano) : fimDeSemana;
    // escala: { porData: {AAAA-MM-DD: {sent_leit, sent_dir, tema}} } ou texto (formato antigo "7 dez   NOME")
    this.escala = {};
    if (escala && typeof escala === "object") this.escala = escala.porData || {};
    else if (escala) for (const [k, v] of Object.entries(leEscala(escala))) { const [d, m] = k.split("/").map(Number); this.escala[iso(ano, m, d)] = { sent_leit: v }; }
    // designações do meio de semana: chave "d/m" -> datas ISO dos dois anos possíveis
  }
  // datas ISO da semana, no ano da apostila e, se nada bater, no ano seguinte/anterior (virada de ano)
  semanaDe(sem) {
    const ini = inicioDaSemana(sem.datas), mk = a => { const b = Date.UTC(a, ini.m - 1, ini.d); return [...Array(7)].map((_, i) => { const t = new Date(b + i * 864e5); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }); };
    return { ini, opcoes: [mk(this.ano), mk(this.ano + 1), mk(this.ano - 1)] };
  }
  daSemana(sem) {
    const { ini, opcoes } = this.semanaDe(sem), nomes = {};
    const dm = dt => `${+dt.slice(8)}/${+dt.slice(5, 7)}`;
    const escolhe = tem => opcoes.find(ds => ds.some(tem)) || opcoes[0];
    // meio de semana: bloco cujo cabeçalho tem alguma data desta semana
    const dMeio = escolhe(dt => this.meio[dm(dt)]), kMeio = dMeio.map(dm).find(k => this.meio[k]);
    const d = kMeio ? this.meio[kMeio] : null;
    if (d) {
      Object.assign(nomes, { pres: d.pres, pres_fim: d.pres, orac: d.orac_ini, orac_fim: d.orac_fim, dir: d.dir, leit: d.leit });
      for (const x of secoes(sem)) {
        const n = x.it.num; if (x.tipo === "estudo" || !(n in d.itens)) continue;
        const ns = nomesDoItem(d.itens[n], x.it);
        if (x.secao === "ministerio") ns.slice(0, 2).forEach((nome, i) => { nomes[`n${n}${"ab"[i]}`] = nome; });
        else nomes[`n${n}`] = ns.join(" ");
      }
    }
    // fim de semana
    const dFds = escolhe(dt => this.fds.receber[dt] || this.fds.enviar[dt] || dt in this.fds.assembleia);
    for (const dt of dFds) {
      const r = this.fds.receber[dt];
      if (r) {
        Object.assign(nomes, { disc_tema: r.tema || "", fds_pres: (r.pres || "").toUpperCase(), disc_orad: [(r.orador || "").toUpperCase(), (r.cong || "").toUpperCase()].filter(Boolean).join(" / ") });
        if (r.sent_dir) nomes.sent_dir = r.sent_dir.toUpperCase();
        if (r.sent_leit) nomes.sent_leit = r.sent_leit.toUpperCase();
        if (r.sent_tema) nomes.sent_tema = r.sent_tema;
      }
      const e = this.fds.enviar[dt];
      if (e) Object.assign(nomes, { env_tema: e.tema || "", env_orad: [(e.orador || "").toUpperCase(), (e.cong || "").toUpperCase()].filter(Boolean).join(" / ") });
      if (dt in this.fds.assembleia) nomes.assembleia = `${dt.slice(8)}/${dt.slice(5, 7)} — ${this.fds.assembleia[dt]}`;
    }
    // escala de leitores / dirigentes de A Sentinela (vale mais que o fim de semana para o leitor)
    const dEsc = escolhe(dt => this.escala[dt]);
    for (const dt of dEsc) {
      const e = this.escala[dt]; if (!e) continue;
      if (e.sent_leit) nomes.sent_leit = limpaNome(e.sent_leit);
      if (e.sent_dir) nomes.sent_dir = limpaNome(e.sent_dir);
      if (e.sent_tema && !nomes.sent_tema) nomes.sent_tema = e.sent_tema;
    }
    // tema do estudo de A Sentinela: semana do artigo que cruza esta semana
    for (const ds of opcoes) { const a = this.sentinela.find(x => ds.some(dt => dt >= x.ini && dt <= x.fim)); if (a) { nomes.sent_tema = a.tema; break; } }
    separaRefs(sem, nomes);
    if (!("assembleia" in nomes) && dMeio.some(dt => this.assembleias.has(dm(dt)))) nomes.assembleia = "ASSEMBLEIA";
    return nomes;
  }
}

return { textoLayout, Designacoes, leFimDeSemana };
})();

const FDS = (() => {// Leitura genérica do PDF/foto do fim de semana: tabela com cabeçalho, fichas "Orador: …" ou colunas soltas.
const sa = s => String(s || "").normalize("NFD").replace(/\p{Mn}/gu, "").toUpperCase();
const MES = { JAN: 1, FEV: 2, MAR: 3, ABR: 4, MAI: 5, JUN: 6, JUL: 7, AGO: 8, SET: 9, OUT: 10, NOV: 11, DEZ: 12 };
const MES_RE = "JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ";
const CAMPOS = [ // palavra no cabeçalho ou rótulo -> campo
  [/^(DATA|DIA|DATAS|SEMANA|DOMINGO|SABADO|FIM DE SEMANA)$/, "data"],
  [/TEMA|ASSUNTO|ESBOCO|TITULO|DISCURSO( PUBLICO)?$/, "tema"],
  [/ORADOR|DISCURSANTE/, "orador"],
  [/CONGREGA|^CONG\.?$|ORIGEM|DESTINO|LOCAL/, "cong"],
  [/PRESIDENTE|PRESIDENCIA/, "pres"],
  [/DIRIGENTE|CONDUTOR/, "sent_dir"],
  [/LEITOR/, "sent_leit"],
];
const campoDe = n => { for (const [re, c] of CAMPOS) if (re.test(n)) return c; return null; };
const vazioR = () => ({ tema: "", orador: "", cong: "", pres: "", sent_dir: "", sent_leit: "" });
const iso = (a, m, d) => `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

function linhas(paginas) {
  const out = []; let dy = 0;
  for (const pag of paginas) {
    const topo = pag.view[3];
    const its = pag.items.filter(i => i.str.trim()).map(i => ({ s: i.str.trim(), x: i.transform[4], y: topo - i.transform[5] + dy, w: i.width, fs: Math.abs(i.transform[3]) || 9 }));
    its.sort((a, b) => a.y - b.y || a.x - b.x);
    const ls = [];
    for (const it of its) { const l = ls.find(l => Math.abs(l.y - it.y) < Math.max(1.5, 0.45 * it.fs)); if (l) l.its.push(it); else ls.push({ y: it.y, its: [it] }); }
    for (const l of ls.sort((a, b) => a.y - b.y)) {
      l.its.sort((a, b) => a.x - b.x); const fs = []; let f = null;
      for (const it of l.its) {
        if (f && it.x - f.x1 < Math.max(2.2, 0.55 * it.fs)) { f.t += (it.x - f.x1 < 0.12 * it.fs ? "" : " ") + it.s; f.x1 = it.x + it.w; }
        else { if (f) fs.push(f); f = { t: it.s, x0: it.x, x1: it.x + it.w }; }
      }
      if (f) fs.push(f);
      fs.forEach(f => { f.xc = (f.x0 + f.x1) / 2; f.n = sa(f.t); });
      out.push({ y: l.y, fs, n: fs.map(f => f.n).join("  "), t: fs.map(f => f.t).join("  "), tam: Math.max(...l.its.map(i => i.fs)), x0: l.its[0].x, pag: paginas.indexOf(pag) });
    }
    dy += topo + 50;
  }
  return out;
}

// acha uma data na linha; devolve {d, m, a|null, tira: regex do trecho}
function achaData(n, mesCtx) {
  let m = n.match(/(?<![\d:,])(\d{1,2})\s?[\/\-.]\s?(\d{1,2})(?:\s?[\/\-.]\s?(\d{2,4}))?(?![\d:])/);
  if (m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) return { d: +m[1], m: +m[2], a: m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : null, txt: m[0] };
  m = n.match(new RegExp(`(?<![\\d:])(\\d{1,2})\\s*(?:DE\\s+)?(${MES_RE})[A-Z]*\\.?(?:\\s*(?:DE\\s+)?(\\d{4}))?`));
  if (m && +m[1] >= 1 && +m[1] <= 31) return { d: +m[1], m: MES[m[2]], a: m[3] ? +m[3] : null, txt: m[0] };
  if (mesCtx) { m = n.match(/^(?:(?:DOM|SAB|SEG|TER|QUA|QUI|SEX)[A-Z]*\.?[\s,-]*)?(\d{1,2})(?![\d:\/.])\b/); if (m && +m[1] >= 1 && +m[1] <= 31) return { d: +m[1], m: mesCtx, a: null, txt: m[0] }; }
  return null;
}

// ordem: campos que recebem os textos soltos (sem cabeçalho/rótulo), na ordem em que aparecem na linha
function lerFimDeSemanaGeral(paginas, ano, ordem = ["orador", "cong", "pres"]) {
  const modoFds = ordem[0] === "orador";
  const L = linhas(paginas), R = { receber: {}, enviar: {}, assembleia: {} };
  // ano: o do título ("JANEIRO DE 2027"), senão o da apostila; janeiro/fevereiro numa lista que também tem out–dez = ano seguinte
  const MESES_RE = "JANEIRO|FEVEREIRO|MARCO|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO";
  const temOutubro = L.some(l => { const d = achaData(l.n); return d && d.m >= 10; });
  let sec = "receber", cab = null, atual = null, yAtual = -1e9, mesCtx = null, pend = null, anoCtx = null;
  const rotulo = new RegExp(`^(TEMA|ASSUNTO|DISCURSO|ORADOR|CONGREGA[A-Z]*|CONG\\.?|ORIGEM|DESTINO|PRESIDENTE|DIRIGENTE|LEITOR[A-Z ]*)\\s*:\\s*(.*)$`);
  const poe = (rec, campo, v) => { v = v.replace(/^[\s:–—-]+|[\s:–—-]+$/g, ""); if (!v || !campo || campo === "data") return; rec[campo] = rec[campo] ? rec[campo] + " " + v : v; };
  function preenche(rec, l, dt, cont) {
    const soltos = [];
    for (const f of l.fs) {
      let t = f.t, n = f.n;
      if (dt && n.includes(dt.txt)) { const i = n.indexOf(dt.txt); t = (t.slice(0, i) + " " + t.slice(i + dt.txt.length)); n = sa(t); }
      t = t.replace(/^(DOM(INGO)?|S[AÁ]B(ADO)?|SEG|TER|QUA|QUI|SEX)[a-zçáé-]*\.?[\s,–-]*/i, "").trim(); n = sa(t);
      if (!t || /^\d{1,2}[:h]\d{2}$/.test(t.replace(/\s/g, ""))) continue;
      const mr = n.match(rotulo);
      if (mr) { const campo = campoDe(mr[1]), v = t.slice(t.length - mr[2].length); if (v.trim()) poe(rec, campo, v); else pend = campo; continue; }
      if (pend) { poe(rec, pend, t); pend = null; continue; }
      if (cab) { let m = null; for (const c of cab) { const d = f.xc >= c.x0 - 4 && f.xc <= c.x1 + 4 ? -1 : Math.abs(c.xc - f.xc); if (!m || d < m.d) m = { c, d }; } if (m) poe(rec, m.c.campo, t); continue; }
      if (!cont) soltos.push(t);
    }
    if (!soltos.length) return;
    // sem cabeçalho: tema = trecho mais "frase" (minúsculas, ? ou muitas palavras); depois orador, congregação, presidente
    const pesoTema = t => { const letras = t.replace(/[^A-Za-zÀ-ÿ]/g, ""), min = t.replace(/[^a-zà-ÿ]/g, "").length; return (letras.length ? min / letras.length : 0) * 3 + (/\?/.test(t) ? 2 : 0) + t.split(/\s+/).length / 4; };
    let iT = -1, best = 1.2;
    soltos.forEach((t, i) => { if (!modoFds && !(t.split(/\s+/).length >= 4 || /\?/.test(t))) return; const p = pesoTema(t); if (p > best) { best = p; iT = i; } });
    if (iT >= 0 && !rec.tema) rec.tema = soltos[iT].replace(/^(N[º°o.]*\s*)?\d+[.)-]?\s+/, "");
    const resto = soltos.filter((_, i) => i !== iT).flatMap(t => /\s[\/–—]\s|\s-\s/.test(t) ? t.split(/\s[\/–—-]\s/) : [t]);
    for (const t of resto) { const c = ordem.find(c => !rec[c]); if (c) rec[c] = t.trim(); }
  }
  for (const l of L) {
    const n = l.n.replace(/\s+/g, " ").trim(), palavras = n.split(" ").length;
    if (palavras <= 8 && /RECEB|VISITANTE/.test(n) && !achaData(n)) { sec = "receber"; cab = null; atual = null; continue; }
    if (palavras <= 8 && /ENVIA|SAIDA|ENVIO|VISITAS? FORA|FORA DA CONG/.test(n) && !achaData(n)) { sec = "enviar"; cab = null; atual = null; continue; }
    const mm = n.match(new RegExp(`^(${MESES_RE})(\\s+(?:DE\\s+)?(\\d{4}))?$`));
    if (mm) { mesCtx = MES[mm[1].slice(0, 3)]; if (mm[2]) anoCtx = +mm[2]; continue; }
    const my = !achaData(n) && n.match(new RegExp(`\\b(${MESES_RE})\\s+(?:DE\\s+)?(20\\d\\d)\\b`));
    if (my) { mesCtx = MES[my[1].slice(0, 3)]; anoCtx = +my[2]; }
    // cabeçalho: cada frase pode ter mais de um nome de coluna colado ("CONGREGAÇÃO DIRIGENTE")
    const cs = []; let semCampo = 0;
    for (const f of l.fs) {
      const tot = f.n.length || 1; let achou = 0;
      for (const mt of f.n.matchAll(/DATA|(?<![A-Z])DIA(?![A-Z])|TEMA|ASSUNTO|ESBOCO|TITULO|ORADOR|DISCURSANTE|CONGREGA[A-Z]*?(?=DIRIGENTE|PRESIDENTE|LEITOR|ORADOR|TEMA|\b|$)|(?<![A-Z])CONG(?![A-Z])|ORIGEM|DESTINO|LOCAL|PRESIDEN[A-Z]*?(?=DIRIGENTE|LEITOR|ORADOR|TEMA|\b|$)|DIRIGENTE|CONDUTOR|LEITOR/g)) {
        const c = campoDe(mt[0]); if (!c || (cs.length && cs[cs.length - 1].campo === c && cs[cs.length - 1].f === f)) continue;
        const x0 = f.x0 + (f.x1 - f.x0) * mt.index / tot, x1 = f.x0 + (f.x1 - f.x0) * (mt.index + mt[0].length) / tot;
        cs.push({ campo: c, x0, x1, xc: (x0 + x1) / 2, f }); achou++;
      }
      if (!achou) semCampo++;
    }
    if (cs.length >= 2 && semCampo <= 1 && !achaData(n)) { cab = cs; atual = null; continue; }
    const dt = achaData(n, mesCtx);
    if (dt) {
      let a = dt.a || anoCtx || ano; if (!dt.a && !anoCtx && dt.m <= 2 && temOutubro) a = ano + 1;
      const k = iso(a, dt.m, dt.d);
      if (/ASSEMBLEIA|CONGRESSO/.test(n)) { R.assembleia[k] = l.t.replace(new RegExp(dt.txt.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&"), "i"), "").replace(/^[\s—–-]+/, "").trim(); atual = null; continue; }
      atual = R[sec][k] = R[sec][k] || vazioR(); yAtual = l.y; pend = null;
      preenche(atual, l, dt, false);
      continue;
    }
    if (atual && l.y - yAtual < 40) { preenche(atual, l, null, true); yAtual = l.y; }
  }
  for (const s of ["receber", "enviar"]) for (const k in R[s]) { const r = R[s][k]; r.tema = r.tema.replace(/^(N[º°o.]*\s*)?\d{1,3}\s*[.)\-–]\s*/, "").trim(); if (!r.tema && !r.orador && !r.pres && !r.sent_dir && !r.sent_leit) delete R[s][k]; }
  return R;
}
const conta = R => Object.keys(R.receber).length + Object.keys(R.enviar).length + Object.keys(R.assembleia).length;
// escala de leitores/dirigentes de A Sentinela por data
function lerEscalaGeral(paginas, ano) {
  const R = lerFimDeSemanaGeral(paginas, ano, ["sent_leit", "sent_dir"]), porData = {};
  for (const s of ["receber", "enviar"]) for (const [k, v] of Object.entries(R[s])) {
    const e = porData[k] = porData[k] || {};
    if (v.sent_leit) e.sent_leit = v.sent_leit; else if (v.orador) e.sent_leit = v.orador;
    if (v.sent_dir) e.sent_dir = v.sent_dir; else if (v.pres && !v.sent_leit) e.sent_dir = v.pres;
    if (v.tema) e.sent_tema = v.tema;
    if (!e.sent_leit && !e.sent_dir) delete porData[k];
  }
  return { porData };
}
// A Sentinela (edição de estudo).
// 1) Página do artigo: a semana vem no topo ("4-10 DE JANEIRO DE 2027") e o título é o texto de LETRA MAIOR da página.
// 2) Plano B (sumário): "4-10 de janeiro de 2027" seguido do título.
function lerSentinela(paginas, ano) {
  const MS = "JANEIRO|FEVEREIRO|MARCO|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO";
  const re = new RegExp(`(\\d{1,2})\\s*(?:DE\\s+(${MS}))?\\s*(?:[-–—]|\\bA\\b)\\s*(\\d{1,2})\\s*(?:DE\\s+)?(${MS})(?:\\s*(?:DE\\s+)?(\\d{4}))?`);
  const mesN = m => MES[m.slice(0, 3)];
  const lixo = n => !n || /ARTIGO DE ESTUDO|ESTUDOS? PARA|^CANTICO|^PAGINA|^\d+$|SEMANAS? DE\s*$|^TEXTO|^OBJETIVO|^SUMARIO|^INDICE|^NESTE NUMERO|WWW\.|JW\.ORG|A SENTINELA|EDICAO DE ESTUDO|^\d+\.\s/.test(n);
  const limpa = t => t.replace(/\s{2,}/g, " ").replace(/\s*\bP[ÁA]G(INA|\.)?\s*\d*\s*$/i, "").replace(/^[\s.:–—-]+|[\s.:–—-]*\d*$/g, "").trim();
  const junta = ls => ls.reduce((a, t) => !a ? t : /[A-Za-zÀ-ÿ]-$/.test(a) ? a.slice(0, -1) + t : a + " " + t, "");
  const semana = m => { const a = m[5] ? +m[5] : ano, m2 = mesN(m[4]), m1 = m[2] ? mesN(m[2]) : m2, a1 = m1 > m2 ? a - 1 : a;
    return { ini: `${a1}-${String(m1).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}`, fim: `${a}-${String(m2).padStart(2, "0")}-${String(m[3]).padStart(2, "0")}` }; };
  const artigos = {}, sumario = {};
  paginas.forEach(pag => {
    const L = linhas([pag]); if (!L.length) return;
    const datas = L.map((l, i) => ({ l, i, m: l.n.replace(/\s+/g, " ").match(re) })).filter(x => x.m);
    if (!datas.length) return;
    // 1) artigo: data perto do topo e título em letra bem maior que o texto comum
    const topo = datas[0], corpo = L.filter(l => !re.test(l.n.replace(/\s+/g, " ")));
    const comum = corpo.map(l => l.tam).sort((a, b) => a - b)[Math.floor(corpo.length / 2)] || 10;
    const grandes = corpo.filter(l => l.tam >= comum * 1.6 && !lixo(sa(limpa(l.t))));
    if (datas.length <= 2 && grandes.length) {
      const maior = Math.max(...grandes.map(l => l.tam)), tit = grandes.filter(l => l.tam >= maior * 0.9).sort((a, b) => a.y - b.y);
      const bloco = [tit[0]]; for (const l of tit.slice(1)) { if (l.y - bloco[bloco.length - 1].y > 2.2 * maior) break; bloco.push(l); }
      const tema = limpa(junta(bloco.map(l => limpa(l.t))));
      const w = semana(topo.m); if (tema && !artigos[w.ini]) { artigos[w.ini] = { ...w, tema }; return; }
    }
    // 2) sumário: cada data seguida do título
    for (const { l, i, m } of datas) {
      const w = semana(m); if (sumario[w.ini]) continue;
      const mo = sa(l.t).match(re), resto = mo ? limpa(l.t.slice(mo.index + mo[0].length)) : "";
      let tema = resto && resto.split(" ").length >= 3 && /[a-zà-ÿ]/.test(resto) && !lixo(sa(resto)) ? resto : "";
      if (!tema) { const prox = []; for (let j = i + 1; j < Math.min(L.length, i + 5); j++) { const t = limpa(L[j].t), nn = sa(t); if (L[j].y - l.y > 70 || re.test(nn.replace(/\s+/g, " "))) break; if (lixo(nn)) { if (prox.length) break; continue; } if (/[a-zà-ÿ]/.test(t)) prox.push(t); else if (prox.length) break; } tema = junta(prox); }
      if (tema && tema.split(" ").length >= 2) sumario[w.ini] = { ...w, tema };
    }
  });
  const todas = { ...sumario, ...artigos };   // a página do artigo vale mais que o sumário
  return { semanas: Object.values(todas).sort((x, y) => x.ini < y.ini ? -1 : 1) };
}
return { lerFimDeSemanaGeral, lerEscalaGeral, lerSentinela, contaFds: conta };
})();

const Fo = (() => {// Porta de gerar_folhas.py (desenho da folha). P = { txt, rect, medir } (PDF ou SVG).
const CONGREGACAO = "Congregação Jd. Interlagos - Ribeirão Preto SP";
const S = 595.28 / 1166.0, OFF = 12.1;
const Y = px => px * S + OFF, X = px => (px - 6) * S;
const FS = 7.2, FS_TIT1 = 11.84, FS_TIT2 = 10.7, FS_TIT3 = 8.89, FS_CONG = 8.33, FS_PARTE = 8.3, FS_BARRA = 10.56, FS_FDS = 8.89, FS_PRES_FDS = 5.9;
const ROW = 15.0, LEAD = 8.9, BAR_H = 15.3, BASE_OFF = 0.8;
const X_BAR0 = 38.8, X_BAR1 = 556.5, X_TXT = 39.5, X_NUM = 39.7, X_TIT = 51.3, X_BTXT = 40.7, X_COL = 221.3, X_LAB = 392.3,
  X_VAL = 461.2, X_N1R = 449.1, X_SLASH = 455.6, X_CENTRO = 297.9, X_TEMA_LAB = 129.4, X_TEMA_C = 280.8, TEMA_W = 119.0,
  X_ORAD_C = 366.7, X_ORAD_L = 343.6, X_ORAD_VAL = 473.8, WRAP_DESC = 512.0;
const COR = { tesouros: "#329598", ministerio: "#BF8F00", vida: "#BE3300", discurso: "#BFBFBF", sentinela: "#FF9900", orador: "#00B0F0" };
const CINZA = "#7F7F7F", PRETO = "#000000", BRANCO = "#FFFFFF";
const SEM_PAR = new Set(["Discurso", "O que você diria?"]);

const fmtDatas = d => d.replaceAll("-", "–").replace(/(?<!\d)1(?!\d)/g, "1.º");
function nomeLeitura(txt) {
  const i = txt.indexOf(" "); const livro = i < 0 ? txt : txt.slice(0, i), caps = i < 0 ? "" : txt.slice(i + 1);
  return `${livro.charAt(0).toUpperCase()}${livro.slice(1).toLowerCase()} ${caps.replaceAll("-", "–")}`.trim();
}
function montaDesc(it, x) {
  const n = it.num, ps = it.paragrafos || [], sec = x ? x.secao : null, tipo = x ? x.tipo : null;
  let mins = (it.minutos !== null && it.minutos !== undefined && it.minutos !== "") ? `(${it.minutos} min)` : "";
  const tag = it.tag || "";
  if (sec === "tesouros" && n === 1 && tipo === "normal") return mins;
  if (tipo === "joias") return `${mins}  ${ps.filter(p => !p.startsWith("Que joias")).slice(0, 1).join(" ")}`.trim();
  if (tipo === "estudo" || tipo === "leitura") return `${mins} ${ps.join(" ")}`.trim();
  if (sec === "ministerio") { if (tag) mins += ` ${tag}`; return `${mins} — ${ps.join(" ")}`.trim(); }
  if (sec === "vida") return `${mins} ${tag || "Consideração."}`.trim();
  return `${mins} ${ps.join(" ")}`.trim();
}

function desenharFolha(sem, nomes, congregacao, P, E) {
  nomes = nomes || {};
  const e = estiloDe("folhas", E); P = comEscala(P, +e("escala"));
  const COR = { tesouros: e("c_tesouros"), ministerio: e("c_ministerio"), vida: e("c_vida"), discurso: e("c_discurso"), sentinela: e("c_sentinela"), orador: e("c_orador") };
  const PRETO = e("c_texto"), CINZA = e("c_rotulo"), BRANCO = e("c_faixa_txt"), L = k => String(e(k)).split("|");
  const quebra = (texto, bold, tam, largura) => {
    const linhas = []; let atual = null;
    for (const p of texto.split(" ")) {
      const cand = atual === null ? p : atual + " " + p;
      if (atual !== null && P.medir(cand, bold, tam) > largura) { linhas.push(atual); atual = p; } else atual = cand;
    }
    if (atual !== null) linhas.push(atual);
    return linhas;
  };
  const txt = (x, base, s, bold = false, tam = FS, cor = PRETO, al = "l") => { if (s) P.txt(x, base, s, bold, tam, cor, al); };
  const base1 = (topo, h = ROW, tam = FS) => topo + h / 2 + BASE_OFF + 0.718 * tam / 2;
  const bloco = (topo, h, linhas, x, o = {}) => {
    const { bold = true, tam = FS, cor = PRETO, al = "c", offs = null } = o, n = linhas.length;
    const b = topo + h / 2 - (n - 1) * LEAD / 2 + BASE_OFF + 0.718 * tam / 2;
    linhas.forEach((ln, i) => txt(x, offs ? topo + offs[i] : b + i * LEAD, ln, bold, tam, cor, al));
  };
  const nome = (k, x, base, al = "l") => txt(x, base, nomes[k] || "", true, FS, PRETO, al);
  const rotulo = (x, base, s, tam = FS, al = "l") => txt(x, base, s, true, tam, CINZA, al);
  const faixa = (y, texto, cor) => { P.rect(X_BAR0, y, X_BAR1 - X_BAR0, BAR_H, cor); txt(X_BTXT, y + 11.0, texto, true, FS_BARRA, BRANCO); return y + ROW; };

  const parte = (y, x) => {
    const it = x.it, n = it.num, b = base1(y), bt = base1(y, ROW, FS_PARTE);
    txt(X_NUM, bt, String(n), true, FS_PARTE); txt(X_TIT, bt, it.titulo, true, FS_PARTE);
    const nm = (...ks) => { for (const k of ks) if (String(nomes[k] || "").trim()) return String(nomes[k]); return ""; };
    if (x.tipo === "estudo") { rotulo(X_LAB, b, e("t_dirigente")); nome("dir", X_VAL, b); }
    else if (x.secao === "ministerio") {
      // dupla (nome / ajudante) só quando há o segundo nome; parte individual (discurso etc.) fica sem a barra
      const a = nm(`n${n}a`, `n${n}`), bb = SEM_PAR.has(it.titulo) ? "" : nm(`n${n}b`);
      if (bb) { txt(X_N1R, b, a, true, FS, PRETO, "r"); txt(X_SLASH, b, "/", true, FS, PRETO, "c"); txt(X_VAL, b, bb, true, FS, PRETO); }
      else txt(X_VAL, b, a, true, FS, PRETO);
    } else txt(X_VAL, b, nm(`n${n}`, `n${n}a`), true, FS, PRETO);
    if (x.tipo === "leitura") { txt(X_COL, b, montaDesc(it, x)); return y + ROW; }
    y += ROW;
    let linhas = quebra(montaDesc(it, x), false, FS, WRAP_DESC); if (!linhas.length) linhas = [""];
    const h = Math.max(x.tipo === "joias" ? 2 * ROW : ROW, 10.8 + (linhas.length - 1) * LEAD + 4.2);
    linhas.forEach((ln, i) => txt(X_TXT, y + 10.8 + i * LEAD, ln));
    if (x.tipo === "estudo") { rotulo(X_LAB, y + 10.8, e("t_leitor")); nome("leit", X_VAL, y + 10.8); }
    return y + h;
  };

  const datas = fmtDatas(sem.datas), itens = {}; sem.itens.forEach(it => { itens[it.num] = it; });
  txt(X_CENTRO, Y(191.8), e("t_titulo"), true, FS_TIT1, PRETO, "c");
  txt(X_CENTRO, Y(219.8), datas, true, FS_TIT2, PRETO, "c");
  txt(X_CENTRO, Y(261.8), e("t_sub"), true, FS_TIT3, PRETO, "c");
  if (e("v_congregacao")) txt(X_TXT, Y(310.5), congregacao, true, FS_CONG);
  // conteúdo adicional: linha de baixo da congregação (até 2 linhas)
  if (nomes.adicional && e("v_adicional")) quebra(String(nomes.adicional), true, FS_CONG, X_BAR1 - X_TXT).slice(0, 2).forEach((l, i) => txt(X_TXT, Y(310.5) + 10.5 * (i + 1), l, true, FS_CONG, PRETO));
  txt(X_TXT, Y(374.8), datas, true);
  txt(X_COL, Y(369.8), nomeLeitura(sem.leitura), true);
  rotulo(X_LAB, Y(369.8), e("t_presidente")); nome("pres", X_VAL, Y(369.8));
  if (sem.cantico_inicial && e("v_canticos")) txt(X_TXT, Y(398.2), `${e("t_cantico")} ${sem.cantico_inicial}`);
  rotulo(X_LAB, Y(398.2), e("t_oracao")); nome("orac", X_VAL, Y(398.2));
  txt(X_TXT, Y(428.0), `${e("t_com_ini")} (${sem.min_iniciais} min)`);

  let y = Y(437);
  y = faixa(y, e("t_tesouros"), COR.tesouros);
  const sx = secoes(sem), da = s => sx.filter(x => x.secao === s);
  for (const x of da("tesouros")) y = parte(y, x);
  y = faixa(y, e("t_ministerio"), COR.ministerio);
  for (const x of da("ministerio")) y = parte(y, x);
  y = faixa(y, e("t_vida"), COR.vida);
  if (sem.cantico_meio && e("v_canticos")) txt(X_TXT, y + 10.7, `${e("t_cantico")} ${sem.cantico_meio}`);
  y += ROW;
  for (const x of [...da("vida").filter(x => x.tipo !== "estudo"), ...da("vida").filter(x => x.tipo === "estudo")]) y = parte(y, x);

  let b = base1(y);
  txt(X_TXT, b, `${e("t_com_fim")} (${sem.min_finais} min)`);
  rotulo(X_LAB, b, e("t_presidente")); nome("pres_fim", X_VAL, b);
  y += ROW; b = base1(y);
  if (sem.cantico_final && e("v_canticos")) txt(X_TXT, b, `${e("t_cantico")} ${sem.cantico_final}`);
  rotulo(X_LAB, b, e("t_oracao")); nome("orac_fim", X_VAL, b);
  y += 2 * ROW;
  if (!e("v_fds")) return y;

  txt(X_CENTRO, base1(y, ROW, FS_FDS), e("t_fds"), true, FS_FDS, PRETO, "c");
  y += ROW; b = base1(y);
  txt(X_TXT, b, e("t_semana"), true);
  txt(X(680) - P.medir(datas, true, FS), b, datas, true);
  rotulo(X_N1R, b, e("t_presidente"), FS_PRES_FDS, "r"); nome("fds_pres", X_VAL, b);
  y += ROW;

  if (e("v_discurso")) {
    y = faixa(y, e("t_discurso"), COR.discurso);
    rotulo(X_TEMA_LAB, base1(y, 2 * ROW), e("t_tema"), FS, "c");
    bloco(y, 2 * ROW, quebra(nomes.disc_tema || "", true, FS, TEMA_W), X_TEMA_C);
    bloco(y, 2 * ROW, L("t_orad_cong"), X_ORAD_C, { cor: CINZA });
    bloco(y, 2 * ROW, [nomes.disc_orad || ""], X_ORAD_VAL);
    y += 2 * ROW;
  }
  if (e("v_sentinela")) {
    y = faixa(y, e("t_sentinela"), COR.sentinela);
    bloco(y, 2 * ROW, quebra(nomes.sent_tema || "", true, FS, X_LAB - X_TXT - 12).slice(0, 3), X_TXT, { al: "l" });
    rotulo(X_LAB, base1(y), e("t_dirigente")); nome("sent_dir", X_VAL, base1(y));
    rotulo(X_LAB, base1(y + ROW), e("t_leitor")); nome("sent_leit", X_VAL, base1(y + ROW));
    y += 2 * ROW;
  }
  if (e("v_enviado")) {
    y = faixa(y, e("t_enviado"), COR.orador);
    rotulo(X_TEMA_LAB, base1(y, 2 * ROW), e("t_tema"), FS, "c");
    bloco(y, 2 * ROW, quebra(nomes.env_tema || "", true, FS, TEMA_W), X_TEMA_C);
    const lo = L("t_orad_env"); bloco(y, 2 * ROW, lo, X_ORAD_L, { cor: CINZA, al: "l", offs: lo.length === 3 ? [10.0, 20.4, 29.7] : null });
    bloco(y, 2 * ROW, [nomes.env_orad || ""], X_ORAD_VAL);
    y += 2 * ROW;
  }
  return y;
}

// Lê de volta uma folha que o próprio app gerou (PDF): uma semana por página.
// Usa a posição de cada texto na página, igual a desenharFolha coloca.
function lerFolha(pag) {
  const H = pag.view ? pag.view[3] - pag.view[1] : 841.89;
  const its = pag.items.filter(i => String(i.str).trim()).map(i => { const x = i.transform[4], fs = Math.abs(i.transform[3]); return { s: String(i.str).trim(), x, r: x + i.width, c: x + i.width / 2, y: H - i.transform[5], fs }; });
  if (!its.length) return null;
  // tamanho de letra da aparência (escala): a maior fonte da página é o título
  let k = Math.max(...its.map(i => i.fs)) / FS_TIT1; if (!(k > 0.5 && k < 2.2)) k = 1;
  const perto = (a, b, t = 2.5) => Math.abs(a - b) <= t, fsIgual = (a, b) => Math.abs(a - b * k) < 0.6 * k;
  // o PDF às vezes junta textos vizinhos num pedaço só: "4 Título" e "NOME / AJUDANTE"
  for (const i of [...its]) {
    const mN = i.s.match(/^(\d{1,2})\s+(\S.*)$/);
    if (mN && perto(i.x, X_NUM, 2.5) && fsIgual(i.fs, FS_PARTE)) { its.push({ ...i, s: mN[2], x: X_TIT, c: (X_TIT + i.r) / 2 }); i.s = mN[1]; i.r = i.x + 4 * k; i.c = i.x + 2 * k; continue; }
    const mP = i.s.match(/^(.+?)\s+\/\s+(.+)$/);
    if (mP && i.x < X_N1R - 2 && i.r > X_VAL + 2 && i.x > X_COL) {
      its.push({ ...i, s: "/", x: X_SLASH - 1, r: X_SLASH + 1, c: X_SLASH }, { ...i, s: mP[2], x: X_VAL, c: (X_VAL + i.r) / 2 });
      i.s = mP[1]; i.r = X_N1R; i.c = (i.x + X_N1R) / 2;
    }
  }
  const linhas = [];
  for (const it of its.sort((a, b) => a.y - b.y || a.x - b.x)) { const l = linhas.find(l => perto(l.y, it.y, 2)); if (l) l.its.push(it); else linhas.push({ y: it.y, its: [it] }); }
  linhas.forEach(l => l.its.sort((a, b) => a.x - b.x));
  const em = (l, x, t = 3) => l.its.find(i => perto(i.x, x, t)), dir = (l, x) => l.its.find(i => perto(i.r, x, 3));
  const val = l => { const v = l.its.filter(i => i.x >= X_VAL - 2); return v.map(i => i.s).join(" "); };
  const sem = { datas: "", leitura: "", paginas: [], itens: [], legendas: [], cantico_inicial: "", cantico_meio: "", cantico_final: "", min_iniciais: 1, min_finais: 3 };
  const nomes = {}; let cong = "";
  const minDe = t => { const m = String(t).match(/\((\d+)\s*min\)/); return m ? +m[1] : null; };
  const canDe = l => { const c = l.its.find(i => perto(i.x, X_TXT, 3) && /^C[âa]ntico\s+\d+/i.test(i.s)); return c ? c.s.match(/\d+/)[0] : ""; };
  // título com a data (centralizado, fonte maior) — a primeira linha com dia e mês
  const tit = its.find(i => fsIgual(i.fs, FS_TIT2) && /\d/.test(i.s) && /DE\s+[A-ZÇ]/i.test(i.s));
  if (!tit) return null;
  sem.datas = tit.s.replace(/1\.º/g, "1").replace(/(\d)\s*–\s*(\d)/g, "$1-$2").replace(/\s+/g, " ").trim();
  // congregação + conteúdo adicional (mesma fonte, linhas logo abaixo)
  const congs = linhas.filter(l => l.y > tit.y && l.its.length === 1 && fsIgual(l.its[0].fs, FS_CONG) && perto(l.its[0].x, X_TXT, 3));
  const lPres = linhas.find(l => l.its.some(i => perto(i.x, X_COL, 3)) && em(l, X_LAB, 3) && /presid/i.test(em(l, X_LAB, 3).s));
  if (!lPres) return null;
  const antes = congs.filter(l => l.y < lPres.y);
  if (antes.length) { cong = antes[0].its[0].s; const ad = antes.slice(1).map(l => l.its[0].s).join(" ").trim(); if (ad) nomes.adicional = ad; }
  sem.leitura = em(lPres, X_COL, 3).s.toUpperCase().replace(/–/g, "-");
  nomes.pres = val(lPres);
  // faixas coloridas (texto branco da faixa)
  const faixas = linhas.filter(l => l.its.some(i => fsIgual(i.fs, FS_BARRA) && perto(i.x, X_BTXT, 3)));
  const fdsT = linhas.find(l => l.its.some(i => fsIgual(i.fs, FS_FDS) && perto(i.c, X_CENTRO, 25) && l.y > (faixas[2] ? faixas[2].y : 0)));
  const fimMeio = fdsT ? fdsT.y : 1e9;
  const fMeio = faixas.filter(l => l.y < fimMeio).slice(0, 3), fFds = faixas.filter(l => l.y > fimMeio);
  const SEC = ["tesouros", "ministerio", "vida"];
  // linhas entre o presidente e a 1.ª faixa: cântico/oração e comentários iniciais
  for (const l of linhas.filter(l => l.y > lPres.y && (!fMeio[0] || l.y < fMeio[0].y))) {
    const c = canDe(l); if (c) sem.cantico_inicial = c;
    const lab = em(l, X_LAB, 3); if (lab && /ora/i.test(lab.s)) nomes.orac = val(l);
    const ci = l.its.find(i => perto(i.x, X_TXT, 3) && /coment/i.test(i.s)); if (ci && minDe(ci.s) !== null) sem.min_iniciais = minDe(ci.s);
  }
  // partes
  const ehNum = l => { const n = em(l, X_NUM, 2.5); return n && fsIgual(n.fs, FS_PARTE) && /^\d{1,2}$/.test(n.s) ? n : null; };
  const lFin = linhas.find(l => l.y < fimMeio && l.its.some(i => perto(i.x, X_TXT, 3) && /coment[áa]rios\s+finais/i.test(i.s)) || (l.y < fimMeio && l.y > (fMeio[2] || { y: 1e9 }).y && l.its.some(i => perto(i.x, X_TXT, 3) && minDe(i.s) !== null) && em(l, X_LAB, 3) && /presid/i.test(em(l, X_LAB, 3).s)));
  const fimPartes = lFin ? lFin.y : fimMeio;
  const corpo = linhas.filter(l => fMeio[0] && l.y > fMeio[0].y && l.y < fimPartes);
  let atual = null; const partes = [];
  const secDe = y => { let s = null; fMeio.forEach((f, i) => { if (y > f.y) s = SEC[i]; }); return s; };
  for (const l of corpo) {
    if (fMeio.includes(l)) { atual = null; continue; }
    const n = ehNum(l);
    if (n) {
      const titulo = l.its.filter(i => i.x > X_NUM + 5 && i.x < X_COL - 5 && fsIgual(i.fs, FS_PARTE)).map(i => i.s).join(" ");
      const it = { num: +n.s, titulo, minutos: null, tag: "", paragrafos: [], secao: secDe(l.y) }; sem.itens.push(it);
      atual = { it, desc: [] }; partes.push(atual);
      const k = `n${it.num}`, lab = em(l, X_LAB, 3);
      if (lab && /dirig/i.test(lab.s)) { nomes.dir = val(l); if (!/estudo b[ií]blico de congrega/i.test(titulo)) it.estudo = true; }
      else if (it.secao === "ministerio") {
        const a = dir(l, X_N1R), barra = l.its.find(i => i.s === "/" && perto(i.c, X_SLASH, 4)), b = l.its.filter(i => i.x >= X_VAL - 2 && i !== a && i !== barra).map(i => i.s).join(" ");
        if (barra && a) { nomes[k + "a"] = a.s; nomes[k + "b"] = b; } else nomes[k + "a"] = (a ? a.s + " " : "") + b, nomes[k + "a"] = nomes[k + "a"].trim();
      } else nomes[k] = val(l);
      const lei = l.its.find(i => perto(i.x, X_COL, 3) && !fsIgual(i.fs, FS_PARTE)); if (lei) atual.desc.push(lei.s);
      continue;
    }
    if (!atual) { if (secDe(l.y) === "vida") { const c = canDe(l); if (c) sem.cantico_meio = c; } continue; }
    const d = l.its.filter(i => i.x < X_LAB - 8).map(i => i.s).join(" "); if (d) atual.desc.push(d);
    const lab = em(l, X_LAB, 3); if (lab && /leitor/i.test(lab.s)) nomes.leit = val(l);
  }
  // comentários finais, cântico e oração finais
  if (lFin) {
    const ci = lFin.its.find(i => perto(i.x, X_TXT, 3)); if (ci && minDe(ci.s) !== null) sem.min_finais = minDe(ci.s);
    nomes.pres_fim = val(lFin);
    const prox = linhas.find(l => l.y > lFin.y + 5 && l.y < fimMeio);
    if (prox) { const c = canDe(prox); if (c) sem.cantico_final = c; const lab = em(prox, X_LAB, 3); if (lab && /ora/i.test(lab.s)) nomes.orac_fim = val(prox); }
  }
  // fim de semana
  if (fdsT) {
    const lSem = linhas.find(l => l.y > fdsT.y && l.y < (fFds[0] ? fFds[0].y : 1e9) && l.its.some(i => perto(i.x, X_TXT, 3)));
    if (lSem) nomes.fds_pres = val(lSem);
    fFds.forEach((f, i) => {
      const t = f.its.map(x => x.s).join(" "), fim = fFds[i + 1] ? fFds[i + 1].y : 1e9, reg = linhas.filter(l => l.y > f.y + 3 && l.y < fim && l.y < f.y + 2 * ROW + 8);
      const tipo = /SENTINELA/i.test(t) ? "sent" : /ENVIAD/i.test(t) ? "env" : /DISCURSO/i.test(t) ? "disc" : ["disc", "sent", "env"][i];
      if (tipo === "sent") {
        nomes.sent_tema = reg.map(l => l.its.filter(x => perto(x.x, X_TXT, 3)).map(x => x.s).join(" ")).filter(Boolean).join(" ");
        reg.forEach(l => { const lab = em(l, X_LAB, 3); if (lab && /dirig/i.test(lab.s)) nomes.sent_dir = val(l); if (lab && /leitor/i.test(lab.s)) nomes.sent_leit = val(l); });
      } else {
        const tema = reg.map(l => l.its.filter(x => x.c > X_TEMA_LAB + 25 && x.c < X_ORAD_L - 5).map(x => x.s).join(" ")).filter(Boolean).join(" ");
        const orad = reg.map(l => l.its.filter(x => x.c > 420).map(x => x.s).join(" ")).filter(Boolean).join(" ");
        nomes[tipo + "_tema"] = tema; nomes[tipo + "_orad"] = orad;
      }
    });
  }
  // descrição -> minutos, etiqueta e parágrafo (o inverso de montaDesc)
  const tipos = new Map(secoes(sem).map(x => [x.it, x]));
  for (const p of partes) {
    const it = p.it, x = tipos.get(it);
    let t = p.desc.join(" ").replace(/\s+/g, " ").trim();
    const m = t.match(/^\((\d+)\s*min\)\s*/); if (m) { it.minutos = +m[1]; t = t.slice(m[0].length).trim(); }
    if (x.secao === "ministerio") { const k = t.indexOf("—"); const tag = k < 0 ? "" : t.slice(0, k).trim(); it.tag = tag; t = (k < 0 ? t : t.slice(k + 1)).trim(); }
    else if (x.secao === "vida" && x.tipo === "normal") { it.tag = t === "Consideração." ? "" : t; t = ""; }
    it.paragrafos = t ? [t] : [];
  }
  return { sem, nomes, cong };
}
function lerFolhas(pags) {
  const out = [];
  for (const p of pags) {
    const r = lerFolha(p); if (r) out.push(r);
  }
  return out;
}

function paraPdf(doc) {
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  return {
    medir: (s, bold, tam) => { doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(tam); return doc.getTextWidth(s); },
    txt: (x, y, s, bold, tam, cor, al, it) => { doc.setFont("helvetica", (bold ? "bold" : "") + (it ? "italic" : "") || "normal"); doc.setFontSize(tam); doc.setTextColor(...hex(cor)); doc.text(s, x, y, { align: al === "r" ? "right" : al === "c" ? "center" : "left" }); },
    rect: (x, y, w, h, cor) => { doc.setFillColor(...hex(cor)); doc.rect(x, y, w, h, "F"); },
  };
}
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function paraSvg(medirDoc) {
  const partes = [];
  return {
    partes,
    medir: medirDoc,
    txt: (x, y, s, bold, tam, cor, al, it) => partes.push(`<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${tam}" font-weight="${bold ? 700 : 400}"${it ? ' font-style="italic"' : ""} fill="${cor}" text-anchor="${al === "r" ? "end" : al === "c" ? "middle" : "start"}" xml:space="preserve">${esc(s)}</text>`),
    rect: (x, y, w, h, cor) => partes.push(`<rect x="${x}" y="${y.toFixed(2)}" width="${w}" height="${h}" fill="${cor}"/>`),
    svg(w = 595.28, h = 841.89) { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="Helvetica,Arial,'Liberation Sans',sans-serif"><rect width="${w}" height="${h}" fill="#fff"/>${partes.join("")}</svg>`; },
  };
}

return { desenharFolha, lerFolha, lerFolhas, paraPdf, paraSvg, CONGREGACAO };
})();

const I = (() => {// Tabela "Programação indicadores e microfones": leitura do PDF e desenho.
const T0 = 82.6, PITCH = 23.55, C_IND = 183.2, C_MIC = 336.0, C_PAL = 499.0, C_MEIO = 346.5, X_MES = 27.35;
const MES_NOME = ["JANEIRO","FEVEREIRO","MARÇO","ABRIL","MAIO","JUNHO","JULHO","AGOSTO","SETEMBRO","OUTUBRO","NOVEMBRO","DEZEMBRO"];
const TITULO = "PROGRAMAÇÃO INDICADORES e MICROFONES";
const COR = { corpo: "#D9E2F3", cab: "#B4C6E7", titulo: "#8EAADB", amarelo: "#FFFF00", linha: "#000000", texto: "#000000" };

function lerIndicadores(pag) {
  const topo = pag.view[3];
  const its = pag.items.filter(i => i.str.trim()).map(i => ({ s: i.str.trim(), x: i.transform[4], w: i.width, y: topo - i.transform[5] }));
  const cx = i => i.x + i.w / 2;
  const datas = its.filter(i => /^\d{2}\/\d{2}\/\d{4}$/.test(i.s));
  if (!datas.length) throw new Error("Não encontrei datas no formato 00/00/0000.");
  const semanas = datas.map(d => ({ y: d.y, data: d.s })).sort((a, b) => a.y - b.y)
    .map(d => ({ data: d.data, m: Math.round((d.y - 2.95 - T0 - PITCH) / (2 * PITCH)), assembleia: "", linhas: [0, 1].map(() => ({ l: [], mic: "", palco: "" })) }));
  const titulo = its.find(i => /PROGRAMA/i.test(i.s));
  for (const i of its) {
    if (i.y < T0 + 3 || cx(i) < 115 || /PROGRAMA/i.test(i.s)) continue;
    if (/ASSEMBLEIA/i.test(i.s)) { const w = semanas.find(w => w.m === Math.round((i.y - 4.3 - T0 - PITCH) / (2 * PITCH))); if (w) w.assembleia = i.s; continue; }
    const k = Math.round((i.y - 2.85 - T0) / PITCH - 0.5), w = semanas.find(w => w.m === Math.floor(k / 2));
    if (!w) continue;
    const r = w.linhas[k - 2 * w.m]; if (!r) continue;
    const c = cx(i);
    if (c < 250) r.l.push(i); else if (c < 420) r.mic = i.s; else r.palco = i.s;
  }
  return { titulo: titulo ? titulo.s : TITULO, semanas: semanas.map(w => ({ data: w.data, assembleia: w.assembleia,
    linhas: w.linhas.map(r => { const l = r.l.sort((a, b) => a.y - b.y).map(x => x.s); return { i1: (l[0] || "").replace(/\s*\/\s*$/, ""), i2: l[1] || "", mic: r.mic, palco: r.palco }; }) })) };
}

function desenharIndicadores(dado, P, E) {
  const e = estiloDe("indicadores", E); P = comEscala(P, +e("escala"));
  const COR = { titulo: e("c_titulo"), cab: e("c_cab"), corpo: e("c_corpo"), amarelo: e("c_amarelo"), linha: e("c_linha"), texto: e("c_texto") };
  const semanas = dado.semanas, R = 2 * semanas.length;
  const pitch = R > 32 ? (835.25 - T0) / R : PITCH, fim = T0 + pitch * R;
  const linha = (x0, x1, yc) => P.rect(x0, yc - 0.75, x1 - x0, 1.5, COR.linha);
  P.rect(14.6, 6.1, 565.7, 38.4, COR.titulo);
  P.rect(14.6, 44.4, 565.7, 38.3, COR.cab);
  P.rect(14.6, 82.6, 565.7, fim + 0.75 - 82.6, COR.corpo);
  P.txt(297.65, 30.4, dado.titulo, true, 16.2, COR.texto, "c");
  const col = (x, s, xc = x) => { const ls = String(s).split("|"); ls.forEach((t, i) => P.txt(xc, 67.3 + (i - (ls.length - 1) / 2) * 13.2, t, true, 10.6, COR.texto, "c")); };
  col(27.65, e("h_mes")); col(76.5, e("h_semana")); col(183.35, e("h_ind")); col(321.8, e("h_mic")); col(498.6, e("h_palco"));

  const mesDe = w => +w.data.slice(3, 5);
  semanas.forEach((w, m) => { if (w.assembleia) P.rect(40.3, T0 + 2 * m * pitch, 540, 2 * pitch + 0.75, COR.amarelo); });
  linha(15.0, 581.0, 5.7); P.rect(13.4, 4.9, 1.6, fim + 0.75 + 0.75 - 4.9, COR.linha); P.rect(579.5, 4.9, 1.5, fim + 1.5 - 4.9, COR.linha);
  linha(15.0, 581.0, 44.45); linha(15.0, 581.0, 82.6);
  P.rect(39.6, 45.2, 1.6, 36.6, COR.linha);
  P.rect(39.6, 83.4, 1.6, fim - 83.4 + 0.75, COR.linha);
  semanas.forEach((w, m) => {
    const y = T0 + 2 * m * pitch, y2 = y + pitch;
    P.rect(111.5, y + 0.75, 1.5, 2 * pitch - 0.75, COR.linha);
    if (!w.assembleia && m >= 0) linha(113.0, 581.0, y2);
    if (m > 0) { const novoMes = mesDe(w) !== mesDe(semanas[m - 1]); linha(novoMes ? 15.0 : 39.6, 581.0, y); }
  });
  linha(15.0, 581.0, fim);

  semanas.forEach((w, m) => {
    const y = T0 + 2 * m * pitch, centro = y + pitch;
    P.txt(76.65, centro + 2.95, w.data, true, 9.7, COR.texto, "c");
    if (w.assembleia) { P.txt(C_MEIO, centro + 4.3, w.assembleia, true, 13.0, COR.texto, "c"); return; }
    w.linhas.forEach((r, j) => {
      const c = y + pitch * (j + 0.5), b = c + 2.85;
      if (r.i2) { P.txt(C_IND, b - 5.2 + 0.2, (r.i1 || "") + " /", true, 8.2, COR.texto, "c"); P.txt(C_IND, b + 5.2 + 0.2, r.i2, true, 8.2, COR.texto, "c"); }
      else P.txt(C_IND, b, r.i1 || "", true, 8.2, COR.texto, "c");
      P.txt(C_MIC, b, r.mic || "", true, 8.2, COR.texto, "c");
      P.txt(C_PAL, b, r.palco || "", true, 8.2, COR.texto, "c");
    });
  });
  let ini = 0;
  for (let m = 1; m <= semanas.length; m++) {
    if (m === semanas.length || mesDe(semanas[m]) !== mesDe(semanas[ini])) {
      const nome = MES_NOME[mesDe(semanas[ini]) - 1] || "", topo = T0 + 2 * ini * pitch, base = T0 + 2 * m * pitch;
      const meio = (topo + base) / 2, n = nome.length;
      [...nome].forEach((ch, q) => P.txt(X_MES, meio + 3.55 + (q - (n - 1) / 2) * 14.4, ch, true, 11.4, COR.texto, "c"));
      ini = m;
    }
  }
  return fim;
}

return { lerIndicadores, desenharIndicadores, TITULO };
})();

const C = (() => {// "Programação de serviço de campo": leitura (PDF ou foto) e desenho no modelo da folha.
const TITULO = "PROGRAMAÇÃO DE SERVIÇO DE CAMPO";
const RODAPE = "MATEUS 28:18,20 \"Portanto, vão e façam discípulos de pessoas de todas as nações, batizando-as em nome do Pai, e do Filho, e do Espírito Santo, ensinando-as a obedecer a todas as coisas que lhes ordenei. E saibam que eu estou com vocês todos os dias, até o final do sistema de coisas\"";
const MES = ["JANEIRO","FEVEREIRO","MARÇO","ABRIL","MAIO","JUNHO","JULHO","AGOSTO","SETEMBRO","OUTUBRO","NOVEMBRO","DEZEMBRO"];
const COR = { faixa: "#B4C6E7", corpo: "#D9E2F3", linha: "#000000", texto: "#000000", branco: "#FFFFFF" };
const k = 565.7 / 593, X = px => 14.6 + (px - 3) * k;   // medidas tiradas da folha de referência (599 px de largura)
const XL = X(455), XR = X(596), X0 = X(3);
const sa = s => String(s || "").normalize("NFD").replace(/\p{Mn}/gu, "").toUpperCase();
const RE_HORA = /^\d{1,2}[:h.]\d{2}\D{0,3}$/, RE_DATA = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/;
const RE_DIA = /^(SEGUNDA|TERCA|QUARTA|QUINTA|SEXTA|SABADO|DOMINGO)/;
const hora = t => { const m = t.replace(/\s/g, "").match(/(\d{1,2})[:h.](\d{2})/); return m ? m[1].padStart(2, "0") + ":" + m[2] : t; };
// Datas dos sábados: data válida fica como está. Só quando o OCR estraga a data ("1/1" lido como "4": 07/11 -> 0741)
// é que se escolhe o sábado mais parecido, preferindo o que vem 7 dias depois do anterior.
const lev = (a, b) => { const m = a.length, n = b.length, d = [...Array(n + 1).keys()]; for (let i = 1; i <= m; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= n; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[n]; };
const fmt = t => [t.getUTCDate(), t.getUTCMonth() + 1].map(x => String(x).padStart(2, "0")).join("/") + "/" + t.getUTCFullYear();
function dataSabado(bruto, ano, ant) {
  const m = bruto.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  // data válida escrita no documento: vale como está (qualquer dia da semana)
  if (m) { const t = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])); if (t.getUTCDate() === +m[1] && t.getUTCMonth() === +m[2] - 1) return fmt(t); }
  const mm = bruto.match(/([\d\/]{2,7})\/?(\d{4})/); if (!mm) return null;
  const a = +mm[2] || ano, cru = mm[1].replace(/\/+$/, "");
  const esperado = ant ? ant + 7 * 864e5 : null;
  let melhor = null;
  for (let t = Date.UTC(a, 0, 1); new Date(t).getUTCFullYear() === a; t += 864e5) {
    if (new Date(t).getUTCDay() !== 6) continue;
    const c = fmt(new Date(t)).slice(0, 5);
    const dist = Math.min(lev(cru, c), lev(cru, c.replace("/", "")), lev(cru, c.replace("/1", "4")), lev(cru, c.replace("/1", "41")));
    const sc = dist + (esperado ? Math.abs(t - esperado) / (7 * 864e5) * 0.6 : 0);
    if (!melhor || sc < melhor.sc) melhor = { sc, t, dist };
  }
  return melhor && melhor.dist <= 2 ? fmt(new Date(melhor.t)) : null;
}
const vazio = () => ({ titulo: TITULO, semana: { local: "", linhas: [] }, sabados: { hora: "", local: "", linhas: [] }, domingos: [], rodape: RODAPE });

// páginas do pdf.js (ou da foto) -> frases {t, x0, x1, xc, y}
function frases(paginas) {
  const out = []; let dy = 0;
  for (const pag of paginas) {
    const topo = pag.view[3];
    const its = pag.items.filter(i => i.str.trim()).map(i => ({ s: i.str.trim(), x: i.transform[4], y: topo - i.transform[5] + dy, w: i.width, fs: Math.abs(i.transform[3]) || 8 }));
    its.sort((a, b) => a.y - b.y || a.x - b.x);
    const linhas = [];
    for (const it of its) { const l = linhas.find(l => Math.abs(l.y - it.y) < Math.max(1.5, 0.45 * it.fs)); if (l) l.its.push(it); else linhas.push({ y: it.y, its: [it] }); }
    for (const l of linhas) {
      l.its.sort((a, b) => a.x - b.x); let f = null;
      for (const it of l.its) {
        if (f && it.x - f.x1 < Math.max(2.5, 1.1 * it.fs)) { f.t += (it.x - f.x1 < 0.12 * it.fs ? "" : " ") + it.s; f.x1 = it.x + it.w; }
        else { if (f) out.push(f); f = { t: it.s, x0: it.x, x1: it.x + it.w, y: l.y }; }
      }
      if (f) out.push(f);
    }
    dy += topo + 50;
  }
  out.forEach(f => { f.t = f.t.replace(/^[^\p{L}\p{N}"“]+|[^\p{L}\p{N})."”]+$/gu, ""); f.xc = (f.x0 + f.x1) / 2; f.n = sa(f.t); });
  return out.filter(f => /[\p{L}\p{N}]{2,}/u.test(f.t));
}

// ---- leitura: cada linha é classificada pelo que tem (data, dia da semana, horário), não pela posição
const DIA_NOME = { SEG: "SEGUNDA-FEIRA", TER: "TERÇA-FEIRA", QUA: "QUARTA-FEIRA", QUI: "QUINTA-FEIRA", SEX: "SEXTA-FEIRA", SAB: "SÁBADO", DOM: "DOMINGO" };
const DIA_NUM = { DOM: 0, SEG: 1, TER: 2, QUA: 3, QUI: 4, SEX: 5, SAB: 6 };
const MESA = { JAN: 1, FEV: 2, MAR: 3, ABR: 4, MAI: 5, JUN: 6, JUL: 7, AGO: 8, SET: 9, OUT: 10, NOV: 11, DEZ: 12 };
const MESES_N = ["", "JANEIRO", "FEVEREIRO", "MARCO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];
function diaDe(n) {
  const m = n.match(/^(SEXTA|SE[RG]{0,2}UNDA|TERCA|QUARTA|QUINTA|SABADO|DOMINGO|SEG|TER|QUA|QUI|SEX|SAB|DOM)\b[\s.-]*(FEIRA)?/);
  if (!m) return null;
  const k = m[1].startsWith("SEXTA") || m[1] === "SEX" ? "SEX" : /^SE[RG]{0,2}UNDA$|^SEG$/.test(m[1]) ? "SEG" : m[1].slice(0, 3);
  return { k, txt: m[0] };
}
function dataDe(n) {
  let m = n.match(/(?<![\d:,])(\d{1,2})\s?[\/\-.]\s?(\d{1,2})(?:\s?[\/\-.]\s?(\d{2,4}))?(?![\d:])/);
  if (m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) return { d: +m[1], m: +m[2], a: m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : null, txt: m[0] };
  m = n.match(/(?<![\d:])(\d{1,2})\s?(?:[\/\-.]|\s+DE\s+|\s)\s?(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)[A-Z]*\.?(?:\s?[\/\-.]?\s?(?:DE\s+)?(\d{4}))?/);
  if (m && +m[1] >= 1 && +m[1] <= 31) return { d: +m[1], m: MESA[m[2]], a: m[3] ? +m[3] : null, txt: m[0] };
  return null;
}
const ehHora = t => /^\d{1,2}[:h.]\d{2}\D{0,3}$/.test(t.replace(/\s/g, ""));

// paginas -> programação; opts.ano: ano de referência; atual: programação que já está no app (o que o arquivo não trouxer é mantido)
function lerCampo(paginas, opts = {}, atual = null) {
  const fr = frases(paginas), base = atual ? JSON.parse(JSON.stringify(atual)) : vazio(), avisos = [];
  const ls = []; for (const f of fr) { const l = ls.find(l => Math.abs(l.y - f.y) < 3); if (l) l.fs.push(f); else ls.push({ y: f.y, fs: [f] }); }
  ls.forEach(l => { l.fs.sort((a, b) => a.x0 - b.x0); l.n = l.fs.map(f => f.n).join(" ").replace(/\s+/g, " ").trim(); l.t = l.fs.map(f => f.t).join(" "); });
  ls.sort((a, b) => a.y - b.y);
  const anoTexto = +((fr.map(f => f.t).join(" ").match(/\b(20\d\d)\b/) || [])[1]) || null;
  let sec = null, limLocal = { semana: Infinity, sab: Infinity, dom: Infinity }, titulo = null, mesTitulo = null, rodIni = -1;
  const sem = [], rotDia = [], datadas = [], horaSab = [], dom = [], locSem = [], locSab = [], locDom = [];
  ls.forEach((l, li) => {
    const n = l.n;
    if (rodIni >= 0) return;
    if (/^[A-Z]+\s+\d+:\d+/.test(n) && !ehHora(n.split(" ")[1] || "")) { rodIni = li; return; }
    const temHora = l.fs.some(f => ehHora(f.t) || /(?<![\d\/])\d{1,2}:\d{2}(?![\d\/])/.test(f.t)), temData = !!dataDe(n);
    if (/PROGRAMA[CÇ]AO/.test(n) && /CAMPO/.test(n) && !temHora) { titulo = l.t; return; }
    if (!temHora && !temData) {
      if (/DURANTE A SEMANA|DE SEMANA\b|DIAS DA SEMANA|NA SEMANA|MEIO DE SEMANA/.test(n)) { sec = "semana"; return; }
      if (/AOS SABADOS|SABADOS|TODOS OS GRUPOS/.test(n) && n.split(" ").length >= 2) { sec = "sab"; return; }
      if (/AOS DOMINGOS|DOMINGOS/.test(n)) { sec = "dom"; return; }
      // cabeçalho de colunas: guarda onde começa a coluna de local
      if (/DIRIGENTE|GRUPO|HORARIO|LOCAL|SUPERINTENDENTE/.test(n)) {
        const loc = l.fs.find(f => /LOCAL/.test(f.n)), esq = l.fs.filter(f => /DIRIGENTE|GRUPO|SUPERINTENDENTE/.test(f.n)).pop();
        if (loc) limLocal[sec || "semana"] = esq ? (esq.x1 + loc.x0) / 2 : loc.x0 - 10;
        return;
      }
      if (/^MES\b/.test(n)) { mesTitulo = l.t.replace(/^m[eê]s\s*/i, "").trim(); if (!sec) sec = "sab"; return; }
    }
    // peças da linha
    let data = null, dia = null; const horas = [], resto = [];
    for (const f of l.fs) {
      let t = f.t, nn = f.n;
      const dt = !data && dataDe(nn); if (dt) { data = dt; const i = nn.indexOf(dt.txt); t = (t.slice(0, i) + " " + t.slice(i + dt.txt.length)).trim(); nn = sa(t); }
      const dd = diaDe(nn); if (dd) { if (!dia) dia = dd; t = t.slice(dd.txt.length).trim(); nn = sa(t); }
      for (const h of t.match(/(?<![\d\/])\d{1,2}[:h]\d{2}(?![\d\/])/g) || []) horas.push(hora(h));
      t = t.replace(/(?<![\d\/])\d{1,2}[:h]\d{2}(?![\d\/])\D{0,2}?(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
      if (t && /[\p{L}]{2}/u.test(t)) resto.push({ t, x0: f.x0, xc: f.xc });
    }
    // data OCR estragada ("0741/2026"): tenta recuperar
    if (!data) { const g = l.fs.find(f => /\d[\d\/]{1,6}\/?\d{4}/.test(f.t.replace(/\s/g, ""))); if (g) { const ant = datadas[datadas.length - 1]; const fx = dataSabado(g.t.replace(/\s/g, ""), anoTexto || opts.ano || new Date().getFullYear(), ant && ant.ts); if (fx) { const [d, m, a] = fx.split("/").map(Number); data = { d, m, a }; const i = resto.findIndex(r => r.t === g.t); if (i >= 0) resto.splice(i, 1); } } }
    const s0 = sec || "semana", lim = limLocal[data ? "sab" : s0];
    const esq = resto.filter(r => r.xc < lim), dir = resto.filter(r => r.xc >= lim);
    if (data) {
      datadas.push({ data, dia: dia && dia.k, hora: horas[0] || "", dir: esq.map(r => r.t)[0] || "", extra: esq.slice(1).map(r => r.t), y: l.y });
      locSab.push(...dir.map(r => ({ t: r.t, y: l.y }))); return;
    }
    if (horas.length && (dia || s0 === "semana") && s0 !== "dom" && s0 !== "sab") {
      sem.push({ dia: dia ? DIA_NOME[dia.k] : "", hora: horas[0], dir: esq[0] ? esq[0].t : "", rev: esq.slice(1).map(r => r.t).join(" "), y: l.y });
      locSem.push(...dir.map(r => ({ t: r.t, y: l.y }))); return;
    }
    if (horas.length && s0 === "sab") { horaSab.push({ hora: horas[0], y: l.y }); locSab.push(...resto.filter(r => r.xc >= lim || !isFinite(lim)).map(r => ({ t: r.t, y: l.y }))); return; }
    if (horas.length && s0 === "dom") { dom.push({ hora: horas[0], grupo: esq.map(r => r.t).join(" "), local: dir.map(r => r.t).join(" "), y: l.y }); return; }
    if (dia && !horas.length && s0 === "semana") { rotDia.push({ t: DIA_NOME[dia.k], y: l.y }); locSem.push(...dir.map(r => ({ t: r.t, y: l.y }))); return; }
    if (s0 === "semana") locSem.push(...dir.map(r => ({ t: r.t, y: l.y })));
    else if (s0 === "sab") locSab.push(...dir.map(r => ({ t: r.t, y: l.y })));
    else if (s0 === "dom") locDom.push(...dir.map(r => ({ t: r.t, y: l.y })));
  });
  // ano das datas sem ano: o que faz o dia da semana escrito (ou o sábado) bater, a partir do ano do texto/arquivo/app
  const anoRef = anoTexto || opts.ano || new Date().getFullYear();
  const comAno = Y => { let a = Y, pm = 0; return datadas.map(r => { if (r.data.a) return r.data.a; if (pm && r.data.m < pm - 6) a++; pm = r.data.m; return a; }); };
  let melhorAno = anoRef, melhorSc = -1;
  for (const Y of [anoRef, anoRef - 1, anoRef + 1]) {
    const anos = comAno(Y); let sc = 0;
    datadas.forEach((r, i) => { const wd = new Date(Date.UTC(anos[i], r.data.m - 1, r.data.d)).getUTCDay(); if (r.dia ? wd === DIA_NUM[r.dia] : wd === 6) sc++; });
    if (sc > melhorSc) { melhorSc = sc; melhorAno = Y; }
  }
  const anos = comAno(melhorAno);
  datadas.forEach((r, i) => { r.ts = Date.UTC(anos[i], r.data.m - 1, r.data.d); r.dataTxt = fmt(new Date(r.ts)); });
  const errDia = datadas.filter(r => r.dia && new Date(r.ts).getUTCDay() !== DIA_NUM[r.dia]);
  if (errDia.length) avisos.push(`${errDia.length} data(s) não caem no dia da semana escrito ao lado (ex.: ${errDia[0].dataTxt} não é ${DIA_NOME[errDia[0].dia].toLowerCase()}).`);
  // título do mês x datas
  if (mesTitulo && datadas.length) {
    const nomes = [...new Set(datadas.map(r => MESES_N[r.data.m]))], tit = sa(mesTitulo);
    if (!nomes.some(m => tit.includes(m))) avisos.push(`O título diz "${mesTitulo}", mas as datas são de ${[...new Set(datadas.map(r => MES[r.data.m - 1].toLowerCase()))].join(", ")}. A folha usa as datas.`);
  }
  // horário dos sábados: o da linha, senão o mais próximo na mesma região (folha com horário mesclado)
  datadas.forEach(r => { if (!r.hora) { const mesmo = datadas.find(o => o.hora && o.data.m === r.data.m); if (mesmo) r.hora = mesmo.hora; } });
  datadas.forEach(r => { if (!r.hora && horaSab.length) { let m = null; for (const h of horaSab) if (!m || Math.abs(h.y - r.y) < Math.abs(m.y - r.y)) m = h; r.hora = m.hora; } });
  const moda = a => { const c = {}; a.filter(Boolean).forEach(x => c[x] = (c[x] || 0) + 1); return Object.entries(c).sort((x, y) => y[1] - x[1])[0]?.[0] || ""; };
  for (const r of sem) if (!r.dia) { let m = null; for (const d of rotDia) if (!m || Math.abs(d.y - r.y) < Math.abs(m.y - r.y)) m = d; if (m) r.dia = m.t; }
  const junta = ps => { ps.sort((a, b) => a.y - b.y); const g = []; for (const p of ps) { if (g.length && p.y - g[g.length - 1].y > 30) break; g.push(p); } return g.map(p => p.t).join(" ").replace(/\s+/g, " ").trim(); };
  for (const p of locDom) { let m = null; for (const r of dom) if (!m || Math.abs(r.y - p.y) < Math.abs(m.y - p.y)) m = r; if (m) m.local = (m.local ? m.local + " " : "") + p.t; }
  // monta, mantendo do app o que o arquivo não trouxe
  const D = base;
  if (titulo) D.titulo = titulo;
  if (sem.length) { D.semana.linhas = sem.map(({ dia, hora, dir, rev }) => ({ dia, hora, dir, rev })); const lc = junta(locSem); if (lc) D.semana.local = lc; }
  if (datadas.length) {
    D.sabados.linhas = datadas.map(r => ({ data: r.dataTxt, hora: r.hora, dir: r.dir }));
    D.sabados.hora = moda(datadas.map(r => r.hora)) || D.sabados.hora;
    datadas.forEach((r, i) => { if (r.hora === D.sabados.hora) D.sabados.linhas[i].hora = ""; });
    const lc = junta(locSab); if (lc) D.sabados.local = lc;
  }
  if (dom.length) D.domingos = dom.map(({ hora, grupo, local }) => ({ hora, grupo, local }));
  if (rodIni >= 0) { const t = ls.slice(rodIni).map(l => l.t).join(" ").replace(/\s+/g, " ").trim(); D.rodape = /^MATEUS 28/.test(sa(t)) ? RODAPE : t; }
  if (!sem.length && !datadas.length && !dom.length) throw new Error("não encontrei linhas com data, dia da semana ou horário.");
  return { D, info: { semana: sem.length, sabados: datadas.length, domingos: dom.length, ano: melhorAno, avisos, manteve: [!sem.length && "semana", !datadas.length && "sábados", !dom.length && "domingos"].filter(Boolean) } };
}

// P = { txt(x, baseline, s, bold, tam, cor, al, italico), rect(x, y, w, h, cor), medir(s, bold, tam) }
function desenharCampo(d, P, E) {
  const e = estiloDe("campo", E); P = comEscala(P, +e("escala"));
  const COR = { faixa: e("c_faixa"), corpo: e("c_corpo"), linha: e("c_linha"), texto: e("c_texto"), branco: e("c_vao") };
  const quebra = (texto, tam, larg, bold = true) => {
    const ls = []; let a = null;
    for (const p of String(texto || "").split(/\s+/).filter(Boolean)) { const c = a === null ? p : a + " " + p; if (a !== null && P.medir(c, bold, tam) > larg) { ls.push(a); a = p; } else a = c; }
    if (a !== null) ls.push(a); return ls;
  };
  const meio = (xc, yc, s, tam, larg = 999, lead = tam * 1.15) => {
    const ls = quebra(s, tam, larg); ls.forEach((l, i) => P.txt(xc, yc + 0.36 * tam + (i - (ls.length - 1) / 2) * lead, l, true, tam, COR.texto, "c"));
  };
  const hl = (x0, x1, y, w = 0.8) => P.rect(x0, y - w / 2, x1 - x0, w, COR.linha);
  const vl = (x, y0, y1, w = 0.8) => P.rect(x - w / 2, y0, w, y1 - y0, COR.linha);
  const sem = d.semana.linhas, dom = d.domingos;
  const meses = []; for (const s of d.sabados.linhas) { const m = +String(s.data).slice(3, 5) || 0, u = meses[meses.length - 1]; if (u && u.m === m) u.ls.push(s); else meses.push({ m, ls: [s] }); }
  // alturas naturais (pt) e ajuste para ocupar a folha
  const H = { tit: 17.2, sec: 17.2, cab: 9.2, sem: 13.4, gap: 7.6, sab: 20, dom: 23.5 };
  const rodLs = quebra(d.rodape, 5.6, XR - X0 - 6, true).length;
  const vS = e("v_semana"), vB = e("v_sab"), vD = e("v_dom"), vR = e("v_rodape");
  const total = H.tit + (vS + vB + vD) * (H.sec + H.cab) + (vS ? Math.max(1, sem.length) * H.sem + H.gap : 0) + (vB ? meses.reduce((a, m) => a + m.ls.length * H.sab, 0) + Math.max(0, meses.length - 1) * H.gap + (meses.length ? 0 : 20) + H.gap : 0) + (vD ? Math.max(1, dom.length) * H.dom : 0) + (vR ? rodLs * 7 + 4 : 0) + 6;
  const vy = Math.max(0.55, Math.min(1.3, (835 - 6) / total));
  for (const c in H) H[c] *= vy;
  let y = 6;
  const faixa = (h, cor) => { P.rect(X0, y, XR - X0, h, cor); const y0 = y; hl(X0, XR, y0); y += h; hl(X0, XR, y); return y0; };

  hl(X0, XR, y);
  let y0 = faixa(H.tit, COR.faixa); meio((X0 + XR) / 2, y0 + H.tit / 2, d.titulo || TITULO, 13);
  // ---- durante a semana
  if (vS) {
  y0 = faixa(H.sec, COR.faixa); meio((X0 + XR) / 2, y0 + H.sec / 2, e("t_semana"), 11);
  y0 = faixa(H.cab, COR.faixa); [[X(75), e("h_dia")], [X(355), e("h_dir")], [X(525), e("h_local")]].forEach(([x, s]) => meio(x, y0 + H.cab / 2, s, 6.3));
  vl(XL, y0, y0 + H.cab);
  const ys = y, n = Math.max(1, sem.length);
  P.rect(X0, y, XR - X0, n * H.sem, COR.corpo);
  for (let i = 0; i < sem.length; i++) {
    const r = sem[i], yc = y + (i + 0.5) * H.sem;
    meio(X(205), yc, r.hora, 6.8); meio(X(355), yc, r.dir, 6.8, X(452) - X(255));
    if (i === 0 || sa(sem[i - 1].dia) !== sa(r.dia)) {
      let j = i; while (j + 1 < sem.length && sa(sem[j + 1].dia) === sa(r.dia)) j++;
      meio(X(75), y + ((i + j + 1) / 2) * H.sem, r.dia, 6.8, X(145) - X(5));
    }
    if (i > 0) hl(sa(sem[i - 1].dia) === sa(r.dia) ? X(147) : X0, XL, y + i * H.sem, 0.6);
  }
  y += n * H.sem;
  vl(X(147), ys, y, 0.6); vl(XL, ys, y);
  meio((XL + XR) / 2, (ys + y) / 2, d.semana.local, 6.8, XR - XL - 6);
  hl(X0, XR, y); if (vB || vD) faixa(H.gap, COR.branco);
  }
  // ---- sábados
  if (vB) {
  y0 = faixa(H.sec, COR.faixa); meio((X0 + XR) / 2, y0 + H.sec / 2, e("t_sab"), 11);
  y0 = faixa(H.cab, COR.faixa); [[X(33), e("h_mes")], [X(110), e("h_sabado")], [X(205), e("h_hora")], [X(355), e("h_dir")], [X(525), e("h_local")]].forEach(([x, s]) => meio(x, y0 + H.cab / 2, s, 6.3));
  if (!meses.length) { P.rect(X0, y, XR - X0, H.sab, COR.corpo); y += H.sab; hl(X0, XR, y); }
  meses.forEach((g, gi) => {
    const yb = y, h = g.ls.length * H.sab;
    P.rect(X0, y, XR - X0, h, COR.corpo);
    g.ls.forEach((s, i) => { const yc = y + (i + 0.5) * H.sab; meio(X(110), yc, s.data, 6.8); meio(X(355), yc, s.dir, 6.8, X(452) - X(255)); });
    const nome = MES[g.m - 1] || "", lead = Math.min(8.2, (h - 4) / Math.max(1, nome.length));
    [...nome].forEach((ch, q) => P.txt(X(33), yb + h / 2 + 0.36 * 6.4 + (q - (nome.length - 1) / 2) * lead, ch, true, 6.4, COR.texto, "c"));
    const hs = [...new Set(g.ls.map(s => s.hora || d.sabados.hora))];
    if (hs.length <= 1) meio(X(205), yb + h / 2, hs[0] || "", 6.8); else g.ls.forEach((s, i) => meio(X(205), yb + (i + 0.5) * H.sab, s.hora || d.sabados.hora, 6.8));
    meio((XL + XR) / 2, yb + h / 2, d.sabados.local, 6.8, XR - XL - 6);
    y += h; hl(X0, XR, y);
    if (gi < meses.length - 1) faixa(H.gap, COR.branco);
  });
  if (vD) faixa(H.gap, COR.branco);
  }
  // ---- domingos
  if (vD) {
  y0 = faixa(H.sec, COR.faixa); meio((X0 + XR) / 2, y0 + H.sec / 2, e("t_dom"), 11);
  y0 = faixa(H.cab, COR.faixa); [[X(75), e("h_hora")], [X(300), e("h_grupo")], [X(525), e("h_casa")]].forEach(([x, s]) => meio(x, y0 + H.cab / 2, s, 7.2));
  const nd = Math.max(1, dom.length);
  P.rect(X0, y, XR - X0, nd * H.dom, COR.corpo);
  dom.forEach((r, i) => { const yc = y + (i + 0.5) * H.dom; meio(X(75), yc, r.hora, 7.2); meio(X(300), yc, r.grupo, 6.8, X(450) - X(150)); meio((XL + XR) / 2, yc, r.local, 5.9, XR - XL - 4, 7); });
  y += nd * H.dom; hl(X0, XR, y);
  }
  // ---- rodapé
  if (vR) {
  const rl = quebra(d.rodape, 5.6, XR - X0 - 6, true), hr = rl.length * 7 + 4;
  P.rect(X0, y, XR - X0, hr, COR.corpo);
  rl.forEach((l, i) => P.txt(X0 + 2, y + 7 + i * 7, l, true, 5.6, COR.texto, "l", true));
  y += hr;
  }
  hl(X0, XR, y, 1.2);
  vl(X0, 6, y, 1.2); vl(XR, 6, y, 1.2); hl(X0, XR, 6, 1.2);
  return y;
}

return { lerCampo, desenharCampo, campoVazio: vazio, _frases: frases };
})();

const NM = (() => {// Banco de nomes: completa e corrige nomes ("Jose" -> JOSÉ DA SILVA, "Pedro S" -> PEDRO SOUZA)
const sa = s => String(s || "").normalize("NFD").replace(/\p{Mn}/gu, "").toUpperCase();
const STOP = new Set(["DA", "DE", "DO", "DAS", "DOS", "E"]);
const NAO_NOME = /REVEZAMENTO|ASSEMBLEIA|CONGRESSO|VISITA|CIRCUITO|SUPERINTENDENTE|SALAO|\bSALA\b|PARQUE|RESIDENCIA|\bGRUPO\b|TODOS|\bCONG\b|CONGREGACAO|A DEFINIR|DIRIGENTE|^-+$/;
const lev = (a, b) => { const m = a.length, n = b.length, d = [...Array(n + 1).keys()]; for (let i = 1; i <= m; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= n; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[n]; };
const tok = s => sa(s).replace(/[^A-Z\s]/g, " ").split(/\s+/).filter(w => w && !STOP.has(w));
const igual = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && lev(a, b) <= 1) || (Math.min(a.length, b.length) >= 8 && lev(a, b) <= 2 && a[0] === b[0]);
function criaBase(lista) { const vistos = new Set(); return (lista || []).map(n => String(n).trim().replace(/\s+/g, " ")).filter(n => { const k = sa(n); if (!n || vistos.has(k)) return false; vistos.add(k); return true; }).map(nome => ({ nome, t: tok(nome) })).filter(x => x.t.length); }
// {st: ok|ambiguo|nao|ignorado|vazio, nome, opcoes}
function completa(raw, base) {
  const bruto = String(raw || "").trim();
  if (!bruto) return { st: "vazio" };
  if (!base || !base.length || NAO_NOME.test(sa(bruto))) return { st: "ignorado" };
  const t = tok(bruto); if (!t.length) return { st: "ignorado" };
  const ex = base.find(c => c.t.join(" ") === t.join(" ")); if (ex) return { st: "ok", nome: ex.nome.toUpperCase(), orig: ex.nome };
  // primeiro nome: exato vence; erro de digitação só se não houver exato
  const resto = cs => t.length > 1 ? cs.filter(c => t.slice(1).every(w => c.t.slice(1).some(x => w === x || igual(w, x) || (w.length <= 2 && x.startsWith(w))))) : cs;
  let cs = resto(base.filter(c => c.t[0] === t[0]));
  if (!cs.length) cs = resto(base.filter(c => igual(t[0], c.t[0])));
  if (cs.length === 1) return { st: "ok", nome: cs[0].nome.toUpperCase(), orig: cs[0].nome };
  if (cs.length > 1) return { st: "ambiguo", opcoes: cs.map(c => c.nome.toUpperCase()) };
  return { st: "nao" };
}
// lista de nomes colados ("Jose Maria Pedro S") -> nomes completos
function separaLista(txt, base) {
  const ws = String(txt || "").split(/[\s,;/]+/).filter(Boolean), out = [];
  for (let i = 0; i < ws.length;) {
    if (i + 1 < ws.length) { const r = completa(ws[i] + " " + ws[i + 1], base); if (r.st === "ok") { out.push(r.nome); i += 2; continue; } }
    const r = completa(ws[i], base); out.push(r.st === "ok" ? r.nome : ws[i].toUpperCase()); i++;
  }
  return out;
}
// linhas de uma planilha/lista (cada linha = lista de células) -> nomes
function nomesDeLinhas(linhas) {
  const out = [], vistos = new Set(), palavra = c => /^[A-Za-zÀ-ÿ'.-]+$/.test(c);
  for (const l of linhas) {
    const cs = l.map(c => String(c ?? "").trim()).filter(Boolean); if (!cs.length) continue;
    if (cs.every(c => /^(NOMES?|SOBRENOMES?|NOME COMPLETO|PUBLICADOR(ES)?|IRMAOS?|N[ºO°]?|#|LISTA.*)$/.test(sa(c)))) continue;
    let n;
    if (cs.length >= 2 && palavra(cs[0]) && cs[1].split(/\s+/).every(palavra) && !/\s/.test(cs[0])) n = cs[0] + " " + cs[1];
    else n = cs.filter(c => /[A-Za-zÀ-ÿ]{2}/.test(c) && !/\d/.test(c) && !/@/.test(c)).sort((a, b) => b.split(/\s+/).length - a.split(/\s+/).length)[0];
    if (!n) continue; n = n.replace(/\s+/g, " ").replace(/^[\s\-–•*.]+|[\s\-–•*.]+$/g, "").trim();
    if (n.split(" ").length < 2 || n.length > 60 || vistos.has(sa(n))) continue;
    vistos.add(sa(n)); out.push(n);
  }
  return out;
}
const linhasDeTexto = txt => String(txt || "").split(/\r?\n/).map(l => l.split(/\t|;|,|\s{2,}|\|/));
return { criaBase, completa, separaLista, nomesDeLinhas, linhasDeTexto };
})();

return { ...E, ...D, ...FDS, ...Fo, ...I, ...C, nomes: NM, ESTILOS, secoes, separaRef, separaRefs };
})();
