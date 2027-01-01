/** Coordinates are measured in viewport heights, with positive Y pointing up. */
export const common = `#version 300 es
precision highp float;
uniform vec4 stage; // departure, projects, experience, contact
uniform vec4 view;  // aspect, time, distance travelled, pixel ratio
uniform vec4 ring;  // center, radius, visibility
uniform vec4 fieldPose; // center, radius, visibility
uniform vec2 pointer;
#define time view.y
#define TAU 6.28318530718
mat2 rot(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
vec3 amber=vec3(1.,.46,.14);
vec3 ice=vec3(.22,.64,1.);
vec3 film(vec3 c) {
  return sqrt(clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.));
}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
`

export const screen = common + `
out vec2 pos;
void main(){
  vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  pos=p*vec2(view.x,1.)*.5;
  gl_Position=vec4(p,0.,1.);
}`

export const atmosphere = common + `
in vec2 pos;
out vec4 color;
void main(){
  vec2 p=pos-ring.xy;
  vec2 light=p-vec2(-.06,.88)*ring.z;
  float d=length(light);
  float grain=hash(gl_FragCoord.xy);
  vec2 f=(pos-fieldPose.xy)/fieldPose.z;
  vec3 night=vec3(.015,.021,.036);
  if(fieldPose.w>0. && dot(f,f)<4.){
    float radius=length(f);
    float edge=abs(radius-.168);
    vec3 tint=mix(vec3(.055,.47,1.),vec3(1.,.34,.035),smoothstep(-.5,.5,f.y-f.x));
    night+=tint*(.17*exp(-radius*radius)+.078*exp(-abs(radius-.96)*9.));
    // A miniature eclipse with a narrow incandescent rim and a soft corona.
    float flare=exp(-abs(f.y+.11*f.x)*110.-abs(f.x+.16)*5.);
    night+=vec3(1.,.37,.072)*(.62*exp(-edge*14.)+flare);
    night*=smoothstep(.143,.168,radius);
    night+=vec3(1.,.83,.58)*exp(-edge*185.)*1.8;
  }
  if(stage.x==0.){
    color=vec4(night+(grain-.5)/255.,1.);
    return;
  }
  // Integrate forward-scattered light through a cone of moving haze.
  float scatter=0.;
  // Cull pixels outside the light cone before integrating the volume.
  float beam = smoothstep(.12,.43,ring.w);
  if(beam > 0. && light.y < .1 && abs(light.x) < .18+.85*abs(light.y)){
    vec3 ray=normalize(vec3(pos,-1.3));
    vec3 source=vec3(pos-light,-1.3);
    // The broad end of the cone varies slowly along the ray. Keep the
    // integration distance and optical depth constant with wider steps.
    int samples=light.y < -.38-.6*abs(source.x) ? 8 : 12;
    float stride=12./float(samples);
    vec3 delta=ray*(.105*stride);
    vec3 start=ray*.67-source+grain*delta;
    float trans=1.;
    for(int i=0;i<samples;i++){
      vec3 q=start+float(i)*delta;
      float cone=max(.001,.026-q.y*.44);
      // Beyond four cone widths the Gaussian contributes less than 0.000007.
      if(q.y>=.04 || dot(q.xz,q.xz)>=16.*cone*cone) continue;
      vec2 uv=q.xz/cone;
      float density=exp(-dot(uv,uv)*.75)*smoothstep(-.04,.06,-q.y);
      float shafts=sin(uv.x*12.+sin(uv.y*3.+time*.35)+time*.22);
      density*=stride*(.64+.29*shafts+.07*sin(uv.x*41.-time*.26));
      scatter+=trans*density*.094/(.14+dot(q,q));
      trans*=exp(-density*.09);
    }
  }
  float halo=abs(length(p)-ring.z);
  float energy=ring.w*(.65+.35*stage.x);
  vec3 tint=mix(ice,amber,.17+.6*stage.w);
  vec3 haze=.077*tint*scatter*beam+.32*amber*exp(-d*10.)+vec3(.95,.78,.53)*exp(-d*44.);
  haze+=mix(ice,amber,smoothstep(-.2,.22,p.y))*.085*exp(-halo*40.);
  float dark=stage.x;
  vec3 base=vec3(.003,.004,.008)+.029*tint*exp(-length(p)*3.);
  vec3 rgb=film(base*dark+haze*energy);
  color=vec4(rgb+night*fieldPose.w+vec3((grain-.5)/255.),1.);
}`

