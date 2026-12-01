import { reduced } from '../dom.js';
import { people, FLOOR_Y, PERSON, RIPPLE, SWEEP, LINK } from '../demos/nearby.js';
import { PLACES } from '../demos/exchange.js';

// how far apart the particles start when one sculpture turns into another
export const DELAY = 0.45;

export const NOISE = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.07+3.1;a*=.5;}return s;}
`;

export const STONE_VERT = `
varying vec3 vP; varying vec3 vN;
void main(){
  vec4 w=vec4(position,1.); vec3 n=normal;
  #ifdef USE_INSTANCING
    w=instanceMatrix*w; n=mat3(instanceMatrix)*n;
  #endif
  w=modelMatrix*w; vP=w.xyz; vN=normalize(mat3(modelMatrix)*n);
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
export const STONE_FRAG = `
uniform float uTime,uReveal,uDim,uPower; uniform vec3 uCenter,uGlow,uSoft;
varying vec3 vP; varying vec3 vN;
${NOISE}
void main(){
  vec3 n=normalize(vN); if(!gl_FrontFacing)n=-n;
  float tex=fbm(vP*vec3(1.3,.42,1.3)), fine=fbm(vP*7.);
  float streak=fbm(vec3(vP.x*2.2,vP.y*.12,vP.z*2.2));
  n=normalize(n+(vec3(fbm(vP*5.+9.),fbm(vP*5.+21.),fbm(vP*5.+43.))-.47)*.55);
  vec3 stone=mix(vec3(.018,.022,.024),vec3(.12,.115,.105),tex*.75+fine*.35)*(.45+streak*1.1);
  float col=floor(vn(vec3(floor(vP.x*1.1),floor(vP.z*1.1),2.))*40.)*.17;
  float seam=smoothstep(.0,.02,abs(fract(vP.y*.23+col+fbm(vP*.8)*.10)-.5)-.003);
  stone*=mix(.82,1.,seam);
  vec3 d=uCenter-vP; float l=length(d);
  vec3 c=stone*uGlow*max(dot(n,d/l),0.)*uPower*20./(6.+l*l);
  float up=exp(-max(vP.y,0.)*.62);
  float pool=.35+.65*smoothstep(.25,.75,vn(vec3(vP.xz*.5,3.)));
  c+=stone*uSoft*up*pool*(1.-abs(n.y))*4.0;
  c+=stone*vec3(.17,.34,.40)*(max(n.y,0.)*1.1+.14+.22*smoothstep(0.,9.,vP.y));
  c+=stone*vec3(.5,.75,.8)*max(dot(n,normalize(vec3(-.6,.7,.3))),0.)*smoothstep(1.,8.,vP.y)*1.2;
  float dist=length(cameraPosition-vP);
  vec3 fog=mix(vec3(.006,.011,.013),vec3(.007,.020,.025),smoothstep(0.,10.,vP.y));
  c=mix(c,fog,1.-exp(-pow(dist*.040,2.2)));
  float r=length(vP.xz)*.8+vP.y*.45+fbm(vP*.6)*3.;
  float e=uReveal*30.-3.;
  float shown=smoothstep(e,e-2.5,r);
  float edge=exp(-pow((r-e)*1.1,2.))*step(.005,uReveal)*step(uReveal,.995);
  float g=1.-smoothstep(0.,.035,abs(fract(vP.y*.9)-.5));
  c=mix(vec3(.02,.045,.05)*g*.25*smoothstep(.0,.12,uReveal),c,shown)+uSoft*edge*(.02+g*.8);
  gl_FragColor=vec4(c*uDim,1.);
}`;

export const FLOOR_VERT = `
  uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vP;
  void main(){vUv=textureMatrix*vec4(position,1.);vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const FLOOR_FRAG = `
  uniform sampler2D tDiffuse; uniform float uTime,uReveal,uDim,uPower; uniform vec3 uCenter,uGlow,uSoft; varying vec4 vUv; varying vec3 vP;
  ${NOISE}
  void main(){
    float wet=smoothstep(.36,.60,fbm(vec3(vP.xz*.42,1.)));
    float rad=length(vP.xz);
    float basin=smoothstep(2.75,2.7,rad); wet=max(wet,basin);
    vec2 rip=vec2(fbm(vec3(vP.xz*2.4,uTime*.16)),fbm(vec3(vP.xz*2.4+17.,uTime*.16)))-.47;
    rip+=basin*normalize(vP.xz+1e-4)*sin(rad*15.-uTime*1.7)*.10*exp(-rad*.35);
    vec2 uv=vUv.xy/vUv.w+rip*.045;
    vec3 refl=vec3(0.); float rough=mix(.016,.0028,wet);
    for(int i=0;i<7;i++){float a=float(i)*2.4,k=sqrt(float(i)/7.);refl+=min(texture2D(tDiffuse,uv+vec2(cos(a),sin(a)*2.2)*k*rough).rgb,vec3(4.));}
    refl/=7.;
    vec3 V=normalize(cameraPosition-vP);
    float fr=.07+.75*pow(1.-max(V.y,0.),3.);
    float tex=fbm(vec3(vP.xz*1.6,4.));
    vec3 stone=vec3(.05,.051,.05)*(.35+tex);
    float ang=atan(vP.z,vP.x)/6.2831853*24.;
    float inlay=(1.-smoothstep(.0,.02,abs(fract(rad*.333)-.5)))*.7+(1.-smoothstep(0.,.008*8./max(rad,1.),abs(fract(ang)-.5)))*.5*step(3.2,rad);
    stone*=1.-inlay*.6;
    vec3 d=uCenter-vP; float l2=dot(d,d);
    vec3 c=stone*uGlow*uPower*24.*(d.y/sqrt(l2))/(5.+l2)+stone*vec3(.10,.22,.26);
    c*=mix(1.,.4,wet); c+=refl*fr*mix(.35,1.25,wet);
    float rim=exp(-pow((rad-2.82)*16.,2.));
    c+=uSoft*rim*.55*uPower;
    float dist=length(cameraPosition-vP);
    c=mix(c,vec3(.006,.012,.014),1.-exp(-pow(dist*.044,2.4)));
    float r=rad*.8+fbm(vP*.6)*3.,e=uReveal*30.-3.;
    float shown=smoothstep(e,e-2.5,r),edge=exp(-pow((r-e)*1.1,2.))*step(.005,uReveal)*step(uReveal,.995);
    vec2 q=fract(vP.xz*3.)-.5; float dots=smoothstep(.13,.05,length(q))*exp(-rad*.17)*(.35+.65*vn(vec3(vP.xz*.6,uTime*.4)));
    c=mix(vec3(.16,.22,.22)*dots,c,shown)+uSoft*edge*(.02+dots*2.);
    gl_FragColor=vec4(c*uDim,1.);
  }`;

export const SHAFT_VERT = `varying vec3 vP;varying vec3 vN;varying vec2 vU;void main(){vU=uv;vN=normalize(mat3(modelMatrix)*normal);vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;

export const SHAFT_FRAG = `uniform float uTime,uReveal,uDim;varying vec3 vP;varying vec3 vN;varying vec2 vU;${NOISE}
    void main(){vec3 V=normalize(cameraPosition-vP);float f=pow(abs(dot(V,normalize(vN))),1.7);
    float s=fbm(vec3(atan(vP.z,vP.x)*4.,vP.y*.07,uTime*.05));
    gl_FragColor=vec4(vec3(.20,.42,.47)*f*smoothstep(.3,.75,s)*pow(max(vU.y,0.),1.2)*.24*smoothstep(.1,1.,uReveal)*uDim,1.);}`;

export const DUST_VERT = `uniform float uTime,uScale;varying float vA;void main(){vec3 p=position;p.x+=sin(uTime*.12+position.z*3.)*.5;p.y=mod(p.y+uTime*(.03+.05*fract(position.x*7.)),10.);
    vec4 mv=viewMatrix*vec4(p,1.);vA=(.3+.7*fract(position.z*13.))*smoothstep(.5,3.,-mv.z);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(.022*uScale/-mv.z,1.,4.);}`;

export const DUST_FRAG = `varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.55,.6,.55)*vA*.5*smoothstep(.5,.0,d),1.);}`;

export const SCULPTURE_VERT = `
    attribute float aTag; uniform vec4 uMate[${people.length}],uHome[${people.length}],uRip,uLink; uniform vec2 uSweep; uniform float uPriv,uClicks,uStill; uniform float uFlow,uAllow,uPack,uVerdict; attribute vec3 aTo; attribute vec4 aRand,aFace,aMoon,aMoonN,aColFrom,aColTo; varying vec4 vCol;
    uniform float uBird,uNod; attribute vec4 aSkin; varying vec4 vSkin; varying vec3 vMN;
    uniform float uFace,uFill,uShow,uPort,uSway,uMoonSpin,uDot; uniform vec4 uPx,uPortPx; uniform vec3 uCamP,uCamR,uCamU,uCamF;
    varying float vF,vP,vV,vFill; varying vec2 vQ; varying float vLit,vAlb;
    uniform float uTime,uScale,uMorph,uSpin,uTilt,uPush,uSize,uGrow,uBurst,uFog,uLens,uClear,uSeen[5]; uniform vec4 uBox[5]; uniform vec3 uMouse,uCenter,uBurstAt;
    varying vec3 vL; varying float vHot,vR;
    ${NOISE}
    const vec3 PRV=vec3(${PLACES.provider.map((v) => v.toFixed(3)).join()}),CON=vec3(${PLACES.consumer.map((v) => v.toFixed(3)).join()}),EXC=vec3(${PLACES.exchange.map((v) => v.toFixed(3)).join()});
    float seg(float a,float b){float k=clamp((uFlow-a)/(b-a),0.,1.);return k*k*(3.-2.*k);}
    void main(){
      float t=clamp((uMorph-aRand.x*${DELAY})/${1 - DELAY},0.,1.); t=t*t*(3.-2.*t);
      vec3 p=mix(position,aTo,t);
      float mid=sin(t*3.14159)*smoothstep(.002,.12,distance(position,aTo))*(1.-.82*uStill);
      vec4 cf=vec4(aColFrom.rgb*aColFrom.rgb,aColFrom.a),ct0=vec4(aColTo.rgb*aColTo.rgb,aColTo.a);
      vCol=vec4(mix(mix(cf.rgb,ct0.rgb,step(cf.a,.01)),mix(ct0.rgb,cf.rgb,step(ct0.a,.01)),t),mix(cf.a,ct0.a,t));
      float sw=mid*(1.1+aRand.y*1.4); p.xz=mat2(cos(sw),-sin(sw),sin(sw),cos(sw))*p.xz;
      p+=(aRand.yzw-.5)*mid*1.5;
      p+=normalize(p+1e-4)*(vn(p*1.6+uTime*.25)-.5)*.07*(1.-.75*vCol.a);
      p+=(aRand.yzw-.5)*.025*(1.-.6*vCol.a);
      p+=step(.972+.02*vCol.a,aRand.w)*(aRand.xyz-.5)*(.7+.4*sin(uTime*.5+aRand.y*20.));
      float hd=0.;
      if(uPriv>0.&&aTag<.5&&length(p.xz)>.26)vCol.rgb*=1.-.6*uPriv;
      if(aTag>99.5){
        float rk=floor(aTag-99.5),on=smoothstep(rk,rk+1.,uClicks);
        vCol.rgb=mix(vCol.rgb,vec3(.08,.95,.55),on); p.y+=on*(.11+${reduced ? '0.' : '.045*sin(uTime*3.2+rk*1.7)'})*smoothstep(.75,1.,t);
      }else if(aTag>${PERSON - 0.5}){
        vec3 at=p; const float G=${FLOOR_Y.toFixed(3)};
        if(aTag<${RIPPLE - 0.5}){
          int i=int(aTag-${PERSON - 0.5}); vec4 m=uMate[i],hm=uHome[i]; vec3 o=p-vec3(hm.x,G,hm.y);
          at=vec3(m.x,G,m.y)+o*m.z; hd=step(m.z,.03);
          vec3 cc=mix(mix(vec3(.62,.63,.58),vec3(1.,.47,.04),m.w),vec3(.05,.62,.12),hm.w);
          float pk=clamp(uPriv*1.6-aRand.x*.6,0.,1.); pk=pk*pk*(3.-2.*pk); float an=aRand.y*6.28318+uTime*.04;
          vec3 rg=vec3(cos(an),0.,sin(an))*(hm.z+(aRand.w-.5)*.075); rg.y=G+.2+(aRand.z-.5)*.06;
          at=mix(at,rg,pk); vCol.rgb=mix(cc,vec3(.62,.85,.6),pk); at.y+=sin(pk*3.14159)*(.2+aRand.z*.5);
        }else if(aTag<${SWEEP - 0.5}){
          at=vec3(uRip.x,0.,uRip.y)+vec3(p.x*uRip.z,p.y,p.z*uRip.z); hd=step(uRip.w,aRand.x); vCol.rgb*=1.5;
        }else if(aTag<${LINK - 0.5}){
          at=vec3(p.x*uSweep.x,p.y,p.z*uSweep.x); hd=step(uSweep.y,aRand.x); vCol.rgb*=1.6;
        }else{
          at=vec3(uLink.x*p.x,p.y+sin(p.x*3.14159)*.22,uLink.y*p.x+p.z); hd=max(step(uLink.z,p.x),step(uLink.w,aRand.x)); vCol.rgb*=1.4;
        }
        p=mix(p,at,smoothstep(.75,1.,t)); hd*=step(.6,t);
      }else if(aTag>.5){
        vec3 at=p,bs=PRV,vt=p; float sz=uPack;
        if(aTag<1.5){
          bs=CON; at=mix(CON+vec3(0.,.95,0.),EXC+vec3(0.,0.,.28),seg(.1,1.));
          if(uAllow>.5){at=mix(at,CON+vec3(-.2,.2,.5),seg(1.6,2.3));at=mix(at,PRV,seg(2.4,3.1));at.y+=sin(seg(2.4,3.1)*3.14159)*.35;sz*=1.-seg(2.9,3.1);}
          else at=mix(at,CON+vec3(0.,.95,0.),seg(1.6,2.4));
          if(uFlow<0.)at=CON+vec3(0.,.95,0.);
          vCol.rgb=mix(vCol.rgb,mix(vec3(.75,.05,.03),vec3(.08,.7,.22),uAllow),seg(1.35,1.6));
        }else if(aTag<11.5){
          float i=aTag-2.,s=3.1+i*1.1,k=seg(s,s+.62); vec3 slot=CON+vec3(0.,-.46+i*.29,0.);
          at=mix(PRV,slot,k); at.y+=sin(k*3.14159)*.42; sz*=uAllow*smoothstep(0.,.14,k)*mix(.72,1.,k);
        }else if(aTag<30.){
          float i=aTag-12.,s=3.1+i*1.1+.62,k=seg(s,s+.46);
          at=mix(CON+vec3(-.4,-.2,.5),PRV+vec3(.4,-.2,.5),k); at.y-=sin(k*3.14159)*.3; sz*=uAllow*smoothstep(0.,.1,k)*(1.-smoothstep(.86,1.,k));
        }else{
          vCol.rgb=mix(vCol.rgb,uVerdict>0.?vec3(.06,.75,.22):vec3(.85,.05,.03),abs(uVerdict)); sz=-1.;
        }
        if(sz>-.5){vt=at+(p-bs)*sz; p=mix(p,vt,smoothstep(.75,1.,t));}
      }
      vec3 L=p;
      float c=cos(uSpin),s=sin(uSpin); p.xz=mat2(c,-s,s,c)*p.xz;
      c=cos(uTilt);s=sin(uTilt); p.yz=mat2(c,s,-s,c)*p.yz;
      vec3 w=p*uGrow+uCenter;
      vec3 d=w-uMouse; float f=exp(-dot(d.xy,d.xy)*2.2)*uPush;
      w+=normalize(vec3(d.xy,.5)+1e-4)*f*.34;
      if(uFog>.001){
        float see=max(uClear,exp(-dot(d.xy,d.xy)*2.1)*uLens);
        for(int i=0;i<5;i++){vec2 e=abs(L.xz-uBox[i].xy)-uBox[i].zw;if(max(e.x,e.y)<.05&&L.y>-.86)see=max(uSeen[i],see);}
        float fg=uFog*(1.-clamp(see,0.,1.));
        vec3 drift=vec3(vn(L*1.3+uTime*.16),vn(L*1.3+7.+uTime*.12),vn(L*1.3+15.-uTime*.14))-.5;
        w+=((aRand.yzw-.5)*vec3(.85,.75,.85)+drift*.75)*fg*(.35+aRand.x*1.1);
        vCol.rgb=mix(vCol.rgb,vec3(.24,.26,.26)*(.5+aRand.y*.7),fg*.95);
      }
      float bk=uBurst>.0005?pow(uBurst,.6+aRand.x*1.9):0.;
      if(bk>0.){
        vec3 away=normalize(w-mix(uCenter,uBurstAt,.55)+(aRand.yzw-.5)*.9+1e-4);
        vec3 o=w-uCenter+away*(.30+aRand.y*aRand.y*1.55)*bk;
        float ba=bk*(.5+aRand.z*.9), bc=cos(ba), bs=sin(ba); o.xz=mat2(bc,-bs,bs,bc)*o.xz;
        o+=(vec3(vn(L*2.+uTime*.6),vn(L*2.+9.-uTime*.5),vn(L*2.+21.+uTime*.4))-.5)*bk*1.1;
        w=uCenter+o;
      }
      w.y=max(w.y,.02);
      vHot=smoothstep(.62,.80,vn(L*1.5+vec3(0.,-uTime*.16,uTime*.05)))*(1.-vCol.a)+f*.25*(1.-vCol.a)+mid*.45*(1.-.6*vCol.a)+bk*(.12+aRand.z*.55)*(1.-.6*vCol.a);
      vL=p; vR=aRand.z;
      float pk=clamp((uPort-(.5-aFace.y)*.30-aRand.x*.16)/.54,0.,1.); pk=pk*pk*(3.-2.*pk);
      if(uPort>0.){
        vec2 q=aFace.xy;
        float z=(aFace.z-.4)*.018-q.x*q.x*.50, cs=cos(uSway), sn=sin(uSway);
        vec3 pw=uCamP+uCamF*(uPortPx.z-(z*cs-q.x*sn)*uPortPx.x)+uCamR*((q.x*cs+z*sn)*uPortPx.x)+uCamU*(q.y*uPortPx.x+uPortPx.y);
        float mp=sin(pk*3.14159), an=aRand.y*6.28318+mp*3.;
        w=mix(w,pw,pk)+(uCamR*cos(an)+uCamU*sin(an)*.6+uCamF*(aRand.w-.5))*mp*(.2+aRand.z*.6);
      }
      float cm=cos(uMoonSpin),sm=sin(uMoonSpin),ct=cos(mix(.32,.05,uBird)),st=sin(mix(.32,.05,uBird));
      vec3 mn=aMoonN.xyz,mg=aMoon.xyz;
      mn.xz=mat2(cm,-sm,sm,cm)*mn.xz; mg.xz=mat2(cm,-sm,sm,cm)*mg.xz;
      mn.xy=mat2(ct,st,-st,ct)*mn.xy; mg.xy=mat2(ct,st,-st,ct)*mg.xy;
      float fk=clamp(((1.-uFace)-(.5+mg.y*.5)*.34-aRand.x*.14)/.52,0.,1.); fk=1.-fk*fk*(3.-2.*fk);
      float phase=mix(2.12,.20,smoothstep(0.,1.,uFill));
      vec3 sun=vec3(-sin(phase)*cos(.30),-sin(phase)*sin(.30),cos(phase));
      float nod=mix(0.,uNod,uBird); mn.yz=mat2(cos(nod),sin(nod),-sin(nod),cos(nod))*mn.yz; mg.yz=mat2(cos(nod),sin(nod),-sin(nod),cos(nod))*mg.yz;
      if(uBird>.5){ phase=mix(1.62,.42,smoothstep(0.,1.,uFill)); sun=normalize(vec3(-sin(phase)*.9,.22+.30*uFill,cos(phase))); }
      vLit=smoothstep(-.02,.58,dot(mn,sun))*mix(smoothstep(-.10,.12,dot(mg,sun)),1.,uBird); vAlb=aMoonN.w; vSkin=aSkin; vMN=mn;
      if(uFace>0.){
        vec3 v=mg*aMoon.w*.5*uPx.x;
        vec3 fw=uCamP+uCamF*(uPx.z-v.z)+uCamR*v.x+uCamU*(v.y+uPx.y);
        float mf=sin(fk*3.14159), an=aRand.y*6.28318+mf*3.;
        w=mix(w,fw,fk)+(uCamR*cos(an)+uCamU*sin(an)*.6+uCamF*(aRand.w-.5))*mf*(.25+aRand.z*.75);
      }
      vF=fk; vP=pk; vV=aFace.z; vFill=.5+aFace.y; vQ=aFace.xy; vHot+=(sin(fk*3.14159)+sin(pk*3.14159))*.6;
      vec4 mv=viewMatrix*vec4(w,1.);
      gl_Position=projectionMatrix*mv;
      float ps=uSize*mix(.55+aRand.z*.9,1.22+aRand.z*.4,vCol.a)*uScale/-mv.z, qs=aFace.w*uPortPx.w*2., ms=uDot*uPx.w*.5*(.62+.5*vLit);
      gl_PointSize=max(mix(mix(ps,qs,pk),ms,fk),1.);
      if(hd>.5&&fk<.03&&pk<.03)gl_Position=vec4(2.,2.,2.,1.);
      if(fk>.97&&mix(mg.z,mn.z+.02,uBird)<-.12)gl_Position=vec4(2.,2.,2.,1.);
      if(fk<.03&&pk>.97&&aFace.w==0.)gl_Position=vec4(2.,2.,2.,1.);
    }`;

export const SCULPTURE_FRAG = `
    uniform float uBird; varying vec4 vSkin; varying vec3 vMN; uniform float uPower,uFill,uShow,uTime; uniform vec3 uSoft,uHotA,uHotB; varying vec4 vCol; varying vec3 vL; varying float vHot,vR,vF,vP,vV,vFill,vLit,vAlb; varying vec2 vQ;
    ${NOISE}
    void main(){
      vec2 q=gl_PointCoord*2.-1.; q.y=-q.y; float r=dot(q,q); if(r>1.)discard;
      vec3 n=vec3(q,sqrt(1.-r));
      float key=max(dot(n,normalize(vec3(-.45,.8,.45))),0.);
      float big=smoothstep(-2.,2.,vL.y*.9-vL.x*.5+vL.z*.6);
      vec3 base=mix(vec3(.018,.036,.042),vec3(.62,.62,.57),pow(big,1.5)*key*1.1+.015);
      base+=uSoft*pow(1.-n.z,2.)*.10;
      if(vCol.a>0.){
        vec3 paint=vCol.rgb*(.16+key*.98)+vec3(.010,.012,.014)+uSoft*pow(1.-n.z,2.)*.05+vec3(.05)*pow(key,9.);
        base=mix(base,paint*(.72+.28*big),vCol.a);
      }
      vec3 hot=mix(uHotA,uHotB,key)*(.45+vR*.9);
      vec3 c=mix(base,hot,clamp(vHot,0.,1.))*(.12+.88*uPower);
      if(vP>0.){
        float em=smoothstep(.56,.76,vn(vec3(vQ*3.4,uTime*.16)));
        vec3 pc=mix(vec3(.60,.61,.60),vec3(1.1,.27,.06),em)*(.035+vV*vV*.8);
        c=mix(c,pc*smoothstep(1.,.45,r),vP);
      }
      if(vF>0.){
        float warm=smoothstep(.30,1.,uFill);
        vec3 tint=mix(vec3(.66,.67,.68),vec3(1.0,.27,.06),warm);
        vec3 mc=tint*vLit*(.07+vAlb*vAlb*1.25)+vec3(.010,.016,.019)*(.5+vAlb*.6)*(1.-vLit);
        if(uBird>.5){
          vec3 skin=vSkin.rgb*vSkin.rgb, gray=vec3(dot(skin,vec3(.30,.55,.15)));
          skin=mix(gray,skin,.30+.70*smoothstep(0.,.7,uFill));
          float rim=pow(clamp(1.-vMN.z,0.,1.),3.);
          mc=skin*(vLit*mix(.50,.56,uFill)*vAlb+.014+.07*uFill+vSkin.a*(.25+.5*uFill))+vec3(.05,.07,.085)*rim*.35*(1.-uFill)+vec3(.9,.34,.10)*rim*.16*uFill*vLit;
        }
        c=mix(c,mc*smoothstep(1.,.40,r)*uShow,vF);
      }
      gl_FragColor=vec4(c,1.);
    }`;

export const VEIL_VERT = `varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const VEIL_FRAG = `uniform float uAlpha;uniform vec3 uHalo;varying vec2 vU;void main(){float l=length(vU);gl_FragColor=vec4(vec3(.001,.0016,.002)+uHalo*exp(-max(l-.5,0.)*8.),smoothstep(1.,.35,l)*uAlpha);}`;

export const GRADE_VERT = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

export const GRADE_FRAG = `uniform sampler2D tDiffuse;uniform float uTime,uShift;varying vec2 vUv;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){vec2 c=vUv-.5;float k=dot(c,c);vec2 o=c*k*(.004+uShift);
    vec3 col=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
    col*=1.-smoothstep(.12,.72,k)*.85;col+=(h(gl_FragCoord.xy+mod(uTime*61.,500.))-.5)*.035;
    gl_FragColor=vec4(col,1.);}`;
