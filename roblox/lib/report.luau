--!nocheck
-- "เช็กเครื่อง": one page that tells how the game does on this very device: what a photograph of the screen has to show
-- when something is wrong. One can also try the sounds here, and the owner of the game gives the number of the file with
-- the recordings (lib/sounds.luau). Opened from the first page and from the menu of a stopped game.
return function(R, M, W)
local E = M["lib/report"]
local G = M["core/game"].G
local P, doc = W.P, W.document
local floor, max = math.floor, math.max
local function esc(t) return (string.gsub(string.gsub(tostring(t), "&", "&amp;"), "<", "&lt;")) end
local function yes(v) return if v then "✓" else "✗" end

-- does a finger count where it touches? (input.luau measures it)
local function finger() local q = M["lib/input"].off local x, y = q.X[3], q.Y[3] return if q.X[1] < -1e8 then "" elseif x == 0 and y == 0 then " · ตำแหน่งนิ้วตรง ✓" else ` · แก้ตำแหน่งนิ้ว {floor(x + 0.5)}, {floor(y + 0.5)}` end
local function page()
  local I, m, w, h = P.info and P.info() or {}, P.meter or {}, P.size() local L = {}
  local function line(a, b) table.insert(L, `<b style="color:#9fb7ff">{a}</b> {b}`) end
  local s = I.safe or { 0, 0, 0, 0, 0 }
  line("จอ", `{floor(w)}×{floor(h)} · ขอบ {floor(s[1])}/{floor(s[2])}/{floor(s[3])}/{floor(s[4])} · ปุ่มของ Roblox ถึง {floor(s[5] or 0)}`)
  line("ปุ่ม", `{if G.touch then "จอสัมผัส" else "คีย์บอร์ด/เมาส์"} (นิ้ว {yes(I.touch)} เมาส์ {yes(I.mouse)} คีย์บอร์ด {yes(I.keys)}){finger()}`)
  local v = G.render and G.render.level local c = G.render and G.render.counts and G.render:counts() or {}
  line("ความลื่น", `<b>{floor((m.fps or 0) + 0.5)}</b> ภาพ/วินาที (ต่ำสุด {floor((m.low or 0) + 0.5)}) · คิด {string.format("%.1f", m.game or 0)} ms · หน้าจอ {string.format("%.1f", m.draw or 0)} ms · ระดับภาพ {v or "-"}`)
  line("ชิ้นส่วน", `โรงเรียน {c.still or "-"} · คน/รถ {c.things or "-"} · ขยับ {c.moved or "-"} · คนใกล้ ๆ {c.near or "-"}`)
  local T = M["lib/scene"].shapes if T then line("โมเดลแมพ", if not T.on then "ใช้บล็อกแบบเดิม (โมเดลยังโหลดไม่ได้)" else `มาแล้ว {T.good}/{T.here}{if T.bad > 0 then ` · ใช้บล็อกแทน {T.bad}` else ""} · มองไกล ×{string.format("%.1f", M["lib/scene"].seen or 1)}`) end
  if P.times then local l, all = {}, 0 for _, q in P.times do all += if string.find(q[1], "(", 1, true) then 0 else q[2] table.insert(l, `{q[1]} {string.format("%.1f", q[2])}`) end line("เวลาโหลด", `<b>{string.format("%.1f", all)}</b> วิ · {table.concat(l, " · ")}`) end
  local F = P.surfaces or { 0, 0 } line("ลายพื้นผิว", if F[2] == 0 then "-" elseif F[1] == F[2] then `ครบ {F[1]} ลาย` else `{F[1]}/{F[2]} ลาย (ที่เหลือใช้ของ Roblox แทน)`)
  local S = M["lib/sounds"] local gone, names = 0, {} for id in S.lost do gone += 1 if gone <= 4 then table.insert(names, (string.gsub(id, "^.*/", ""))) end end
  line("เสียง", (if S.file then `ไฟล์เสียงของเกม {esc((string.gsub(S.file, "%D", "")))}{if S.long and (S.short or 0) > 0 then ` (ไฟล์รุ่นก่อน ขาดเสียงใหม่ {S.short} เสียง อัปไฟล์ใหม่แทนได้)` else ""}` else "เสียงสำรองของ Roblox (ยังไม่ได้ใส่ไฟล์เสียงของเกม)") .. (if gone > 0 then ` · เครื่องนี้ไม่มี {gone}: {esc(table.concat(names, ", "))}` else ""))
  local t = {} for i, q in M["lib/input"].taps do if i > 5 then break end table.insert(t, `({floor(q[1])},{floor(q[2])}) {esc(q[3])}`) end
  line("แตะล่าสุด", if #t > 0 then table.concat(t, " · ") else "-")
  local said = P.said or {} line("ข้อผิดพลาด", if #said == 0 then "ไม่มี" else `{#said} อย่าง`)
  for i = 1, math.min(3, #said) do table.insert(L, `<span style="color:#ff9d9d">{esc(string.sub(said[i][1], 1, 230):gsub("[\128-\255]", "?"))} ×{said[i][2]}</span>`) end
  return table.concat(L, "<br>")
end

local TRY = { { "👊 ต่อย", function() G.audio:blow("punch", 1) end }, { "โอ๊ย", function() G.audio:ouch(nil, true) end }, { "⚽ เตะบอล", function() G.audio:kick() end }, { "🔔 กริ่ง", function() G.audio:bell(1) end }, { "🛵 แตร", function() G.audio:horn("bike") end }, { "💰 เงิน", function() G.audio:cash() end }, { "👟 เดิน", function() for i = 0, 3 do W.setTimeout(nil, function() G.audio:step("concrete", 1) end, i * 330) end end } }
function E.open(back)
  local rows = "" for i, q in TRY do rows ..= `<button class="btn small" data-t="{i}">{q[1]}</button>` end
  local own = if P.owner and P.owner() then `<p style="font-size:12px;margin:6px 0 4px"><b style="color:#ffd21f">เจ้าของเกม:</b> อัปไฟล์ Schoolbound_sounds.ogg ที่ create.roblox.com (Audio) แล้วใส่เลขของไฟล์ตรงนี้ ทุกคนที่เล่นจะได้ยินเสียงจริง</p><div class="row"><input id="rp-n" maxlength="20" placeholder="เลขไฟล์เสียง" style="width:200px"><button class="btn small primary" id="rp-ok">ใช้เลขนี้</button><span id="rp-s"></span></div>` else ""
  local p = G.ui:panel(`<div class="row" style="justify-content:space-between"><b style="font-size:19px;color:#ffd21f">เช็กเครื่อง · รุ่น {P.version or "?"}</b><button class="btn small" id="rp-x">✕ ปิด</button></div><div id="rp-l" style="font-size:12px;line-height:1.4">{page()}</div><p style="font-size:12px;opacity:.8;margin:4px 0">ถ้ามีอะไรผิดปกติ ถ่ายรูปหน้านี้ส่งมาได้เลย · ลองเสียง:</p><div class="row" id="rp-t">{rows}</div>{own}`,
    { name = "report", pause = G.running == true, buttons = {} })
  p:querySelector("#rp-x").onclick = function() G.audio:back() G.ui:close() if back then back() end end
  for _, b in R.S and p:querySelectorAll("#rp-t button") or {} do local q = TRY[tonumber(b.dataset.t)] if q then b.onclick = function() G.audio:init() R.try(q[2]) end end end
  local ok = p:querySelector("#rp-ok")
  if ok then ok.onclick = function() local n = tonumber((string.gsub(tostring(p:querySelector("#rp-n").value or ""), "%D", ""))) local s = p:querySelector("#rp-s") if n and n > 0 then P.setSound(n) s.textContent = "ใส่แล้ว ลองกดฟังดู" else P.setSound(0) s.textContent = "กลับไปใช้เสียงสำรอง" end end end
  local id id = W.setInterval(nil, function() local l = p:querySelector("#rp-l") if not p.isConnected or not l then W.clearInterval(nil, id) return end l.innerHTML = page() end, 600)
end
-- on the first page: the version, and the way here
function E.sign()
  local t = doc:querySelector("#title") if not t or t:querySelector("#rp-open") then return end
  local b = doc:createElement("button") b.id = "rp-open" b.className = "btn small" b.textContent = `🛠 รุ่น {P.version or "?"} · เช็กเครื่อง`
  b.style.position = "absolute" b.style.right = "calc(14px + var(--safe-r))" b.style.top = "calc(10px + var(--safe-t))" b.onclick = function() G.audio:init() G.audio:select() E.open(nil) end
  t:appendChild(b)
end
G.more = function(_, back) return { { "🛠 เช็กเครื่อง", function() E.open(back) end } } end
end
