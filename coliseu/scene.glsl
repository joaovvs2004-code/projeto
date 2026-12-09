#version 300 es
precision highp float; precision highp int;
uniform vec2 R; uniform vec3 CP, CT; uniform float FOV; uniform sampler2D BN;
out vec4 o;
const float A=40., B=52.;
const float PI=3.14159265;

uint hu(uint h){ h=(h^(h>>13))*1274126177u; return h^(h>>16); }
float hash2(ivec2 p){ uvec2 q=uvec2(p+ivec2(32768)); return float(hu(q.x*374761393u+q.y*668265263u+7u)&0xffffffu)/16777216.; }
float hash3(ivec3 p){ uvec3 q=uvec3(p+ivec3(32768)); return float(hu(hu(q.x*374761393u+q.y*668265263u)+q.z*2246822519u)&0xffffffu)/16777216.; }
int pm(int a,int m){ int r=a%m; return r<0?r+m:r; }
int fd(int a,int m){ return (a-pm(a,m))/m; }

// ---------- cidade ----------
int cityGround(int x,int z,float r){
  int u=pm(x+3,28), w=pm(z+3,28);
  if(u<6||w<6) return 3;
  if(u<7||u>=27||w<7||w>=27) return 4;
  if(r<1.65) return 4;
  float h=hash2(ivec2(fd(x+3,28),fd(z+3,28)));
  return h<0.22 ? 2 : 4;
}
int groundId(int x,int z,float r){
  if(r<1.45) return 5;
  if(r<1.58) return 3;
  return cityGround(x,z,r);
}
int building(int x,int y,int z){
  int u=pm(x+3,28)-6, w=pm(z+3,28)-6;
  if(u<2||u>=20||w<2||w>=20) return 0;
  ivec2 b=ivec2(fd(x+3,28),fd(z+3,28));
  float h=hash2(b); if(h<.22) return 0;
  float h2=hash2(b+ivec2(101,7)), h3=hash2(b+ivec2(31,211)), h4=hash2(b+ivec2(5,77));
  int m=2+int(h2*3.);
  if(u<m||u>=22-m||w<m||w>=22-m) return 0;
  int H=5+int(h3*h3*34.);
  if(h4>.55 && H>14){
    int tH=int(float(H)*.62);
    bool inner=(u>=m+2&&u<20-m&&w>=m+2&&w<20-m);
    if(inner){ if(y<=H) return y==H?7:6; return 0; }
    if(y<=tH) return y==tH?7:6; return 0;
  }
  if(y<=H) return y==H?7:6;
  return 0;
}
int treeAt(int x,int y,int z){
  int ax=fd(x,5)*5+2, az=fd(z,5)*5+2;
  int dx=x-ax, dz=z-az;
  vec2 qa=vec2(float(ax)+.5,float(az)+.5);
  float ra=length(qa/vec2(A,B));
  if(ra<1.1) return 0;
  int g=groundId(ax,az,ra);
  float hh=hash2(ivec2(ax,az)+ivec2(7,3));
  bool ok=false;
  if(g==2) ok=hh>.3;
  else if(g==5 && ra>1.12 && ra<1.42 && abs(ax)>=5) ok=hh>.45 && length(qa-vec2(0.,-62.))>12.;
  if(!ok) return 0;
  if(dx==0&&dz==0&&y<=3) return 8;
  int adx=abs(dx), adz=abs(dz);
  if(y==3||y==6) return (adx<=1&&adz<=1)?9:0;
  if(y==4||y==5) return (adx+adz<=3)?9:0;
  if(y==7) return (dx==0&&dz==0)?9:0;
  return 0;
}