// Orientation is shared by the solid bands and their trails of embers.
const orbital = common + `
mat3 frame(float i){
  float tilt=.69+.155*i+.115*sin(time*.35+i*2.)+pointer.y*.21;
  float spin=.53+i*2.07+.21*sin(time*.24+i)+pointer.x*.45+stage.x*1.8;
  vec2 t=vec2(cos(tilt),sin(tilt)), s=vec2(cos(spin),sin(spin));
  vec3 axis=vec3(s,0.);
  vec3 up=vec3(-s.y*t.x,s.x*t.x,t.y);
  return mat3(axis,up,cross(axis,up));
}
vec4 project(vec3 p){
  float w=1.-.18*p.z;
  vec2 xy=fieldPose.xy*w+fieldPose.z*p.xy;
  return vec4(xy*2./vec2(view.x,1.),-.55*p.z,w);
}
float orbitRadius(float i){ return 1.-.195*i+stage.x*i*.52; }
`

export const orbitVertex = orbital + `
out vec3 normal;
out vec3 world;
out vec2 uv;
flat out float band;
void main(){
  band=float(gl_InstanceID);
  float a=float(gl_VertexID/25)*TAU/224.;
  float b=float(gl_VertexID%25)*TAU/24.;
  mat3 basis=frame(band);
  vec3 radial=basis*vec3(cos(a),sin(a),0.);
  vec2 q=vec2(cos(b),sin(b));
  vec2 section=sign(q)*sqrt(abs(q))*vec2(.037,.078);
  world=radial*(orbitRadius(band)+section.x)+basis[2]*section.y;
  normal=normalize(radial*q.x*q.x*q.x*.078+basis[2]*q.y*q.y*q.y*.037);
  uv=vec2(a+time*(.24-.2*band)+band, b);
  gl_Position=project(world);
}`

export const orbitFragment = common + `
in vec3 normal;
in vec3 world;
in vec2 uv;
flat in float band;
out vec4 color;
void main(){
  vec3 n=normalize(normal);
  vec3 v=normalize(vec3(0.,0.,5.55)-world);
  vec3 r=reflect(-v,n);
  vec3 tint=band==1. ? vec3(.035,.48,1.) : vec3(1.,.29,.026);
  float strip=abs(sin(uv.y));
  float arc=fract(uv.x*12./TAU);
  float pulse=.58+.42*cos(uv.x*3.);
  float studio=.025+.19*max(0.,r.y)+1.7*exp(-abs(r.x+.42)*16.)
    +.8*exp(-abs(r.y-.21)*22.)+2.*exp(-abs(r.z+.73)*23.);
  float seam=smoothstep(.005,.025,min(arc,1.-arc));
  vec3 metal=mix(tint,vec3(1.),.42)*studio*seam;
  float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
  // Filter narrow engravings when the bands turn edge-on.
  float width=max(.03,fwidth(strip));
  float rail=.03/width*(1.-smoothstep(0.,width,abs(strip-.55)));
  float marks=step(.64,fract(arc*14.))*step(.82,arc)*step(strip,.22)
    *(1.-smoothstep(.02,.07,fwidth(uv.x)*12./TAU));
  float heat=(.14+.86*pulse)*(rail*3.+marks+.85*rim+.085);
  vec3 c=metal+tint*heat+vec3(.92,.78,.59)*pow(pulse,16.)*rail;
  color=vec4(film(c)*fieldPose.w,fieldPose.w);
}`

export const sparkVertex = orbital + `
out vec4 glow;
void main(){
  float id=float(gl_VertexID);
  float i=float(gl_VertexID%3);
  float seed=hash(vec2(id,7.));
  float a=TAU*hash(vec2(id,4.))+time*(.14+.08*seed);
  float offset=hash(vec2(id,9.))-.5;
  float radius=orbitRadius(i)+offset*(.18+seed*seed*.85);
  vec3 p=frame(i)*vec3(radius*vec2(cos(a),sin(a)),seed*offset*.58);
  gl_Position=project(p);
  float spark=pow(hash(vec2(id,15.)),7.);
  glow=vec4(i==1. ? ice : amber,fieldPose.w*(.24+spark)*(.7+.3*sin(a*5.+time)));
  gl_PointSize=(3.+spark*9.)*view.w;
}`

