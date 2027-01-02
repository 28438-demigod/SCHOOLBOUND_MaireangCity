-- Made from the web game's src/ui/screens.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["ui/screens"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local el = M["core/util"].el
  local cleanName = M["core/util"].cleanName
  local pic = M["ui/icons"].pic
  local UPPER_ROOMS = M["game/clock"].UPPER_ROOMS
  local SKIN = M["entities/humanoid"].SKIN
  local HAIR_CHOICES = M["entities/humanoid"].HAIR_CHOICES
  local HAIR_GIRL = M["entities/humanoid"].HAIR_GIRL
  local LOGO = "<div class=\"logo\"><img alt=\"SCHOOLBOUND: MAIREANGCITY\">\n  <span class=\"l3\">โรงเรียนไม้เรียงประชาสรรค์ · เวอร์ชันเบต้า</span></div>"
  local TIPS = { "โรงเรียนไม้เรียงประชาสรรค์ (ม.ป.) เปิดสอนครั้งแรกปี 2537 เป็นสาขาของโรงเรียนฉวางรัชดาภิเษก", "สีประจำโรงเรียนคือ น้ำเงิน–เหลือง และต้นไม้ประจำโรงเรียนคือ พญาสัตบรรณ", "รอบโรงเรียนเต็มไปด้วยสวนยางพารา — พืชเศรษฐกิจหลักของ ต.ไม้เรียง", "ภาษาใต้: \"หรอยจังหู\" = อร่อยมาก, \"แหลง\" = พูด, \"หลบบ้าน\" = กลับบ้าน", "ติดดาวแล้วครูจะตามมาตี เลือดหมดเมื่อไหร่คือโดนจับ — วิ่งหนีให้พ้นสายตาจนดาวหาย!", "1 ดาว ครูไม่รู้ว่าเราอยู่ไหน แต่ถ้าใครเห็นเราจะวิ่งมาจับ · 3 ดาวขึ้นไป หนีไปไหนครูก็รู้", "หลังห้องน้ำข้างโรงยิมมีเอเย่นต์นะโม 6/4 ขายบ๊วยจอมพลังทั้งวัน กินแล้ววิ่งไม่เหนื่อย", "เข้าแถวเคารพธงชาติ 07:45 น. ทุกเช้า อย่ามาสายนะ", "นั่งที่โต๊ะในห้องเรียนแล้วกด E ระหว่างคาบเพื่อเข้าเรียน ได้คะแนนเก็บเป็นเงิน", "เก็บขยะไปขายที่ธนาคารขยะ 3R ได้ชิ้นละ 2 บาท", "มีใบยางทองคำ 20 ใบ ซ่อนอยู่ทั่วโรงเรียน ลองตามหาดู!", "ทางทิศตะวันตกของสนามคือหน้าผาบ่อลูกรังเก่า ที่เห็นในภาพสำรวจสนามฟุตบอลของโรงเรียน" }
  local function showLoading(self, root)
    local s = el(nil, "div", "screen", "<div class=\"load-art\"></div>" .. LOGO .. "\n    <div class=\"tip\"></div><div class=\"loadbox\"><span>กำลังโหลด</span><div class=\"loadbar\"><i></i></div></div>")
    s.id = "loading"
    root:appendChild(s)
    local bar = s:querySelector(".loadbar i")
    local tip = s:querySelector(".tip")
    local ti = math.floor(random() * #TIPS)
    tip.innerHTML = S(pic(nil, "bulb", "in")) .. " " .. S(TIPS[ti + 1])
    local iv = W.setInterval(nil, function(_)
      ti = math.fmod(ti + 1, #TIPS)
      tip.innerHTML = S(pic(nil, "bulb", "in")) .. " " .. S(TIPS[ti + 1])
    end, 3500)
    return {
      set = function(self, p, text)
      bar.style.width = S(round(R.num(p) * 100)) .. "%"
      if T(text) then
        tip.textContent = text
      end
    end,
      done = function(self)
      W.clearInterval(nil, iv)
      s:remove()
    end
    }
  end
  E.showLoading = showLoading
  local function showTitle(self, root, _p1)
    local hasSave = _p1.hasSave
    local onNew = _p1.onNew
    local onContinue = _p1.onContinue
    local onMode = _p1.onMode
    local onBack = _p1.onBack
    local online = _p1.online
    local s = el(nil, "div", "screen")
    s.id = "title"
    s.innerHTML = LOGO
    local btns = el(nil, "div", "title-menu")
    local function mk(_, label, cls, fn)
      local b = el(nil, "button", "tm-item " .. cls, label)
      b.onclick = function(_)
        G.audio:init()
        G.audio:select()
        fn(nil)
      end
      b.onpointerenter = function(_) return b:focus({ preventScroll = true }) end
      btns:appendChild(b)
      return b
    end
    if T(onMode) then
      mk(nil, "เล่นออนไลน์ (10 คน)", "primary", function(_)
        s:remove()
        onMode(nil, true)
      end)
      mk(nil, "เล่นคนเดียว", "", function(_)
        s:remove()
        onMode(nil, false)
      end)
    elseif T(hasSave) then
      mk(nil, "เล่นต่อ", "primary", function(_)
        s:remove()
        onContinue(nil)
      end)
    end
    if not T(onMode) then
      mk(nil, if T(hasSave) then if T(onBack) then "เริ่มเล่นใหม่" else "เริ่มเกมใหม่" else if T(onBack) then "เริ่มเล่น" else "เริ่มเกม", if T(hasSave) then "" else "primary", function(_)
        local function go(_)
          s:remove()
          onNew(nil)
        end
        if not T(hasSave) then
          return go(nil)
        end
        G.ui:panel("<p>เซฟ" .. (if T(onBack) then if T(online) then "ออนไลน์" else "เล่นคนเดียว" else "") .. "เดิมจะถูกลบ (เงิน ภารกิจ ใบยางทองคำ และคะแนนที่สะสมไว้)</p>", { title = "เริ่มเกมใหม่?", name = "newgame", pause = false, buttons = { { label = "เริ่มใหม่เลย", onClick = go }, { label = "ยกเลิก" } } })
      end)
    end
    if T(onBack) then
      mk(nil, "เลือกโหมดใหม่", "", function(_)
        s:remove()
        onBack(nil)
      end)
    else
      mk(nil, "ตั้งค่า", "", function(_) return G.ui:openSettings() end)
      mk(nil, "วิธีเล่น", "", function(_) return G.ui:openHelp() end)
      mk(nil, "เกี่ยวกับ", "", function(_) return G.ui:openAbout() end)
    end
    s:appendChild(btns)
    s:appendChild(el(nil, "div", "title-foot", (if T(G.net) then "" else "<b>รีเฟรชเว็บก่อนเล่น เพื่อไม่พลาดอัปเดตใหม่</b><br>") .. (if G.touch then "เล่นแนวนอน" else "แนะนำ: เมาส์ + คีย์บอร์ด หรือจอยเกม") .. " · ตัวละครทั้งหมดเป็นตัวละครสมมติ · ผังโรงเรียนจำลองจากภาพดาวเทียม"))
    root:appendChild(s)
    s:addEventListener("keydown", function(_, e)
      local items = R.arr(btns.children, true)
      local i = R.indexOf(items, W.document.activeElement)
      local d = if e.key == "ArrowDown" or e.key == "s" then 1 else if e.key == "ArrowUp" or e.key == "w" then -1 else 0
      if not (d and d ~= 0) then
        return
      end
      e:preventDefault()
      items[math.fmod(i + d + #items, #items) + 1]:focus()
      if T(G.audio.click) then
        G.audio:click()
      end
    end)
    W.setTimeout(nil, function(_) return if T(btns.firstChild) then btns.firstChild:focus() else btns.firstChild end, 50)
    return s
  end
  E.showTitle = showTitle
  local function showCreator(self, root, onDone)
    local look = { name = "", outfit = "white", skin = "tan", hair = "spiky", glasses = false, sex = "m", cls = "4/1" }
    local last = { m = "spiky", f = "bob" }
    local function hair(_, list, sex)
      return "<div class=\"choices\" data-k=\"hair\" data-sex=\"" .. sex .. "\">" .. S(R.dyn(R.map(R.O_entries(list), function(_, _p2)
        local k, n = _p2[1], _p2[2]
        return "<button class=\"choice\" data-v=\"" .. S(k) .. "\">" .. S(n) .. "</button>"
      end), "join", "")) .. "</div>"
    end
    local s = el(nil, "div", "screen")
    s.id = "creator"
    local wrap = el(nil, "div", "creator-wrap")
    local preview = el(nil, "div", "creator-preview", "<div class=\"tag\">สูง 171 ซม. · ลากเพื่อหมุนตัวละคร</div>")
    local form = el(nil, "div", "panel creator-form")
    form.innerHTML = "<div class=\"creator-scroll\"><h2>สร้างตัวละคร</h2>\n    <div class=\"field\"><label>ชื่อเล่น (แสดงในเกม)</label><input type=\"text\" id=\"cr-name\" maxlength=\"16\" placeholder=\"เช่น บ่าวเก่ง\" autocomplete=\"off\"></div>\n    <div class=\"field\"><label>เพศ</label><div class=\"choices\" data-k=\"sex\">\n      <button class=\"choice\" data-v=\"m\">ชาย</button><button class=\"choice\" data-v=\"f\">หญิง</button></div></div>\n    <div class=\"field\"><label>ห้องเรียน</label><div class=\"choices\" data-k=\"cls\">\n      " .. S(R.dyn(R.map(UPPER_ROOMS, function(_, c) return "<button class=\"choice\" data-v=\"" .. S(c) .. "\">ม." .. S(c) .. "</button>" end), "join", "")) .. "</div></div>\n    <div class=\"field\"><label>ชุด</label><div class=\"choices\" data-k=\"outfit\">\n      <button class=\"choice\" data-v=\"white\">ชุดนักเรียน</button><button class=\"choice\" data-v=\"pe\">ชุดพละ</button></div></div>\n    <div class=\"field\"><label>สีผิว</label><div class=\"choices\" data-k=\"skin\">\n      " .. S(R.dyn(R.map(R.O_entries(SKIN), function(_, _p3)
      local k, c = _p3[1], _p3[2]
      return "<button class=\"choice swatch\" data-v=\"" .. S(k) .. "\" style=\"background:" .. S(c) .. "\" title=\"" .. S(k) .. "\"></button>"
    end), "join", "")) .. "</div></div>\n    <div class=\"field\"><label>ทรงผม</label>" .. hair(nil, HAIR_CHOICES, "m") .. hair(nil, HAIR_GIRL, "f") .. "</div>\n    <div class=\"field\"><label>แว่นตา</label><div class=\"choices\" data-k=\"glasses\">\n      <button class=\"choice\" data-v=\"0\">ไม่ใส่</button><button class=\"choice\" data-v=\"1\">ใส่แว่น</button></div></div>\n    <p style=\"font-size:13px;opacity:.75\">ส่วนสูง 171 ซม. · นักเรียนย้ายมาใหม่</p></div>"
    local go = el(nil, "button", "btn primary", "เริ่มวันแรกที่ ม.ป. ▶")
    form:appendChild(go)
    wrap:append(preview, form)
    s:appendChild(wrap)
    root:appendChild(s)
    local function sync(_)
      R.forEach(form:querySelectorAll(".choices"), function(_, c)
        local k = c.dataset.k
        if T(c.dataset.sex) then
          c.style.display = if c.dataset.sex == look.sex then "" else "none"
        end
        R.forEach(c:querySelectorAll(".choice"), function(_, b) return b.classList:toggle("on", S(if k == "glasses" then if T(look.glasses) then 1 else 0 else look[ix(k)]) == b.dataset.v) end)
      end)
      G.player:setLook(look)
    end
    R.forEach(form:querySelectorAll(".choices"), function(_, c)
      return R.forEach(c:querySelectorAll(".choice"), function(_, b)
        b.onclick = function(_)
          local k = c.dataset.k
          if k == "sex" and b.dataset.v ~= look.sex then
            last[look.sex] = look.hair
            look.hair = last[ix(b.dataset.v)]
          end
          look[ix(k)] = if k == "glasses" then b.dataset.v == "1" else b.dataset.v
          G.creatorHead = not R.includes(({ "outfit", "sex", "cls" }), k)
          G.audio:click()
          sync(nil)
        end
      end)
    end)
    local drag = nil
    preview:addEventListener("pointerdown", function(_, e)
      drag = e.clientX
      preview:setPointerCapture(e.pointerId)
    end)
    preview:addEventListener("pointermove", function(_, e)
      if drag ~= nil then
        G.player.heading += (e.clientX - drag) * 0.01
        drag = e.clientX
        G.creatorSpin = false
      end
    end)
    preview:addEventListener("pointerup", function(_) drag = nil end)
    local nameIn = form:querySelector("#cr-name")
    go.onclick = function(_)
      local _t4 = cleanName(nil, nameIn.value)
      look.name = if _t4 ~= "" then _t4 else "นักเรียนใหม่"
      G.audio:select()
      s:remove()
      onDone(nil, look)
    end
    sync(nil)
    W.setTimeout(nil, function(_)
      if not G.touch then
        nameIn:focus()
      end
    end, 100)
    return s
  end
  E.showCreator = showCreator
end
