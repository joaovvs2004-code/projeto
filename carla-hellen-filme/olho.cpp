// Nucleo do filme: luz por amostras com mapa de sombra, difusao na pele, reflexo com oclusao pelos cilios
// e rasterizacao de microfaces por acumulacao (foco e movimento de verdade). Um nucleo por processo.
#include <cmath>
#include <cstring>
#include <cstdint>
#include <vector>
#include <algorithm>
struct V{float x,y,z;};
static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}
static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static inline V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
static inline V mul(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static inline V norm(V a){return a*(1/std::sqrt(dot(a,a)+1e-20f));}
static inline V lerp(V a,V b,float t){return a+(b-a)*t;}
static inline V v3(const float*p){return{p[0],p[1],p[2]};}
static inline void put(float*o,V a){o[0]=a.x;o[1]=a.y;o[2]=a.z;}
static inline float cl(float x,float a,float b){return x<a?a:(x>b?b:x);}
static inline float sm(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static float hal(int i,int b){float f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i/=b;}return r;}
template<class F> static inline void seg(int W,int H,float x0,float y0,float r0,float x1,float y1,float r1,F&&f){
  float dx=x1-x0,dy=y1-y0,ax=std::fabs(dx),ay=std::fabs(dy); if(ax+ay<1e-6f)return; float len=std::sqrt(dx*dx+dy*dy);
  if(ay>=ax){ bool inv=dy<0; if(inv){std::swap(x0,x1);std::swap(y0,y1);std::swap(r0,r1);dx=-dx;dy=-dy;}
    int a=std::max(0,(int)std::ceil(y0-.5f)),b=std::min(H-1,(int)std::floor(y1-.5f)); float iv=1/dy,s=len*iv,sg=inv?-1.f:1.f;
    for(int y=a;y<=b;y++){float t=(y+.5f-y0)*iv,xc=x0+dx*t,hw=(r0+(r1-r0)*t)*s;int xa=std::max(0,(int)std::ceil(xc-hw-.5f)),xb=std::min(W-1,(int)std::floor(xc+hw-.5f));for(int x=xa;x<=xb;x++)f(x,y,inv?1-t:t,sg*(x+.5f-xc)/hw);} }
  else { bool inv=dx<0; if(inv){std::swap(x0,x1);std::swap(y0,y1);std::swap(r0,r1);dx=-dx;dy=-dy;}
    int a=std::max(0,(int)std::ceil(x0-.5f)),b=std::min(W-1,(int)std::floor(x1-.5f)); float iv=1/dx,s=len*iv,sg=inv?1.f:-1.f;
    for(int x=a;x<=b;x++){float t=(x+.5f-x0)*iv,yc=y0+dy*t,hw=(r0+(r1-r0)*t)*s;int ya=std::max(0,(int)std::ceil(yc-hw-.5f)),yb=std::min(H-1,(int)std::floor(yc+hw-.5f));for(int y=ya;y<=yb;y++)f(x,y,inv?1-t:t,sg*(y+.5f-yc)/hw);} }
}
template<class F> static inline void tri(int W,int H,const float*a,const float*b,const float*c,F&&f){
  float mnx=std::min(a[0],std::min(b[0],c[0])),mxx=std::max(a[0],std::max(b[0],c[0])),mny=std::min(a[1],std::min(b[1],c[1])),mxy=std::max(a[1],std::max(b[1],c[1]));
  int x0=std::max(0,(int)std::ceil(mnx-.5f)),x1=std::min(W-1,(int)std::floor(mxx-.5f)); if(x0>x1)return; int y0=std::max(0,(int)std::ceil(mny-.5f)),y1=std::min(H-1,(int)std::floor(mxy-.5f)); if(y0>y1)return;
  float ar=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]); if(std::fabs(ar)<1e-9f)return; float ia=1/ar;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f; float w0=((b[0]-px)*(c[1]-py)-(c[0]-px)*(b[1]-py))*ia,w1=((c[0]-px)*(a[1]-py)-(a[0]-px)*(c[1]-py))*ia,w2=1-w0-w1; if(w0>=-1e-5f&&w1>=-1e-5f&&w2>=-1e-5f)f(x,y,w0,w1,w2);}
}
extern "C" {
void normais(int nv,int nu,const float*P,float*N,int fecha,float sinal){
  for(int j=0;j<nv;j++){int j0=std::max(0,j-1),j1=std::min(nv-1,j+1); for(int i=0;i<nu;i++){int i0=i-1,i1=i+1; if(fecha){i0=(i0+nu)%nu;i1%=nu;}else{i0=std::max(0,i0);i1=std::min(nu-1,i1);}
    V a=v3(P+3*((size_t)j*nu+i1))-v3(P+3*((size_t)j*nu+i0)),b=v3(P+3*((size_t)j1*nu+i))-v3(P+3*((size_t)j0*nu+i)); put(N+3*((size_t)j*nu+i),norm(cross(a,b))*sinal);}}
}
// ---------- sombra
struct Oc{int nf,K;const float*F,*R;int nt;const float*VT;const int*T;};
}
struct Mapa{int SM;V r,u,d,c;float k;std::vector<float>z;
  inline void pr(V p,float*o)const{V q=p-c;o[0]=SM*.5f+dot(q,r)*k;o[1]=SM*.5f+dot(q,u)*k;o[2]=-dot(q,d);}
  inline float vis(V p,float bias)const{float o[3];pr(p,o);float x=o[0]-.5f,y=o[1]-.5f;int ix=(int)std::floor(x),iy=(int)std::floor(y);if(ix<0||iy<0||ix>=SM-1||iy>=SM-1)return 1;float fx=x-ix,fy=y-iy,zz=o[2]-bias;const float*Z=z.data()+(size_t)iy*SM+ix;float a=Z[0]>zz,b=Z[1]>zz,e=Z[SM]>zz,g=Z[SM+1]>zz;return (a*(1-fx)+b*fx)*(1-fy)+(e*(1-fx)+g*fx)*fy;}
  void faz(V dir,const Oc&o,int S,V cen,float H){SM=S;d=dir;c=cen;V up=std::fabs(d.x)<.9f?V{1,0,0}:V{0,1,0};r=norm(cross(up,d));u=cross(d,r);k=SM*.5f/H;z.assign((size_t)SM*SM,1e9f);float*Z=z.data();
    for(int i=0;i<o.nf;i++){float a[3],b[3];const float*F=o.F+(size_t)i*o.K*3,*R=o.R+(size_t)i*o.K;for(int j=0;j<o.K;j++){pr(v3(F+3*j),b);if(j&&(R[j]>0||R[j-1]>0))seg(SM,SM,a[0],a[1],std::max(.6f,R[j-1]*k),b[0],b[1],std::max(.6f,R[j]*k),[&](int x,int y,float t,float){float q=a[2]+(b[2]-a[2])*t;float&D=Z[(size_t)y*SM+x];if(q<D)D=q;});std::memcpy(a,b,12);}}
    for(int i=0;i<o.nt;i++){float a[3],b[3],e[3];pr(v3(o.VT+3*o.T[3*i]),a);pr(v3(o.VT+3*o.T[3*i+1]),b);pr(v3(o.VT+3*o.T[3*i+2]),e);tri(SM,SM,a,b,e,[&](int x,int y,float w0,float w1,float w2){float q=w0*a[2]+w1*b[2]+w2*e[2];float&D=Z[(size_t)y*SM+x];if(q<D)D=q;});} }
};
extern "C" {
// L: nl x 7 (direcao, cor, grupo). mat: n x 4 (aspereza, F0 rgb). E difusa, S especular
void luz(int nl,const float*L,const Oc*oc,int SM,const float*cen,float H,float bias,int n,const float*P,const float*N,const float*eye,const float*mat,float*E,float*S,float volta){
  Mapa M; V e=v3(eye);
  for(int l=0;l<nl;l++){ const float*q=L+7*l; V d=v3(q),c=v3(q+3); M.faz(d,*oc,SM,v3(cen),H);
    for(int i=0;i<n;i++){ V nn=v3(N+3*i); float nl0=dot(nn,d),nw=(nl0+volta)/(1+volta); if(nw<=0)continue; V p=v3(P+3*i); float v=M.vis(p+nn*bias,bias); if(v<=0)continue; float w=nw*v; E[3*i]+=c.x*w;E[3*i+1]+=c.y*w;E[3*i+2]+=c.z*w;
      if(S&&nl0>0){ V vv=norm(e-p); float nv=dot(nn,vv); if(nv<=.02f)nv=.02f; V h=norm(d+vv); float nh=std::max(0.f,dot(nn,h)),vh=std::max(0.f,dot(vv,h)); const float*m=mat+4*i; float a=m[0]*m[0],a2=a*a,dn=nh*nh*(a2-1)+1,D=a2/(3.1416f*dn*dn),k=a*.5f,G=.25f/((nl0*(1-k)+k)*(nv*(1-k)+k)),f=1-vh;f=f*f*f*f*f; float s=D*G*nl0*v; S[3*i]+=c.x*s*(m[1]+(1-m[1])*f);S[3*i+1]+=c.y*s*(m[2]+(1-m[2])*f);S[3*i+2]+=c.z*s*(m[3]+(1-m[3])*f); } } }
}
// fios: D difusa+brilho suave (rgb), G brilho dos grupos 1 e 2 (forca, posicao na largura)
void luzfio(int nl,const float*L,const Oc*oc,int SM,const float*cen,float H,float bias,int nf,int K,const float*P,const float*R,const float*A,const float*eye,float spec,float beta,float*D,float*G){
  Mapa M; V e=v3(eye); size_t n=(size_t)nf*K; std::vector<V> T(n),W(n); std::vector<float> so(n),co(n),wo(2*n,0),wt(2*n,0);
  for(int i=0;i<nf;i++)for(int k=0;k<K;k++){size_t j=(size_t)i*K+k;T[j]=norm(v3(P+3*((size_t)i*K+std::min(k+1,K-1)))-v3(P+3*((size_t)i*K+std::max(k-1,0))));V vv=norm(e-v3(P+3*j));W[j]=vv;so[j]=dot(T[j],vv);co[j]=std::sqrt(std::max(1e-4f,1-so[j]*so[j]));}
  for(int l=0;l<nl;l++){ const float*q=L+7*l; V d=v3(q),c=v3(q+3); int g=(int)q[6]; M.faz(d,*oc,SM,v3(cen),H);
    for(size_t j=0;j<n;j++){ if(R[j]<=0)continue; float v=M.vis(v3(P+3*j)+d*(R[j]*2.2f),bias); if(v<=0)continue; float si=dot(T[j],d),ci=std::sqrt(std::max(1e-4f,1-si*si)); V Lp=(d-T[j]*si)*(1/ci),Vp=(W[j]-T[j]*so[j])*(1/co[j]); float cf=cl(dot(Lp,Vp),-1,1),x=.5f*(si+so[j])+.04f,gx=std::exp(-.5f*x*x/(beta*beta))/(beta*2.5066f); float ch=std::sqrt(std::max(0.f,.5f+.5f*dot(d,W[j]))),f=1-ch;f=f*f*f*f*f; float Fr=.045f+.955f*f; float s=spec*Fr*gx*.25f*std::sqrt(.5f+.5f*cf+.02f)*v*3.f,k=.3183f*ci*(.6f+.4f*cf)*v; const float*a=A+3*j; D[3*j]+=c.x*(a[0]*k);D[3*j+1]+=c.y*(a[1]*k);D[3*j+2]+=c.z*(a[2]*k);
      if(!g){D[3*j]+=c.x*s;D[3*j+1]+=c.y*s;D[3*j+2]+=c.z*s;} else { V B=norm(cross(T[j],W[j])),hv=Lp+Vp; float o=dot(hv,B)/(std::sqrt(dot(hv,hv))+1e-3f); size_t m=2*j+(g-1); wt[m]+=s; wo[m]+=s*o; } } }
  for(size_t j=0;j<n;j++)for(int g=0;g<2;g++){G[4*j+2*g]=wt[2*j+g];G[4*j+2*g+1]=wt[2*j+g]>0?cl(wo[2*j+g]/wt[2*j+g],-1,1):0;}
}
// difusao: filtro recursivo ciente da distancia (nv x nu x 3), sigma em mm por canal
void difunde(int nv,int nu,const float*P,float*E,const float*sig,int fecha,int voltas){
  size_t n=(size_t)nv*nu; std::vector<float> dx(n),dy(n); for(int j=0;j<nv;j++)for(int i=0;i<nu;i++){size_t k=(size_t)j*nu+i;size_t a=(size_t)j*nu+(i?i-1:(fecha?nu-1:0)),b=j?k-nu:k;V p=v3(P+3*k),u=p-v3(P+3*a),v=p-v3(P+3*b);dx[k]=std::sqrt(dot(u,u));dy[k]=std::sqrt(dot(v,v));}
  for(int t=0;t<voltas;t++){ float es=std::sqrt(3.f)*std::pow(2.f,(float)(voltas-t-1))/std::sqrt(std::pow(4.f,(float)voltas)-1); float ln[3]; for(int c=0;c<3;c++)ln[c]=-1.41421f/(sig[c]*es);
    for(int j=0;j<nv;j++){float*e=E+3*(size_t)j*nu;const float*d=dx.data()+(size_t)j*nu; int ext=fecha?std::min(nu,nu/12):0; float s[3];int st=fecha?nu-ext:0;for(int c=0;c<3;c++)s[c]=e[3*st+c]; for(int i=st;i<nu&&fecha;i++)for(int c=0;c<3;c++){float a=std::exp(ln[c]*d[i]);s[c]=e[3*i+c]*(1-a)+s[c]*a;} for(int i=0;i<nu;i++)for(int c=0;c<3;c++){float a=std::exp(ln[c]*d[i]);s[c]=e[3*i+c]*(1-a)+s[c]*a;e[3*i+c]=s[c];}
      if(fecha)for(int i=ext;i>=0;i--)for(int c=0;c<3;c++){float a=std::exp(ln[c]*d[(i+1)%nu]);s[c]=e[3*i+c]*(1-a)+s[c]*a;} for(int i=nu-1;i>=0;i--)for(int c=0;c<3;c++){float a=std::exp(ln[c]*d[(i+1)%nu]);if(i==nu-1&&!fecha)a=0;s[c]=e[3*i+c]*(1-a)+s[c]*a;e[3*i+c]=s[c];} }
    std::vector<float> s(3*(size_t)nu); std::memcpy(s.data(),E,12*(size_t)nu); for(int j=1;j<nv;j++){float*e=E+3*(size_t)j*nu;const float*d=dy.data()+(size_t)j*nu;for(int i=0;i<nu;i++)for(int c=0;c<3;c++){float a=std::exp(ln[c]*d[i]);float&q=s[3*i+c];q=e[3*i+c]*(1-a)+q*a;e[3*i+c]=q;}}
    for(int j=nv-2;j>=0;j--){float*e=E+3*(size_t)j*nu;const float*d=dy.data()+(size_t)(j+1)*nu;for(int i=0;i<nu;i++)for(int c=0;c<3;c++){float a=std::exp(ln[c]*d[i]);float&q=s[3*i+c];q=e[3*i+c]*(1-a)+q*a;e[3*i+c]=q;}} }
}
// ceu: 5 paradas de elevacao, sol com halo, anel de luz
struct Ceu{float up[3],e[5],c[15];float sol[3],solr,solc[3],halo[3],halok;float an[3],a0,a1,am,ac[3];float corte0,corte1;};
static inline V ceu1(const Ceu&q,V d,int parte){
  float s=dot(d,v3(q.up)); V r; int i=0; while(i<3&&s>q.e[i+1])i++; float t=cl((s-q.e[i])/(q.e[i+1]-q.e[i]),0,1);t=t*t*(3-2*t); r=lerp(v3(q.c+3*i),v3(q.c+3*(i+1)),t);
  if(parte&1){float cs=dot(d,v3(q.sol)); float an=std::acos(cl(cs,-1,1)); r=r+v3(q.halo)*std::exp(-an/q.halok)+v3(q.solc)*(1-sm(q.solr*.9f,q.solr*1.1f,an));}
  if((parte&2)&&q.a1>0){V x=v3(q.an);float an=std::acos(cl(dot(d,x),-1,1));float w=sm(q.a0-q.am,q.a0+q.am,an)*(1-sm(q.a1-q.am,q.a1+q.am,an)); if(w>0){ if(q.corte1>q.corte0){V b=norm(cross(V{1,0,0},x)),a=cross(b,x);float f=std::atan2(dot(d,b),dot(d,a))*57.29578f; if(f>q.corte0&&f<q.corte1)w=0;} r=r+v3(q.ac)*w; }}
  return r; }
void ceu(const Ceu*q,int n,const float*D,float*O,int parte){for(int i=0;i<n;i++)put(O+3*i,ceu1(*q,v3(D+3*i),parte));}
// reflexo: raio contra capsulas (cilios e borda da palpebra). saida: 0 livre, k+1 material da capsula
struct No{V lo,hi;int a,b,i0,n;};
void reflexo(int nc,const float*A,const float*B,const float*R,const uint8_t*mt,int n,const float*P,const float*Dr,uint8_t*O){
  std::vector<int> id(nc); for(int i=0;i<nc;i++)id[i]=i; std::vector<No> T; T.reserve(2*nc+1); struct It{int i0,n,pai,lado;}; std::vector<It> pl; if(!nc){std::memset(O,0,n);return;} pl.push_back({0,nc,-1,0});
  while(!pl.empty()){It t=pl.back();pl.pop_back();No q;q.lo={1e9,1e9,1e9};q.hi={-1e9,-1e9,-1e9};V cl0=q.lo,ch=q.hi;for(int k=t.i0;k<t.i0+t.n;k++){int i=id[k];for(const float*p:{A+3*i,B+3*i}){float r=R[i];q.lo.x=std::min(q.lo.x,p[0]-r);q.lo.y=std::min(q.lo.y,p[1]-r);q.lo.z=std::min(q.lo.z,p[2]-r);q.hi.x=std::max(q.hi.x,p[0]+r);q.hi.y=std::max(q.hi.y,p[1]+r);q.hi.z=std::max(q.hi.z,p[2]+r);}V c=(v3(A+3*i)+v3(B+3*i))*.5f;cl0.x=std::min(cl0.x,c.x);cl0.y=std::min(cl0.y,c.y);cl0.z=std::min(cl0.z,c.z);ch.x=std::max(ch.x,c.x);ch.y=std::max(ch.y,c.y);ch.z=std::max(ch.z,c.z);}
    q.i0=t.i0;q.n=t.n;q.a=q.b=-1;int me=(int)T.size();T.push_back(q);if(t.pai>=0){if(t.lado)T[t.pai].b=me;else T[t.pai].a=me;} if(t.n>4){V e=ch-cl0;int ax=e.x>e.y?(e.x>e.z?0:2):(e.y>e.z?1:2);int m=t.n/2;std::nth_element(id.begin()+t.i0,id.begin()+t.i0+m,id.begin()+t.i0+t.n,[&](int i,int j){return A[3*i+ax]+B[3*i+ax]<A[3*j+ax]+B[3*j+ax];});T[me].n=0;pl.push_back({t.i0,m,me,0});pl.push_back({t.i0+m,t.n-m,me,1});} }
  for(int i=0;i<n;i++){ V o=v3(P+3*i),d=v3(Dr+3*i),iv={1/(std::fabs(d.x)<1e-7f?1e-7f:d.x),1/(std::fabs(d.y)<1e-7f?1e-7f:d.y),1/(std::fabs(d.z)<1e-7f?1e-7f:d.z)}; int st[64],sp=0; st[sp++]=0; float best=1e9; int bm=0;
    while(sp){const No&q=T[st[--sp]];float t0=(q.lo.x-o.x)*iv.x,t1=(q.hi.x-o.x)*iv.x;float a=std::min(t0,t1),b=std::max(t0,t1);t0=(q.lo.y-o.y)*iv.y;t1=(q.hi.y-o.y)*iv.y;a=std::max(a,std::min(t0,t1));b=std::min(b,std::max(t0,t1));t0=(q.lo.z-o.z)*iv.z;t1=(q.hi.z-o.z)*iv.z;a=std::max(a,std::min(t0,t1));b=std::min(b,std::max(t0,t1));if(b<std::max(a,0.f)||a>best)continue; if(!q.n){st[sp++]=q.a;st[sp++]=q.b;continue;}
      for(int k=q.i0;k<q.i0+q.n;k++){int c=id[k];V p=v3(A+3*c),e=v3(B+3*c)-p,w=o-p;float ee=dot(e,e),de=dot(d,e),dw=dot(d,w),ew=dot(e,w),dn=ee-de*de;float s=dn>1e-9f?cl((ew-de*dw)/dn,0,1):0.f;float t=dot(p+e*s-o,d);if(t<.05f||t>best)continue;V x=o+d*t-p;float s2=cl(dot(x,e)/ee,0,1);x=x-e*s2;if(dot(x,x)<R[c]*R[c]){best=t;bm=mt[c]+1;}} }
    O[i]=(uint8_t)bm; }
}
// ---------- rasterizacao
struct Grade{int nv,nu,fecha;const float*P0,*P1,*C;};
struct Malha{int nv,nt;const float*P0,*P1,*C;const int*T;};
struct Cena{int W,H,S;float eye[6],tgt[6],up[6],F[2],foco[2],abert[2];int ng;const Grade*g;int nm;const Malha*m;int nf,K;const float*P0,*P1,*R,*D,*G,*rim;float cg[6];const float*fundo;float*out;float*Z;int s0;};
struct Proj{V e,r,u,f;float F,hx,hy,H2,jx,jy,lx,ly,iD;};
void render(const Cena*pq){ const Cena&q=*pq; int W=q.W,H=q.H; size_t n=(size_t)W*H; std::vector<float> z(n),zs(n,0); std::vector<V> col(n),ac(n,{0,0,0}); std::vector<float> al(n,0); const V*fu=(const V*)q.fundo; std::vector<float> X,Y,Zv;
  for(int s=0;s<q.S;s++){ float t=(s+.5f)/q.S; int h=q.s0+s+1; Proj P; V g; P.e=lerp(v3(q.eye),v3(q.eye+3),t); g=lerp(v3(q.tgt),v3(q.tgt+3),t); V up=lerp(v3(q.up),v3(q.up+3),t); P.f=norm(g-P.e);P.r=norm(cross(P.f,up));P.u=cross(P.r,P.f);P.F=q.F[0]+(q.F[1]-q.F[0])*t;P.hx=W*.5f;P.hy=H*.5f;P.H2=H*.5f; float fo=q.foco[0]+(q.foco[1]-q.foco[0])*t,ab=q.abert[0]+(q.abert[1]-q.abert[0])*t;
    float ju=hal(h,2),jv=hal(h,3),gr=.50f*std::sqrt(-2*std::log(std::max(1e-3f,1-ju*.985f))),ga=6.2832f*jv;P.jx=gr*std::cos(ga);P.jy=gr*std::sin(ga); float lr=ab*std::sqrt(hal(h,5)),la=6.2832f*hal(h,7);P.lx=lr*std::cos(la);P.ly=lr*std::sin(la);P.iD=1/fo;
    auto pj=[&](V p,float*o){V d=p-P.e;float zz=dot(d,P.f);if(zz<.02f)zz=.02f;float iz=1/zz;o[0]=P.hx+P.F*((dot(d,P.r)-P.lx)*iz+P.lx*P.iD)*P.H2+P.jx;o[1]=P.hy-P.F*((dot(d,P.u)-P.ly)*iz+P.ly*P.iD)*P.H2+P.jy;o[2]=zz;};
    std::fill(z.begin(),z.end(),1e9f); std::memcpy((void*)col.data(),fu,n*12); float tt=std::fmod(hal(h,11)+.5f/q.S,1.f); (void)tt;
    for(int k=0;k<q.ng;k++){ const Grade&G=q.g[k]; size_t nn=(size_t)G.nv*G.nu; if(X.size()<nn){X.resize(nn);Y.resize(nn);Zv.resize(nn);} const float*A=G.P0,*B=G.P1; float*xx=X.data(),*yy=Y.data(),*zz=Zv.data(); float T=t,cx=P.hx+P.jx+P.F*P.lx*P.iD*P.H2,cy=P.hy+P.jy-P.F*P.ly*P.iD*P.H2,FH=P.F*P.H2; V r=P.r,u=P.u,f=P.f,e=P.e; float lx=P.lx,ly=P.ly;
      #pragma GCC ivdep
      for(size_t i=0;i<nn;i++){float x=A[3*i]+(B[3*i]-A[3*i])*T-e.x,y=A[3*i+1]+(B[3*i+1]-A[3*i+1])*T-e.y,w=A[3*i+2]+(B[3*i+2]-A[3*i+2])*T-e.z;float dz=x*f.x+y*f.y+w*f.z;dz=dz<.02f?.02f:dz;float iz=1/dz;xx[i]=cx+FH*(x*r.x+y*r.y+w*r.z-lx)*iz;yy[i]=cy-FH*(x*u.x+y*u.y+w*u.z-ly)*iz;zz[i]=dz;}
      int nu=G.nu,mu=G.fecha?nu:nu-1; for(int j=0;j+1<G.nv;j++){ size_t a0=(size_t)j*nu; for(int i=0;i<mu;i++){ size_t a=a0+i,b=a0+(i+1==nu?0:i+1),c=a+nu,d=b+nu; float x0=std::min(std::min(xx[a],xx[b]),std::min(xx[c],xx[d])),x1=std::max(std::max(xx[a],xx[b]),std::max(xx[c],xx[d])); int ix0=(int)std::ceil(x0-.5f),ix1=(int)std::floor(x1-.5f); if(ix0>ix1||ix1<0||ix0>=W)continue; float y0=std::min(std::min(yy[a],yy[b]),std::min(yy[c],yy[d])),y1=std::max(std::max(yy[a],yy[b]),std::max(yy[c],yy[d])); int iy0=(int)std::ceil(y0-.5f),iy1=(int)std::floor(y1-.5f); if(iy0>iy1||iy1<0||iy0>=H||zz[a]<=.021f)continue; if(x1-x0>400||y1-y0>400)continue;
          float pa[3]={xx[a],yy[a],zz[a]},pb[3]={xx[b],yy[b],zz[b]},pc[3]={xx[c],yy[c],zz[c]},pd[3]={xx[d],yy[d],zz[d]}; const float*C=G.C; auto put3=[&](const float*A0,const float*A1,const float*A2,size_t i0,size_t i1,size_t i2){tri(W,H,A0,A1,A2,[&](int x,int y,float w0,float w1,float w2){float q3=w0*A0[2]+w1*A1[2]+w2*A2[2];size_t m=(size_t)y*W+x;if(q3<z[m]){z[m]=q3;col[m]=v3(C+3*i0)*w0+v3(C+3*i1)*w1+v3(C+3*i2)*w2;}});}; put3(pa,pb,pd,a,b,d); put3(pa,pd,pc,a,d,c); } } }
    for(int k=0;k<q.nm;k++){ const Malha&G=q.m[k]; std::vector<float> sv(3*(size_t)G.nv); for(int i=0;i<G.nv;i++)pj(lerp(v3(G.P0+3*i),v3(G.P1+3*i),t),&sv[3*i]); for(int i=0;i<G.nt;i++){int a=G.T[3*i],b=G.T[3*i+1],c=G.T[3*i+2];if(sv[3*a+2]<.03f||sv[3*b+2]<.03f||sv[3*c+2]<.03f)continue;tri(W,H,&sv[3*a],&sv[3*b],&sv[3*c],[&](int x,int y,float w0,float w1,float w2){float q3=w0*sv[3*a+2]+w1*sv[3*b+2]+w2*sv[3*c+2];size_t m=(size_t)y*W+x;if(q3<z[m]){z[m]=q3;col[m]=v3(G.C+3*a)*w0+v3(G.C+3*b)*w1+v3(G.C+3*c)*w2;}});} }
    V c1=v3(q.cg),c2=v3(q.cg+3);
    for(int i=0;i<q.nf;i++){ float a[3],b[3]; bool oa=false; for(int k=0;k<q.K;k++){ size_t j=(size_t)i*q.K+k; pj(lerp(v3(q.P0+3*j),v3(q.P1+3*j),t),b); bool ob=b[2]>.05f&&std::fabs(b[0]-P.hx)<4*W&&std::fabs(b[1]-P.hy)<4*H; if(k&&oa&&ob&&(q.R[j]>0||q.R[j-1]>0)){ float r0=q.R[j-1]*P.F*P.H2/a[2],r1=q.R[j]*P.F*P.H2/b[2]; const float*D0=q.D+3*(j-1),*D1=q.D+3*j,*G0=q.G+4*(j-1),*G1=q.G+4*j,*M0=q.rim+3*(j-1);
          seg(W,H,a[0],a[1],r0,b[0],b[1],r1,[&](int x,int y,float w,float o){float zz=a[2]+(b[2]-a[2])*w;size_t m=(size_t)y*W+x;if(zz<z[m]){z[m]=zz;V r=lerp(v3(D0),v3(D1),w)*(1.12f-.4f*o*o);float g=G0[0]+(G1[0]-G0[0])*w,p=o-(G0[1]+(G1[1]-G0[1])*w);p=1/(1+7*p*p);r=r+c1*(g*p*p*1.8f);g=G0[2]+(G1[2]-G0[2])*w;p=o-(G0[3]+(G1[3]-G0[3])*w);p=1/(1+7*p*p);r=r+c2*(g*p*p*1.8f);float e=o*o;e=e*e*e;r=r+v3(M0)*e;col[m]=r;}}); }
        std::memcpy(a,b,12); oa=ob; } }
    for(size_t i=0;i<n;i++){ac[i]=ac[i]+col[i];if(z[i]<1e8f){al[i]+=1;zs[i]+=z[i];}} }
  float k=1.f/q.S; for(size_t i=0;i<n;i++){q.out[4*i]=ac[i].x*k;q.out[4*i+1]=ac[i].y*k;q.out[4*i+2]=ac[i].z*k;q.out[4*i+3]=al[i]*k;if(q.Z)q.Z[i]=al[i]>0?zs[i]/al[i]:1e9f;}
}
// brilhos: discos de foco com area conservada, testados contra a profundidade
void brilhos(int W,int H,float*out,const float*Z,int n,const float*X /*x y z raio*/,const float*C){
  for(int i=0;i<n;i++){const float*x=X+4*i;float r=std::max(.75f,x[3]);int x0=std::max(0,(int)(x[0]-r-1)),x1=std::min(W-1,(int)(x[0]+r+1)),y0=std::max(0,(int)(x[1]-r-1)),y1=std::min(H-1,(int)(x[1]+r+1));float k=1/(3.1416f*r*r);for(int yy=y0;yy<=y1;yy++)for(int xx=x0;xx<=x1;xx++){float d=std::sqrt((xx+.5f-x[0])*(xx+.5f-x[0])+(yy+.5f-x[1])*(yy+.5f-x[1]));float w=cl(r-d+.5f,0,1);if(w<=0)continue;size_t m=(size_t)yy*W+xx;if(Z&&Z[m]<x[2]-.35f)continue;w*=k*(r>3?.82f+.36f*(d/r)*(d/r):1.f);out[4*m]+=C[3*i]*w;out[4*m+1]+=C[3*i+1]*w;out[4*m+2]+=C[3*i+2]*w;}}
}
}
