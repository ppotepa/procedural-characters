// The same surface samples feed the camera and the shadow pass.
// Coordinates are in portrait units, +Y down and +Z towards the viewer.
export const materials = ["skin","sclera","iris","pupil","brow","crease","wet","fabric","trim",
  "upper","lower","mouth","teeth","tongue","hair","frame","hat","nostril"];

export function meshBuffer() {
  let vertices = new Float32Array(7*40000), indices = new Uint32Array(240000);
  let weights;
  let length = 0, count = 0;
  function grid(name, columns, rows, position) {
    const material = materials.indexOf(name);
    if (material < 0) throw new Error("Missing material " + name);
    const start = length, stride = columns+1;
    const required = 7*(start+stride*(rows+1));
    if (required>vertices.length) {
      const next = new Float32Array(Math.max(vertices.length*2,required));
      next.set(vertices);
      vertices=next;
    }
    // Only the hair buffer has a flexibility channel. Keep all other
    // vertex layouts unchanged and leave anchored samples at zero.
    const strands=name==="hair";
    if(strands && (!weights || weights.length<required/7)) {
      const next=new Float32Array(vertices.length/7);
      if(weights) next.set(weights);
      weights=next;
    }
    const cells = count+6*columns*rows;
    if (cells>indices.length) {
      const next = new Uint32Array(Math.max(indices.length*2,cells));
      next.set(indices);
      indices=next;
    }
    for (let j=0;j<=rows;j++) for (let i=0;i<=columns;i++) {
      const p=position(i/columns,j/rows), offset=7*length++;
      vertices[offset]=p[0]; vertices[offset+1]=p[1]; vertices[offset+2]=p[2];
      vertices[offset+6]=material;
      if(strands) weights[length-1]=p[3]??0;
      if (i && j) {
        const d=length-1,a=d-stride-1;
        indices[count++]=a; indices[count++]=a+1; indices[count++]=d;
        indices[count++]=a; indices[count++]=d; indices[count++]=d-1;
      }
    }
    const v=vertices;
    for (let j=0;j<=rows;j++) {
      const first=7*(start+j*stride), last=first+7*columns;
      const wrap=Math.abs(v[first]-v[last])+Math.abs(v[first+1]-v[last+1])+Math.abs(v[first+2]-v[last+2])<.001;
      for(let i=0;i<=columns;i++) {
        const k=first+i*7;
        let l=i?k-7:wrap?last-7:k, r=i<columns?k+7:wrap?first+7:k;
        const t=j?k-stride*7:k, b=j<rows?k+stride*7:k;
        if ((j===0||j===rows) && Math.abs(v[l]-v[r])+Math.abs(v[l+1]-v[r+1])+Math.abs(v[l+2]-v[r+2])<.001) {
          l+=j===0?stride*7:-stride*7; r+=j===0?stride*7:-stride*7;
        }
        const ax=v[r]-v[l],ay=v[r+1]-v[l+1],az=v[r+2]-v[l+2];
        const bx=v[b]-v[t],by=v[b+1]-v[t+1],bz=v[b+2]-v[t+2];
        const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
        const norm=1/(Math.sqrt(x*x+y*y+z*z)||1);
        v[k+3]=x*norm; v[k+4]=y*norm; v[k+5]=z*norm;
      }
    }
  }
  return {
    grid, clear(){length=0;count=0;},
    get vertices(){return vertices.subarray(0,length*7);},
    get flexibility(){return weights?.subarray(0,length);},
    get indices(){return indices.subarray(0,count);},
  };
}

export function oval(mesh, name, center, radii, steps=20) {
  mesh.grid(name,steps,Math.ceil(steps*.6),(u,v)=>{
    const a=2*Math.PI*u, angle=Math.PI*v;
    return [center[0]+radii[0]*Math.sin(angle)*Math.sin(a),center[1]-radii[1]*Math.cos(angle),
      center[2]+radii[2]*Math.sin(angle)*Math.cos(a)];
  });
}

// Attach the lids and lips to the same triangles that are drawn, avoiding
// repeated evaluation and inversion of the entire cranial deformation.
// Keep this buffer separate from the transient meshes until the next head.
export function skinSurface(columns=176,rows=128) {
  const mesh=meshBuffer(), stride=columns+1;
  let vertices,analytic;
  const left=new Uint16Array(rows+1), right=new Uint16Array(rows+1);

  function cell(j,x) {
    let a=left[j], b=right[j];
    const start=j*stride;
    while(b-a>1) {
      const i=(a+b)>>1;
      if(vertices[(start+i)*7]<x) a=i; else b=i;
    }
    return (start+a)*7;
  }
  function triangle(x,y,a,b,c) {
    const v=vertices;
    const bx=v[b]-v[a], by=v[b+1]-v[a+1];
    const cx=v[c]-v[a], cy=v[c+1]-v[a+1];
    const det=bx*cy-cx*by;
    if(det<1e-8) return;
    const dx=x-v[a],dy=y-v[a+1];
    const u=(dx*cy-dy*cx)/det, w=(dy*bx-dx*by)/det;
    if(u>=-1e-6 && w>=-1e-6 && u+w<=1.000001)
      return v[a+2]+u*(v[b+2]-v[a+2])+w*(v[c+2]-v[a+2]);
  }
  function depth(x,y) {
    const v=vertices;
    let low=0,high=rows;
    while(high-low>1) {
      const j=(low+high)>>1, k=cell(j,x);
      const t=Math.max(0,Math.min(1,(x-v[k])/(v[k+7]-v[k])));
      if(v[k+1]+t*(v[k+8]-v[k+1])<y) low=j; else high=j;
    }
    const z=stripDepth(low,x,y);
    if(z!==undefined) return z;
    // Near the edge of a rotating jaw a row may end before reaching x.
    for(let d=1;d<=3;d++) {
      const near=stripDepth(low-d,x,y)??stripDepth(low+d,x,y);
      if(near!==undefined) return near;
    }
    return analytic(x,y);
  }
  function stripDepth(j,x,y) {
    if(j<0 || j>=rows) return;
    const first=cell(j,x),last=cell(j+1,x)-stride*7;
    for(let a=Math.min(first,last);a<=Math.max(first,last);a+=7) {
      const c=a+stride*7,d=c+7;
      const z=triangle(x,y,a,a+7,d)??triangle(x,y,a,d,c);
      if(z!==undefined) return z;
    }
  }
  function rebuild(head) {
    analytic=head.depth;
    mesh.clear();
    mesh.grid("skin",columns,rows,head.point);
    vertices=mesh.vertices;
    // The top two rings stay fixed as the mandible moves. Carry the
    // undeformed row spacing explicitly to the facial hair material.
    mesh.skinGrid=[stride,vertices[1],vertices[7*stride+1]-vertices[1]];
    for(let j=0;j<=rows;j++) {
      let a=columns>>1,b=a;
      const offset=j*stride;
      while(a>0 && vertices[(offset+a-1)*7]<vertices[(offset+a)*7]) a--;
      while(b<columns && vertices[(offset+b+1)*7]>vertices[(offset+b)*7]) b++;
      left[j]=a;right[j]=b;
    }
  }
  return {mesh,depth,rebuild};
}
