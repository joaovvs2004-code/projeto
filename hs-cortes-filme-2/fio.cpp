// Rasterizador de fios, malhas e base com sombra de luz de area, desfoque de movimento e de foco por acumulacao.
#include <cmath>
#include <cstring>
#include <cstdint>
#include <vector>
#include <thread>
#include <atomic>
#include <algorithm>
#include <mutex>
struct V{float x,y,z;};
static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}
static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static inline V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
static inline V mul(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static inline V norm(V a){float l=std::sqrt(dot(a,a))+1e-20f;return a*(1/l);}
static inline V lerp(V a,V b,float t){return a+(b-a)*t;}
static inline V v3(const float*p){return{p[0],p[1],p[2]};}
static inline float clampf(float x,float a,float b){return x<a?a:(x>b?b:x);}
extern "C" struct Params{
  int W,H,S,th;
  float eye[6],tgt[6],up[6]; float lens,foco,abert;
  int N,K; const float*P0,*P1,*R,*C,*rnd; const uint8_t*cam;
  float spec,beta,shift,tt,trt,dif; float amb[3],cTT[3],cTRT[3];
  int NL; const float*luz;                       // pos dir u v cor (15)
  int base; float RD; int TW,TH; const float*tex; // rgb rough spec nx ny emis (8)
  float tx0,tx1,ty0,ty1; float ambB[3];
  int NV,NT; const float*V0,*V1,*VN,*VC; const int*tri; float mspec,mrough;
  int OV,OT; const float*O0,*O1; const int*otri;
  int SM; float cen[3]; float raio,bias;
  float fundo[3]; float envTop[3],envHor[3];
  float*out0,*out1;
  const float*UV; const float*MT; int MW,MH; float cB[3],cTB[3]; float difB; const float*ES; float ambu;   // letra pintada no fio
  const float*VA,*VM; float mdif; float ambT[3],ambG[3]; int ohold; float*outH; float teto; int psm;   // malha iluminada por pixel (cor, oclusao, brilho/aspereza) e recorte da ferramenta
};
static float hal(int i,int b){float f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i/=b;}return r;}
struct Light{V p,n,c; V r,u,f; float k; std::vector<float> z;};
struct Buf{int W,H;std::vector<float> z;std::vector<V> c;};
struct GB{V p,n,a;float rough,spec,em;};
template<class F> static inline void segmento(int W,int H,float x0,float y0,float r0,float x1,float y1,float r1,F&&f){
  float dx=x1-x0,dy=y1-y0; float ax=std::fabs(dx),ay=std::fabs(dy);
  if(ax+ay<1e-6f)return;
  float len=std::sqrt(dx*dx+dy*dy);
  if(ay>=ax){ if(dy<0){std::swap(x0,x1);std::swap(y0,y1);std::swap(r0,r1);dx=-dx;dy=-dy;
      int a=std::max(0,(int)std::ceil(y0-.5f)),b=std::min(H-1,(int)std::floor(y1-.5f)); float iv=1/dy,s=len*iv;
      for(int y=a;y<=b;y++){float t=(y+.5f-y0)*iv;float xc=x0+dx*t,hw=(r0+(r1-r0)*t)*s;int xa=std::max(0,(int)std::ceil(xc-hw-.5f)),xb=std::min(W-1,(int)std::floor(xc+hw-.5f));for(int x=xa;x<=xb;x++)f(x,y,1-t,(x+.5f-xc)/hw);} }
    else{ int a=std::max(0,(int)std::ceil(y0-.5f)),b=std::min(H-1,(int)std::floor(y1-.5f)); float iv=1/dy,s=len*iv;
      for(int y=a;y<=b;y++){float t=(y+.5f-y0)*iv;float xc=x0+dx*t,hw=(r0+(r1-r0)*t)*s;int xa=std::max(0,(int)std::ceil(xc-hw-.5f)),xb=std::min(W-1,(int)std::floor(xc+hw-.5f));for(int x=xa;x<=xb;x++)f(x,y,t,(x+.5f-xc)/hw);} } }
  else { bool inv=dx<0; if(inv){std::swap(x0,x1);std::swap(y0,y1);std::swap(r0,r1);dx=-dx;dy=-dy;}
      int a=std::max(0,(int)std::ceil(x0-.5f)),b=std::min(W-1,(int)std::floor(x1-.5f)); float iv=1/dx,s=len*iv;
      for(int x=a;x<=b;x++){float t=(x+.5f-x0)*iv;float yc=y0+dy*t,hw=(r0+(r1-r0)*t)*s;int ya=std::max(0,(int)std::ceil(yc-hw-.5f)),yb=std::min(H-1,(int)std::floor(yc+hw-.5f));for(int y=ya;y<=yb;y++)f(x,y,inv?1-t:t,(y+.5f-yc)/hw);} }
}
template<class F> static inline void triang(int W,int H,const float*a,const float*b,const float*c,F&&f){
  float ar=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]); if(std::fabs(ar)<1e-9f)return; float ia=1/ar;
  int x0=std::max(0,(int)std::ceil(std::min({a[0],b[0],c[0]})-.5f)),x1=std::min(W-1,(int)std::floor(std::max({a[0],b[0],c[0]})-.5f));
  int y0=std::max(0,(int)std::ceil(std::min({a[1],b[1],c[1]})-.5f)),y1=std::min(H-1,(int)std::floor(std::max({a[1],b[1],c[1]})-.5f));
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f;
    float w0=((b[0]-px)*(c[1]-py)-(c[0]-px)*(b[1]-py))*ia,w1=((c[0]-px)*(a[1]-py)-(a[0]-px)*(c[1]-py))*ia,w2=1-w0-w1;
    if(w0>=0&&w1>=0&&w2>=0)f(x,y,w0,w1,w2);}
}
struct Proj{V e,r,u,f;float F,hx,hy,H2,jx,jy,lx,ly,iD;
  inline bool operator()(V p,float*o)const{V d=p-e;float z=dot(d,f);if(z<1e-3f)return false;float iz=1/z;float x=F*((dot(d,r)-lx)*iz+lx*iD),y=F*((dot(d,u)-ly)*iz+ly*iD);o[0]=hx+x*H2+jx;o[1]=hy-y*H2+jy;o[2]=z;return true;}
};
static void luz_amostra(const Params&q,int l,float a,float b,Light&L){
  const float*p=q.luz+l*15; V u=v3(p+6),w=v3(p+9); L.p=v3(p)+u*(2*a-1)+w*(2*b-1); L.n=norm(v3(p+3)); L.c=v3(p+12);
  V d=v3(q.cen)-L.p; float dist=std::sqrt(dot(d,d)); L.f=d*(1/dist); V up=std::fabs(L.f.z)<.95f?V{0,0,1}:V{0,1,0}; L.r=norm(cross(L.f,up)); L.u=cross(L.r,L.f);
  float s=std::min(.94f,q.raio/dist); L.k=(q.SM*.5f)*std::sqrt(1-s*s)/s;
}
static inline bool lproj(const Light&L,int SM,V p,float*o){V d=p-L.p;float z=dot(d,L.f);if(z<1e-3f)return false;float iz=1/z;o[0]=SM*.5f+dot(d,L.r)*iz*L.k;o[1]=SM*.5f+dot(d,L.u)*iz*L.k;o[2]=z;return true;}
static float visivel(const Light&L,int SM,V p,float bias){
  float o[3]; if(!lproj(L,SM,p,o))return 1; float x=o[0]-.5f,y=o[1]-.5f; int ix=(int)std::floor(x),iy=(int)std::floor(y); if(ix<0||iy<0||ix>=SM-1||iy>=SM-1)return 1;
  float fx=x-ix,fy=y-iy,z=o[2]-bias; const float*Z=L.z.data()+(size_t)iy*SM+ix;
  float a=Z[0]>z,b=Z[1]>z,c=Z[SM]>z,d=Z[SM+1]>z; return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy;
}
static void mapa(const Params&q,Light&L,float t){
  int SM=q.SM; L.z.assign((size_t)SM*SM,1e9f); float*Z=L.z.data(); float tx=1.f;
  auto put=[&](int x,int y,float z){float&d=Z[(size_t)y*SM+x]; if(z<d)d=z;};
  int ps=q.psm>1?q.psm:1; float gr=ps>1?1.f+.42f*(ps-1):1.f; for(int i=0;i<q.N;i+=ps){ float a[3],b[3]; bool oa=false; float ra=0; float ti=q.rnd?std::fmod(t+q.rnd[i],1.f):t;
    V pa=v3(q.P0+3*(size_t)i*q.K),pz=v3(q.P0+3*((size_t)i*q.K+q.K-1)),pd=pz-pa; int st=q.K==9&&dot(pd,pd)<.36f&&q.raio>10?4:1; for(int k=0;k<q.K;k+=st){ size_t j=(size_t)i*q.K+k; V p=lerp(v3(q.P0+3*j),v3(q.P1+3*j),ti); bool ob=lproj(L,SM,p,b); float rb=ob?std::max(.55f*tx,gr*q.R[j]*L.k/b[2]):0;
      if(k&&oa&&ob&&(ra>0||rb>0)&&q.R[j]>0) segmento(SM,SM,a[0],a[1],ra,b[0],b[1],rb,[&](int x,int y,float s,float){put(x,y,a[2]+(b[2]-a[2])*s);});
      std::memcpy(a,b,12); oa=ob; ra=rb; } }
  auto malha=[&](int nv,int nt,const float*A,const float*B,const int*T){ std::vector<float> s((size_t)nv*3); std::vector<uint8_t> ok(nv);
    for(int i=0;i<nv;i++) ok[i]=lproj(L,SM,lerp(v3(A+3*i),v3(B+3*i),t),&s[3*i]);
    for(int i=0;i<nt;i++){int a=T[3*i],b=T[3*i+1],c=T[3*i+2]; if(ok[a]&&ok[b]&&ok[c]) triang(SM,SM,&s[3*a],&s[3*b],&s[3*c],[&](int x,int y,float w0,float w1,float w2){put(x,y,w0*s[3*a+2]+w1*s[3*b+2]+w2*s[3*c+2]);});} };
  if(q.OT)malha(q.OV,q.OT,q.O0,q.O1,q.otri);
  if(q.NT)malha(q.NV,q.NT,q.V0,q.V1,q.tri);
}
static inline float gauss(float x,float b){x/=b;return std::exp(-.5f*x*x)/(b*2.5066f);}
struct SV{V d,e; float g[4],o[4];};
static inline float masc(const Params&q,float u,float v){ u=clampf(u*q.MW-.5f,0,q.MW-1.001f); v=clampf(v*q.MH-.5f,0,q.MH-1.001f); int i=(int)u,j=(int)v; float a=u-i,b=v-j; const float*M=q.MT+(size_t)j*q.MW+i; return (M[0]*(1-a)+M[1]*a)*(1-b)+(M[q.MW]*(1-a)+M[q.MW+1]*a)*b; }
static void amostra(const Params&q,int s,std::vector<V>&acc0,std::vector<float>&al0,std::vector<V>&acc1,std::vector<float>&al1,std::vector<Light>&Ls,std::vector<float>&z,std::vector<V>&col,std::vector<float>&zf,std::vector<V>&cf,std::vector<int>&id,std::vector<GB>&gb,std::vector<float>&hd){
  int W=q.W,H=q.H; size_t n=(size_t)W*H; float t=(s+.5f)/q.S; int h=s+1;
  V e=lerp(v3(q.eye),v3(q.eye+3),t),g=lerp(v3(q.tgt),v3(q.tgt+3),t),up=lerp(v3(q.up),v3(q.up+3),t);
  Proj P; P.e=e;P.f=norm(g-e);P.r=norm(cross(P.f,up));P.u=cross(P.r,P.f);P.F=q.lens/18.f;P.hx=W*.5f;P.hy=H*.5f;P.H2=H*.5f;
  float ju=hal(h,2),jv=hal(h,3); float gr=.52f*std::sqrt(-2*std::log(std::max(1e-3f,1-ju*.985f))),ga=6.2832f*jv; P.jx=gr*std::cos(ga);P.jy=gr*std::sin(ga);
  float lr=q.abert*std::sqrt(hal(h,5)),la=6.2832f*hal(h,7); P.lx=lr*std::cos(la);P.ly=lr*std::sin(la);P.iD=1/q.foco;
  for(int l=0;l<q.NL;l++){ luz_amostra(q,l,std::fmod(hal(h,2)+.37f*l,1.f),std::fmod(hal(h,3)+.61f*l,1.f),Ls[l]); mapa(q,Ls[l],t); }
  std::fill(z.begin(),z.end(),1e9f); std::fill(zf.begin(),zf.end(),1e9f); std::fill(id.begin(),id.end(),0);
  V fundo=v3(q.fundo); std::fill(col.begin(),col.end(),fundo);
  bool frente=q.out1!=nullptr;
  // base analitica (plano ou domo)
  if(q.base){ V eo=P.e+P.r*P.lx+P.u*P.ly; float iF=1/P.F; float A2=q.RD>0?1/(2*q.RD):0;
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){ float sx=((x+.5f-P.jx)-P.hx)/P.H2*iF-P.lx*P.iD, sy=(P.hy-(y+.5f-P.jy))/P.H2*iF-P.ly*P.iD; V d=P.f+P.r*sx+P.u*sy;
      float k; if(A2>0){ float a=A2*(d.x*d.x+d.y*d.y),b=2*A2*(eo.x*d.x+eo.y*d.y)+d.z,c=A2*(eo.x*eo.x+eo.y*eo.y)+eo.z; float D=b*b-4*a*c; if(D<0)continue; float sq=std::sqrt(D); if(a<1e-9f)k=-c/b; else {k=(-b-sq)/(2*a); if(k<=0)k=(-b+sq)/(2*a);} } else { if(d.z>-1e-6f)continue; k=-eo.z/d.z; }
      if(k<=0)continue; V p=eo+d*k; size_t i=(size_t)y*W+x; float u=(p.x-q.tx0)/(q.tx1-q.tx0)*q.TW-.5f,v=(p.y-q.ty0)/(q.ty1-q.ty0)*q.TH-.5f;
      u=clampf(u,0,q.TW-1.001f);v=clampf(v,0,q.TH-1.001f); int iu=(int)u,iv=(int)v; float fu=u-iu,fv=v-iv; const float*T=q.tex+((size_t)iv*q.TW+iu)*8; float m[8]; for(int c=0;c<8;c++)m[c]=(T[c]*(1-fu)+T[8+c]*fu)*(1-fv)+(T[8*q.TW+c]*(1-fu)+T[8*q.TW+8+c]*fu)*fv;
      z[i]=k; id[i]=2; GB&G=gb[i]; G.p=p; G.n=norm({2*A2*p.x+m[5],2*A2*p.y+m[6],1}); G.a={m[0],m[1],m[2]}; G.rough=m[3]; G.spec=m[4]; G.em=m[7]; } }
  // malha pre-iluminada
  if(q.NT){ std::vector<float> sv((size_t)q.NV*3); std::vector<uint8_t> ok(q.NV); for(int i=0;i<q.NV;i++) ok[i]=P(lerp(v3(q.V0+3*i),v3(q.V1+3*i),t),&sv[3*i]);
    for(int i=0;i<q.NT;i++){ int a=q.tri[3*i],b=q.tri[3*i+1],c=q.tri[3*i+2]; if(!(ok[a]&&ok[b]&&ok[c]))continue;
      triang(W,H,&sv[3*a],&sv[3*b],&sv[3*c],[&](int x,int y,float w0,float w1,float w2){ float zz=w0*sv[3*a+2]+w1*sv[3*b+2]+w2*sv[3*c+2]; size_t j=(size_t)y*W+x; if(zz<z[j]){ z[j]=zz; id[j]=3; GB&G=gb[j]; G.p=v3(q.V0+3*a)*w0+v3(q.V0+3*b)*w1+v3(q.V0+3*c)*w2; G.n=v3(q.VN+3*a)*w0+v3(q.VN+3*b)*w1+v3(q.VN+3*c)*w2; G.a=v3(q.VC+3*a)*w0+v3(q.VC+3*b)*w1+v3(q.VC+3*c)*w2; if(q.mdif>0){G.em=q.VA?q.VA[a]*w0+q.VA[b]*w1+q.VA[c]*w2:1.f; if(q.VM){G.spec=q.VM[2*a]*w0+q.VM[2*b]*w1+q.VM[2*c]*w2;G.rough=q.VM[2*a+1]*w0+q.VM[2*b+1]*w1+q.VM[2*c+1]*w2;}else{G.spec=q.mspec;G.rough=q.mrough;}} } }); } }
  if(q.ohold&&q.OT){ std::vector<float> sv((size_t)q.OV*3); std::vector<uint8_t> ok(q.OV); for(int i=0;i<q.OV;i++) ok[i]=P(lerp(v3(q.O0+3*i),v3(q.O1+3*i),t),&sv[3*i]);
    for(int i=0;i<q.OT;i++){ int a=q.otri[3*i],b=q.otri[3*i+1],c=q.otri[3*i+2]; if(ok[a]&&ok[b]&&ok[c]) triang(W,H,&sv[3*a],&sv[3*b],&sv[3*c],[&](int x,int y,float w0,float w1,float w2){ float zz=w0*sv[3*a+2]+w1*sv[3*b+2]+w2*sv[3*c+2]; size_t j=(size_t)y*W+x; if(zz<z[j]){ z[j]=zz; id[j]=4; col[j]={0,0,0}; } }); } }
  // fios
  std::vector<SV> sv(q.K); V cTT=v3(q.cTT),cTRT=v3(q.cTRT),amb=v3(q.amb); float b=q.beta;
  for(int i=0;i<q.N;i++){ float pr[3*64]; bool ok[64]; V w[64]; bool vis=false; int K=q.K; float ti=q.rnd?std::fmod(t+q.rnd[i],1.f):t, es=q.ES?q.ES[i]:1.f;
    for(int k=0;k<K;k++){ size_t j=(size_t)i*K+k; w[k]=lerp(v3(q.P0+3*j),v3(q.P1+3*j),ti); ok[k]=P(w[k],pr+3*k); if(ok[k]&&pr[3*k]>-60&&pr[3*k]<W+60&&pr[3*k+1]>-60&&pr[3*k+1]<H+60)vis=true; }
    if(!vis||q.R[(size_t)i*K]<=0)continue; if(q.teto>0){ bool tr=true; for(int k=0;k<K&&tr;k++){ if(!ok[k]){tr=false;break;} int xx=(int)pr[3*k],yy=(int)pr[3*k+1]; if(xx<0||yy<0||xx>=W||yy>=H||pr[3*k+2]<z[(size_t)yy*W+xx]+.35f)tr=false; } if(tr)continue; } V pd=w[K-1]-w[0]; int st=K==9&&q.raio>10&&dot(pd,pd)<.36f?4:1; float rn=q.rnd?q.rnd[i]:.5f; int cam=frente&&q.cam?q.cam[i]:0;
    for(int k=0;k<K;k+=st){ size_t j=(size_t)i*K+k; V T=norm(w[std::min(k+st,K-1)]-w[std::max(k-st,0)]),Vv=norm(P.e-w[k]); float so=dot(T,Vv),co=std::sqrt(std::max(1e-4f,1-so*so)); V B=norm(cross(T,Vv)); SV&S=sv[k]; V alb=q.C?v3(q.C+3*j):V{.012f,.012f,.014f};
      float u=(float)k/(K-1); S.d=mul(alb,amb)*(1-q.ambu*.75f*(1-u)); V dd{0,0,0},de{0,0,0}; V aB=v3(q.cB),tB=v3(q.cTB); if(q.UV)S.e=mul(aB,amb);
      for(int l=0;l<q.NL;l++){ Light&L=Ls[l]; V d=L.p-w[k]; float d2=dot(d,d); V Ld=d*(1/std::sqrt(d2)); float ce=-dot(Ld,L.n); if(ce<=0){S.g[l]=0;S.o[l]=0;continue;} float E=ce/d2*visivel(L,q.SM,w[k]+Ld*(q.R[j]*1.5f),q.bias);
        float si=dot(T,Ld),ci=std::sqrt(std::max(1e-4f,1-si*si)); V Lp=(Ld-T*si)*(1/ci),Vp=(Vv-T*so)*(1/co); float cf=clampf(dot(Lp,Vp),-1,1); float x=.5f*(si+so); float sh=q.shift*(.4f+1.2f*rn);
        float R=gauss(x+sh,b*(.8f+.5f*rn))*.25f*std::sqrt(.5f+.5f*cf); float TT=q.tt*gauss(x-sh*.5f,b*.55f)*std::exp(-3.65f*cf-3.98f); float TRT=q.trt*gauss(x-1.5f*sh,b*1.7f)*std::exp(17*cf-16.78f);
        S.g[l]=q.spec*es*R*E; V hv=Lp+Vp; S.o[l]=clampf(dot(hv,B)/(std::sqrt(dot(hv,hv))+1e-4f),-1,1);
        dd=dd+mul(L.c,(cTT*TT+cTRT*(TRT*es)+alb*(q.dif*.3183f*ci*(.55f+.45f*cf)))*E); if(q.UV)de=de+mul(L.c,(tB*(TT*2+TRT)+aB*(q.difB*.3183f*ci*(.6f+.4f*cf)))*E); }
      S.d=S.d+dd; if(q.UV)S.e=S.e+de; }
    std::vector<float>&ZB=cam?zf:z; std::vector<V>&CB=cam?cf:col;
    for(int k=0;k+st<K;k+=st){ if(!ok[k]||!ok[k+st])continue; size_t j=(size_t)i*K+k; if(q.R[j]<=0||q.R[j+st]<=0)continue; float*a=pr+3*k,*c=pr+3*(k+st); float r0=q.R[j]*P.F*P.H2/a[2],r1=q.R[j+st]*P.F*P.H2/c[2]; const SV&A=sv[k],&B=sv[k+st]; const float*uv=q.UV?q.UV+2*j:nullptr;
      segmento(W,H,a[0],a[1],r0,c[0],c[1],r1,[&](int x,int y,float s,float o){ float zz=a[2]+(c[2]-a[2])*s; size_t m=(size_t)y*W+x; if(zz<ZB[m]){ ZB[m]=zz; V r=lerp(A.d,B.d,s); if(uv){ float mm=masc(q,uv[0]+(uv[2]-uv[0])*s,uv[1]+(uv[3]-uv[1])*s); if(mm>0)r=lerp(r,lerp(A.e,B.e,s),mm); } r=r*(1.12f-.35f*o*o); for(int l=0;l<q.NL;l++){ float g=A.g[l]+(B.g[l]-A.g[l])*s; float d=o-(A.o[l]+(B.o[l]-A.o[l])*s); d=1/(1+5*d*d); r=r+Ls[l].c*(g*d*d*1.7f);} if(q.teto>0){ float mx=std::max(r.x,std::max(r.y,r.z)); if(mx>q.teto*.5f){ float e=mx/q.teto-.5f; r=r*(q.teto*(.5f+.5f*e/(e+.5f))/mx);} } CB[m]=r; if(!cam)id[m]=1; } }); } }
  // iluminacao adiada da base e da malha
  V ab=v3(q.ambB),et=v3(q.envTop),eh=v3(q.envHor);
  for(size_t i=0;i<n;i++){ if(id[i]<2||id[i]==4)continue; GB&G=gb[i]; V N=norm(G.n),Vv=norm(P.e-G.p); bool m=id[i]==3,md=m&&q.mdif>0; float ro=m&&!md?q.mrough:G.rough,sp=m&&!md?q.mspec:G.spec; float a2=ro*ro;a2*=a2; float nv=std::max(.02f,dot(N,Vv)); V r=md?mul(G.a,lerp(v3(q.ambG),v3(q.ambT),.5f+.5f*N.z))*G.em:m?G.a:mul(G.a,ab)+G.a*G.em;
    for(int l=0;l<q.NL;l++){ Light&L=Ls[l]; V d=L.p-G.p; float d2=dot(d,d); V Ld=d*(1/std::sqrt(d2)); float ce=-dot(Ld,L.n),nl=dot(N,Ld); if(ce<=0||nl<=0)continue; float E=ce/d2*nl*visivel(L,q.SM,G.p+N*(q.bias*.6f),q.bias); if(E<=0)continue;
      V hh=norm(Ld+Vv); float nh=std::max(0.f,dot(N,hh)),vh=std::max(0.f,dot(Vv,hh)); float dn=nh*nh*(a2-1)+1; float D=a2/(3.1416f*dn*dn); float k=(ro+1)*(ro+1)/8; float Gg=1/((nl*(1-k)+k)*(nv*(1-k)+k)*4); float F=sp+(1-sp)*std::pow(1-vh,5.f);
      if(!m||md) r=r+mul(L.c,G.a)*(E*.3183f*(md?q.mdif*(.55f+.45f*G.em):1.f)); r=r+L.c*(E*D*Gg*F); }
    if(!m||q.mspec>0){ V rf=N*(2*dot(N,Vv))-Vv; float F=sp+(1-sp)*std::pow(1-nv,5.f); float w=clampf(rf.z,0,1); r=r+(et*w+eh*(1-w))*(F*(1-.6f*ro)*(md?G.em:1.f)); }
    col[i]=r; }
  for(size_t i=0;i<n;i++){ acc0[i]=acc0[i]+col[i]; if(id[i]==4)hd[i]+=1; else if(id[i])al0[i]+=1; }
  if(frente)for(size_t i=0;i<n;i++) if(zf[i]<1e8f){ acc1[i]=acc1[i]+cf[i]; al1[i]+=1; }
}
extern "C" int renderiza(const Params*pq){ const Params&q=*pq; size_t n=(size_t)q.W*q.H; std::atomic<int> nx{0}; std::mutex mx; std::vector<V> A0(n,{0,0,0}),A1(q.out1?n:0,{0,0,0}); std::vector<float> L0(n,0),L1(q.out1?n:0,0),HD(q.outH?n:0,0); std::vector<std::thread> T;
  for(int k=0;k<std::min(q.th,q.S);k++)T.emplace_back([&]{ std::vector<V> a0(n,{0,0,0}),a1(q.out1?n:0,{0,0,0}),c(n),cf(q.out1?n:0); std::vector<float> l0(n,0),l1(q.out1?n:0,0),z(n),zf(q.out1?n:0),hd(n,0); std::vector<int> id(n); std::vector<GB> gb((q.base||q.NT)?n:0); std::vector<Light> Ls(q.NL);
    for(int s;(s=nx++)<q.S;) amostra(q,s,a0,l0,a1,l1,Ls,z,c,zf,cf,id,gb,hd);
    std::lock_guard<std::mutex> g(mx); for(size_t i=0;i<n;i++){A0[i]=A0[i]+a0[i];L0[i]+=l0[i];} if(q.outH)for(size_t i=0;i<n;i++)HD[i]+=hd[i]; if(q.out1)for(size_t i=0;i<n;i++){A1[i]=A1[i]+a1[i];L1[i]+=l1[i];} });
  for(auto&t:T)t.join(); float k=1.f/q.S; if(q.outH)for(size_t i=0;i<n;i++)q.outH[i]=HD[i]*k; for(size_t i=0;i<n;i++){ q.out0[4*i]=A0[i].x*k;q.out0[4*i+1]=A0[i].y*k;q.out0[4*i+2]=A0[i].z*k;q.out0[4*i+3]=L0[i]*k; if(q.out1){q.out1[4*i]=A1[i].x*k;q.out1[4*i+1]=A1[i].y*k;q.out1[4*i+2]=A1[i].z*k;q.out1[4*i+3]=L1[i]*k;} } return 0; }
