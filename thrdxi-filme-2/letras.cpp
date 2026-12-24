// letras.cpp: tracado de raios de letras em relevo (campo de distancia 2D extrudado, borda arredondada), com luz de area,
// um rebate de luz, foco, rastro de movimento e BVH de 8 filhos (AVX2). Unidades: metros. x direita, y cima, z para a camera.
#include <immintrin.h>
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <thread>
#include <vector>
struct V{float x,y,z;};
static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}
static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static inline V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
static inline V operator*(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
static inline void operator+=(V&a,V b){a.x+=b.x;a.y+=b.y;a.z+=b.z;}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static inline V norm(V a){return a*(1/std::sqrt(dot(a,a)+1e-20f));}
static inline V lerp(V a,V b,float t){return a+(b-a)*t;}
static inline V v3(const float*p){return{p[0],p[1],p[2]};}
static inline float cl(float x,float a,float b){return x<a?a:(x>b?b:x);}
struct Rng{uint32_t s;inline float f(){s=s*747796405u+2891336453u;uint32_t w=((s>>((s>>28u)+4u))^s)*277803737u;w=(w>>22u)^w;return w*2.3283064e-10f*.99999988f;}};
static inline uint32_t mist(uint32_t x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;}
static inline void base(V n,V&a,V&b){float s=std::copysign(1.f,n.z),k=-1/(s+n.z),c=n.x*n.y*k;a={1+s*n.x*n.x*k,s*c,-s*n.x};b={c,s+n.y*n.y*k,-n.y};}

extern "C" struct Cena{
  int W,H,spp,th,seed,n,ng,gs,nl,tw,thh,nev;
  float eye[6],tgt[6],roll[2],focal[2],lente,foco,env[6],piso[8]; // piso: liga, y, r,g,b, aspereza, molhado, distancia em que tudo comeca a sumir no ceu
  float E, neb; // meia-largura da grade do campo de distancia
  const float *P0,*P1,*Q0,*Q1,*S0,*S1,*HZ,*C,*M; // M: aspereza, emissao, frente(0/1), tela(0/1)
  const int*G; const float*sdf,*ext,*L,*tela;    // L: 16 por luz: tipo, c3, u3, v3, cor3, dois lados, raio, 0
  float *rgb,*alb,*nor,*rgbf,*aux;               // aux: distancia, cobertura, cobertura da frente, 0
  const int*GZ; const long long*GO; const float*EV; // por forma: lado da grade e inicio no vetor sdf | faixas de luz que so o metal reflete: c3, a3, b3, cor3, sa, sb
};
struct In{V p0,dp;float q0[4],q1[4];float R[9];float s0,ds,hx,hy,hz,r;int g,parado;};
struct alignas(32) No{float lo[3][8],hi[3][8];int f[8];};
struct Hit{float t;int i;V n;float u,v;float e=0;};
struct Mundo{
  const Cena*c; std::vector<In> in; std::vector<No> no; std::vector<int> ord; std::vector<V> blo,bhi; float E; struct Fo{const float*p;int S;float k;}; std::vector<Fo> fo;
  static inline void mat(const float*q,float*R){float x=q[0],y=q[1],z=q[2],w=q[3];R[0]=1-2*(y*y+z*z);R[1]=2*(x*y-z*w);R[2]=2*(x*z+y*w);R[3]=2*(x*y+z*w);R[4]=1-2*(x*x+z*z);R[5]=2*(y*z-x*w);R[6]=2*(x*z-y*w);R[7]=2*(y*z+x*w);R[8]=1-2*(x*x+y*y);}
  void caixa(int i){const In&q=in[i];V lo{1e9f,1e9f,1e9f},hi{-1e9f,-1e9f,-1e9f};for(int e=0;e<(q.parado?1:3);e++){float t=e*.5f,Q[4],l=0;for(int k=0;k<4;k++){Q[k]=q.q0[k]+(q.q1[k]-q.q0[k])*t;l+=Q[k]*Q[k];}l=1/std::sqrt(l);for(int k=0;k<4;k++)Q[k]*=l;float R[9];mat(Q,R);float s=q.s0+q.ds*t;V p=q.p0+q.dp*t;
      V h{(std::fabs(R[0])*q.hx+std::fabs(R[1])*q.hy+std::fabs(R[2])*q.hz)*s,(std::fabs(R[3])*q.hx+std::fabs(R[4])*q.hy+std::fabs(R[5])*q.hz)*s,(std::fabs(R[6])*q.hx+std::fabs(R[7])*q.hy+std::fabs(R[8])*q.hz)*s}; V a=p-h,b=p+h;
      lo={std::min(lo.x,a.x),std::min(lo.y,a.y),std::min(lo.z,a.z)};hi={std::max(hi.x,b.x),std::max(hi.y,b.y),std::max(hi.z,b.z)};} float m=q.parado?0:.02f*q.s0;blo[i]=lo-V{m,m,m};bhi[i]=hi+V{m,m,m};}
  struct Fx{int a,n;V lo,hi;};
  void lim(Fx&f){f.lo={1e9f,1e9f,1e9f};f.hi={-1e9f,-1e9f,-1e9f};for(int k=f.a;k<f.a+f.n;k++){int i=ord[k];f.lo={std::min(f.lo.x,blo[i].x),std::min(f.lo.y,blo[i].y),std::min(f.lo.z,blo[i].z)};f.hi={std::max(f.hi.x,bhi[i].x),std::max(f.hi.y,bhi[i].y),std::max(f.hi.z,bhi[i].z)};}}
  static float ar(V lo,V hi){V e=hi-lo;return e.x<0?0:e.x*e.y+e.y*e.z+e.z*e.x;}
  bool corta(const Fx&f,Fx&a,Fx&b){ if(f.n<2)return false; V cl0{1e9f,1e9f,1e9f},ch{-1e9f,-1e9f,-1e9f}; for(int k=f.a;k<f.a+f.n;k++){int i=ord[k];V m=(blo[i]+bhi[i])*.5f;cl0={std::min(cl0.x,m.x),std::min(cl0.y,m.y),std::min(cl0.z,m.z)};ch={std::max(ch.x,m.x),std::max(ch.y,m.y),std::max(ch.z,m.z)};}
    const int B=16; float melhor=1e30f;int bx=-1,bk=0; for(int ax=0;ax<3;ax++){float c0=(&cl0.x)[ax],c1=(&ch.x)[ax]; if(c1-c0<1e-6f)continue; float k1=B*.9999f/(c1-c0); int cn[B]={0};V L[B],Hh[B];for(int j=0;j<B;j++){L[j]={1e9f,1e9f,1e9f};Hh[j]={-1e9f,-1e9f,-1e9f};}
      for(int k=f.a;k<f.a+f.n;k++){int i=ord[k];float m=((&blo[i].x)[ax]+(&bhi[i].x)[ax])*.5f;int j=(int)((m-c0)*k1);cn[j]++;L[j]={std::min(L[j].x,blo[i].x),std::min(L[j].y,blo[i].y),std::min(L[j].z,blo[i].z)};Hh[j]={std::max(Hh[j].x,bhi[i].x),std::max(Hh[j].y,bhi[i].y),std::max(Hh[j].z,bhi[i].z)};}
      float ra[B];int rn[B];V l{1e9f,1e9f,1e9f},h{-1e9f,-1e9f,-1e9f};int s=0;for(int j=B-1;j>0;j--){l={std::min(l.x,L[j].x),std::min(l.y,L[j].y),std::min(l.z,L[j].z)};h={std::max(h.x,Hh[j].x),std::max(h.y,Hh[j].y),std::max(h.z,Hh[j].z)};s+=cn[j];ra[j]=ar(l,h);rn[j]=s;}
      l={1e9f,1e9f,1e9f};h={-1e9f,-1e9f,-1e9f};s=0;for(int j=0;j<B-1;j++){l={std::min(l.x,L[j].x),std::min(l.y,L[j].y),std::min(l.z,L[j].z)};h={std::max(h.x,Hh[j].x),std::max(h.y,Hh[j].y),std::max(h.z,Hh[j].z)};s+=cn[j];if(!s||!rn[j+1])continue;float cu=ar(l,h)*s+ra[j+1]*rn[j+1];if(cu<melhor){melhor=cu;bx=ax;bk=j;}}}
    int m; if(bx<0)m=f.a+f.n/2; else {float c0=(&cl0.x)[bx],k1=B*.9999f/((&ch.x)[bx]-c0);auto it=std::partition(ord.begin()+f.a,ord.begin()+f.a+f.n,[&](int i){return (int)((((&blo[i].x)[bx]+(&bhi[i].x)[bx])*.5f-c0)*k1)<=bk;});m=(int)(it-ord.begin());} if(m==f.a||m==f.a+f.n)m=f.a+f.n/2;
    a={f.a,m-f.a};b={m,f.a+f.n-m};lim(a);lim(b);return true;}
  int faz(const Fx&f){ int me=(int)no.size();no.emplace_back(); Fx q[8];int n=1;q[0]=f; while(n<8){int m=-1;float mx=-1;for(int j=0;j<n;j++)if(q[j].n>2){float a=ar(q[j].lo,q[j].hi)*1.f;if(a>mx){mx=a;m=j;}}if(m<0)break;Fx a,b;if(!corta(q[m],a,b))break;q[m]=a;q[n++]=b;}
    No t; for(int j=0;j<8;j++){for(int a=0;a<3;a++){t.lo[a][j]=1e30f;t.hi[a][j]=-1e30f;}t.f[j]=INT32_MIN;} for(int j=0;j<n;j++){for(int a=0;a<3;a++){t.lo[a][j]=(&q[j].lo.x)[a];t.hi[a][j]=(&q[j].hi.x)[a];} t.f[j]=q[j].n<=2?-(q[j].a*4+q[j].n):faz(q[j]);} no[me]=t;return me;}
  void monta(const Cena*cc){ c=cc;E=c->E;fo.resize(c->ng);for(int g=0;g<c->ng;g++)fo[g]={c->sdf+c->GO[g],c->GZ[g],(c->GZ[g]-1)/(2*E)}; int n=c->n;in.resize(n);blo.resize(n);bhi.resize(n);ord.clear();
    for(int i=0;i<n;i++){In&q=in[i];q.p0=v3(c->P0+3*i);q.dp=v3(c->P1+3*i)-q.p0;float d=0;for(int j=0;j<4;j++){q.q0[j]=c->Q0[4*i+j];d+=q.q0[j]*c->Q1[4*i+j];}for(int j=0;j<4;j++)q.q1[j]=c->Q1[4*i+j]*(d<0?-1:1);q.s0=c->S0[i];q.ds=c->S1[i]-q.s0;q.g=c->G[i];q.hx=c->ext[3*q.g];q.hy=c->ext[3*q.g+1];q.r=c->ext[3*q.g+2];q.hz=c->HZ[i];q.r=std::min(q.r,q.hz*.8f);
      float m=std::fabs(q.dp.x)+std::fabs(q.dp.y)+std::fabs(q.dp.z)+std::fabs(q.ds);for(int j=0;j<4;j++)m+=std::fabs(q.q1[j]-q.q0[j]);q.parado=m<1e-5f;mat(q.q0,q.R); if(q.s0>1e-4f||q.s0+q.ds>1e-4f){caixa(i);ord.push_back(i);}}
    no.clear();no.reserve(ord.size()+8); if(!ord.empty()){Fx f{0,(int)ord.size()};lim(f);faz(f);} }
  inline float s2(int g,float x,float y)const{const Fo&f=fo[g];const int S=f.S;float a=cl((x+E)*f.k,0,S-1.001f),b=cl((y+E)*f.k,0,S-1.001f);int i=(int)a,j=(int)b;a-=i;b-=j;const float*p=f.p+(size_t)j*S+i;return (p[0]*(1-a)+p[1]*a)*(1-b)+(p[S]*(1-a)+p[S+1]*a)*b;}
  inline bool bate(int i,V o,V d,float tm,float t0,float&t1,float px,Hit*h)const{ const In&q=in[i]; float Rm[9];const float*R=q.R;V p=q.p0;float s=q.s0; if(!q.parado){float Q[4],l=0;for(int j=0;j<4;j++){Q[j]=q.q0[j]+(q.q1[j]-q.q0[j])*tm;l+=Q[j]*Q[j];}l=1/std::sqrt(l);for(int j=0;j<4;j++)Q[j]*=l;mat(Q,Rm);R=Rm;p=p+q.dp*tm;s+=q.ds*tm;} if(s<1e-4f)return false;
    float is=1/s;V w=o-p;float lo[3]={(R[0]*w.x+R[3]*w.y+R[6]*w.z)*is,(R[1]*w.x+R[4]*w.y+R[7]*w.z)*is,(R[2]*w.x+R[5]*w.y+R[8]*w.z)*is},ld[3]={(R[0]*d.x+R[3]*d.y+R[6]*d.z)*is,(R[1]*d.x+R[4]*d.y+R[7]*d.z)*is,(R[2]*d.x+R[5]*d.y+R[8]*d.z)*is},e[3]={q.hx,q.hy,q.hz};
    float a=t0,b=t1;for(int j=0;j<3;j++){float v=std::fabs(ld[j])<1e-9f?1e-9f:ld[j],iv=1/v,u0=(-e[j]-lo[j])*iv,u1=(e[j]-lo[j])*iv;if(u0>u1)std::swap(u0,u1);a=std::max(a,u0);b=std::min(b,u1);} if(a>=b)return false;
    float t=a,ep=std::max(s>3?.0003f:.0009f,.35f*px*is); const int nit=fo[q.g].S>200?90:40; for(int it=0;it<nit;it++){float x=lo[0]+ld[0]*t,y=lo[1]+ld[1]*t,z=lo[2]+ld[2]*t;float da=s2(q.g,x,y)+q.r,db=std::fabs(z)-q.hz+q.r;float f=(da>0&&db>0?std::sqrt(da*da+db*db):std::max(da,db))-q.r;
      if(f<ep){ if(h){ const float H=.75f/fo[q.g].k;float gx=s2(q.g,x+H,y)-s2(q.g,x-H,y),gy=s2(q.g,x,y+H)-s2(q.g,x,y-H),gl=1/std::sqrt(gx*gx+gy*gy+1e-12f);gx*=gl;gy*=gl;float sz=z<0?-1.f:1.f;V nl;if(da>0&&db>0){float m=1/std::sqrt(da*da+db*db+1e-12f);nl={gx*da*m,gy*da*m,sz*db*m};}else if(da>db)nl={gx,gy,0};else nl={0,0,sz};
          h->t=t;h->i=i;h->e=ep*s;h->n=norm(V{R[0]*nl.x+R[1]*nl.y+R[2]*nl.z,R[3]*nl.x+R[4]*nl.y+R[5]*nl.z,R[6]*nl.x+R[7]*nl.y+R[8]*nl.z});h->u=x/q.hx*.5f+.5f;h->v=.5f-y/q.hy*.5f; if(!(nl.z>.5f))h->u=-1; } t1=t;return true;}
      t+=std::max(f,.0006f)*s*.97f; if(t>b)return false;} return false; }
  // h nulo: raio de sombra (para no primeiro)
  bool raio(V o,V d,float tm,float t0,float t1,float cone,Hit*h)const{ if(no.empty())return false; V iv{1/(std::fabs(d.x)<1e-9f?1e-9f:d.x),1/(std::fabs(d.y)<1e-9f?1e-9f:d.y),1/(std::fabs(d.z)<1e-9f?1e-9f:d.z)}; int sx=iv.x<0,sy=iv.y<0,sz=iv.z<0;
    __m256 ix=_mm256_set1_ps(iv.x),iy=_mm256_set1_ps(iv.y),iz=_mm256_set1_ps(iv.z),ox=_mm256_set1_ps(o.x*iv.x),oy=_mm256_set1_ps(o.y*iv.y),oz=_mm256_set1_ps(o.z*iv.z),z0=_mm256_set1_ps(t0); struct P{int f;float t;};P st[160];int sp=0;st[sp++]={0,t0};bool ok=false;
    while(sp){P q=st[--sp]; if(q.t>t1)continue; if(q.f<0){int v=-q.f,n=v&3,a=v>>2;for(int j=a;j<a+n;j++)if(bate(ord[j],o,d,tm,t0,t1,cone*std::max(q.t,.01f),h)){if(!h)return true;ok=true;}continue;}
      const No&N=no[q.f]; __m256 a=_mm256_max_ps(_mm256_max_ps(_mm256_fmsub_ps(_mm256_load_ps(sx?N.hi[0]:N.lo[0]),ix,ox),_mm256_fmsub_ps(_mm256_load_ps(sy?N.hi[1]:N.lo[1]),iy,oy)),_mm256_max_ps(_mm256_fmsub_ps(_mm256_load_ps(sz?N.hi[2]:N.lo[2]),iz,oz),z0));
      __m256 b=_mm256_min_ps(_mm256_min_ps(_mm256_fmsub_ps(_mm256_load_ps(sx?N.lo[0]:N.hi[0]),ix,ox),_mm256_fmsub_ps(_mm256_load_ps(sy?N.lo[1]:N.hi[1]),iy,oy)),_mm256_min_ps(_mm256_fmsub_ps(_mm256_load_ps(sz?N.lo[2]:N.hi[2]),iz,oz),_mm256_set1_ps(t1)));
      int m=_mm256_movemask_ps(_mm256_cmp_ps(a,b,_CMP_LE_OQ)); if(!m)continue; alignas(32) float ta[8];_mm256_store_ps(ta,a); int s0=sp; while(m){int j=__builtin_ctz(m);m&=m-1;if(N.f[j]==INT32_MIN)continue;P e{N.f[j],ta[j]};int k=sp++;while(k>s0&&st[k-1].t<e.t){st[k]=st[k-1];k--;}st[k]=e;} }
    return ok; }
};
static inline float ggx(V n,V v,V l,float a,float&F5){V h=norm(v+l);float nh=std::max(0.f,dot(n,h)),nv=std::max(.02f,dot(n,v)),nl=std::max(0.f,dot(n,l)),a2=a*a,dn=nh*nh*(a2-1)+1,D=a2/(3.14159f*dn*dn),k=a*.5f,G=1/((nv*(1-k)+k)*(nl*(1-k)+k)),u=1-std::max(0.f,dot(h,v));float u2=u*u;F5=u2*u2*u;return D*G*.25f;}
struct Mat{V al;float a;bool me=false;};
static inline V fres(const Mat&m,float f5){if(m.me)return m.al*(1-f5)+V{f5,f5,f5};float F=.045f+.955f*f5;return{F,F,F};}
static V direta(const Mundo&M,V p,V n,V v,const Mat&m,float tm,Rng&r,bool uma,float fo){ const Cena&c=*M.c; V s{0,0,0}; int nl=c.nl; if(!nl)return s; int a=0,b=nl;float w=1; if(uma){a=std::min(nl-1,(int)(r.f()*nl));b=a+1;w=nl;}
  for(int i=a;i<b;i++){const float*L=c.L+16*i;V q=v3(L+1),cor=v3(L+10);float g; if(L[0]<.5f){float u=r.f()*2-1,t=r.f()*2-1;V U=v3(L+4),W=v3(L+7);q=q+U*u+W*t;V d=q-p;float d2=dot(d,d);V nn=cross(U,W);float ar=std::sqrt(dot(nn,nn));V l=d*(1/std::sqrt(d2));float ct=-dot(l,nn)/ar;if(L[13]>.5f)ct=std::fabs(ct);if(ct<=0)continue;g=ct*4*ar/std::max(d2,.02f);}
    else{V z{r.f()*2-1,r.f()*2-1,r.f()*2-1};q=q+z*L[14];V d=q-p;g=1/std::max(dot(d,d),.0004f);}
    V d=q-p;float di=std::sqrt(dot(d,d));V l=d*(1/di);float cn=dot(n,l);if(cn<=0)continue; if(c.piso[0]>.5f&&q.y<c.piso[1])continue; float f5;float sp=ggx(n,v,l,m.a,f5);V F=fres(m,f5);V f=F*sp;if(!m.me)f+=m.al*((1-F.x)*.31831f);V e=f*cor*(cn*g*w);if(e.x+e.y+e.z<1e-5f)continue;if(M.raio(p+n*fo,l,tm,.003f*std::min(1.f,di),di*.999f-.002f,.002f,nullptr))continue;s+=e;}
  return s; }
static inline V ceu(const Cena&c,V d){return lerp(v3(c.env+3),v3(c.env),cl(d.y*.5f+.5f,0,1));}
static inline V estudio(const Cena&c,V d){V s=ceu(c,d);for(int i=0;i<c.nev;i++){const float*e=c.EV+14*i;if(dot(d,v3(e))<=0)continue;float a=dot(d,v3(e+3))/e[12],b=dot(d,v3(e+6))/e[13];s+=v3(e+9)*std::exp(-a*a-b*b);}return s;}
extern "C" void render(const Cena*pc){ const Cena&c=*pc; Mundo M;M.monta(pc); const int W=c.W,H=c.H; std::atomic<int> prox{0}; const int T=16; int nt=((W+T-1)/T)*((H+T-1)/T);
  auto faz=[&](){ for(;;){int q=prox++;if(q>=nt)return;int tx=(q%((W+T-1)/T))*T,ty=(q/((W+T-1)/T))*T; for(int y=ty;y<std::min(H,ty+T);y++)for(int x=tx;x<std::min(W,tx+T);x++){ size_t k=(size_t)y*W+x; Rng r{mist((uint32_t)k*9781u+c.seed*6271u)}; V Cs{0,0,0},Al{0,0,0},Nn{0,0,0},Cf{0,0,0};float dz=0,co=0,cf=0,kk=0; float g0=r.f(),g1=r.f(),g2=r.f(),g3=r.f(),g4=r.f();
    for(int s=0;s<c.spp;s++){ float tm=std::fmod((s+g0)/c.spp,1.f); int h=s+1; auto rd=[&](float g,float a){float v=g+h*a;return v-std::floor(v);}; float jx=rd(g1,.754877666f),jy=rd(g2,.569840291f); V e=lerp(v3(c.eye),v3(c.eye+3),tm),t=lerp(v3(c.tgt),v3(c.tgt+3),tm);float ro=c.roll[0]+(c.roll[1]-c.roll[0])*tm,fo=c.focal[0]+(c.focal[1]-c.focal[0])*tm;
      V fw=norm(t-e),rt=norm(cross(fw,V{0,1,0})),up=cross(rt,fw); float ux=(x+jx-.5f*W)/H,uy=(.5f*H-y-jy)/H,cr=std::cos(-ro),sr=std::sin(-ro),u=cr*ux+sr*uy,v=-sr*ux+cr*uy; V d=rt*u+up*v+fw*fo; V o=e; if(c.lente>0){float la=std::sqrt(rd(g3,.618034f))*c.lente,lt=6.2831853f*rd(g4,.4142135f);V alvo=e+d*(c.foco/fo);o=e+rt*(la*std::cos(lt))+up*(la*std::sin(lt));d=alvo-o;} d=norm(d); float cone=1/(fo*H);
      Hit hh;hh.t=1e9f;hh.i=-1; float t1=1e9f; bool b=M.raio(o,d,tm,.02f,t1,cone,&hh); if(c.piso[0]>.5f&&d.y<-1e-5f){float tp=(c.piso[1]-o.y)/d.y;if(tp>.02f&&(!b||tp<hh.t)){b=true;hh.t=tp;hh.i=-1;hh.n={0,1,0};hh.u=-1;}}
      float som=1;if(b&&c.piso[7]>0){float q=cl((hh.t-c.piso[7])/54,0,1);som=1-q*q*(3-2*q);if(som<=0)b=false;} if(!b){V e0=ceu(c,d);Cs+=e0;continue;} V p=o+d*hh.t,vv=d*-1.f,n=hh.n; if(dot(n,vv)<0)n=norm(n-d*(dot(n,d)*1.02f)); Mat m;V em{0,0,0};bool fr=false; if(hh.i>=0){const float*q=c.M+4*hh.i;m.al=v3(c.C+3*hh.i);m.a=q[0]*q[0];m.me=q[3]>1.5f;fr=q[2]>.5f; em=m.al*q[1]; if(m.me){} else if(q[3]>.5f&&hh.u>=0&&c.tela){float a=cl((hh.u-.5f)*1.045f+.5f,-1,2),bb=cl((hh.v-.5f)*1.021f+.5f,-1,2);if(a>0&&a<1&&bb>0&&bb<1){float X=a*(c.tw-1.001f),Y=bb*(c.thh-1.001f);int i=(int)X,j=(int)Y;X-=i;Y-=j;const float*z=c.tela+3*((size_t)j*c.tw+i);const float*z2=z+3*c.tw;V t0=lerp(v3(z),v3(z+3),X),t2=lerp(v3(z2),v3(z2+3),X);em=lerp(t0,t2,Y)*q[1];m.al={.01f,.01f,.01f};m.a=.02f;}else{em={0,0,0};m.al={.008f,.008f,.008f};m.a=.03f;}} else if(q[3]>.5f)em={0,0,0};} else {m.al=v3(c.piso+2);m.a=c.piso[5]*c.piso[5];}
      const float fo1=.002f+2.5f*hh.e; V L=em+direta(M,p,n,vv,m,tm,r,false,fo1); // rebate
      float fv=1-std::max(0.f,dot(n,vv)),F0=.045f+.955f*fv*fv*fv*fv*fv*(1-m.a)*(1-m.a),ps=m.me?1.f:cl(F0*2+.1f,.12f,.7f); V nd,pesoo; bool esp=false; if(r.f()<ps){float a=r.f(),b1=r.f(),ct=std::sqrt((1-a)/(1+(m.a*m.a-1)*a)),st=std::sqrt(std::max(0.f,1-ct*ct));V A,B;base(n,A,B);V hv=A*(st*std::cos(6.2831853f*b1))+B*(st*std::sin(6.2831853f*b1))+n*ct;nd=hv*(2*dot(vv,hv))-vv;esp=true;if(m.me){float w=fv*fv;pesoo=fres(m,w*w*fv*(1-m.a));}else pesoo=V{F0,F0,F0}*(1/ps);}
      else{float a=r.f(),b1=6.2831853f*r.f(),q=std::sqrt(a);V A,B;base(n,A,B);nd=A*(q*std::cos(b1))+B*(q*std::sin(b1))+n*std::sqrt(1-a);pesoo=m.al*((1-F0)/(1-ps));}
      if(dot(nd,n)>0){ Hit h2;h2.t=1e9f;h2.i=-1;V o2=p+n*fo1;bool b2=M.raio(o2,nd,tm,.003f,1e9f,.02f,&h2); if(c.piso[0]>.5f&&nd.y<-1e-5f){float tp=(c.piso[1]-o2.y)/nd.y;if(tp>.003f&&(!b2||tp<h2.t)){b2=true;h2.t=tp;h2.i=-1;h2.n={0,1,0};}} V q; const bool bri=esp&&(m.me||(hh.i<0&&c.piso[6]>.5f)); if(!b2)q=m.me?estudio(c,nd):ceu(c,nd); else{Mat m2;V p2=o2+nd*h2.t,n2=h2.n;if(dot(n2,nd)>0)n2=n2*-1.f; if(h2.i>=0){m2.al=v3(c.C+3*h2.i);m2.a=c.M[4*h2.i]*c.M[4*h2.i];m2.me=c.M[4*h2.i+3]>1.5f;if(c.M[4*h2.i+3]>.5f&&!m2.me)m2.al={.01f,.01f,.01f};}else{m2.al=v3(c.piso+2);m2.a=c.piso[5]*c.piso[5];} m2.a=std::max(m2.a,.25f); q=direta(M,p2,n2,nd*-1.f,m2,tm,r,true,.002f+2.5f*h2.e)+m2.al*(m2.me?estudio(c,nd-n2*(2*dot(nd,n2))):ceu(c,n2)*.6f);if(bri&&h2.i>=0)q+=m2.al*c.M[4*h2.i+1];} float mx=std::max(q.x,std::max(q.y,q.z));if(mx>6)q=q*(6/mx); L+=pesoo*q; }
      float lm=std::max(L.x,std::max(L.y,L.z)); if(lm>40)L=L*(40/lm); float kn=c.neb>0?std::exp(-hh.t/c.neb):1.f; kn*=som; L=L*kn; kk+=kn; Cs+=L+ceu(c,d)*(1-som);Al+=(m.al+em*.1f)*som;Nn+=n*som;dz+=hh.t*som;co+=som;if(fr){Cf+=L;cf+=som;} }
    float is=1.f/c.spp; auto por=[&](float*o,V a){if(o){o[3*k]=a.x*is;o[3*k+1]=a.y*is;o[3*k+2]=a.z*is;}}; por(c.rgb,Cs);por(c.alb,V{std::min(Al.x,1.f*c.spp),std::min(Al.y,1.f*c.spp),std::min(Al.z,1.f*c.spp)});por(c.nor,Nn);por(c.rgbf,Cf); c.aux[4*k]=dz*is;c.aux[4*k+1]=co*is;c.aux[4*k+2]=cf*is;c.aux[4*k+3]=kk*is; } } };
  std::vector<std::thread> v;for(int i=1;i<c.th;i++)v.emplace_back(faz);faz();for(auto&t:v)t.join(); }
