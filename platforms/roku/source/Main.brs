sub RunUserInterface(args as Dynamic)
    screen = CreateObject("roSGScreen")
    m.port = CreateObject("roMessagePort")
    screen.SetMessagePort(m.port)

    scene = screen.CreateScene("AtelierScene")
    scene.isScreensaver = false
    if args <> invalid and args.DoesExist("contentId")
        scene.launchContentId = args.contentId
    end if

    scene.observeField("exitApp", m.port)
    screen.Show()

    while true
        msg = wait(0, m.port)
        msgType = type(msg)
        if msgType = "roSGScreenEvent"
            if msg.isScreenClosed() then return
        else if msgType = "roSGNodeEvent"
            if msg.getField() = "exitApp" and msg.getData() = true
                return
            end if
        end if
    end while
end sub

sub RunScreenSaver()
    screen = CreateObject("roSGScreen")
    m.port = CreateObject("roMessagePort")
    screen.SetMessagePort(m.port)

    scene = screen.CreateScene("AtelierScene")
    scene.isScreensaver = true
    scene.observeField("exitApp", m.port)
    screen.Show()

    while true
        msg = wait(0, m.port)
        msgType = type(msg)
        if msgType = "roSGScreenEvent"
            if msg.isScreenClosed() then return
        else if msgType = "roSGNodeEvent"
            if msg.getField() = "exitApp" and msg.getData() = true
                return
            end if
        end if
    end while
end sub