// ---------- estadio ----------
const vec2 TW[6]=vec2[6](vec2(43.,0.),vec2(-43.,0.),vec2(31.,40.),vec2(-31.,40.),vec2(31.,-40.),vec2(-31.,-40.));
int towers(int x,int y,int z){
  if(y<1||y>49) return 0;
  for(int i=0;i<6;i++){
    int px=int(floor(TW[i].x)), pz=int(floor(TW[i].y));
    int dx=x-px, dz=z-pz;
    if(y<=44){ if(abs(dx)<=1&&abs(dz)<=1) return 23; }
    else {
      bool xs=abs(TW[i].x/A)>abs(TW[i].y/B);
      int hx=xs?1:4, hz=xs?4:1;
      if(abs(dx)<=hx&&abs(dz)<=hz){
        if(y==45||y==49) return 23;
        return (y==46||y==48||abs(dx)==hx||abs(dz)==hz)?((((x+z)&1)==0)?21:23):21;
      }
    }
  }
  return 0;
}
int stadium(ivec3 c, vec2 q, float r){
  int x=c.x,y=c.y,z=c.z;
  int t=towers(x,y,z); if(t!=0) return t;
  if(z==-53 && x>=-15&&x<15 && y>=17&&y<32) return 22;
  if(z==42 && x>=-12&&x<12 && y>=21&&y<32) return 27;
  if(r>=1.0) return -1;
  if(r<0.66){
    float ax=abs(q.x), az=abs(q.y);
    if(y==0){
      if(ax<18.&&az<27.) return 15;
      return 16;
    }
    if(y==1 && ax<18.&&az<27. && (ax>=17.||az>=26.)) return 17;
    // gols
    if(az>=24.&&az<27.&&ax<4.5&&y>=1&&y<=4){
      bool first=az<25., last=az>=26.;
      bool post=(ax>3.&&ax<4.5);
      if((first||last)&&(post||y==4)) return 18;
      if(last&&(((x+y)&1)==0)) return 18;
      if(y==4&&(((x+z)&1)==0)) return 18;
    }
    return 0;
  }
  float phi=atan(q.y/B,q.x/A);
  float a=phi*(56./(2.*PI));
  if(r<0.90){
    float f=(r-.66)/.24;
    int hs=2+int(floor(f*16.));
    if(y>hs+2) return 0;
    bool aisle=(fract(a)>.4&&fract(a)<.6&&(int(floor(a))&3)==0);
    if(y<=hs) return (aisle&&y==hs)?28:12;
    if(aisle) return 0;
    if(((x+z)&1)==0){ if(y==hs+1) return 13; if(y==hs+2) return 14; }
    return 0;
  }
  if(y>34) return 0;
  if(y==34) return (r>0.95&&((int(floor(a*2.))&1)==0))?10:0;
  float d=(fract(a)-.5)*5.2;
  if(y>=1&&y<=30){
    int ty=(y-1)%10;
    bool open=ty>=1&&ty<=7&&((ty<=5&&abs(d)<1.6)||(ty==6&&abs(d)<1.0)||(ty==7&&abs(d)<0.5));
    if(open){
      if(y<=10){ return r>0.95?0:26; }
      return 0;
    }
  }
  return 10;
}

int vox(ivec3 c){
  int x=c.x,y=c.y,z=c.z;
  if(y>52) return 0;
  vec2 q=vec2(float(x)+.5,float(z)+.5);
  float r=length(q/vec2(A,B));
  if(r>1.7 && z>=112 && z<138){
    if(x>=-3&&x<3){ if(y<=0) return 3; if(y==1&&(x==-3||x==2)) return 4; return 0; }
    if(y==-1) return 19; if(y<-1) return 1; return 0;
  }
  if(y<0) return 1;
  if(r<1.15){ int s=stadium(c,q,r); if(s>=0) return s; }
  if(y==0) return groundId(x,z,r);
  if(r<1.0) return 0;
  if(y<=7){
    int tr=treeAt(x,y,z); if(tr!=0) return tr;
    if(r<1.5){
      float d=length(q-vec2(0.,-62.));
      if(d<7.){
        if(d<1.5&&y<=8) return 20;
        if(d<1.5&&y<=11&&y>8) return 25;
        if(d>=5.5&&y<=2) return 20;
        if(d<5.5&&y==1) return 24;
      } else if(d<9.5&&y==1&&(((x+z)&1)==0)&&abs(q.x)>4.) return 0;
    }
  }
  if(y<=40 && r>1.65) return building(x,y,z);
  return 0;
}

