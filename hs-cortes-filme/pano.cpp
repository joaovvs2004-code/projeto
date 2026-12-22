// Tecido XPBD em grade, colisor analitico (caixas arredondadas, cilindros, chao), autocolisao por hash. g++ -O3 -march=native -ffast-math -shared -fPIC
#include <cmath>
#include <vector>
#include <algorithm>
#include <cstdint>
struct V{float x,y,z;}; static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};} static inline V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};} static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline float len(V a){return sqrtf(dot(a,a));} static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
struct Caixa{float c[3],R[9],h[3],r;};      // mundo -> local: R^T (p-c)
static float sdf1(const Caixa&b,V p){ V d{p.x-b.c[0],p.y-b.c[1],p.z-b.c[2]}; float q[3]; for(int i=0;i<3;i++) q[i]=fabsf(b.R[i]*d.x+b.R[3+i]*d.y+b.R[6+i]*d.z)-b.h[i]+b.r; float ox=std::max(q[0],0.f),oy=std::max(q[1],0.f),oz=std::max(q[2],0.f); return sqrtf(ox*ox+oy*oy+oz*oz)+std::min(std::max(q[0],std::max(q[1],q[2])),0.f)-b.r; }
struct Sim{ int nu,nv,nb; const Caixa*B; float sol; };
static float sdf(const Sim&s,V p){ float d=p.z-s.sol; for(int i=0;i<s.nb;i++) d=std::min(d,sdf1(s.B[i],p)); return d; }
extern "C" void passo(int nu,int nv,V*x,V*v,const float*w,const float*alvo0,const float*alvo1,const int*pin,int np,float L,const Caixa*B,int nb,int sub,float dt,float grav,float arr,float am,float cE,float cS,float cB,float mu,float esp,float vento,int autoc){
  // pin: indices presos; alvo0/1: posicoes no inicio e fim do quadro
  Sim S{nu,nv,nb,B,0.f}; int N=nu*nv; float h=dt/sub,ih=1/h; std::vector<V> p(N),n(N); auto id=[&](int i,int j){return j*nu+i;};
  const float D=L*sqrtf(2.f); std::vector<int> cab,prox(N);
  auto lig=[&](int a,int b,float l,float c){ V d=p[b]-p[a]; float q=len(d); if(q<1e-9f) return; float W=w[a]+w[b]; if(W<=0) return; float al=c*ih*ih; float C=q-l; if(c>1e-5f&&C<0&&l>L*1.5f) C*=1.f; float lam=C/(W+al)/q; p[a]=p[a]+d*(w[a]*lam); p[b]=p[b]-d*(w[b]*lam); };
  for(int s=0;s<sub;s++){
    for(int j=0;j<nv;j++)for(int i=0;i<nu;i++){ V a=x[id(std::min(i+1,nu-1),j)]-x[id(std::max(i-1,0),j)],b=x[id(i,std::min(j+1,nv-1))]-x[id(i,std::max(j-1,0))]; V c=cross(a,b); float l=len(c); n[id(i,j)]=l>1e-12f?c*(1/l):V{0,0,1}; }
    for(int k=0;k<N;k++){ if(w[k]>0){ v[k].z-=grav*h; V u=v[k]; float q=dot(u,n[k]); float f=std::min(1.f,arr*h*(1+fabsf(q)*2.f)); v[k]=v[k]-n[k]*(q*f); v[k]=v[k]*(1-am*h);} p[k]=x[k]+v[k]*h; }
    float t=(s+1.f)/sub; for(int k=0;k<np;k++){ int a=pin[k]; p[a]=V{alvo0[3*k]*(1-t)+alvo1[3*k]*t,alvo0[3*k+1]*(1-t)+alvo1[3*k+1]*t,alvo0[3*k+2]*(1-t)+alvo1[3*k+2]*t}; }
    bool f=s&1;
    for(int jj=0;jj<nv;jj++){ int j=f?nv-1-jj:jj; for(int ii=0;ii<nu;ii++){ int i=f?nu-1-ii:ii; int a=id(i,j);
      if(i+1<nu) lig(a,a+1,L,cE); if(j+1<nv) lig(a,a+nu,L,cE);
      if(i+1<nu&&j+1<nv){ lig(a,a+nu+1,D,cS); lig(a+1,a+nu,D,cS); }
      if(i+2<nu) lig(a,a+2,2*L,cB); if(j+2<nv) lig(a,a+2*nu,2*L,cB); if(i+6<nu) lig(a,a+6,6*L,cB*3); if(j+6<nv) lig(a,a+6*nu,6*L,cB*3);
    }}
    if(autoc&&(s%2==0)){ float c=esp*2.2f; int M=1<<16; cab.assign(M,-1); auto hh=[&](int a,int b,int c_){return (uint32_t)(a*73856093u^b*19349663u^c_*83492791u)&(M-1);}; std::vector<int>&nx=prox; for(int k=0;k<N;k++){ int a=(int)floorf(p[k].x/c),b=(int)floorf(p[k].y/c),d=(int)floorf(p[k].z/c); uint32_t q=hh(a,b,d); nx[k]=cab[q]; cab[q]=k; }
      for(int k=0;k<N;k++){ int a=(int)floorf(p[k].x/c),b=(int)floorf(p[k].y/c),d=(int)floorf(p[k].z/c); int ki=k%nu,kj=k/nu; for(int A=a-1;A<=a+1;A++)for(int Bb=b-1;Bb<=b+1;Bb++)for(int C=d-1;C<=d+1;C++) for(int m=cab[hh(A,Bb,C)];m>=0;m=nx[m]) if(m>k){ int di=abs(m%nu-ki),dj=abs(m/nu-kj); if(di<3&&dj<3) continue; V e=p[m]-p[k]; float l2=dot(e,e); if(l2<c*c&&l2>1e-12f){ float l=sqrtf(l2),W=w[k]+w[m]; if(W<=0) continue; float g=.5f*(c-l)/l/W; p[k]=p[k]-e*(w[k]*g); p[m]=p[m]+e*(w[m]*g);} } } }
    for(int k=0;k<N;k++){ if(w[k]<=0) continue; float d=sdf(S,p[k])-esp; if(d<0){ float e=1e-3f; V g{sdf(S,p[k]+V{e,0,0})-sdf(S,p[k]-V{e,0,0}),sdf(S,p[k]+V{0,e,0})-sdf(S,p[k]-V{0,e,0}),sdf(S,p[k]+V{0,0,e})-sdf(S,p[k]-V{0,0,e})}; float l=len(g); if(l<1e-9f) continue; g=g*(1/l); d=std::max(d,-.03f); p[k]=p[k]-g*d; V m=p[k]-x[k]; V tg=m-g*dot(m,g); float tl=len(tg); if(tl>1e-9f){ float r=std::min(1.f,mu*(-d)/tl); p[k]=p[k]-tg*r; } } }
    for(int k=0;k<N;k++){ v[k]=(p[k]-x[k])*ih; float l=len(v[k]); if(l>45.f) v[k]=v[k]*(45.f/l); x[k]=p[k]; }
  }
}