// A closed fluted torus. Differentiate the deformed surface for the normals.
export const metalVertex = common + `
out vec3 normal;
out vec3 world;
out vec2 param;
vec3 surface(float a,float b){
  float bend=stage.x;
  float turn=a*3.+time*.48+view.z;
  float thickness=mix(.024,.145,bend);
  vec2 section=rot(turn)*vec2(cos(b),.48*sin(b))*thickness;
  float radius=1.+section.x+.068*bend*sin(turn);
  vec3 p=vec3(radius*vec2(cos(a),sin(a)),section.y+.17*bend*cos(turn));
  p.yz=rot(.07+bend*.35+pointer.y*.12)*p.yz;
  p.xz=rot(.08+bend*.32*sin(time*.28)+pointer.x*.16)*p.xz;
  return p;
}
void main(){
  float a=float(gl_VertexID/25)*TAU/224.;
  float b=float(gl_VertexID%25)*TAU/24.;
  vec3 p=surface(a,b);
  normal=normalize(cross(surface(a+.002,b)-p,surface(a,b+.002)-p));
  world=p;
  param=vec2(a,b);
  vec2 xy=ring.xy+p.xy*ring.z/(1.-p.z*.18);
  gl_Position=vec4(xy*2./vec2(view.x,1.),-p.z,1.);
}`

export const metalFragment = common + `
in vec3 normal;
in vec3 world;
in vec2 param;
out vec4 color;
// Cook-Torrance microfacet reflection with GGX distribution and Smith masking.
vec3 spec(vec3 n,vec3 v,vec3 l,vec3 f0,float rough){
  vec3 h=normalize(v+l);
  float nv=max(.001,dot(n,v)),nl=max(0.,dot(n,l)),nh=max(0.,dot(n,h));
  float a2=pow(rough,4.);
  float d=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.));
  float k=pow(rough+1.,2.)*.125;
  float g=nl/(mix(nv,1.,k)*mix(nl,1.,k));
  return mix(f0,vec3(1.),pow(1.-clamp(dot(v,h),0.,1.),5.))*d*g*.25;
}
void main(){
  vec3 v=normalize(vec3(0.,0.,5.55)-world);
  vec3 n=normalize(normal);
  vec3 r=reflect(-v,n);
  float warm=smoothstep(-.7,.65,world.y+stage.w*.55);
  vec3 f0=mix(vec3(.42,.64,.81),vec3(.98,.68,.36),warm);
  float rough=.26+.05*sin(param.y*63.);
  vec3 c=spec(n,v,normalize(vec3(-.55,.9,.52)),f0,rough)*vec3(3.,2.,1.);
  c+=spec(n,v,normalize(vec3(.74,-.62,.38)),f0,rough)*ice*2.;
  // Broad sky, horizon and two softbox reflections in the studio environment.
  c+=f0*(.024+.19*max(r.y,0.)+.86*exp(-abs(r.y+.18)*18.)
    +1.4*exp(-abs(r.x-.4)*13.)+.68*exp(-abs(r.z+.7)*23.));
  c+=mix(ice,amber,warm)*(.6*pow(1.-max(0.,dot(n,v)),4.)
     +1.4*exp(-abs(sin(param.y))*28.));
  float cover=ring.w*mix(1.,smoothstep(-.36,-.14,world.y),1.-smoothstep(0.,.35,stage.x));
  color=vec4(film(c)*cover,cover);
}`

export const dustVertex = common + `
out vec4 glow;
void main(){
  float id=float(gl_VertexID);
  vec2 seed=vec2(hash(vec2(id,3.)),hash(vec2(id,9.)));
  float u=fract(seed.x+time*.006);
  float a=u*TAU;
  float z=seed.y;
  float phase=view.z*1.3+time*.29;
  float r=ring.z*(1.+(z-.5)*(.21+.15*stage.w)+.07*sin(3.*a+phase));
  vec2 orbit=ring.xy+r*vec2(cos(a),sin(a));
  float wave=.103*sin(9.*u+z*3.+phase)+.058*sin(16.*u-z*4.-time*.31);
  vec2 field=vec2((u-.5)*view.x,-.04-z*.39+wave);
  float spread=smoothstep(.06,.83,stage.x)*(1.-stage.w);
  vec2 xy=mix(orbit,field,spread);
  if(gl_VertexID%5==0){
    xy=vec2((u-.5)*view.x,fract(z+time*.012+view.z*.043)-.5);
    xy+=pointer*.028*z;
  }
  float spark=pow(hash(vec2(id,7.)),9.);
  float blink=.66+.34*sin(z*49.+time*1.3);
  float strength=(.25+.75*stage.x-.52*stage.y-.3*stage.z+.82*stage.w)*smoothstep(.18,.86,stage.x);
  glow=vec4(mix(ice,amber,step(.72,z)),strength*blink*(.23+spark));
  gl_Position=vec4(xy*2./vec2(view.x,1.),0.,1.);
  gl_PointSize=(2.3+spark*6.)*view.w;
}`
export const dustFragment = common + `
in vec4 glow;
out vec4 color;
void main(){
  vec2 p=gl_PointCoord-.5;
  float d=dot(p,p);
  float a=glow.a*(exp(-d*65.)+.2*exp(-d*14.));
  color=vec4(glow.rgb*a,0.);
}`