// ---------- marcha ----------
bool trace(vec3 ro, vec3 rd, int maxSteps, float maxDist, out ivec3 cc, out vec3 n, out float tt, out int id){
  float t0=0.;
  if(ro.y>52.){ if(rd.y>=0.) return false; t0=(52.-ro.y)/rd.y+1e-3; }
  rd=vec3(abs(rd.x)<1e-5?1e-5:rd.x, abs(rd.y)<1e-5?1e-5:rd.y, abs(rd.z)<1e-5?1e-5:rd.z);
  vec3 p=ro+rd*t0;
  cc=ivec3(floor(p));
  ivec3 st=ivec3(rd.x>0.?1:-1, rd.y>0.?1:-1, rd.z>0.?1:-1);
  vec3 td=abs(1./rd);
  vec3 nb=vec3(cc)+vec3(rd.x>0.?1.:0., rd.y>0.?1.:0., rd.z>0.?1.:0.);
  vec3 tm=t0+(nb-p)/rd;
  n=vec3(0,1,0); tt=t0; id=0;
  for(int i=0;i<maxSteps;i++){
    id=vox(cc);
    if(id!=0) return true;
    if(tm.x<tm.y){
      if(tm.x<tm.z){ cc.x+=st.x; tt=tm.x; tm.x+=td.x; n=vec3(-float(st.x),0,0); }
      else { cc.z+=st.z; tt=tm.z; tm.z+=td.z; n=vec3(0,0,-float(st.z)); }
    } else {
      if(tm.y<tm.z){ cc.y+=st.y; tt=tm.y; tm.y+=td.y; n=vec3(0,-float(st.y),0); }
      else { cc.z+=st.z; tt=tm.z; tm.z+=td.z; n=vec3(0,0,-float(st.z)); }
    }
    if(tt>maxDist || cc.y<-2 || (cc.y>52&&rd.y>0.)) return false;
  }
  return false;
}

float occ(ivec3 c){ return vox(c)!=0?1.:0.; }
float cAO(float s1,float s2,float k){ return (s1>.5&&s2>.5)?0.:(3.-s1-s2-k)/3.; }
float aoFace(ivec3 c, vec3 n, vec3 p){
  ivec3 ni=ivec3(n);
  ivec3 base=c+ni, t1, t2;
  if(ni.x!=0){ t1=ivec3(0,1,0); t2=ivec3(0,0,1); }
  else if(ni.y!=0){ t1=ivec3(1,0,0); t2=ivec3(0,0,1); }
  else { t1=ivec3(1,0,0); t2=ivec3(0,1,0); }
  vec3 f=p-vec3(c);
  float f1=dot(f,vec3(t1)), f2=dot(f,vec3(t2));
  float mm=occ(base-t1-t2), m0=occ(base-t1), mp=occ(base-t1+t2);
  float zm=occ(base-t2), zp=occ(base+t2);
  float pmv=occ(base+t1-t2), p0=occ(base+t1), pp=occ(base+t1+t2);
  float a00=cAO(m0,zm,mm), a10=cAO(p0,zm,pmv), a01=cAO(m0,zp,mp), a11=cAO(p0,zp,pp);
  return mix(mix(a00,a10,f1),mix(a01,a11,f1),f2);
}

