// Gera os fios: raiz -> ponta, com inclinacao, peso, onda, mecha, forca do giro e colisao com a pele (campo de distancia).
#include <cmath>
#include <thread>
#include <vector>
#include <algorithm>
struct V{float x,y,z;}; static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};} static inline V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V cr(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};} static inline V nm(V a){return a*(1/(std::sqrt(dot(a,a))+1e-12f));}
extern "C" struct P{ int N,K; const float*R,*Nn,*F,*L,*inc,*ph,*ca,*kf,*cl,*clw; float Lb,kg,cent,lag,ax,ay,c,s,gx,gy; const float*D; int nx,ny,nz; float lo[3],h; int th; float*out; const float*fx; };
extern "C" void fios(const P*q0){ const P&q=*q0; auto T3=[&](V p){ float x=(p.x-q.lo[0])/q.h,y=(p.y-q.lo[1])/q.h,z=(p.z-q.lo[2])/q.h; x=std::min(std::max(x,0.f),q.nx-1.001f);y=std::min(std::max(y,0.f),q.ny-1.001f);z=std::min(std::max(z,0.f),q.nz-1.001f); int i=(int)x,j=(int)y,k=(int)z; float a=x-i,b=y-j,c=z-k; const float*D=q.D+((size_t)i*q.ny+j)*q.nz+k; size_t X=(size_t)q.ny*q.nz,Y=q.nz;
    auto l=[](float a,float b,float t){return a+(b-a)*t;}; return l(l(l(D[0],D[1],c),l(D[Y],D[Y+1],c),b),l(l(D[X],D[X+1],c),l(D[X+Y],D[X+Y+1],c),b),a); };
  std::vector<std::thread> t; for(int w=0;w<q.th;w++)t.emplace_back([&,w]{ for(int i=(long)q.N*w/q.th;i<(long)q.N*(w+1)/q.th;i++){ auto g=[&](const float*a){return V{a[3*i],a[3*i+1],a[3*i+2]};}; V r=g(q.R),n=g(q.Nn),f=g(q.F),cl=g(q.cl); float L=q.L[i]; float*o=q.out+(size_t)i*q.K*3; V b=nm(cr(n,f)); V t0=n*std::cos(q.inc[i])+f*std::sin(q.inc[i]); V e1=nm(cr(t0,b)),e2=b; V p=r; float ds=L/(q.K-1);
      auto sai=[&](int j,V p,float u){ V v=p+(cl-r)*(q.clw[i]*u*std::sqrt(u)*std::min(1.f,L*.8f)); float X=v.x-q.ax,Y=v.y-q.ay; o[3*j]=q.ax+X*q.c-Y*q.s; o[3*j+1]=q.ay+X*q.s+Y*q.c; o[3*j+2]=v.z; };
      sai(0,p,0); for(int j=1;j<q.K;j++){ float s=(j-.5f)*ds,w=std::pow(s/q.Lb,1.25f); float X=p.x-q.ax,Y=p.y-q.ay,rl=std::sqrt(X*X+Y*Y)+1e-5f; V e{X/rl,Y/rl,0}; V G=V{q.gx,q.gy,-1}+e*(q.cent*rl*.1f)+V{-e.y,e.x,0}*(q.lag*rl*.1f); if(q.fx)G=G+V{q.fx[3*i],q.fx[3*i+1],q.fx[3*i+2]}; float a=q.ph[i]+q.kf[i]*s,A=q.ca[i]*std::min(1.f,s*.8f);
        V d=nm(t0+G*(w*q.kg)+(e1*std::cos(a)+e2*std::sin(a))*A); p=p+d*ds; float m=std::min(.012f+.16f*s,.34f),D=T3(p); if(D<m){ float k=q.h*.9f; V gr=nm({T3({p.x+k,p.y,p.z})-T3({p.x-k,p.y,p.z}),T3({p.x,p.y+k,p.z})-T3({p.x,p.y-k,p.z}),T3({p.x,p.y,p.z+k})-T3({p.x,p.y,p.z-k})}); p=p+gr*(m-D); } sai(j,p,(float)j/(q.K-1)); } } }); for(auto&x:t)x.join(); }
