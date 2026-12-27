sub init()
    m.top.backgroundColor = "0xEAE7E1FF"
    m.top.setFocus(true)

    m.modes = [
        "Backdrop",
        "Light Sweep",
        "Fill Light",
        "Window & Gobos (PRO)",
        "VFX Key",
        "SMPTE Calibrate",
        "Ambient Clock"
    ]
    m.modeIndex = 0
    m.subIndex = 0
    m.hudVisible = true
    m.proOverlayVisible = false
    m.proUnlocked = false

    ' Presets
    m.backdrops = [
        { name: "Alabaster Sand", base: "0xEAE7E1FF", warm: "0xE3D5C166", mist: "0xC9D9E455" },
        { name: "Mist Linen",     base: "0xE3E8ECFF", warm: "0xD5DFE766", mist: "0xF5F2EC66" },
        { name: "Warm Clay",      base: "0xE6DCD2FF", warm: "0xD7C1B266", mist: "0xEFE9E155" },
        { name: "Sage Paper",     base: "0xE1E6E0FF", warm: "0xCFD9CE66", mist: "0xEDEBE455" }
    ]

    m.kelvinPresets = [
        { name: "2700K Tungsten",  color: "0xFFD2A1FF" },
        { name: "3200K Warm Hal.", color: "0xFFE0B8FF" },
        { name: "4000K Neutral",   color: "0xFFF0DCFF" },
        { name: "5000K Studio",    color: "0xFAF6F0FF" },
        { name: "5600K Daylight",  color: "0xF4F7FAFF" },
        { name: "6500K Overcast",  color: "0xE4EEF8FF" }
    ]

    m.vfxPresets = [
        { name: "Chroma Green",    color: "0x39A96BFF", label: "VFX KEY • CHROMA GREEN #39A96B" },
        { name: "Chroma Blue",     color: "0x2E5FA8FF", label: "VFX KEY • CHROMA BLUE #2E5FA8" },
        { name: "18% Studio Grey", color: "0x777777FF", label: "VFX KEY • 18% NEUTRAL GREY #777777" }
    ]

    m.goboPresets = [
        { name: "Venetian Blinds", count: 9, slatHeight: 54, gap: 52 },
        { name: "Wide Louvers",    count: 6, slatHeight: 72, gap: 96 },
        { name: "Mullion Grid",    count: 3, slatHeight: 28, gap: 280 }
    ]

    m.skus = ["atelier_pro_monthly", "atelier_pro_annual", "atelier_pro_lifetime"]

    ' Bind scene nodes
    m.backdropLayer = m.top.findNode("backdropLayer")
    m.sweepLayer    = m.top.findNode("sweepLayer")
    m.fillLayer     = m.top.findNode("fillLayer")
    m.gobosLayer    = m.top.findNode("gobosLayer")
    m.vfxLayer      = m.top.findNode("vfxLayer")
    m.smpteLayer    = m.top.findNode("smpteLayer")
    m.clockLayer    = m.top.findNode("clockLayer")

    m.bgBase          = m.top.findNode("bgBase")
    m.bdWarmBand      = m.top.findNode("bdWarmBand")
    m.bdMistBand      = m.top.findNode("bdMistBand")
    m.sweepShadow     = m.top.findNode("sweepShadow")
    m.sweepBandOuter  = m.top.findNode("sweepBandOuter")
    m.sweepBandCore   = m.top.findNode("sweepBandCore")
    m.sweepMistEdge   = m.top.findNode("sweepMistEdge")
    m.fillRect        = m.top.findNode("fillRect")
    m.fillKelvinLabel = m.top.findNode("fillKelvinLabel")
    m.gobosSlats      = m.top.findNode("gobosSlats")
    m.vfxPlate        = m.top.findNode("vfxPlate")
    m.vfxMarkers      = m.top.findNode("vfxMarkers")
    m.vfxTag          = m.top.findNode("vfxTag")
    m.clockTimeLabel  = m.top.findNode("clockTimeLabel")
    m.clockDateLabel  = m.top.findNode("clockDateLabel")
    m.hudDock         = m.top.findNode("hudDock")
    m.hudModeTitle    = m.top.findNode("hudModeTitle")
    m.hudSubLabel     = m.top.findNode("hudSubLabel")
    m.proOverlay      = m.top.findNode("proOverlay")
    m.proStatusLabel  = m.top.findNode("proStatusLabel")

    m.sweepTimer = m.top.findNode("sweepTimer")
    m.clockTimer = m.top.findNode("clockTimer")
    m.sweepPhase = 0.0

    m.sweepTimer.observeField("fire", "onSweepTick")
    m.clockTimer.observeField("fire", "onClockTick")

    buildVfxMarkers()
    buildGoboSlats(0)
    initChannelStore()
    updateClock()
    applyMode()

    m.clockTimer.control = "start"