// visibilidade media por vertice, para luz espalhada na espuma
extern "C" int irradia(const Params*pq,int n,const float*P,const float*N,float*E){ const Params&q=*pq; std::memset(E,0,sizeof(float)*3*(size_t)n); std::atomic<int> nx{0}; std::mutex mx; std::vector<std::thread> T;
  for(int k=0;k<q.th;k++)T.emplace_back([&]{ std::vector<float> e((size_t)n*3,0); Light L; for(int s;(s=nx++)<q.S*q.NL;){ int l=s%q.NL,h=s/q.NL+1; luz_amostra(q,l,std::fmod(hal(h,2)+.37f*l,1.f),std::fmod(hal(h,3)+.61f*l,1.f),L); mapa(q,L,.5f);
      for(int i=0;i<n;i++){ V p=v3(P+3*i),nn=v3(N+3*i),d=L.p-p; float d2=dot(d,d); V Ld=d*(1/std::sqrt(d2)); float ce=-dot(Ld,L.n),nl=dot(nn,Ld); nl=(nl+.25f)/1.25f; if(ce<=0||nl<=0)continue; float w=ce/d2*nl*visivel(L,q.SM,p+nn*(q.bias*.8f),q.bias); e[3*i]+=L.c.x*w;e[3*i+1]+=L.c.y*w;e[3*i+2]+=L.c.z*w; } }
    std::lock_guard<std::mutex> g(mx); for(size_t i=0;i<(size_t)n*3;i++)E[i]+=e[i]; });
  for(auto&t:T)t.join(); for(size_t i=0;i<(size_t)n*3;i++)E[i]/=q.S; return 0; }