// ---------- cor ----------
vec3 bpal(int i){
  if(i==0) return vec3(.55,.58,.70);
  if(i==1) return vec3(.74,.64,.50);
  if(i==2) return vec3(.66,.40,.33);
  if(i==3) return vec3(.46,.52,.64);
  if(i==4) return vec3(.82,.80,.72);
  return vec3(.42,.46,.52);
}
vec4 colorOf(int id, ivec3 c, vec3 n, vec3 p){
  int x=c.x,y=c.y,z=c.z;
  float hv=hash3(c);
  vec3 col=vec3(.5); float em=0.;
  if(id==1) col=vec3(.45,.30,.18);
  else if(id==2) col=vec3(.30,.62,.22)+(hv-.5)*.10;
  else if(id==3){
    col=vec3(.24,.26,.31)+(hv-.5)*.03;
    int u=pm(x+3,28), w=pm(z+3,28);
    vec2 q=vec2(float(x)+.5,float(z)+.5); float r=length(q/vec2(A,B));
    if(r>1.58 && n.y>.5){
      if(u<6&&w>=6){ if((u==2||u==3)&&((pm(z,6))<3)) col=vec3(.95,.78,.2); }
      else if(w<6&&u>=6){ if((w==2||w==3)&&((pm(x,6))<3)) col=vec3(.95,.78,.2); }
    }
    if(z>=112&&z<138&&x>=-3&&x<3&&n.y>.5){ col=vec3(.3,.31,.36); if(y==1) col=vec3(.6,.6,.62); }
  }
  else if(id==4) col=vec3(.64,.62,.60)+(hv-.5)*.04;
  else if(id==5){
    col=vec3(.80,.70,.52);
    if(((x>>2)+(z>>2)&1)==0) col*=.93;
    if(abs(x)<3) col=vec3(.66,.54,.40);
    col+=(hv-.5)*.04;
  }
  else if(id==6){
    ivec2 b=ivec2(fd(x+3,28),fd(z+3,28));
    col=bpal(int(hash2(b+ivec2(9,9))*6.)%6);
    col*=.95+hv*.08;
    if(abs(n.y)<.5 && y>=2){
      int wx=(abs(n.x)>.5)?z:x;
      if((y%3)==1 && (wx&1)==0){
        float hh=hash3(c+ivec3(3,5,9));
        if(hh<.5){ col=vec3(1.0,.78,.36); em=.75; } else col=vec3(.13,.22,.36);
      }
    }
  }
  else if(id==7) col=vec3(.34,.36,.40)+(hv-.5)*.05;
  else if(id==8) col=vec3(.40,.26,.14);
  else if(id==9){ col=(hv<.5)?vec3(.20,.55,.20):vec3(.28,.66,.26); if(n.y>.5) col*=1.1; }
  else if(id==10){
    col=vec3(.86,.72,.50)+(hv-.5)*.10;
    if(y%10==0 && y>0 && y<=30) col*=.80;
    if(y>=31) col*=.92;
    // bandeiras nos pilares
    vec2 q=vec2(float(x)+.5,float(z)+.5);
    float a=atan(q.y/B,q.x/A)*(56./(2.*PI));
    float d=(fract(a)-.5)*5.2;
    if(abs(n.y)<.5 && y>=13 && y<=29 && abs(d)>=1.7 && (int(floor(a+.5))&1)==0){
      col=vec3(.10,.17,.58);
      if(y>=21&&y<=23&&abs(d)>=1.7) col=vec3(.96,.76,.15);
    }
  }
  else if(id==26){ col=vec3(1.0,.72,.38); em=.85; }
  else if(id==12){ col=vec3(.12,.22,.62)+(hv-.5)*.05; if(abs(n.y)<.5) col*=.8; }
  else if(id==28) col=vec3(.60,.60,.66);
  else if(id==13){
    float h=hv;
    if(h<.60) col=(hv<.30)?vec3(.15,.27,.78):vec3(.10,.19,.62);
    else if(h<.80) col=vec3(.96,.78,.15);
    else if(h<.90) col=vec3(.92,.92,.96);
    else if(h<.96) col=vec3(.80,.16,.16);
    else col=vec3(.35,.65,.95);
  }
  else if(id==14){
    float h=hash3(c+ivec3(1,2,3));
    if(h<.25) col=vec3(.86,.64,.46); else if(h<.5) col=vec3(.56,.36,.22);
    else if(h<.7) col=vec3(.22,.14,.10); else if(h<.85) col=vec3(.95,.82,.66); else col=vec3(.42,.27,.15);
  }
  else if(id==15){
    float s=(((int(floor(abs(float(z)+.5)/4.)))&1)==0)?1.:0.;
    col=mix(vec3(.18,.58,.16),vec3(.23,.68,.20),s)+(hv-.5)*.03;
    float ax=abs(float(x)+.5), az=abs(float(z)+.5);
    bool ln=false;
    if(ax>=15.&&ax<16.&&az<24.) ln=true;
    if(az>=24.&&az<25.&&ax<16.) ln=true;
    if(az<1.&&ax<16.) ln=true;
    float cr=length(vec2(ax,az)); if(cr>=5.&&cr<6.) ln=true;
    if(az>=14.&&az<15.&&ax<8.) ln=true; if(ax>=7.&&ax<8.&&az>=15.&&az<24.) ln=true;
    if(az>=19.&&az<20.&&ax<4.) ln=true; if(ax>=3.&&ax<4.&&az>=20.&&az<24.) ln=true;
    // marcas (areas) corrigidas
    if(ln) col=vec3(.96);
  }
  else if(id==16) col=vec3(.82,.70,.46)+(hv-.5)*.06;
  else if(id==17){ col=(((x>>1)+(z>>1))&1)==0?vec3(.08,.13,.34):vec3(.95,.76,.2); }
  else if(id==18){ col=vec3(.95); }
  else if(id==19){ col=vec3(.18,.46,.82)+(hv-.5)*.06; if(hv>.93) col=vec3(.55,.78,.98); }
  else if(id==20) col=vec3(.76,.76,.82)+(hv-.5)*.05;
  else if(id==21){ col=vec3(1.,.97,.82); em=2.6; }
  else if(id==23) col=vec3(.34,.37,.43);
  else if(id==24){ col=vec3(.35,.78,1.0); em=.45; }
  else if(id==25){ col=vec3(1.,.8,.2); em=.35; }
  else if(id==22||id==27){
    float cx=0., W=(id==22)?30.:24., H=(id==22)?15.:12., yb=(id==22)?17.:21.;
    if(n.z<-.5){
      float u=.5-(p.x-cx)/W, v=1.-(p.y-yb)/H;
      ivec2 tc=ivec2(clamp(int(u*120.),0,119),clamp(int(v*60.),0,59));
      col=texelFetch(BN,tc,0).rgb; em=.45;
    } else col=vec3(.75,.55,.12);
  }
  return vec4(col,em);
}