end sub

sub onScreensaverModeChanged()
    if m.top.isScreensaver = true
        m.hudVisible = false
        m.hudDock.visible = false
        m.modeIndex = 1 ' Light Sweep is ideal for ambient screensaver
        applyMode()
    end if
end sub

sub applyMode()
    m.backdropLayer.visible = (m.modeIndex = 0)
    m.sweepLayer.visible    = (m.modeIndex = 1)
    m.fillLayer.visible     = (m.modeIndex = 2)
    m.gobosLayer.visible    = (m.modeIndex = 3)
    m.vfxLayer.visible      = (m.modeIndex = 4)
    m.smpteLayer.visible    = (m.modeIndex = 5)
    m.clockLayer.visible    = (m.modeIndex = 6)

    m.hudModeTitle.text = m.modes[m.modeIndex]

    if m.modeIndex = 1
        m.sweepTimer.control = "start"
    else
        m.sweepTimer.control = "stop"
    end if

    applySubPreset()
end sub

sub applySubPreset()
    if m.modeIndex = 0
        idx = m.subIndex mod m.backdrops.count()
        p = m.backdrops[idx]
        m.bgBase.color = p.base
        m.bdWarmBand.color = p.warm
        m.bdMistBand.color = p.mist
        m.hudSubLabel.text = p.name
    else if m.modeIndex = 1
        speeds = ["Slow Drift", "Studio Glide", "Steady Sweep"]
        idx = m.subIndex mod speeds.count()
        m.hudSubLabel.text = speeds[idx]
    else if m.modeIndex = 2
        idx = m.subIndex mod m.kelvinPresets.count()
        p = m.kelvinPresets[idx]
        m.fillRect.color = p.color
        m.fillKelvinLabel.text = p.name
        m.hudSubLabel.text = p.name
    else if m.modeIndex = 3
        idx = m.subIndex mod m.goboPresets.count()
        p = m.goboPresets[idx]
        buildGoboSlats(idx)
        m.hudSubLabel.text = p.name
    else if m.modeIndex = 4
        idx = m.subIndex mod m.vfxPresets.count()
        p = m.vfxPresets[idx]
        m.vfxPlate.color = p.color
        m.vfxTag.text = p.label
        m.hudSubLabel.text = p.name
    else if m.modeIndex = 5
        m.hudSubLabel.text = "SMPTE RP 219"
    else if m.modeIndex = 6
        updateClock()
        m.hudSubLabel.text = "Ambient Time"
    end if
end sub

sub onSweepTick()
    speedIdx = m.subIndex mod 3
    stepSize = 0.008 + (speedIdx * 0.006)
    m.sweepPhase = m.sweepPhase + stepSize
    if m.sweepPhase > 6.28318 then m.sweepPhase = m.sweepPhase - 6.28318

    offsetX = int(680.0 + (sin(m.sweepPhase) * 620.0))
    m.sweepShadow.translation    = [offsetX - 420, -240]
    m.sweepBandOuter.translation = [offsetX - 140, -240]
    m.sweepBandCore.translation  = [offsetX, -240]
    m.sweepMistEdge.translation  = [offsetX + 180, -240]
end sub

sub onClockTick()
    if m.modeIndex = 6 then updateClock()
end sub

sub updateClock()
    dt = CreateObject("roDateTime")
    dt.ToLocalTime()
    hh = Right("0" + dt.GetHours().ToStr(), 2)
    mm = Right("0" + dt.GetMinutes().ToStr(), 2)
    m.clockTimeLabel.text = hh + ":" + mm
    m.clockDateLabel.text = dt.AsDateString("short-month-short-weekday")
end sub

sub buildGoboSlats(presetIdx as Integer)
    m.gobosSlats.removeChildrenIndex(m.gobosSlats.getChildCount(), 0)
    p = m.goboPresets[presetIdx]
    y = 72
    for i = 0 to p.count - 1
        slat = m.gobosSlats.createChild("Rectangle")
        slat.translation = [0, y]
        slat.width = 1920
        slat.height = p.slatHeight
        slat.color = "0x3A353048"
        y = y + p.slatHeight + p.gap
    end for

    if presetIdx = 2
        ' Vertical window mullions
        for j = 0 to 1
            col = m.gobosSlats.createChild("Rectangle")
            col.translation = [616 + (j * 660), 0]
            col.width = 32
            col.height = 1080
            col.color = "0x3A353048"
        end for
    end if
