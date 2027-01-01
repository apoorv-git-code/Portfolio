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
  vec2 hot=f-vec2(-.31,.42);
  vec2 cold=f-vec2(.32,-.38);
  vec3 night=vec3(.015,.021,.036)
    +vec3(.125,.055,.018)*exp(-2.6*dot(hot,hot))
    +vec3(.018,.105,.17)*exp(-2.4*dot(cold,cold));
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

// Class samples and the mesh share a curved decision function and camera.
const decision = common + `
float boundary(float x,float z){
  return -.27*sin(3.7*x+.88*z+.18*sin(.32*time))+.18*x
    +.13*sin(2.9*z-1.6*x+.24*cos(.38*time));
}
vec4 projectField(vec3 p){
  p.xz=rot(.13+.12*sin(.23*time)+pointer.x*.36)*p.xz;
  p.yz=rot(.31+.05*cos(.29*time)+pointer.y*.27)*p.yz;
  p.xy=rot(-.19)*p.xy;
  float w=1.-p.z*.24;
  vec2 xy=fieldPose.xy*w+fieldPose.z*p.xy*vec2(1.,.89);
  return vec4(xy*2./vec2(view.x,1.),-.35*p.z,w);
}`

export const sheetVertex = decision + `
out vec2 coord;
void main(){
  coord=vec2(float(gl_VertexID%81)/40.-1.,float(gl_VertexID/81)/24.-1.);
  vec2 p=coord*vec2(1.09,.78);
  gl_Position=projectField(vec3(p.x,boundary(p.x,p.y),p.y));
}`

export const sheetFragment = common + `
in vec2 coord;
out vec4 color;
void main(){
  vec2 uv=coord*vec2(16.,10.);
  vec2 pixel=max(fwidth(uv),vec2(.001));
  vec2 grid=abs(fract(uv+.5)-.5)/pixel;
  float line=1.-smoothstep(.05,1.05,min(grid.x,grid.y));
  float rim=(1.-abs(coord.y))*10./pixel.y;
  float center=abs(uv.y)/pixel.y;
  float focus=min(rim,center);
  float fade=(1.-smoothstep(.78,1.,abs(coord.x)))
    *(1.-smoothstep(.02,.72,stage.x));
  vec3 tint=mix(vec3(.18,.72,1.),vec3(1.,.57,.23),smoothstep(-.7,.7,-coord.x));
  float depth=.65+.35*coord.y;
  float glint=exp(-abs(coord.x-.74*sin(time*.42))*6.);
  vec3 light=mix(tint,vec3(.8,.91,1.),.44)*depth*(.048+.46*line)
    +tint*(.55+.65*glint)*(exp(-focus*focus)+.26*exp(-focus*.27));
  color=vec4(light*fade,0.);
}`

export const classVertex = decision + `
out vec4 glow;
void main(){
  float id=float(gl_VertexID);
  float side=gl_VertexID%2==0 ? 1. : -1.;
  float seed=hash(vec2(id,2.));
  float phase=TAU*hash(vec2(id,5.))+time*.16;
  float spread=hash(vec2(id,8.));
  float spark=pow(hash(vec2(id,11.)),8.);
  // Nested elliptical streams coil around each lobe. More distant points
  // are smaller, with a dim halo around the brightest samples.
  float band=floor(seed*6.)/6.;
  float r=.18+.68*band+.17*spread;
  float a=phase+2.*r;
  float x=-.34*side+.72*r*cos(a)+.13*(hash(vec2(id,13.))-.5);
  float z=.66*r*sin(a)+.16*(hash(vec2(id,16.))-.5);
  float offset=.42+.27*cos(2.*a+side*.8+time*.19)*r+.38*(spread-.5);
  offset+=.14*cos(a*3.+band*6.)+.18*(hash(vec2(id,21.))-.5);
  vec3 p=vec3(x,boundary(x,z)+side*(.06+max(.0,offset)),z);
  float escape=smoothstep(.0,.84,stage.x);
  p+=escape*vec3(1.8*cos(phase),1.6*sin(phase),2.*seed-1.);
  gl_Position=projectField(p);
  float depth=clamp(1.-2.2*(gl_Position.w-1.),.55,1.5);
  float blink=.91+.09*sin(phase*3.+time*1.3);
  vec3 tint=side>0. ? vec3(1.,.39,.075) : vec3(.085,.66,1.);
  glow=vec4(mix(tint,vec3(1.),spark*.31),
    (.39+.48*spread+.81*spark)*depth*blink*fieldPose.w);
  gl_PointSize=max(2.,(4.8+3.*spread+9.*spark)*depth*view.w);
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