vec3 sky(vec3 rd){
  float h=clamp(rd.y,0.,1.);
  vec3 col=mix(vec3(.98,.76,.58),vec3(.55,.70,.95),smoothstep(0.,.22,h));
  col=mix(col,vec3(.22,.46,.90),smoothstep(.18,.7,h));
  if(rd.y>.02){
    vec2 p2=rd.xz/(rd.y+.12)*2.2+vec2(3.,7.);
    vec2 cell=floor(p2*3.)/3.;
    vec2 ip=floor(cell), fp=fract(cell);
    float n0=hash2(ivec2(ip)), n1=hash2(ivec2(ip)+ivec2(1,0)), n2=hash2(ivec2(ip)+ivec2(0,1)), n3=hash2(ivec2(ip)+ivec2(1,1));
    fp=fp*fp*(3.-2.*fp);
    float nz=mix(mix(n0,n1,fp.x),mix(n2,n3,fp.x),fp.y);
    float cl=step(.62,nz)*smoothstep(.0,.15,rd.y);
    col=mix(col,vec3(1.,.96,.93),cl*.95);
  }
  return col;
}

void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
  vec3 fw=normalize(CT-CP), rt=normalize(cross(fw,vec3(0,1,0))), up=cross(rt,fw);
  vec3 rd=normalize(fw+(uv.x*rt+uv.y*up)*2.*FOV);
  ivec3 c; vec3 n; float t; int id;
  vec3 sunD=normalize(vec3(-.38,.85,-.35));
  vec3 col;
  vec3 fogc=vec3(.90,.74,.62);
  if(trace(CP,rd,480,560.,c,n,t,id)){
    vec3 p=CP+rd*t;
    vec4 mc=colorOf(id,c,n,p);
    float ao=aoFace(c,n,p);
    float sh=1.;
    float dif=max(dot(n,sunD),0.);
    if(dif>0.){
      ivec3 c2; vec3 n2; float t2; int id2;
      if(trace(p+n*.003,sunD,70,70.,c2,n2,t2,id2)) sh=0.;
    }
    vec3 amb=mix(vec3(.40,.34,.32),vec3(.46,.56,.82),n.y*.5+.5)*.72;
    vec3 sun=vec3(1.0,.86,.64)*1.15;
    vec3 lit=amb*(.50+.50*ao)+sun*dif*sh*(.55+.45*ao);
    col=mc.rgb*lit+mc.rgb*mc.w*1.2;
    float f=1.-exp(-t*.0022);
    col=mix(col,fogc,f);
  } else col=sky(rd);
  // grade
  col=pow(col,vec3(.92));
  float l=dot(col,vec3(.299,.587,.114));
  col=mix(vec3(l),col,1.18);
  col=col/(1.+max(col-1.,0.)*.5);
  float vg=1.-.28*dot(uv*vec2(1.,.6),uv*vec2(1.,.6))*1.6;
  col*=vg;
  o=vec4(clamp(col,0.,1.),1.);
}