end sub

sub buildVfxMarkers()
    m.vfxMarkers.removeChildrenIndex(m.vfxMarkers.getChildCount(), 0)
    xs = [384, 960, 1536]
    ys = [270, 540, 810]
    markerColor = "0xFFFFFFCC"

    for each x in xs
        for each y in ys
            h = m.vfxMarkers.createChild("Rectangle")
            h.translation = [x - 24, y - 2]
            h.width = 48
            h.height = 4
            h.color = markerColor

            v = m.vfxMarkers.createChild("Rectangle")
            v.translation = [x - 2, y - 24]
            v.width = 4
            v.height = 48
            v.color = markerColor
        end for
    end for

    ' Corner registration brackets
    corners = [
        [64, 64, 1, 1],
        [1856, 64, -1, 1],
        [64, 1016, 1, -1],
        [1856, 1016, -1, -1]
    ]
    for each c in corners
        cx = c[0] : cy = c[1] : dx = c[2] : dy = c[3]
        hb = m.vfxMarkers.createChild("Rectangle")
        hb.translation = [iif(dx > 0, cx, cx - 56), cy - 2]
        hb.width = 56 : hb.height = 4 : hb.color = markerColor
        vb = m.vfxMarkers.createChild("Rectangle")
        vb.translation = [cx - 2, iif(dy > 0, cy, cy - 56)]
        vb.width = 4 : vb.height = 56 : vb.color = markerColor
    end for
end sub

function iif(cond as Boolean, a as Dynamic, b as Dynamic) as Dynamic
    if cond then return a
    return b
end function

' --- roChannelStore helper stub for Roku Pay ---
sub initChannelStore()
    m.channelStore = CreateObject("roChannelStore")
    if m.channelStore <> invalid
        m.channelPort = CreateObject("roMessagePort")
        m.channelStore.SetMessagePort(m.channelPort)
    end if
end sub

function getProCatalog() as Object
    ' In production, call m.channelStore.GetCatalog() and observe message port.
    return [
        { code: "atelier_pro_monthly",  name: "Atelier Pro Monthly",  cost: "$2.99" },
        { code: "atelier_pro_annual",   name: "Atelier Pro Annual",   cost: "$19.99" },
        { code: "atelier_pro_lifetime", name: "Atelier Pro Lifetime", cost: "$29.99" }
    ]
end function

sub purchaseProSku(sku as String)
    if m.channelStore = invalid
        m.proStatusLabel.text = "Store unavailable in sideload preview."
        return
    end if
    ' Stub order payload ready for production Roku Pay integration:
    order = [{ code: sku, qty: 1 }]
    m.channelStore.SetOrder(order)
    m.proStatusLabel.text = "Selected SKU: " + sku + " (stub — ready for Roku Pay)"
end sub

function onKeyEvent(key as String, press as Boolean) as Boolean
    if not press then return false

    if m.top.isScreensaver = true
        m.top.exitApp = true
        return true
    end if

    if m.proOverlayVisible
        if key = "back"
            m.proOverlayVisible = false
            m.proOverlay.visible = false
            return true
        else if key = "OK"
            purchaseProSku("atelier_pro_annual")
            return true
        end if
        return true
    end if

    if key = "right"
        m.modeIndex = (m.modeIndex + 1) mod m.modes.count()
        m.subIndex = 0
        applyMode()
        return true
    else if key = "left"
        m.modeIndex = (m.modeIndex + m.modes.count() - 1) mod m.modes.count()
        m.subIndex = 0
        applyMode()
        return true
    else if key = "up"
        m.subIndex = m.subIndex + 1
        applySubPreset()
        return true
    else if key = "down"
        if m.subIndex > 0 then m.subIndex = m.subIndex - 1
        applySubPreset()
        return true
    else if key = "OK"
        if m.modeIndex = 3 and not m.proUnlocked
            m.proOverlayVisible = true
            m.proOverlay.visible = true
        else
            m.hudVisible = not m.hudVisible
            m.hudDock.visible = m.hudVisible
        end if
        return true
    else if key = "back"
        if m.hudVisible
            m.hudVisible = false
            m.hudDock.visible = false
            return true
        else
            m.top.exitApp = true
            return true
        end if
    end if

    return false
end function
