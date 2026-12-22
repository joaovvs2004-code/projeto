from lib import *
def chair(M):
    R=empty(); C,E,L=M['chrome'],M['enamel'],M['leather']
    # base esmaltada
    lathe(rprof([(1e-6,0),(.345,0),(.352,.012),(.345,.03),(.30,.046),(.20,.066),(.125,.10),(.105,.15),(.102,.21),(1e-6,.21)],.012),E,parent=R)
    lathe(rprof([(.30,.0),(.366,.0),(.366,.018),(.35,.026),(.30,.026)],.006),C,parent=R)
    for z,r in((.115,.128),(.215,.112)): lathe([(r+.009*cos(t)-.004,z+.009*sin(t)) for t in np.linspace(0,2*pi,17)],C,parent=R)
    cyl(.062,.24,C,parent=R,loc=(0,0,.32)); cyl(.085,.03,C,parent=R,loc=(0,0,.375))
    # alavanca
    tube([(.05,.05,.30),(.2,.12,.30),(.36,.17,.34),(.45,.19,.40)],.0095,C,parent=R); sphere(.021,M['black'],(.455,.191,.408),R)
    # chassi
    rbox((.46,.46,.055),.02,E,parent=R,loc=(0,0,.41)); rbox((.55,.545,.022),.008,C,parent=R,loc=(0,0,.442))
    # assento
    s=cushion(.56,.55,.13,.05,L,puff=.035,parent=R,loc=(0,-.005,.512))
    rr=lambda w,d,r,z,n=10:[(sx*(w/2-r)+r*cos(a),sy*(d/2-r)+r*sin(a),z) for sx,sy,a0 in((1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,3*pi/2)) for a in np.linspace(a0,a0+pi/2,n)]
    tube(rr(.556,.546,.05,.552),.0062,M['pipe'],True,R,False,location=(0,-.005,0)); tube(rr(.556,.546,.05,.470),.0062,M['pipe'],True,R,False,location=(0,-.005,0))
    # encosto capitone
    B=empty(R,(0,.262,.50),(rad(90-13),0,0))
    px,py=.13,.165
    def tuft(x,y):
        u=x/px+(y)/py; v=x/px-(y)/py
        e=np.abs(np.sin(pi*u/1))*np.abs(np.sin(pi*v/1))
        return .021*(e**.42)-.006
    H=.62
    cushion(.53,H,.12,.045,L,puff=.018,pat=tuft,n=170,parent=B,loc=(0,H/2+.035,0))
    for i in range(-6,7):
        for j in range(-8,9):
            if (i+j)%2==0:
                x,y=i*px/2,j*py/2
                if abs(x)<.215 and abs(y)<.255: sphere(.0085,M['pipe'],(x,H/2+.035+y,.0705),B,(1,1,.55))
    tube([(x,y+H/2+.035,z) for x,y,z in rr(.526,H-.004,.045,.040)],.006,M['pipe'],True,B,False)
    rbox((.50,H-.03,.03),.012,E,parent=B,loc=(0,H/2+.035,-.068)); rbox((.40,H-.13,.012),.005,L,parent=B,loc=(0,H/2+.035,-.086))
    tube([(x,y+H/2+.035,-.090) for x,y,z in rr(.40,H-.13,.02,0,6)],.0045,C,True,B,False)
    text('HS',.15,C,.007,parent=B,location=(0,H/2+.05,-.095),rotation_euler=(0,pi,0))
    # apoio de cabeca
    for sx in(-1,1): cyl(.0085,.22,C,parent=B,loc=(sx*.075,H+.075,-.02),rot=(rad(90),0,0)); cyl(.017,.03,C,parent=B,loc=(sx*.075,H+.045,-.02),rot=(rad(90),0,0))
    HD=empty(B,(0,H+.175,.0),(rad(8),0,0))
    cushion(.30,.145,.105,.05,L,puff=.012,n=60,parent=HD); tube(rr(.296,.141,.05,.014),.005,M['pipe'],True,HD,False)
    rbox((.24,.10,.02),.008,C,parent=HD,loc=(0,0,-.056))
    # bracos
    for sx in(-1,1):
        X=sx*.33
        arm=smooth([(.235,.45),(.262,.56),(.245,.665),(.16,.70),(-.02,.70),(-.175,.697),(-.245,.655),(-.25,.585),(-.205,.52),(-.17,.45)],10,False)
        tube([(X,y,z) for y,z in arm],.0155,C,parent=R,smooth=False)
        pan=smooth([(.20,.44),(.222,.55),(.205,.635),(.13,.665),(-.02,.667),(-.16,.662),(-.208,.63),(-.208,.585),(-.17,.525),(-.135,.44)],10)
        shape(pan,.016,E,.004,parent=R,location=(X-sx*.004,0,0),rotation_euler=(rad(90),0,rad(90)))
        md=empty(R,(X+sx*.006,.02,.572),(rad(90),0,rad(90)*sx))
        cyl(.052,.008,C,parent=md,b=.003); cyl(.043,.010,M['leather'],parent=md,b=.002); text('HS',.04,C,.0015,parent=md,location=(0,0,.0055))
        p=cushion(.40,.082,.052,.024,L,puff=.012,n=60,parent=R,loc=(X,-.015,.735),rot=(0,0,rad(90)))
        rbox((.075,.37,.012),.004,C,parent=R,loc=(X,-.015,.709))
    # panturrilha e apoio de pes
    K=empty(R,(0,-.298,.315),(rad(90+16),0,0)); cushion(.40,.21,.065,.03,L,puff=.014,n=60,parent=K); tube(rr(.396,.206,.03,.012),.005,M['pipe'],True,K,False); rbox((.36,.18,.014),.005,C,parent=K,loc=(0,0,-.036))
    for sx in(-1,1): tube(smooth([(sx*.17,-.20,.425),(sx*.185,-.285,.40),(sx*.185,-.35,.27),(sx*.185,-.41,.16),(sx*.185,-.50,.125),(sx*.185,-.66,.150)],10,False),.0125,C,parent=R,smooth=False)
    F=empty(R,(0,-.565,.145),(rad(-9),0,0))
    rbox((.42,.235,.022),.009,E,parent=F); rbox((.37,.185,.026),.005,M['dark'],parent=F,loc=(0,0,.002))
    for i in(-4,-3,-2,2,3,4): rbox((.35,.0065,.008),.003,C,parent=F,loc=(0,i*.0195,.0185))
    text('HS CORTES',.034,C,.003,parent=F,location=(0,0,.017))
    tube(smooth([(-.20,.11,.005),(-.212,0,.005),(-.20,-.12,.005),(0,-.13,.005),(.20,-.12,.005),(.212,0,.005),(.20,.11,.005)],8,False),.0085,C,parent=F,smooth=False)
    return R
def luz():
    t=(0,0,.65)
    area((-1.7,1.5,1.5),t,.8,693,AMB,2.2); area((1.8,1.35,1.0),t,.6,630,AMB,2.0)
    area((-1.7,-1.6,2.0),t,.9,40,WARM,1.3); area((1.7,-1.5,.9),t,.14,15,COOL,2.0); area((0,.1,2.9),t,1.2,26,WARM)
    area((.4,-2.4,-.1),t,1.0,13,AMB); area((-.9,-2.6,1.1),t,.1,5,(1,1,1),1.8)
